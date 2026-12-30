// v71 (switch windFlow; user: "when you're going and you have the wind effect, make it much better … see how fast you go"): the wind.
// Soft curved ribbons of air that stand in the world while you rush through them. The faster you are, the more there are, the longer, wider and
// brighter they get: a first breath at a jog, a tunnel at full speed. Comfort: they fade out in the middle of your view and close to your eyes.
// All the work is done on the graphics chip: nothing is uploaded per frame but a few numbers; one draw call.
import * as THREE from 'three';

const PIECES = 8;

export function createWind(scene, cfg) {
  const n = cfg.windCount, a = new Float32Array(n * (PIECES + 1) * 2 * 2), b = new Float32Array(n * (PIECES + 1) * 2 * 4), idx = [];
  for (let k = 0, v = 0; k < n; k++) {
    const seed = [Math.random(), Math.random(), Math.random(), (k + 0.5) / n];   // where along, which way round, how far out, from which strength on
    for (let p = 0; p <= PIECES; p++) for (let s = 0; s < 2; s++, v++) { a[2 * v] = p / PIECES; a[2 * v + 1] = s * 2 - 1; b.set(seed, 4 * v); if (p < PIECES && s === 0) idx.push(v, v + 1, v + 2, v + 1, v + 3, v + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(a.length / 2 * 3), 3)); g.setAttribute('at', new THREE.BufferAttribute(a, 2)); g.setAttribute('seed', new THREE.BufferAttribute(b, 4)); g.setIndex(idx);
  const u = { eye: { value: new THREE.Vector3() }, dir: { value: new THREE.Vector3(0, 0, -1) }, side: { value: new THREE.Vector3(1, 0, 0) }, up: { value: new THREE.Vector3(0, 1, 0) }, gone: { value: 0 }, power: { value: 0 }, len: { value: 1 }, tint: { value: new THREE.Color(cfg.windTint) },
    reach: { value: cfg.windReach }, near: { value: cfg.windNear }, far: { value: cfg.windFar }, width: { value: cfg.windWidth }, bright: { value: cfg.windBright } };
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, forceSinglePass: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
    vertexShader: /* glsl */`
      attribute vec2 at; attribute vec4 seed; uniform vec3 eye, dir, side, up; uniform float gone, power, len, reach, near, far, width; varying vec2 vAt; varying float vA;
      vec3 spot(float t) {              // a point on this ribbon: along the flight, with a slow bend
        float l = mod(seed.x * 2.0 * reach - gone, 2.0 * reach) - reach + (t - 0.5) * len * (0.6 + 0.8 * seed.y), ang = seed.y * 6.2832 + 0.05 * sin(l * 0.35 + seed.x * 20.0), r = mix(near, far, seed.z) + 0.12 * sin(l * 0.6 + seed.z * 30.0);
        return eye + dir * l + (side * cos(ang) + up * sin(ang)) * r;
      }
      void main() {
        vec3 p = spot(at.x), q = spot(at.x + 0.02) - p, e = cameraPosition - p; float d = length(e), on = smoothstep(seed.w - 0.06, seed.w + 0.1, power);
        p += normalize(cross(q, e) + 1e-5) * at.y * width * (0.5 + power) * sin(3.1416 * min(1.0, at.x * 1.02)) * (0.7 + d * 0.06);
        vec4 v = viewMatrix * vec4(p, 1.0); float off = v.z < 0.0 ? length(v.xy) / -v.z : 9.0, mid = mod(seed.x * 2.0 * reach - gone, 2.0 * reach) / (2.0 * reach);
        vA = on * smoothstep(0.32, 0.8, off) * smoothstep(0.7, 1.6, d) * smoothstep(0.0, 0.12, mid) * (1.0 - smoothstep(0.88, 1.0, mid)); vAt = at;
        gl_Position = vA <= 0.0 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * v;
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 tint; uniform float power, bright; varying vec2 vAt; varying float vA;
      void main() { float x = 1.0 - vAt.y * vAt.y; gl_FragColor = vec4(mix(tint, vec3(1.0), x), vA * bright * (0.45 + 0.55 * power) * x * smoothstep(0.0, 0.5, vAt.x) * (1.0 - smoothstep(0.75, 1.0, vAt.x))); 
        #include <colorspace_fragment>
      }` }));
  mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = 3; scene.add(mesh);
  const want = new THREE.Vector3(); let power = 0, surge = 0;
  /** vel = your velocity, eye = your eyes (world), pull = 1 while your arm hauls you. */
  function update(dt, vel, eye, pull = 0) {
    const sp = Math.hypot(vel.x, vel.y, vel.z); surge = Math.max(pull, surge - dt / 0.35);
    const to = sp > 1 ? Math.min(1, Math.max(0, (sp - cfg.windFrom) / (cfg.windFull - cfg.windFrom)) + surge * cfg.windPull) : 0;
    power += (to - power) * Math.min(1, dt / cfg.windEase); mesh.visible = power > 0.02; if (!mesh.visible) return;
    if (sp > 1) { want.set(vel.x / sp, vel.y / sp, vel.z / sp); u.dir.value.lerp(want, Math.min(1, dt * 6)); if (u.dir.value.lengthSq() < 0.01) u.dir.value.copy(want); u.dir.value.normalize(); }   // it swings round softly with your turns
    const d = u.dir.value; want.set(-d.z, 0, d.x); if (want.lengthSq() < 1e-3) want.copy(u.side.value); u.side.value.lerp(want.normalize(), Math.min(1, dt * 8)).normalize(); u.up.value.crossVectors(u.side.value, d).normalize();
    u.eye.value.set(eye.x, eye.y, eye.z); u.gone.value = (u.gone.value + sp * dt) % (2 * cfg.windReach); u.power.value = power; u.len.value = cfg.windLength * (0.35 + 0.65 * power) * Math.min(1.4, sp / 14 + 0.3);
  }
  return { update, mesh, power: () => power };
}
