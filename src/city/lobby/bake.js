// Light of the lobby, worked out once per corner point: open sky, sun from the south-east with real shade of towers and walls, spots of sun under the big tree, warm lanterns, portal glow, soft contact shade. PURE.
import { LOBBY, BIG, SMALL } from './plan.js';
const SUN = (() => { const v = [0.46, 0.74, 0.58], l = Math.hypot(...v); return v.map((q) => q / l); })();
/** lamps: [[x, y, z, strength]], occ: solid boxes that throw shade, contact: boxes standing on the floor. Returns Uint8 rgb per vertex (255 = light 2.0). */
export function bakeLight(b, lamps, occ, contact) {
  const P = b.pos, N = b.nor, n = b.vertexCount, out = new Uint8Array(n * 3), L = lamps.map(([x, y, z, k = 1]) => ({ x, y, z, r: 2.4, c: [0.55 * k, 0.38 * k, 0.2 * k], wrap: 0.35, max: 6 }));
  for (const p of [BIG, ...SMALL]) L.push({ x: p.x + Math.sin(p.ry) * 0.6, y: p.r + 0.2, z: p.z + Math.cos(p.ry) * 0.6, r: p.r * 1.1, c: p.c.map((v) => v * 0.6), wrap: 0.3, max: 6 });
  const bins = new Map(), bin = (x, z) => Math.floor(x / 4) * 1000 + Math.floor(z / 4), none = []; for (const o of contact) for (let i = Math.floor((o[0] - 1) / 4); i <= Math.floor((o[3] + 1) / 4); i++) for (let j = Math.floor((o[2] - 1) / 4); j <= Math.floor((o[5] + 1) / 4); j++) { const k = i * 1000 + j; if (!bins.has(k)) bins.set(k, []); bins.get(k).push(o); }
  /** 1 = the sun reaches p. */
  const free = (px, py, pz) => {
    const [dx, dy, dz] = SUN; { const A = dx * dx + dz * dz, t = Math.max(0, -(px * dx + pz * dz) / A); if (py + dy * t < 26 && Math.hypot(px, pz) > 2.2 && Math.hypot(px + dx * t, pz + dz * t) < 1.6) return 0; }      // the trunk
    if (Math.hypot(px, pz) > LOBBY.rx + 2) return 1;
    for (const o of occ) {
      if (py > o[4] || px > o[3] || pz > o[5]) continue; let t0 = 0.05, t1 = 60; let hit = true; for (let k = 0; k < 3; k++) { const a = k === 0 ? px : k === 1 ? py : pz, d = SUN[k], u = (o[k] - a) / d, v = (o[k + 3] - a) / d, lo = u < v ? u : v, hi = u < v ? v : u; if (lo > t0) t0 = lo; if (hi < t1) t1 = hi; if (t0 > t1) { hit = false; break; } }
      if (hit && t0 < t1) return 0;
    }
    return 1;
  };
  const leaves = (x, y, z) => {      // how much sun the leaf roof lets through at this place
    if (Math.hypot(x, z) > 60) return 1; const t = Math.max(0, (30 - y) / SUN[1]), a = x + SUN[0] * t, c = z + SUN[2] * t, spots = 0.5 + 0.5 * Math.sin(a * 0.55 + 2 * Math.sin(c * 0.31)) * Math.cos(c * 0.6 + Math.sin(a * 0.4)), far = Math.hypot(a, c); let k = far < 13 && y < 26 ? 0.3 + 0.7 * Math.min(1, spots * 0.5 + Math.max(0, far - 9) / 4) : 1;
    const u = Math.max(0, (11 - y) / SUN[1]), e = Math.hypot(x + SUN[0] * u, z + SUN[2] * u); if (e < 11 && y < 11) k *= 0.35 + 0.65 * Math.min(1, spots * 0.7 + Math.max(0, e - 8) / 3); return k;
  };
  for (let i = 0; i < n; i++) {
    const nx = N[i * 3], ny = N[i * 3 + 1], nz = N[i * 3 + 2], x = P[i * 3] + nx * 0.06, y = P[i * 3 + 1] + ny * 0.06, z = P[i * 3 + 2] + nz * 0.06, ao = b.col[i * 4 + 3] / 255, u = ny * 0.5 + 0.5;
    let r = 0.46 + 0.12 * u, g = 0.45 + 0.17 * u, q = 0.40 + 0.27 * u; const s = nx * SUN[0] + ny * SUN[1] + nz * SUN[2]; if (s > 0) { const k = Math.min(1, s * 1.15) * leaves(x, y, z) * free(x, y, z); r += 0.80 * k; g += 0.70 * k; q += 0.48 * k; }
    for (const l of L) { const dx = l.x - x, dy = l.y - y, dz = l.z - z, dd = dx * dx + dy * dy + dz * dz; if (dd > l.max * l.max) continue; const d = Math.sqrt(dd); let k = (dx * nx + dy * ny + dz * nz) / (d || 1); k = (k + l.wrap) / (1 + l.wrap); if (k <= 0) continue; k *= 1 / (1 + (d / l.r) ** 2) * (1 - (d / l.max) ** 3); r += l.c[0] * k; g += l.c[1] * k; q += l.c[2] * k; }
    let k = 1; if (ny > 0.7 && y < 0.25 && y > -0.2) { for (const o of bins.get(bin(x, z)) || none) { const d = Math.hypot(Math.max(o[0] - x, 0, x - o[3]), Math.max(o[2] - z, 0, z - o[5])); if (d < 0.9) k = Math.min(k, 0.66 + 0.38 * d); } } else if (Math.abs(ny) < 0.5 && y < 1) k = 0.72 + 0.28 * Math.max(0, y);
    k *= 0.42 + 0.58 * ao; out[i * 3] = Math.min(255, r * k * 127.5); out[i * 3 + 1] = Math.min(255, g * k * 127.5); out[i * 3 + 2] = Math.min(255, q * k * 127.5);
  }
  return out;
}
