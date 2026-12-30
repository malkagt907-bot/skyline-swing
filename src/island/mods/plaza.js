// FOUNTAIN PLAZA: x 232..298, |z| <= 30, centre (265, 0). Paving in rings, three-bowl fountain, curved lawns, four corner shops.
// Angles are in degrees as in kit.disc: 0 = east, 90 = north (-z). Everything round steps in 5 degrees, so all edges meet exactly.
import { Builder } from '../kit.js';
import { awning, flower, frame, frameSolid, plant, planter, pot, tuft, PETALS } from './arrival.js';
const CX = 265, CZ = 0, X0 = 232, X1 = 298, H = 30, RAD = Math.PI / 180;
const STONE = 0xd8cbb0, LIGHT = 0xe6dcc6, WARM = 0xdab98c, ROSE = 0xcf9c80, GREY = 0xb3aa9b, TEAL = 0x8fb5ab, GRASS = 0x7cb551, IRON = 0x47545c;
const P = (r, a) => [CX + Math.cos(a * RAD) * r, CZ - Math.sin(a * RAD) * r];
const face = (a) => Math.atan2(-Math.cos(a * RAD), Math.sin(a * RAD));      // rotY that looks at the fountain
const LAWNS = [[15, 40], [50, 80], [100, 130], [140, 165], [195, 220], [230, 260], [280, 310], [320, 345]], R0 = 24, R1 = 29.5;

function paving(w) {
  const b = w.base(CX, CZ);
  const cell = (r0, r1, a, o, s0 = r0, s1 = r1, y = 0) => {      // piece between radii, 5 degrees wide; s0, s1 = radii at the far side
    const m = b.mOf(o), v = (r, g) => { const [x, z] = P(r, g); return b.vert([x, y, z], [0, 1, 0], x / m, -z / m, o); }, i = v(r0, a); v(r1, a); v(s1, a + 5); v(s0, a + 5); b.tri(i, i + 1, i + 2).tri(i, i + 2, i + 3);
  };
  for (let a = 0; a < 360; a += 5) {
    const k = a / 5, curve = (g, n, lo, hi) => lo + (hi - lo) * Math.abs(Math.sin((g * n * RAD) / 2));
    cell(7.4, 9, a, { t: 'cobble', c: LIGHT }); cell(9, 9.7, a, { t: 'stone', m: 1.4, c: k % 2 ? TEAL : 0xe9dfc9 });
    const p = curve(a, 12, 10.6, 14.4), q = curve(a + 5, 12, 10.6, 14.4); cell(9.7, p, a, { t: 'cobble', c: WARM }, 9.7, q); cell(p, 15, a, { t: 'cobble', c: LIGHT }, q, 15);      // petals
    cell(15, 15.7, a, { t: 'stone', m: 1.4, c: ROSE }); cell(15.7, 19.6, a, { t: 'cobble', c: Math.floor(a / 15) % 2 ? 0xd9c6a6 : 0xe4d5b8 }); cell(19.6, 20.3, a, { t: 'stone', m: 1.4, c: k % 2 ? 0xe9dfc9 : GREY });
    cell(20.3, R0, a, { t: 'sidewalk', c: 0xdccdb0 }); if (!LAWNS.some(([l, h]) => a >= l && a < h)) cell(R0, R1, a, { t: 'cobble', c: WARM });
    else cell(R0 + 0.2, R1 - 0.2, a, { t: 'grass', c: GRASS }, undefined, undefined, 0.16);
  }
  for (let q = 0; q < 4; q++) { const pts = []; for (let a = 0; a <= 90; a += 5) pts.push(P(R1, q * 90 + a)); const E = [q === 1 || q === 2 ? X0 : X1, 0], N = [CX, q < 2 ? -H : H], C = [E[0], N[1]]; pts.push(...(q % 2 ? [E, C, N] : [N, C, E])); b.poly(pts, 0, { t: 'sidewalk', c: 0xcdbfa5 }); }
}

function lawns(w) {
  const b = w.base(CX, CZ), n = w.near(CX, CZ), r = w.L.rng(812), rim = (R, l, h) => b.lathe(CX, 0, CZ, [[R + 0.18, 0], [R + 0.18, 0.3], [R + 0.1, 0.37], [R - 0.1, 0.37], [R - 0.18, 0.3], [R - 0.18, 0.1]], { arc: [l * RAD, h * RAD], seg: (h - l) / 5, t: 'concrete', c: LIGHT, flat: true });
  LAWNS.forEach(([l, h], i) => {
    rim(R0 + 0.18, l, h); rim(R1 - 0.18, l, h); const at = (R, a, f) => { const [x, z] = P(R, a); f(x, z, a); };
    for (const a of [l, h]) at((R0 + R1) / 2, a, (x, z) => { b.push().move(x, 0, z).rotY(a * RAD).box(0, 0, 0, R1 - R0, 0.4, 0.42, { t: 'concrete', c: LIGHT, bevel: 0.06, no: 'b' }).pop(); });
    for (let a = l; a <= h; a += 2.5) { for (const R of [R0 + 0.3, R1 - 0.3]) at(R, a, (x, z) => w.solid(x - 0.5, 0, z - 0.5, x + 0.5, 0.37, z + 0.5)); if (a % 5 === 0 && a > l && a < h) at((R0 + R1) / 2, a, (x, z) => w.solid(x - 1.7, 0, z - 1.7, x + 1.7, 0.16, z + 1.7)); }
    const m = (l + h) / 2, wide = h - l > 26;
    at(26.9, l + 5, (x, z) => w.put('palm', x, 0.16, z, i, 0.95)); at(26.8, h - 5, (x, z) => w.put(wide ? 'tree_b' : 'palm', x, 0.16, z, i * 1.7, wide ? 0.72 : 0.85));
    if (wide) at(27.4, m + 1, (x, z) => w.put('tree_blossom', x, 0.16, z, i, 0.7));
    for (let k = 0; k < 3; k++) at(28.6, l + 4 + ((h - l - 8) * (k + 0.5)) / 3, (x, z) => w.put(k % 2 ? 'bush_flower' : 'bush', x, 0.14, z, k + i, 0.75 + r() * 0.2));
    // flower bed following the inner rim, clipped into colour bands
    for (let a = l + 2; a < h - 2; a += 2) { const k = Math.floor((a - l) / 5), c = PETALS[(k + i) % 6]; at(24.85 + r() * 0.2, a, (x, z) => { plant(n, r, x, 0.15, z, { n: 4, len: 0.3, wid: 0.15, rise: 0.17 }); for (let j = 0; j < 2; j++) flower(n, x + (r() - 0.5) * 0.4, 0.4 + r() * 0.12, z + (r() - 0.5) * 0.4, 0.1, c, r() * 6.28, 0.45); }); }
    for (let k = 0; k < (h - l) * 1.4; k++) at(25.5 + r() * 3.4, l + 1.5 + r() * (h - l - 3), (x, z) => tuft(n, r, x, 0.15, z, 0.16 + r() * 0.14, 5));
    at(22.7, m, (x, z, a) => w.put('bench', x, 0, z, face(a)));
    for (const a of [l + 1.5, h - 1.5]) if ((a > l + 2) !== (i % 2 === 0)) at(23.3, a, (x, z) => w.put('lamp_park', x, 0, z, face(a)));
  });
}

function fountain(w) {
  const b = w.base(CX, CZ), o = { t: 'concrete', c: STONE, flat: true }, L = (p, e) => b.lathe(CX, 0, CZ, p, { ...o, ...e });
  L([[7.7, 0], [7.7, 0.16], [7.05, 0.16], [6.95, 0.24], [6.85, 0.7], [7.1, 0.78], [7.1, 0.95], [7.0, 1.02], [6.45, 1.02], [6.4, 0.95], [6.4, 0.3]], { seg: 40 }); b.disc(CX, 0.32, CZ, 6.45, { seg: 40, t: 'cobble', c: 0x3fa9b4 });
  L([[2.1, 0.3], [2.0, 0.62], [1.35, 0.85], [1.05, 1.4], [1.1, 1.75], [1.5, 1.95], [2.6, 2.15], [3.35, 2.55], [3.6, 2.85], [3.65, 3.05], [3.4, 3.08], [3.3, 2.8]], { seg: 24, flat: false }); b.disc(CX, 2.82, CZ, 3.35, { seg: 24, c: 0x46b0ba });
  L([[0.95, 2.8], [0.85, 3.05], [0.6, 3.25], [0.55, 3.8], [0.8, 4.1], [1.5, 4.3], [2.0, 4.65], [2.15, 4.95], [1.98, 4.98], [1.9, 4.75]], { seg: 20, flat: false }); b.disc(CX, 4.76, CZ, 1.95, { seg: 20, c: 0x46b0ba });
  L([[0.55, 4.75], [0.36, 4.98], [0.32, 5.5], [0.5, 5.75], [0.95, 5.95], [1.12, 6.25], [1.0, 6.28], [0.95, 6.1]], { seg: 14, flat: false }); b.disc(CX, 6.11, CZ, 1, { seg: 14, c: 0x46b0ba }); b.cyl(CX, 6.1, CZ, 0.2, 0.1, 0.4, { seg: 8, t: 'concrete', c: STONE });
  const n = w.near(CX, CZ);      // carved blocks round the basin, beads under the bowls
  for (let a = 0; a < 360; a += 15) { const [x, z] = P(6.95, a); n.push().move(x, 0.16, z).rotY(a * RAD + Math.PI / 2).box(0, 0, 0, 0.5, 0.72, 0.36, { t: 'concrete', c: 0xe6dac0, bevel: 0.06, no: 'bn' }).pop(); }
  for (let a = 0; a < 360; a += 30) for (const [R, y, s] of [[3.5, 2.62, 0.17], [2.02, 4.62, 0.12]]) { const [x, z] = P(R, a); n.blob(x, y, z, s, s * 1.2, s, { seg: 7, rings: 4, t: 'concrete', c: 0xe6dac0 }); }
  for (let a = 0; a < 360; a += 9) { const [x, z] = P(6.75, a); w.solid(x - 0.42, 0, z - 0.42, x + 0.42, 1.02, z + 0.42); } for (let a = 0; a < 360; a += 15) { const [x, z] = P(7.35, a); w.solid(x - 0.5, 0, z - 0.5, x + 0.5, 0.16, z + 0.5); }
  for (const [R, y0, y1] of [[6.2, 0, 0.3], [1.4, 0.3, 2], [3.5, 2.4, 2.82], [0.75, 2.8, 4.2], [2.05, 4.5, 4.78], [0.45, 4.75, 5.8], [1.05, 5.9, 6.2]]) for (const [p, q] of [[0.92, 0.38], [0.7, 0.7], [0.38, 0.92]]) w.solid(CX - R * p, y0, CZ - R * q, CX + R * p, y1, CZ + R * q);
  for (const [R, y0, y1] of [[3.5, 2.8, 3.06], [2.05, 4.75, 4.97]]) for (let a = 0; a < 360; a += 30) { const [x, z] = P(R, a), q = R * 0.2; w.solid(x - q, y0, z - q, x + q, y1, z + q); }
  // moving water: one mesh. colour red = kind (0 pool, 1 falling sheet, 2 jet), ao = strength
  w.custom((THREE, group, view) => {
    const g = new Builder(), K = (k, e = {}) => ({ c: k << 16, ...e });
    for (const [R, y, s] of [[6.42, 0.74, 40], [3.36, 2.93, 24], [1.95, 4.86, 20], [1.0, 6.2, 14]]) g.disc(0, y, 0, R, { seg: s, m: 1, ...K(0) });
    const sheet = (r0, y0, r1, y1, s) => { const p = []; for (let i = 5; i >= 0; i--) { const t = i / 5; p.push([r0 + (r1 - r0) * t, y0 + (y1 - y0) * t * t]); } g.lathe(0, 0, 0, p, { seg: s, m: 1, ...K(1) }); };
    sheet(3.62, 3.08, 4.25, 0.72, 28); sheet(2.12, 4.99, 2.6, 2.9, 22); sheet(1.08, 6.3, 1.4, 4.84, 16);
    const jet = (p, r) => g.tube(p, r, { seg: 5, m: 1, ...K(2) });
    for (let k = 0; k < 12; k++) { const a = (k + 0.5) * 30 * RAD, p = []; for (let i = 0; i <= 9; i++) { const t = i / 9, R = 6.3 - 2.3 * t; p.push([Math.cos(a) * R, 0.95 + 7.6 * t * (1 - t) * 0.95 - 0.2 * t, -Math.sin(a) * R]); } jet(p, (t) => 0.05 + 0.07 * t); }
    jet([[0, 6.4, 0], [0, 7.2, 0], [0, 7.9, 0], [0, 8.35, 0]], (t) => 0.1 + 0.1 * t - 0.12 * t * t * t);
    for (let k = 0; k < 7; k++) { const a = k * 51.4 * RAD, p = []; for (let i = 0; i <= 7; i++) { const t = i / 7; p.push([Math.cos(a) * 0.82 * t, 6.45 + 5.6 * t * (1 - t) * 1.25 - 0.2 * t, -Math.sin(a) * 0.82 * t]); } jet(p, (t) => 0.035 + 0.04 * t); }
    const G = new THREE.BufferGeometry(), kind = []; for (let i = 0; i < g.col.length; i += 4) kind.push(g.col[i]);
    G.setAttribute('position', new THREE.BufferAttribute(new Float32Array(g.pos), 3)); G.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(g.nor), 3)); G.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.uvs), 2)); G.setAttribute('kind', new THREE.BufferAttribute(new Float32Array(kind), 1)); G.setIndex(g.idx);
    const m = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { time: { value: 0 }, fogColor: { value: view.fog.color } },
      vertexShader: 'in float kind; uniform float time; out vec3 vP, vL, vN; out vec2 vT; flat out float vK; void main(){ vec3 p = position; if (kind > 1.5) p += normal * 0.025 * sin(time * 11.0 - uv.x * 9.0); vec4 w = modelMatrix * vec4(p, 1.0); vP = w.xyz; vL = position; vN = normal; vT = uv; vK = kind; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `in vec3 vP, vL, vN; in vec2 vT; flat in float vK; uniform float time; uniform vec3 fogColor; layout(location = 0) out vec4 outColor;
        float h(vec2 p){ return fract(sin(dot(p, vec2(12.99, 78.23))) * 43758.5); }
        float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.0), f.x), f.y); }
        void main(){
          vec3 deep = vec3(0.035, 0.36, 0.44), lite = vec3(0.17, 0.66, 0.70), foam = vec3(0.86, 0.96, 0.97), c; float a;
          if (vK < 0.5) { float r = length(vL.xz), n = ns(vL.xz * 2.1 + vec2(time * 0.35, -time * 0.28)) * 0.6 + ns(vL.xz * 4.7 - time * 0.5) * 0.4;
            float ring = sin(r * 7.0 - time * 4.0) * 0.5 + 0.5, low = step(vL.y, 1.0), land = low * smoothstep(0.75, 0.0, abs(r - 4.2)), rim = low * smoothstep(6.0, 6.5, r);
            float f = smoothstep(0.62, 0.8, n + land * 0.42 + rim * 0.16 + (1.0 - low) * 0.12); c = mix(mix(deep, lite, 0.35 + 0.6 * n + ring * 0.12), foam, f * 0.9); a = mix(0.86, 0.97, f); }
          else if (vK < 1.5) { float n = ns(vec2(atan(vL.z, vL.x) * 11.0, vL.y * 0.9 + time * 3.2)), s = ns(vec2(atan(vL.z, vL.x) * 26.0, vL.y * 1.6 + time * 4.6)), k = n * 0.6 + s * 0.4;
            c = mix(lite, foam, smoothstep(0.35, 0.62, k)); a = smoothstep(0.3, 0.6, k) * 0.82 + 0.06; }
          else { float n = ns(vec2(vT.x * 5.0 - time * 9.0, vT.y * 4.0)); c = mix(lite * 1.15, foam, 0.45 + 0.5 * n); a = 0.62 + 0.3 * n; }
          c *= 0.88 + 0.16 * vN.y; c = mix(c, fogColor, smoothstep(250.0, 1900.0, distance(vP, cameraPosition)) * 0.8);
          outColor = linearToOutputTexel(vec4(c, a)); }` });
    const mesh = new THREE.Mesh(G, m); mesh.position.set(CX, 0, CZ); mesh.name = 'fountain water'; group.add(mesh); view.onFrame((t) => { m.uniforms.time.value = t % 600; });
  });
}

/** Low corner shop. in = side of the plaza ('s' or 'n'), other long side = the avenue. */
function shop(w, x0, x1, z0, z1, paint, stripe, sign, seed) {
  const b = w.base((x0 + x1) / 2, (z0 + z1) / 2), n = w.near((x0 + x1) / 2, (z0 + z1) / 2), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, W = x1 - x0, D = z1 - z0, h = 4.2;
  for (const [x, z, ry, len, main] of [[cx, z1, 0, W, 1], [x1, cz, Math.PI / 2, D, 0], [cx, z0, Math.PI, W, 1], [x0, cz, -Math.PI / 2, D, 0]]) {
    const k = Math.max(2, Math.round(len / 3)), bw = len / k; b.push().move(x, 0, z).rotY(ry);
    for (let i = 0; i < k; i++) { const p = -len / 2 + i * bw; b.quad([p, 0, 0], [p + bw, 0, 0], [p + bw, h, 0], [p, h, 0], { t: main && i === (k >> 1) ? 'shop_door' : (seed + i) % 2 ? 'shop_a' : 'shop_b', c: paint, uv: [0, 0, 1, 1], ao0: 0.8 }); }
    b.quad([-len / 2, h, 0], [len / 2, h, 0], [len / 2, 4.9, 0], [-len / 2, 4.9, 0], { t: 'plaster', c: paint }); b.pop();
    n.push().move(x, 0, z).rotY(ry);
    for (const s of [-1, 1]) n.box(s * (len / 2 - 0.2), 0, 0.04, 0.46, 4.3, 0.12, { t: 'concrete', c: STONE, no: 'nb', ao0: 0.75 });
    if (main) { awning(n, 0, 3.2, 0.05, 0, len - 1.2, 1.5, 0.6, stripe, 2); n.box(0, 3.5, 0.12, 5, 1.22, 0.14, { c: 0x6a4a2c, bevel: 0.04, no: 'n' }); n.quad([-2.35, 3.53, 0.2], [2.35, 3.53, 0.2], [2.35, 4.68, 0.2], [-2.35, 4.68, 0.2], { t: 'soon', uv: [0, sign * 0.25, 1, sign * 0.25 + 0.25] }); w.solid(x - (len - 1.2) / 2, 2.6, z, x + (len - 1.2) / 2, 2.85, z + (ry ? -1.45 : 1.45)); }
    else awning(n, 0, 3.2, 0.05, 0, len - 1.4, 1.1, 0.5, stripe, 2);
    n.pop();
  }
  b.quad([x0, 4.9, z1], [x1, 4.9, z1], [x1, 4.9, z0], [x0, 4.9, z0], { t: 'rooftar', c: 0xc9b9a0 }); frame(b, x0, z0, x1, z1, 0.22, 0.2, 4.8, 5.25, { t: 'concrete', c: LIGHT });
  w.solid(x0, 0, z0, x1, 4.9, z1); frameSolid(w, x0, z0, x1, z1, 0.22, 0.2, 4.8, 5.25);
  const r = w.L.rng(seed * 7 + 5); pot(w, r, x0 + 0.9, 4.9, z0 + 0.9, 0.9, 0x4f9a98); pot(w, r, x1 - 0.9, 4.9, z1 - 0.9, 0.9, 0xc9683f, 2); for (let i = 0; i < 5; i++) w.near(cx, cz).blob(x0 + 1.4 + r() * (W - 2.8), 5.0, cz + (r() - 0.5) * (D - 2), 0.7, 0.45, 0.6, { seg: 8, rings: 4, half: true, t: 'leaf', c: 0x6fae4e, lump: 0.2, seed: i, sway: 0.1 });
}

function flags(w) {
  const n = w.near(CX, CZ), C = [0xd95c41, 0xe6a94a, 0x3f9c8f, 0xf1e6cf, 0x5b93bf], top = 5.6;
  for (const [a, b] of [[167.5, 192.5], [77.5, 102.5], [257.5, 282.5]]) {
    const A = P(23.6, a), B = P(23.6, b), p = [];
    for (const [x, z] of [A, B]) { n.cyl(x, 0, z, 0.09, 0.07, top + 0.5, { seg: 7, c: IRON }); n.cyl(x, 0, z, 0.26, 0.16, 0.3, { seg: 8, t: 'concrete', c: STONE }); n.blob(x, top + 0.58, z, 0.14, 0.14, 0.14, { seg: 8, rings: 5, c: 0xe0b04c }); w.solid(x - 0.1, 0, z - 0.1, x + 0.1, top + 0.6, z + 0.1); }
    for (let i = 0; i <= 14; i++) { const t = i / 14; p.push([A[0] + (B[0] - A[0]) * t, top + 0.3 - 3.2 * t * (1 - t), A[1] + (B[1] - A[1]) * t]); }
    n.tube(p, 0.02, { seg: 4, c: 0x6b5a45, shadow: false });
    for (let i = 0; i < 14; i++) { const q = p[i], s = p[i + 1], m = [(q[0] + s[0]) / 2, (q[1] + s[1]) / 2 - 0.5, (q[2] + s[2]) / 2], l = (k) => [q[0] + (s[0] - q[0]) * k, q[1] + (s[1] - q[1]) * k, q[2] + (s[2] - q[2]) * k], N = [(q[2] - s[2]), 0.3, (s[0] - q[0])], g = Math.hypot(...N), o = { c: C[i % 5], sway: 0.35, shadow: false }, e = N.map((v) => v / g), u = n.vert(l(0.12), e, 0, 0, o), v = n.vert(l(0.88), e, 0.2, 0, o), z = n.vert(m, e, 0, 0.2, o); n.tri(u, v, z).tri(u, z, v); }
  }
}

function dressing(w) {
  const r = w.L.rng(91);
  // café terrace in front of the south-west shop
  for (const [x, z, c] of [[242.6, 21.6, 0xe6a94a], [246.4, 25.2, 0xd95c41], [243.2, 27.6, 0x3f9c8f]]) { w.put('cafe_table', x, 0, z, r() * 3); w.put('parasol', x, 0, z, 0, 1, { tint: c }); }
  w.put('fruit_stand', 244.2, 0, -27.2, 0.2); w.put('news_stand', 248.6, 0, -28, 0);
  for (const a of [47.5, 132.5, 227.5, 312.5]) { const p = P(23.2, a); w.put('trash', p[0], 0, p[1], 0); }
  for (const [x, z, k] of [[285.2, 21.2, 1], [285.2, -21.2, 4], [241, 23.2, 2], [241, -23.2, 3], [285.2, 29, 0], [285.2, -29, 0]]) pot(w, r, x, 0, z, 1.5, [0xc9683f, 0x4f9a98][k % 2], k);
  planter(w, 280.5, 0, 29, 4, 1.1, 0.6, 21, 'mix'); planter(w, 280.5, 0, -29, 4, 1.1, 0.6, 22, 'mix'); planter(w, 251.5, 0, 29.1, 3.4, 1.1, 0.6, 23, 'flowers'); planter(w, 253, 0, -29.1, 3.4, 1.1, 0.6, 24, 'flowers');
  planter(w, 296.8, 0, 12.5, 4, 1.2, 0.6, 25, 'mix', Math.PI / 2); planter(w, 296.8, 0, -12.5, 4, 1.2, 0.6, 26, 'mix', Math.PI / 2);
}

export function build(w) {
  paving(w); lawns(w); fountain(w); flags(w);
  shop(w, 286, 298, 22, 30, 0xe6a94a, 0x3f9c8f, 0, 1); shop(w, 286, 298, -30, -22, 0xd98a7c, 0xe6a94a, 1, 2); shop(w, 232, 240, 24, 30, 0x5fb3a1, 0xd95c41, 2, 3); shop(w, 232, 240, -30, -24, 0xe9dcc0, 0x4f86b5, 3, 4);
  dressing(w);
}
