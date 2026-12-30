// Bars, poles and ropes you can hold on to, and the solid pieces for them. PURE.
// G collects them: G.bars = [[x, y, z, x, y, z], ...] local metres → w.data.lobby.grabs. In VR the hands hold the solid boxes (Grip), the page uses G (grab.js).
export const makeGrabs = () => ({ bars: [], climbs: [], pads: [], slides: [] });
/** Solid boxes along p → q: one box if it runs along an axis, else a chain of small ones. */
export function solidLine(S, p, q, r) {
  const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], along = d.filter((v) => Math.abs(v) > 0.02).length, n = along < 2 ? 1 : Math.ceil(Math.hypot(...d) / 0.3);
  for (let i = 0; i < n; i++) { const a = p.map((v, k) => v + (d[k] * i) / n), c = p.map((v, k) => v + (d[k] * (i + 1)) / n); S(Math.min(a[0], c[0]) - r, Math.min(a[1], c[1]) - r, Math.min(a[2], c[2]) - r, Math.max(a[0], c[0]) + r, Math.max(a[1], c[1]) + r, Math.max(a[2], c[2]) + r); }
}
/** One bar. grab = false: only looks and holds (posts). */
export function bar(b, S, G, p, q, r, o, grab = true) { b.tube([p, q], r, { seg: r < 0.06 ? 6 : 8, t: 'metal', ...o }); if (r >= 0.06) for (const e of [p, q]) b.blob(...e, r * 1.2, r * 1.2, r * 1.2, { seg: 6, rings: 3, t: 'metal', ...o }); solidLine(S, p, q, r * 0.92); if (grab) G.bars.push([...p, ...q]); }
/** Horizontal ladder from x0 to x1 (along x) at height y, z0..z1 wide: two long bars and rungs hand over hand. */
export function ladder(b, S, G, x0, x1, z0, z1, y, colors, posts = null) {
  const n = Math.round(Math.abs(x1 - x0) / 0.62), s = Math.sign(x1 - x0); for (const z of [z0, z1]) { b.tube([[x0, y, z], [x1, y, z]], 0.085, { seg: 7, t: 'bark', c: 0xb98052 }); S(Math.min(x0, x1), y - 0.08, z - 0.08, Math.max(x0, x1), y + 0.08, z + 0.08); }
  for (let i = 0; i <= n; i++) { const x = x0 + (s * Math.abs(x1 - x0) * i) / n; b.tube([[x, y, z0], [x, y, z1]], 0.045, { seg: 7, t: 'metal', c: colors[i % colors.length] }); S(x - 0.045, y - 0.045, z0, x + 0.045, y + 0.045, z1); G.bars.push([x, y, z0, x, y, z1]); }
  if (posts !== null) for (const x of [x0, x1]) for (const z of [z0, z1]) { b.lathe(x, posts, z, [[0.2, 0], [0.13, 0.3], [0.11, y - posts + 0.1]], { seg: 8, t: 'bark', c: 0xa9754a, ao0: 0.6 }); b.blob(x, y + 0.14, z, 0.17, 0.15, 0.17, { seg: 8, rings: 5, t: 'plain', c: colors[0] }); S(x - 0.12, posts, z - 0.12, x + 0.12, y, z + 0.12); }
}
