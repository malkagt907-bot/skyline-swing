// Street furniture, street trees, bus stops, the plaza with its fountain, and everything on the roofs.
import * as L from './layout.js';
import { railFoot, railOver } from './railPlan.js';
import { steps } from './roads.js';
import { dressAll } from '../island/mods/props/dress.js';
const { CURB, WALK } = L, H = Math.PI / 2;

export function build(w) { for (const b of L.PLAZAS) plaza(w, b); for (const b of L.GARDENS) garden(w, b); }
/** Main traffic lights stand at every crossing of two avenues. */
export const LIGHTS = L.AVE_X.flatMap((x) => L.AVE_Z.map((z) => ({ x, z }))).filter((q) => [[-1, -1], [1, -1], [-1, 1], [1, 1]].every(([a, b]) => L.blockAt(q.x + a * 14, q.z + b * 14) || L.inPark(q.x + a * 14, q.z + b * 14)));

export function dress(w) {
  // ---- roofs and alleys: the island's dresser, told that a sidewalk is a street
  const o = Object.create(w); o.L = { ...L, zoneAt: (x, z) => { const q = L.zoneAt(x, z); return q === 'walk' ? 'street' : q; } }; const P = L.SPAWN, start = w.roofs.find((q) => Math.abs(q.y - P.y) < 0.6 && P.x > q.x0 && P.x < q.x1 && P.z > q.z0 && P.z < q.z1); o.roofs = w.roofs.filter((q) => q !== start); dressAll(o);
  if (start) { const m = 1.6, W = start.x1 - start.x0, D = start.z1 - start.z0; for (const [n, x, z, ry] of [['bench', start.x0 + W * 0.3, start.z1 - m, Math.PI], ['bench', start.x0 + W * 0.7, start.z1 - m, Math.PI], ['pot_plant', start.x0 + m, start.z1 - m, 0], ['pot_plant', start.x1 - m, start.z1 - m, 1]]) w.put(n, x, start.y, z, ry); }      // the start roof stays open
  const r = L.rng(515), taken = [], free = (x, z, d) => !railFoot(x, z, 0.7) && taken.every((q) => Math.abs(q[0] - x) > d || Math.abs(q[1] - z) > d), put = (n, x, z, ry, d = 1.2, s = 1, op) => { if (!free(x, z, d) || hits(w, x, z, 0.6, 0.6)) return false; taken.push([x, z]); if (taken.length > 260) taken.splice(0, 60); w.put(n, x, CURB, z, ry, s, op); return true; };
  // ---- along every block: trees, lamps, benches, bins, hydrants close to the kerb; the house side stays free to walk
  const small = ['trash', 'hydrant', 'mailbox', 'pot_plant', 'bench', 'planter', 'bench', 'trash', 'news_stand'].filter((n) => w.prefabs.has(n)), green = ['tree_a', 'tree_b', 'tree_small', 'tree_blossom'];
  const side = (b, s) => {
    const X = s === 'n' || s === 's', len = X ? b.x1 - b.x0 : b.z1 - b.z0, n = Math.floor((len - 20) / 8), P = (u, v) => (s === 's' ? [b.x0 + u, b.z1 - v] : s === 'n' ? [b.x1 - u, b.z0 + v] : s === 'e' ? [b.x1 - v, b.z1 - u] : [b.x0 + v, b.z0 + u]), ry = { s: 0, e: H, n: Math.PI, w: -H }[s], kind = green[(b.id + s.charCodeAt(0)) % 4], tall = !b.park && (b.kind === 'downtown' || b.kind === 'high');
    for (let i = 0; i <= n; i++) { const u = 10 + ((len - 20) * i) / n, [x, z] = P(u, 0.95); const k = (i + b.id) % 3; if (k === 0) { if (!railOver(x, z, 2.2)) put(b.w && b.w[s] < 4 ? 'tree_small' : kind, x, z, r() * 6, 1.4, b.w && b.w[s] < 4 ? 0.8 : tall ? 1.05 : 0.85); } else if (k === 1) put('lamp', x, z, ry); else if (r() < 0.55) put(small[Math.floor(r() * small.length)], x, z, ry); }
  };
  for (const b of L.BLOCKS) { taken.length = 0; for (const s of 'nsew') side(b, s); }
  { const b = { ...L.PARK, id: 1, kind: 'low', park: true }; taken.length = 0; for (const s of 'nsew') side(b, s); }
  yards(w, r);
  // ---- traffic lights, bus stops
  for (const { x, z } of LIGHTS) for (const [a, b, ry] of [[1, 1, 0], [-1, 1, -H], [-1, -1, Math.PI], [1, -1, H]]) { const px = x + a * 14.4, pz = z + b * 14.4; if (!railFoot(px, pz, 0.3)) w.put('traffic_light', px, CURB, pz, ry); }
  L.BLOCKS.forEach((b, i) => { if (i % 4 || b.kind === 'site') return; const px = b.x + 18, pz = b.z1 - 1.2; taken.length = 0; if (!railFoot(px, pz, 2.4) && w.prefabs.has('bus_stop') && !hits(w, px, pz, 2.4, 0.8)) w.put('bus_stop', px, CURB, pz, 0); });
  // ---- medians without a railway: palms and flowers
  for (const [x0, x1, z0, z1] of L.MEDIANS) { const v = x1 - x0 < 6, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, a = v ? z0 : x0, e = v ? z1 : x1; for (let p = a + 5, i = 0; p < e - 4; p += 9, i++) { const x = v ? cx : p, z = v ? p : cz; if (railFoot(x, z, 1)) continue; if (railOver(x, z, 2.4)) { w.put(i % 2 ? 'bush' : 'flowerbed', x, CURB, z, i, 0.9, { solid: false }); continue; } w.put(i % 2 ? 'palm' : 'bush', x, CURB, z, i * 1.3, i % 2 ? 1 : 0.9, i % 2 ? {} : { solid: false }); } }
  // ---- promenade: lamps, benches looking at the sea, palms
  let k = 0; const set = []; for (const loop of L.shoreLoops(16.8, 9)) for (const p of loop) { k++; if (set.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 4)) continue; set.push(p); if (steps(p.x + p.nx * 4, p.z + p.nz * 4) || L.mouth(p.x, p.z, 13) || L.edge(p.x, p.z) > -2 || L.edge(p.x, p.z) < -5 || (Math.abs(p.x + 162) < 9 && p.z < -590)) continue; const ry = Math.atan2(p.nx, p.nz); w.put(['lamp', 'palm', 'bench'][k % 3], p.x, CURB, p.z, ry); }
}
/** All boxes in 16 m squares, kept up to date while things are being placed. */
const SQ = new WeakMap(), near = (w, x, z, r) => { let g = SQ.get(w.boxes); if (!g) SQ.set(w.boxes, (g = { n: 0, m: new Map() })); for (; g.n < w.boxes.length; g.n++) { const b = w.boxes[g.n]; if (b.max.y < 0.3 || b.min.y > 2.5) continue; for (let i = Math.floor(b.min.x / 16); i <= Math.floor(b.max.x / 16); i++) for (let j = Math.floor(b.min.z / 16); j <= Math.floor(b.max.z / 16); j++) { const k = i * 4096 + j; if (!g.m.has(k)) g.m.set(k, []); g.m.get(k).push(b); } } const o = []; for (let i = Math.floor((x - r) / 16); i <= Math.floor((x + r) / 16); i++) for (let j = Math.floor((z - r) / 16); j <= Math.floor((z + r) / 16); j++) o.push(...(g.m.get(i * 4096 + j) || [])); return o; };
const hits = (w, x, z, hx, hz) => near(w, x, z, Math.max(hx, hz)).some((b) => b.min.x < x + hx && b.max.x > x - hx && b.min.z < z + hz && b.max.z > z - hz && b.max.y > 0.3 && b.min.y < 2.5);

/** The lanes behind the houses: lawns with a stone edge, trees, benches and picnic tables; a way to walk on both sides stays free. */
function yards(w, r) {
  for (const y of L.YARDS) for (const [x0, x1] of y.beds) {
    const x = (x0 + x1) / 2, z = y.z, h = y.half, B = w.base(x, z), P = [[x0, z - h], [x1, z - h], [x1, z + h], [x0, z + h]]; if (hits(w, x, z, (x1 - x0) / 2, h)) continue;
    const box = (a, b, c, d) => { B.box((a + b) / 2, CURB, (c + d) / 2, b - a, 0.13, d - c, { t: 'stone', c: 0xdccfb4, no: 'b' }); }; box(x0 - 0.25, x1 + 0.25, z - h - 0.25, z - h); box(x0 - 0.25, x1 + 0.25, z + h, z + h + 0.25); box(x0 - 0.25, x0, z - h, z + h); box(x1, x1 + 0.25, z - h, z + h); B.poly(P, CURB + 0.1, { t: 'grass', c: 0x86b85c }); w.solid(x0 - 0.25, CURB - 0.1, z - h - 0.25, x1 + 0.25, CURB + 0.1, z + h + 0.25, 'lawn');
    const L0 = x1 - x0, k = Math.floor(r() * 4), put = (n, u, v, ry = 0, s = 1) => { if (w.prefabs.has(n)) w.put(n, x0 + L0 * u, CURB + 0.1, z + h * v, ry, s); };
    put(['tree_a', 'tree_b', 'tree_blossom', 'climb_low'][k], 0.16, 0, r() * 6, 0.9); put(['picnic_table', 'bench', 'picnic_table', 'bench'][k], 0.86, 0.1, k % 2 ? 0 : H); if (k > 1) put('bush', 0.96, -0.7); put('flowerbed', 0.34, 0.6);
  }
}
/** A small park that fills a whole block: lawns, paths, climbing trees close enough to swing from one to the next, a playground. */
function garden(w, b) {
  const x0 = b.x0 + b.w.w, x1 = b.x1 - b.w.e, z0 = b.z0 + b.w.n, z1 = b.z1 - b.w.s, { x, z } = b, B = w.base(x, z), r = L.rng(b.id * 31 + 5), y = CURB + 0.04, P = 1.7, R = 9, PATH = { t: 'cobble', c: 0xe8dcc0 };
  B.poly([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], CURB + 0.02, PATH); for (const [a, c, e, f] of [[x0 + 1, x - P, z0 + 1, z - P], [x + P, x1 - 1, z0 + 1, z - P], [x0 + 1, x - P, z + P, z1 - 1], [x + P, x1 - 1, z + P, z1 - 1]]) {
    const near = [a < x && c < x ? c : a, e < z && f < z ? f : e], pts = [[a, e], [c, e], [c, f], [a, f]].flatMap((q) => { if (q[0] !== near[0] || q[1] !== near[1]) return [q]; const sx = q[0] < x ? -1 : 1, sz = q[1] < z ? -1 : 1, o = []; for (let k = 0; k <= 6; k++) { const t = (k / 6) * Math.PI / 2; o.push([x + sx * Math.max(P, Math.cos(t) * R), z + sz * Math.max(P, Math.sin(t) * R)]); } return sx * sz > 0 ? o.reverse() : o; });
    let area = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; area += p[0] * q[1] - q[0] * p[1]; }); B.poly(area > 0 ? pts : pts.reverse(), y + 0.04, { t: 'grass', c: 0x86b85c });
  }
  B.disc(x, y + 0.02, z, 8.2, { seg: 28, t: 'sidewalk', c: 0xe2d3b4 }); const put = (n, dx, dz, ry = 0, s = 1) => { if (w.prefabs.has(n)) w.put(n, x + dx, y + 0.04, z + dz, ry, s); }, W = (x1 - x0) / 2, D = (z1 - z0) / 2;
  put('climb_big', 0, 0, r() * 6); for (const [n, u, v] of [['climb_mid', -0.42, -0.45], ['climb_mid', 0.42, 0.45], ['climb_low', 0.42, -0.42], ['climb_big2', -0.44, 0.44], ['tree_a', -0.8, -0.8], ['tree_b', 0.8, -0.8], ['tree_blossom', 0.8, 0.8], ['tree_a', -0.8, 0.8], ['tree_blossom', -0.82, -0.2], ['tree_b', 0.82, 0.25]]) put(n, W * u, D * v, r() * 6);
  put('monkey_bars', W * 0.78, D * -0.28, 0); put('trampoline', W * 0.2, D * -0.82, 0); put('pergola', W * -0.2, D * 0.84, 0); put('picnic_table', W * -0.72, D * 0.12, 0); put('picnic_table', W * 0.16, D * 0.8, 0);
  for (let i = 0; i < 4; i++) { const a = (i / 4) * 6.283 + 0.785; put('bench', Math.cos(a) * 7.2, Math.sin(a) * 7.2, -a - H); put('flowerbed', W * [0.12, -0.12, 0.6, -0.6][i], D * [-0.3, 0.3, 0.12, -0.12][i]); put('lamp_park', [2.6, -2.6, W * 0.6, -W * 0.6][i], [-D * 0.6, D * 0.6, 2.6, -2.6][i]); put('bush_flower', W * [0.9, -0.9, 0.55, -0.55][i], D * [0.5, -0.5, -0.9, 0.9][i]); }
}
/** Open square between the towers: paving, a round fountain with three bowls, trees, kiosks. */
function plaza(w, b) {
  const { x, z } = b, B = w.base(x, z), S = 0xe2d3b4; B.poly([[b.x0 + 4, b.z0 + 4], [b.x1 - 4, b.z0 + 4], [b.x1 - 4, b.z1 - 4], [b.x0 + 4, b.z1 - 4]], CURB + 0.03, { t: 'cobble', c: 0xe8dcc0 }); B.disc(x, CURB + 0.06, z, 22, { seg: 40, t: 'sidewalk', c: 0xd9b98a }); B.disc(x, CURB + 0.09, z, 19, { seg: 40, t: 'cobble', c: 0xf0e4ca });
  w.data.lights = w.data.lights || []; for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; w.data.lights.push({ x: x + Math.cos(a) * 6.4, y: CURB + 0.75, z: z + Math.sin(a) * 6.4, floor: CURB, reach: 7, power: 0.75, color: i % 2 ? [0.35, 0.95, 1] : [1, 0.72, 0.4], halo: 1.6 }); }      // lights in the water
  const ring = (R, y0, y1) => { for (let i = 0; i < 9; i++) { const a = -R + (2 * R * i) / 9, c = a + (2 * R) / 9, m = Math.min(Math.abs(a), Math.abs(c)), h = Math.sqrt(R * R - m * m); w.solid(x - h, y0, z + a, x + h, y1, z + c, 'fountain'); } };
  B.lathe(x, CURB, z, [[9.2, 0], [9.2, 0.75], [8.4, 0.8], [8.4, 0.45]], { seg: 32, t: 'stone', c: S }); B.disc(x, CURB + 0.55, z, 8.42, { seg: 32, c: 0x4fc0c4, t: 'plain' }); B.lathe(x, CURB, z, [[1.4, 0], [1.1, 2.2], [4.6, 2.9], [4.6, 3.1], [0.7, 2.9], [0.6, 4.6], [2.6, 5.2], [2.6, 5.4], [0.4, 5.2], [0.3, 6.6], [0.7, 7.1], [0, 7.6]], { seg: 20, t: 'stone', c: 0xefe4cc }); for (const [R, y] of [[4.3, 3.12], [2.3, 5.42]]) B.disc(x, CURB + y, z, R, { seg: 20, c: 0x62cfd0 }); ring(9.2, CURB, CURB + 0.6); ring(4.4, CURB + 2.4, CURB + 3.1); ring(2.5, CURB + 4.8, CURB + 5.4); w.solid(x - 1, CURB, z - 1, x + 1, CURB + 7.4, z + 1, 'fountain');
  for (const [R, y, n] of [[4.62, 3.1, 14], [2.62, 5.4, 10]]) for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, p = (d, h) => [x + Math.cos(a) * d, CURB + h, z + Math.sin(a) * d]; w.near(x, z).tube([p(R - 0.1, y), p(R + 0.35, y - 0.5), p(R + 0.5, y - 1.3), p(R + 0.55, y - 2.4)], 0.07, { seg: 4, c: 0xd9f4f4 }); }
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283 + 0.26, q = i % 3; w.put(q === 0 ? 'climb_low' : q === 1 ? 'bench' : 'flowerbed', x + Math.cos(a) * (q === 1 ? 15 : 27), CURB + 0.05, z + Math.sin(a) * (q === 1 ? 15 : 27), q === 1 ? -a - H : 0); }
  for (const [a, c] of [[-1, -1], [1, 1]]) w.put('snack_stand', x + a * 33, CURB + 0.05, z + c * 30, a > 0 ? Math.PI : 0); for (const [a, c] of [[1, -1], [-1, 1]]) w.put('climb_mid', x + a * 34, CURB, z + c * 31, 0);
}
