// Lamp light without real lamps: one small top-down picture says how much lamp light falls on every spot. PURE.
// Red, green, blue = root of the light, alpha = height of the ground it falls on (+ 8 m). Costs one picture read, only at night.
import { TILE } from '../island/tiles.js';
const WARM = [1.0, 0.60, 0.25], SHOP = [1.0, 0.68, 0.36], COOL = [0.72, 0.86, 1.0];
/** Models that give light: [x, y, z of the lamp, reach in metres, strength, colour, size of the halo (0 = none)]. */
export const GLOW = {
  lamp: [[0, 4.45, 0, 10.5, 0.85, WARM, 0], [-0.62, 4.42, 0, 0, 0, WARM, 1.1], [0.62, 4.42, 0, 0, 0, WARM, 1.1]], lamp_park: [[0, 3.3, 0, 9, 0.8, WARM, 1.2]], stair_hut: [[0.95, 2.15, 1.9, 4.5, 0.6, WARM, 0.55]], snack_stand: [[0, 2.7, 1.9, 7, 0.9, SHOP, 0]], bus_stop: [[0, 2.3, 0.4, 5, 0.7, COOL, 0]],
  string_lights: [[-0.9, 2.3, 0, 4, 0.5, WARM, 0.5], [0.9, 2.3, 0, 4, 0.5, WARM, 0.5]], billboard: [[0, 5.8, 1, 6, 0.6, COOL, 0]], billboard_2: [[0, 5.8, 1, 6, 0.6, COOL, 0]], billboard_3: [[0, 5.8, 1, 6, 0.6, COOL, 0]], billboard_4: [[0, 5.8, 1, 6, 0.6, COOL, 0]], pergola: [[0, 2.2, 0, 5, 0.6, WARM, 0]],
  news_stand: [[0, 2, 1, 4, 0.6, SHOP, 0]], portal: [[0, 1.2, 1, 5, 0.6, [0.45, 1.0, 0.85], 0]], antenna: [[0, 5.3, 0, 0, 0, [1, 0.08, 0.04], 0.9]], traffic_light: [],
};
/** All lights of the finished city: { x, y, z, floor, reach, power, color, halo }. extra = more of them. */
export function cityLights(w, extra = []) {
  const out = [...extra];
  for (const c of w.items.values()) for (const q of c.list) { const L = GLOW[q.name]; if (!L) continue; const s = Math.sin(q.ry), k = Math.cos(q.ry); for (const [x, y, z, reach, power, color, halo] of L) out.push({ x: q.x + (k * x + s * z) * q.s, y: q.y + y * q.s, z: q.z + (k * z - s * x) * q.s, floor: q.y, reach, power, color, halo: halo * q.s }); }
  // work lamps: every place where somebody builds is lit at night
  { const N = w.data.npcs, had = []; for (const o of (N && N.workers) || []) { if (had.some((q) => Math.abs(q.y - o.y) < 2 && Math.hypot(q.x - o.x, q.z - o.z) < 7)) continue; had.push(o); out.push({ x: o.x, y: o.y + 3, z: o.z, floor: o.y, reach: 9, power: 0.8, color: [1, 0.86, 0.6], halo: 0 }); } }
  // garden lamps: small lights in the grass round the big trees, and a lantern under the pavilion roof
  for (const q of w.L.GARDENS || []) for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283 + 0.4, x = q.x + Math.cos(a) * 5.2, z = q.z + Math.sin(a) * 5.2; out.push({ x, y: 0.5, z, floor: 0.2, reach: 6, power: 0.7, color: [1, 0.74, 0.4], halo: 0.55 }); }
  out.push({ x: -60, y: 3.4, z: -56, floor: 0.5, reach: 9, power: 0.8, color: WARM, halo: 1 });
  // red lamps on top of masts
  const mast = new Set(); for (const c of w.cells.values()) { const b = c.b; if (!b || (c.layer !== 'base' && c.layer !== 'mid')) continue; for (let i = 0; i < b.fx.length / 4; i++) if (b.fx[i * 4 + 1] > 100 && b.col[i * 4] > 200 && b.col[i * 4 + 1] < 90 && b.pos[i * 3 + 1] > 25) { const x = b.pos[i * 3], y = b.pos[i * 3 + 1], z = b.pos[i * 3 + 2], id = Math.round(x / 3) + ',' + Math.round(z / 3); if (!mast.has(id)) { mast.add(id); out.push({ x, y, z, floor: y, reach: 0, power: 0, color: [1, 0.08, 0.04], halo: 3 }); } } }
  // light that falls out of the shops
  const shop = new Set(['shop_a', 'shop_b', 'shop_c', 'shop_d', 'shop_door', 'tw_lobby'].map((n) => TILE[n] && TILE[n].i)), seen = new Set();
  for (const c of w.cells.values()) { const b = c.b; if (!b || c.layer !== 'base') continue; for (let t = 0; t < b.idx.length; t += 3) { const i = b.idx[t], j = b.idx[t + 1], k = b.idx[t + 2]; if (!shop.has(b.fx[i * 4])) continue; const y0 = Math.min(b.pos[i * 3 + 1], b.pos[j * 3 + 1], b.pos[k * 3 + 1]), P = (a) => [b.pos[a * 3], b.pos[a * 3 + 2]], pts = [P(i), P(j), P(k)], lo = pts.reduce((a, p) => (p[0] + p[1] < a[0] + a[1] ? p : a)), hi = pts.reduce((a, p) => (p[0] + p[1] > a[0] + a[1] ? p : a)), len = Math.hypot(hi[0] - lo[0], hi[1] - lo[1]); if (len > 60) continue;
    for (let u = 1.5; u < Math.max(2, len); u += 3) { const f = Math.min(0.5, u / len) === 0.5 && len < 3 ? 0.5 : u / Math.max(len, 3), x = lo[0] + (hi[0] - lo[0]) * f + b.nor[i * 3] * 1.6, z = lo[1] + (hi[1] - lo[1]) * f + b.nor[i * 3 + 2] * 1.6, id = `${Math.round(x / 2.5)},${Math.round(z / 2.5)},${Math.round(y0 / 3)}`; if (seen.has(id)) continue; seen.add(id); out.push({ x, y: y0 + 2, z, floor: y0, reach: 5, power: 0.42, color: SHOP, halo: 0 }); } } }
  return out;
}
/** The picture. A = area { x0, z0, w, d }, step = metres per pixel. */
export function paintLamps(lights, A, step = 1.6) {
  const W = Math.round(A.w / step), D = Math.round(A.d / step), rgb = new Float32Array(W * D * 3), best = new Float32Array(W * D), top = new Float32Array(W * D).fill(-99), out = new Uint8Array(W * D * 4);
  // first the highest lit floor of every spot (a roof hides the street below it), then the light that belongs to that floor
  for (const first of [true, false]) for (const l of lights) {
    if (!(l.power > 0)) continue; const R = l.reach / step, cx = (l.x - A.x0) / step - 0.5, cz = (l.z - A.z0) / step - 0.5;
    for (let z = Math.max(0, Math.ceil(cz - R)); z <= Math.min(D - 1, cz + R); z++) for (let x = Math.max(0, Math.ceil(cx - R)); x <= Math.min(W - 1, cx + R); x++) {
      const d = Math.hypot(x - cx, z - cz) / R; if (d >= 1) continue; const v = l.power * (1 - d * d) ** 2, k = z * W + x; if (first) { if (v > 0.03 && l.floor > top[k]) top[k] = l.floor; continue; } if (l.floor < top[k] - 4) continue; if (v > best[k]) { best[k] = v; out[k * 4 + 3] = Math.max(0, Math.min(255, Math.round(l.floor + 8))); }
      for (let c = 0; c < 3; c++) rgb[k * 3 + c] += v * l.color[c];
    }
  }
  for (let k = 0; k < W * D; k++) for (let c = 0; c < 3; c++) out[k * 4 + c] = Math.min(255, Math.sqrt(rgb[k * 3 + c] / 1.6) * 255);
  // the height reaches a little further than the light, so the edge stays clean
  const src = out.slice(); for (let z = 1; z < D - 1; z++) for (let x = 1; x < W - 1; x++) { const k = z * W + x; if (best[k]) continue; for (const o of [-1, 1, -W, W, -W - 1, W + 1, 1 - W, W - 1]) if (best[k + o]) { out[k * 4 + 3] = src[(k + o) * 4 + 3]; break; } }
  return { data: out, W, D };
}
