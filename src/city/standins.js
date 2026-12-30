// Every big model gets a very cheap copy for far away: a tree becomes a few soft lumps, a lamp disappears. Also notes how tall every model is.
import { TYPES } from '../island/trafficSim.js';
/** A car as two boxes: the most used paint (white = takes the tint) and a dark window band. */
function car(w, name, p) {
  const P = p.base.pos, C = p.base.col, n = new Map(); let hx = 0, hz = 0, h = 0; for (let v = 0; v * 3 < P.length; v++) { hx = Math.max(hx, Math.abs(P[v * 3])); hz = Math.max(hz, Math.abs(P[v * 3 + 2])); h = Math.max(h, P[v * 3 + 1]); }
  for (let t = 0; t < p.base.idx.length; t += 3) { const [a, b, c] = [0, 1, 2].map((q) => p.base.idx[t + q]), e = [0, 1, 2].map((q) => P[b * 3 + q] - P[a * 3 + q]), g = [0, 1, 2].map((q) => P[c * 3 + q] - P[a * 3 + q]), A = Math.hypot(e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]), k = C[a * 4] * 65536 + C[a * 4 + 1] * 256 + C[a * 4 + 2]; n.set(k, (n.get(k) || 0) + A); }
  const paint = [...n].filter(([k]) => (k >> 16) + ((k >> 8) & 255) + (k & 255) > 230).sort((a, b) => b[1] - a[1])[0], c = paint ? paint[0] : 0xffffff, tall = h > 2.05, y = tall ? h * 0.62 : h * 0.56;
  w.prefab(name, { base: (b) => { b.add(p.base); }, near: p.near && ((b) => { b.add(p.near); }), solids: p.solids, far: (b) => { b.box(0, 0.24, 0, hx * 1.84, y - 0.24, hz * 1.96, { c, no: 'b' }); b.box(0, y, tall ? 0 : -hz * 0.06, hx * 1.6, (h - y) * (tall ? 0.7 : 0.8), hz * (tall ? 1.9 : 1.05), { c: 0x3b5468, no: 'tb' }); const Y = y + (h - y) * (tall ? 0.7 : 0.8), Z = tall ? 0 : -hz * 0.06, D = hz * (tall ? 0.96 : 0.54); b.quad([-hx * 0.81, Y, Z + D], [hx * 0.81, Y, Z + D], [hx * 0.81, Y, Z - D], [-hx * 0.81, Y, Z - D], { c }); } }).tall = h;
}
export function standIns(w) {
  for (const [name, p] of w.prefabs) {
    let y1 = 0, x0 = 9, x1 = -9, z0 = 9, z1 = -9, ly = 1e9, n = 0; const C = [0, 0, 0]; if (!p.base) { p.tall = 0; continue; }
    const P = p.base.pos, sway = p.base.fx; for (let v = 0; v * 3 < P.length; v++) { const y = P[v * 3 + 1]; y1 = Math.max(y1, y); if (sway[v * 4 + 2] > 0) { n++; ly = Math.min(ly, y); x0 = Math.min(x0, P[v * 3]); x1 = Math.max(x1, P[v * 3]); z0 = Math.min(z0, P[v * 3 + 2]); z1 = Math.max(z1, P[v * 3 + 2]); for (let q = 0; q < 3; q++) C[q] += p.base.col[v * 4 + q]; } }
    p.tall = y1; if (!p.far && TYPES[name]) { car(w, name, p); continue; }
    if (!p.far && name === 'lamp') { w.prefab(name, { base: (b) => { b.add(p.base); }, near: p.near && ((b) => { b.add(p.near); }), solids: p.solids, far: (b) => { b.cyl(0, 0, 0, 0.13, 0.1, 4.2, { seg: 3, cap: '', c: 0x2f6b52 }); b.cyl(0, 4.2, 0, 0.2, 0.34, 0.7, { seg: 4, cap: '', c: 0xffe9b0, glow: 0.8 }); } }).tall = y1; continue; }
    if (p.far || !n || y1 < 3 || name === 'vine') continue; const c = C.reduce((a, v) => a * 256 + Math.round(v / n), 0);
    w.prefab(name, { base: (b) => { b.add(p.base); }, near: p.near && ((b) => { b.add(p.near); }), solids: p.solids, far: (b) => { b.blob((x0 + x1) / 2, (ly + y1) / 2, (z0 + z1) / 2, (x1 - x0) * 0.44, (y1 - ly) * 0.48, (z1 - z0) * 0.44, { seg: 6, rings: 4, t: 'leaf', c, ao0: 0.6 }); b.cyl(0, 0, 0, 0.3, 0.2, ly + 0.5, { seg: 4, cap: '', t: 'bark', c: 0x8a6848 }); } }).tall = y1;
  }
}
