// v83: three monkeys in the test city (user: "add 3 NPCs"). They stand and stroll near the start, look at you, and weapons work on them.
// Models: assets/npcs (from the map's own people, made by the map branch; the big map brings its own crowd). What happens to them: weapons/combat.js.
// Every monkey is one drawing; the graphics chip bends it (poses are kept in a texture), so they cost the processor next to nothing.
import * as THREE from 'three';

const DIR = 'assets/npcs/';
const VERT = `
  precision highp sampler2D; uniform sampler2D poses; uniform float row, squash, tall; uniform vec2 bend; in vec4 aCol; in vec4 aBone; in vec4 aWei; out vec2 vT; out vec3 vN; out vec3 vP; out vec4 vC; out float vH; out float vD;
  void main() {
    vec4 a = vec4(0.0), b = a, c = a; int r = int(floor(row)); float f = row - floor(row);
    for (int i = 0; i < 4; i++) { float w = aWei[i]; if (w < 0.004) break; int k = int(aBone[i] + 0.5) * 3; a += w * mix(texelFetch(poses, ivec2(k, r), 0), texelFetch(poses, ivec2(k, r + 1), 0), f); b += w * mix(texelFetch(poses, ivec2(k + 1, r), 0), texelFetch(poses, ivec2(k + 1, r + 1), 0), f); c += w * mix(texelFetch(poses, ivec2(k + 2, r), 0), texelFetch(poses, ivec2(k + 2, r + 1), 0), f); }
    vec4 P = vec4(position * 2.0, 1.0); vec3 L = vec3(dot(a, P), dot(b, P), dot(c, P)), D = vec3(dot(a.xyz, normal), dot(b.xyz, normal), dot(c.xyz, normal)); float h = clamp(L.y / tall, 0.0, 1.0); vH = L.y;
    L.xz += bend * h * h * tall; L.y -= dot(bend, bend) * h * h * 0.35 * tall; L.y *= 1.0 - 0.68 * squash; L.xz *= 1.0 + 0.55 * squash;
    vec4 W = modelMatrix * vec4(L, 1.0), V = viewMatrix * W; vP = W.xyz; vD = -V.z; vN = mat3(modelMatrix) * D; vT = uv; vC = aCol * aCol; gl_Position = projectionMatrix * V;
  }`;
const FRAG = `
  uniform sampler2D map; uniform float soot, hit, near, far; uniform vec3 mist; in vec2 vT; in vec3 vN; in vec3 vP; in vec4 vC; in float vH; in float vD; layout(location = 0) out vec4 o;
  void main() {
    vec3 n = normalize(vN), v = normalize(cameraPosition - vP); float s = max(dot(n, normalize(vec3(-3.0, 5.0, 4.0))), 0.0), rim = pow(1.0 - max(dot(n, v), 0.0), 3.0);
    vec3 c = texture(map, vT).rgb * vC.rgb * (vec3(0.62, 0.66, 0.72) + vec3(0.75, 0.68, 0.56) * s) * mix(0.75, 1.05, smoothstep(0.0, 0.45, vH)) + rim * vec3(0.22, 0.2, 0.16); if (vC.a > 0.5) c = vec3(2.2, 2.2, 2.0);
    c = mix(c, vec3(0.045, 0.04, 0.045) * (0.6 + s + rim * 2.0), soot * 0.88 * step(vC.a, 0.5)); c *= 1.0 + hit * 0.55; o = linearToOutputTexel(vec4(mix(c, mist, smoothstep(near, far, vD)), 1.0));
  }`;

/** combat = the weapons' world (weapons/combat.js), C = CONFIG.featureValues.testFolk. Gives { update(dt, eye), ready }. */
export function createFolk(scene, combat, C, random = Math.random) {
  const all = [], q = new THREE.Quaternion(), foot = new THREE.Vector3();
  const spot = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), dark = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, vertexShader: 'varying vec2 v; void main() { v = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 v; void main() { gl_FragColor = vec4(0.1, 0.06, 0.05, 0.42 * smoothstep(1.0, 0.1, length(v))); }' });

  async function load() {
    const get = async (f) => { const r = await fetch(DIR + f); if (!r.ok) throw new Error(f + ' ' + r.status); return r; };
    const [list, bin] = await Promise.all([get('folk.json').then((r) => r.json()), get('folk.bin').then((r) => r.arrayBuffer())]), part = ([at, n]) => bin.slice(at, at + n);
    for (const [i, w] of list.entries()) {
      const raw = await new Response(new Blob([part(w.pose)]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer();
      const poses = new THREE.DataTexture(new Uint16Array(raw), w.cols, w.rows, THREE.RGBAFormat, THREE.HalfFloatType); poses.needsUpdate = true;
      const map = new THREE.Texture(await createImageBitmap(new Blob([part(w.tex)], { type: 'image/webp' }))); map.flipY = false; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; map.needsUpdate = true;
      const g = new THREE.BufferGeometry(), set = (k, a, s, norm) => g.setAttribute(k, new THREE.BufferAttribute(a, s, norm)), l = w.lod;
      set('position', new Int16Array(part(l.pos)), 3, true); set('normal', new Int8Array(part(l.nor)), 3, true); set('uv', new Uint16Array(part(l.uv)), 2, true); set('aCol', new Uint8Array(part(l.col)), 4, true); set('aBone', new Uint8Array(part(l.bone)), 4); set('aWei', new Uint8Array(part(l.wei)), 4, true); g.setIndex(new THREE.BufferAttribute(new Uint16Array(part(l.idx)), 1));
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, w.height / 2, 0), w.height);
      const f = scene.fog, m = new THREE.Mesh(g, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader: FRAG, uniforms: { map: { value: map }, poses: { value: poses }, row: { value: 0 }, bend: { value: new THREE.Vector2() }, squash: { value: 0 }, soot: { value: 0 }, hit: { value: 0 }, tall: { value: w.height }, near: { value: f ? f.near : 1e6 }, far: { value: f ? f.far : 2e6 }, mist: { value: f ? f.color : new THREE.Color() } } }));
      const blob = new THREE.Mesh(spot, dark), [x, z] = C.places[i]; m.name = blob.name = 'folk'; scene.add(m, blob);
      const n = combat.addNpc({ name: w.name, x, z, h: w.height * C.size, speed: w.speed, yaw: 0 }); all.push({ w, n, m, blob, clip: null, t: random() * 5, think: random() * 3, flash: 0, hp: n.hp, hello: 0 });
    }
  }
  const ready = load().catch((e) => console.warn('the monkeys did not load', e));

  /** eye = your eyes in the world. After combat.step. */
  function update(dt, eye) {
    for (const a of all) {
      const { w, n, m, blob } = a, u = m.material.uniforms, dx = eye.x - n.p.x, dz = eye.z - n.p.z, d = Math.hypot(dx, dz, eye.y - n.p.y);
      a.think -= dt; a.hello = Math.max(0, a.hello - dt);
      if (a.think < 0 && n.state === 'stand') {   // somewhere new, never far from its place; near you it looks at you and sometimes waves
        const r = n.scared > 0 ? C.stroll * 2 : C.stroll, t = random() * 6.28; n.goal = { x: n.home.x + Math.cos(t) * r * random(), z: n.home.z + Math.sin(t) * r * random(), face: d < C.look ? Math.atan2(dx, dz) : random() * 6.28 };
        if (d < C.look && !(n.scared > 0) && random() < 0.5) { n.goal = { x: n.p.x, z: n.p.z, face: Math.atan2(dx, dz) }; a.hello = w.clips.wave.sec; }
        a.think = n.scared > 0 ? 1 + random() : 4 + random() * 5;
      }
      if (n.moving > 0) a.hello = 0;
      const fly = n.state === 'air', name = fly || a.hello > 0 ? 'wave' : n.moving > 0 && n.state === 'stand' ? 'walk' : 'idle', c = w.clips[name]; if (name !== a.clip) { a.clip = name; a.t = 0; }
      a.t += dt * (fly ? 3 : name === 'walk' ? n.moving / (c.stride * C.size / c.sec) : n.freeze > 0 || n.state === 'down' ? 0 : 1);
      u.row.value = c.start + Math.min((a.t % c.sec) / c.sec, 0.999) * (c.n - 0.01);
      if (n.hp < a.hp) a.flash = 1; a.hp = n.hp; a.flash = Math.max(0, a.flash - dt * 9);
      m.visible = blob.visible = n.state !== 'gone'; if (!m.visible) continue;
      m.quaternion.copy(q.set(n.q.x, n.q.y, n.q.z, n.q.w)); foot.set(0, -n.h / 2, 0).applyQuaternion(q); m.position.set(n.p.x + foot.x, n.p.y + foot.y, n.p.z + foot.z); m.scale.setScalar(C.size);
      const co = Math.cos(n.yaw), si = Math.sin(n.yaw); u.bend.value.set(co * n.bend.x - si * n.bend.z, si * n.bend.x + co * n.bend.z); u.squash.value = Math.max(n.squash, n.duck ? Math.min(0.5, n.duck) : 0); u.soot.value = Math.min(1, n.soot * 1.4); u.hit.value = a.flash;
      const k = Math.max(0.35, 1 - (n.p.y - n.h / 2) * 0.25), long = 1 - Math.abs(foot.y) / (n.h / 2), s = (0.75 + long * 0.5) * k; blob.position.set(n.p.x, 0.006, n.p.z); blob.scale.set(s, 1, s);
    }
  }
  return { update, ready, all };
}
