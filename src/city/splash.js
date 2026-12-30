// Water drops: a little crown of drops and a ring on the water. One draw call for all splashes, hidden while there are none. For the viewer and the VR game.
//   const drops = makeSplash(THREE, scene, view.material.uniforms); scape.onSplash = drops.at; every picture: drops.update(time)
const POOL = 8, N = 34, LIFE = 1.1;
export function makeSplash(THREE, scene, light) {
  const pos = [], idx = []; for (let k = 0; k < POOL; k++) for (let i = 0; i < N; i++) { const ring = i >= 20, a = (i / (ring ? 14 : 20)) * Math.PI * 2 + (i % 3) * 0.35, r = ring ? 1 : 0.45 + ((i * 7) % 10) * 0.055; pos.push(Math.cos(a) * r, ring ? 0 : 0.6 + ((i * 13) % 11) * 0.075, Math.sin(a) * r); idx.push(k, ring ? 1 : 0); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('k', new THREE.Float32BufferAttribute(idx, 2));
  const at = Array.from({ length: POOL }, () => new THREE.Vector4(0, 0, 0, -9)), big = new Array(POOL).fill(0), U = { at: { value: at }, big: { value: big }, time: { value: 0 }, dayTone: light && light.dayTone ? light.dayTone : { value: new THREE.Vector3(1, 1, 1) } };
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false,
    vertexShader: /* glsl */`attribute vec2 k; uniform vec4 at[${POOL}]; uniform float big[${POOL}]; uniform float time; varying float a;
      void main() { int i = int(k.x + 0.5); float t = time - at[i].w, s = big[i], q = t / (0.55 + 0.55 * s); vec3 p = at[i].xyz;
        if (k.y < 0.5) { p.xz += position.xz * t * (0.9 + 2.2 * s); p.y += position.y * (1.6 + 3.6 * s) * t - 5.6 * t * t; } else { p.xz += position.xz * (0.1 + t * (0.8 + 1.6 * s)); p.y += 0.02; }
        a = clamp(1.0 - q, 0.0, 1.0) * step(0.0, t) * (k.y < 0.5 ? step(at[i].y - 0.03, p.y) : 0.55); vec4 v = viewMatrix * vec4(p, 1.0); gl_Position = a > 0.0 ? projectionMatrix * v : vec4(0.0, 0.0, 9.0, 1.0);
        gl_PointSize = clamp((k.y < 0.5 ? 26.0 + 46.0 * s : 40.0 + 60.0 * s) * projectionMatrix[1][1] / max(0.3, -v.z), 1.0, 60.0); }`,
    fragmentShader: /* glsl */`uniform vec3 dayTone; varying float a; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; if (d > 1.0) discard; gl_FragColor = linearToOutputTexel(vec4(vec3(0.86, 0.96, 1.0) * dayTone, a * (1.0 - d * d * 0.6))); }` }));
  m.frustumCulled = false; m.visible = false; m.name = 'splashes'; scene.add(m); let next = 0, now = 0, last = -9;
  return { mesh: m, at(x, y, z, size = 0.5) { at[next].set(x, y, z, now); big[next] = Math.max(0.05, Math.min(1, size)); next = (next + 1) % POOL; last = now; }, update(t) { now = t; U.time.value = t; m.visible = t - last < LIFE + 0.2; } };
}
