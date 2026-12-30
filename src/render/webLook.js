// v71 (switch webToon; user: "redesign the web look … like Spider-Man, but it will match our texture"): what a web is made of.
// A thin round cord with two strands braided round it, softly shaded white to blue-grey like everything else in the cartoon city (no flat
// strips, no 1-pixel lines). Strips that face your eyes with the roundness and the braid drawn by a small shader: no textures, one draw call each.
import * as THREE from 'three';

const VERT = /* glsl */`
  attribute vec2 thread;                 // x: across the strip -1 … 1, y: metres along it
  varying vec2 vT;
  #include <fog_pars_vertex>
  void main() { vT = thread; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }`;
const FRAG = /* glsl */`
  uniform vec3 lit; uniform vec3 shade; uniform float opacity; uniform float pitch; uniform float comic;
  varying vec2 vT;
  #include <fog_pars_fragment>
  // one round thread, its middle at c, r thick: rgb = how light, a = how much of the pixel it covers
  vec2 thread1(float x, float c, float r, float px) { float d = (x - c) / r, e = max(px / r, 0.02); float z = sqrt(max(0.0, 1.0 - d * d)); return vec2(clamp(0.05 + 0.95 * z - 0.3 * d, 0.0, 1.0), 1.0 - smoothstep(1.0 - e, 1.0 + e, abs(d))); }
  void main() {
    float px = fwidth(vT.x); vec2 o;
    if (comic > 0.0) {                   // v72 webComic: a cord of real spider web: two edge threads that wave in and out, one in the middle, fine threads hanging between them
      float y = vT.y / comic, w = 0.78 + 0.06 * cos(2.7 * y) + 0.03 * cos(6.1 * y), v = 2.0 * y + 0.16 * sin(2.1 * y) + 0.8 * sqrt(abs(vT.x)), fv = fwidth(v), far = max(smoothstep(0.35, 0.8, fv), smoothstep(0.22, 0.5, px));
      vec2 a = thread1(vT.x, w, 0.19, px), b = thread1(vT.x, -w, 0.19, px), m = thread1(vT.x, 0.0, 0.14, px);
      float dv = abs(fract(v) - 0.5) / 0.13, ev = max(fv / 0.13, 0.05); vec2 c = vec2(0.35 + 0.5 * sqrt(max(0.0, 1.0 - dv * dv)), (1.0 - smoothstep(1.0 - ev, 1.0 + ev, dv)) * step(abs(vT.x), w));
      o = c; o = vec2(mix(o.x, m.x, m.y), o.y + m.y * (1.0 - o.y)); o = vec2(mix(o.x, a.x, a.y), o.y + a.y * (1.0 - o.y)); o = vec2(mix(o.x, b.x, b.y), o.y + b.y * (1.0 - o.y));
      vec2 solid = thread1(vT.x, 0.0, 0.8, px); solid.x = mix(solid.x, 1.0, 0.45); o = mix(o, solid, far);   // too far away to see threads: one clean bright line (no flicker)
    } else if (pitch > 0.0) {            // the braided cord
      float f = 6.2832 * vT.y / pitch, far = smoothstep(0.6, 2.2, fwidth(f)), s = 0.7 * sin(f);
      vec2 core = thread1(vT.x, 0.0, clamp(px * 0.9, 0.32, 0.9), px), a = thread1(vT.x, s, 0.19, px), b = thread1(vT.x, -s, 0.19, px);
      a.y = mix(a.y, 0.22, far) ; b.y = mix(b.y, 0.22, far); a.x = mix(a.x, 0.75, far); b.x = mix(b.x, 0.75, far);
      vec2 front = cos(f) > 0.0 ? a : b, back = cos(f) > 0.0 ? b : a; back.x *= 0.8;   // one strand passes in front of the cord, the other behind it
      o = back; o = vec2(mix(o.x, core.x, core.y), o.y + core.y * (1.0 - o.y)); o = vec2(mix(o.x, front.x, front.y), o.y + front.y * (1.0 - o.y));
    } else o = thread1(vT.x, 0.0, 0.92, px);
    if (o.y * opacity < 0.02) discard;
    gl_FragColor = vec4(mix(shade, lit, o.x), o.y * opacity);
    #include <colorspace_fragment>
    #include <fog_fragment>
  }`;

/** How wide a cord is drawn, e metres from your eyes (never thinner than you can see). */
export const cordWide = (cfg, e) => cfg.toonWide * Math.max(1, e * 0.04);
/** How big the star on the wall is: v72 webComic: so many cord widths, so that both always belong together; before: grown with the distance on its own. */
export const netSize = (cfg, e) => cfg.comicNet ? Math.min(cfg.toonNetMax, cfg.comicNet * cordWide(cfg, e)) : Math.min(cfg.toonNetMax, Math.max(cfg.toonNet, e * 0.07));
/** pitch: metres for one turn of the braid; 0 = a single round thread. */
export function webMaterial(cfg, pitch = 0) {
  return new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, transparent: true, forceSinglePass: true, depthWrite: false, side: THREE.DoubleSide, fog: true,
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), lit: { value: new THREE.Color(cfg.toonLight) }, shade: { value: new THREE.Color(cfg.toonShade) }, opacity: { value: 1 }, pitch: { value: pitch }, comic: { value: pitch > 0 ? cfg.comicPitch || 0 : 0 } } });
}

/** A strip for up to `most` points, `parts` separate threads in one mesh. */
export function webStrip(scene, most, material, parts = 1) {
  const g = new THREE.BufferGeometry(), N = most * parts, idx = [], th = new Float32Array(N * 4);
  for (let k = 0; k < N; k++) { th[4 * k] = -1; th[4 * k + 2] = 1; if (k % most < most - 1) { const a = 2 * k; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 6), 3)); g.setAttribute('thread', new THREE.BufferAttribute(th, 2)); g.setIndex(idx);
  const m = new THREE.Mesh(g, material); m.frustumCulled = false; m.visible = false; m.renderOrder = 2; m.userData.most = most; m.userData.pts = new Float32Array(most * 3); scene.add(m); return m;
}

/** Lay the strip through pts[0 … n-1], turned to your eyes. wide(k, eyeDistance) = its whole width there. The braid is measured from the LAST point (the wall), so it does not slide while you swing. */
export function layStrip(mesh, pts, n, eye, wide, part = 0) {
  const most = mesh.userData.most, a = mesh.geometry.attributes.position.array, t = mesh.geometry.attributes.thread.array, o = part * most; let along = 0;
  for (let k = most - 1; k >= 0; k--) {
    const j = Math.min(k, n - 1), i0 = Math.max(0, j - 1), i1 = Math.min(n - 1, j + 1), x = pts[3 * j], y = pts[3 * j + 1], z = pts[3 * j + 2];
    if (k < n - 1) along += Math.hypot(pts[3 * k + 3] - x, pts[3 * k + 4] - y, pts[3 * k + 5] - z);
    const tx = pts[3 * i1] - pts[3 * i0], ty = pts[3 * i1 + 1] - pts[3 * i0 + 1], tz = pts[3 * i1 + 2] - pts[3 * i0 + 2], ex = eye.x - x, ey = eye.y - y, ez = eye.z - z;
    let sx = ty * ez - tz * ey, sy = tz * ex - tx * ez, sz = tx * ey - ty * ex; const f = wide(j, Math.hypot(ex, ey, ez)) / 2 / (Math.hypot(sx, sy, sz) || 1), q = 6 * (o + k), u = 4 * (o + k);
    sx *= f; sy *= f; sz *= f; a[q] = x - sx; a[q + 1] = y - sy; a[q + 2] = z - sz; a[q + 3] = x + sx; a[q + 4] = y + sy; a[q + 5] = z + sz; t[u + 1] = t[u + 3] = along;
  }
  mesh.geometry.attributes.position.needsUpdate = mesh.geometry.attributes.thread.needsUpdate = true;
}

/** How far the star's middle stands off the wall, as a share of its size: the web ends in it. */
export const NET_LIFT = 0.3;
/** The web star on the wall, about 1 m in radius in the XY plane, its middle raised toward +Z: round spokes that taper outward, threads hanging in soft curves between them, a small knot in the middle. */
export function toonNet(seed, spokes = 9, rings = 4, thick = 1) {
  let r = seed; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647, pos = [], th = [], idx = [], lift = (x, y) => NET_LIFT * Math.max(0, 1 - Math.hypot(x, y)) ** 2;
  const line = (p, w0, w1) => {          // p: [x, y] points; one strip, w0 → w1 thick
    const o = pos.length / 3, n = p.length;
    p.forEach(([x, y], k) => { const a = p[Math.max(0, k - 1)], b = p[Math.min(n - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = w0 + (w1 - w0) * k / (n - 1), nx = -(b[1] - a[1]) / l * w, ny = (b[0] - a[0]) / l * w, z = lift(x, y);
      pos.push(x - nx, y - ny, z, x + nx, y + ny, z); th.push(-1, 0, 1, 0); if (k < n - 1) { const q = o + 2 * k; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } });
  };
  const sp = []; for (let k = 0; k < spokes; k++) sp.push([(k + (rnd() - 0.5) * 0.4) / spokes * Math.PI * 2, 0.8 + rnd() * 0.4]);
  for (let q = 1; q <= rings; q++) for (let k = 0; k < spokes; k++) {
    const [a, la] = sp[k], [b0, lb] = sp[(k + 1) % spokes], b = k === spokes - 1 ? b0 + Math.PI * 2 : b0, f = (q - 0.15) / (rings + 0.4), p = [];
    for (let e = 0; e <= 6; e++) { const t = e / 6, m = a + (b - a) * t, d = f * (la + (lb - la) * t) * (1 - 0.24 * 4 * t * (1 - t)); p.push([Math.cos(m) * d, Math.sin(m) * d]); }
    line(p, 0.02 * thick, 0.02 * thick);
  }
  for (const [a, l] of sp) line([0, 0.3, 0.65, 1].map((t) => [Math.cos(a) * l * t, Math.sin(a) * l * t]), 0.04, 0.016 * thick);
  line([[-0.085, 0], [0, 0], [0.085, 0]], 0.085, 0.085);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('thread', new THREE.Float32BufferAttribute(th, 2)); g.setIndex(idx); return g;
}
