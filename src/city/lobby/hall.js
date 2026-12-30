// The giant tree in the middle of the lobby, and leaves for everything.
const TOP = 30, TAU = Math.PI * 2;
const HONEY = 0xe0a865, WALL = 0xf2dcb2, DARK = 0x4f9a92, BARK = 0xa9754a, ROPE = 0xecd3a0, ROOF = 0xb67c4b;
export const GREENS = [0x7cc04e, 0x5fa845, 0x9ad15c, 0x4f9544];

/** Bark runs along a log: turns the texture of every bark tube of this builder by 90°. */
export function grain(b) { const f = b.tube; b.tube = function (pts, r, o = {}) { const s = this.vertexCount; f.call(this, pts, r, o); if (o.t === 'bark') { const m = o.m || 2, k = Math.max(1, Math.round((6.28 * (typeof r === 'function' ? r(0.4) : r)) / m)); for (let i = s; i < this.vertexCount; i++) { const u = this.uvs[i * 2]; this.uvs[i * 2] = this.uvs[i * 2 + 1] * k * (r < 0.2 ? 0.5 : 1); this.uvs[i * 2 + 1] = u; } } return this; }; return b; }
/** Loose leaves round a leaf clump, so its outline is not a ball. */
function fringe(b, x, y, z, R, h, n, s) { for (let i = 0; i < n; i++) { const a = (i / n) * TAU + s, up = 0.35 * Math.sin(i * 2.7 + s); b.at(x + Math.cos(a) * R * 0.86, y + up * h, z + Math.sin(a) * R * 0.86, -a, (q) => { q.rotX(0.5 * Math.sin(i * 1.9)); leaf(q, 0, 0, 0, up - 0.35, 0.42, GREENS[(i + 1) % 4]); }); } }

/** The living tree: trunk with roots, arch round the big portal, branches, leaves under the roof. Returns branch ends to hang things from. */
export function tree(b, S) {
  const o = { t: 'bark', c: BARK, m: 2.4 };
  b.lathe(0, 0, 0, [[2.55, 0], [2.2, 0.5], [2.0, 1.4], [1.86, 2.8], [1.66, 4.2], [1.5, 6], [1.5, 10], [1.45, 18], [1.9, 26], [3.4, TOP]], { ...o, seg: 28, bays: 6, ao0: 0.75 });
  for (const [a, l] of [[0.35, 4.3], [1.15, 3.9], [2.0, 4.2], [2.8, 4.4], [3.55, 4.0], [5.85, 4.1]]) { const c = Math.cos(a), s = -Math.sin(a), w = 0.35 * Math.sin(a * 7); b.tube([[c * 1.5, 1.75, s * 1.5], [c * 2.15, 0.8, s * 2.15], [c * 2.9 - s * w, 0.28, s * 2.9 + c * w], [c * l - s * w * 2, -0.08, s * l + c * w * 2]], (u) => 0.52 * (1 - u) + 0.13, { ...o, seg: 8 }); S(c * 2.55 - 0.34, 0, s * 2.55 - 0.34, c * 2.55 + 0.34, 0.5, s * 2.55 + 0.34); }
  // solids
  for (const [y0, y1, r] of [[0, 1, 2.2], [1, 3, 1.95], [3, 5, 1.72], [5, TOP, 1.55]]) for (const [p, q] of [[0.96, 0.34], [0.72, 0.72], [0.34, 0.96]]) S(-r * p, y0, -r * q, r * p, y1, y0 < 3 ? Math.min(r * q, 1.72) : r * q);
  // branches
  const ends = [];
  for (const [a, y, l, up] of [[0.12, 6.1, 7.6, 0.5], [0.95, 5.7, 6.6, 0.4], [2.25, 6.3, 6.4, 0.35], [3.05, 5.9, 7.8, 0.5], [4.2, 6.4, 6.2, 0.5], [5.35, 6.2, 6.3, 0.5]]) {
    const c = Math.cos(a), s = -Math.sin(a), p = [0, 0.3, 0.55, 0.8, 1].map((u) => [c * (1 + (l - 1) * u) - s * Math.sin(u * 5) * 0.35, y + up * Math.sin(u * 2.4), s * (1 + (l - 1) * u) + c * Math.sin(u * 5) * 0.35]); b.tube(p, (u) => 0.44 * (1 - u) + 0.13, { ...o, seg: 8 });
    for (let i = 0; i < 7; i++) { const u = (i + 0.5) / 7, k = Math.min(3.999, u * 4), j = Math.floor(k), f = k - j, m = p[j].map((v, q) => v + (p[j + 1][q] - v) * f), r = 0.36 * (1 - u) + 0.12, e = ((l - 1) / 14) * 1.1; S(m[0] - Math.max(r, Math.abs(c) * e), m[1] - r, m[2] - Math.max(r, Math.abs(s) * e), m[0] + Math.max(r, Math.abs(c) * e), m[1] + r, m[2] + Math.max(r, Math.abs(s) * e)); }
    ends.push(p); const e = p[4]; b.blob(e[0], e[1] + 0.25, e[2], 1.0, 0.62, 1.0, { seg: 9, rings: 6, t: 'leaf', m: 2, c: GREENS[Math.floor(a * 3) % 4], lump: 0.3, seed: a * 9, ao0: 0.55 }); fringe(b, e[0], e[1] + 0.2, e[2], 1.0, 0.6, 16, a);
  }
  for (let i = 0; i < 17; i++) { const a = i * 2.4, k = 2.6 + (i % 5) * 1.75, x = Math.cos(a) * k, z = Math.sin(a) * k, Y = 12.4 - k * 0.22; b.blob(x, Y, z, 2.5, 1.35, 2.5, { seg: 9, rings: 6, t: 'leaf', m: 2, c: GREENS[i % 4], lump: 0.3, seed: i + 1, ao0: 0.6 }); fringe(b, x, Y - 0.1, z, 2.5, 1.2, 14, i); }
  for (let i = 0; i < 19; i++) { const a = i * 2.4, k = i ? 2.6 * Math.sqrt(i) : 0, x = Math.cos(a) * k, z = Math.sin(a) * k, Y = TOP + 5 - k * k * 0.055, R = 4.6 - k * 0.08; b.blob(x, Y, z, R, R * 0.66, R, { seg: 11, rings: 6, t: 'leaf', m: 2.6, c: GREENS[i % 4], lump: 0.26, seed: i + 60, ao0: 0.5 }); fringe(b, x, Y - 0.3, z, R, 2, 9, i); }
  for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.3, c = Math.cos(a), s = Math.sin(a); b.tube([[c * 1.4, 21, s * 1.4], [c * 4.5, 25.5, s * 4.5], [c * 8.5, 29.5, s * 8.5]], (u) => 0.75 - 0.4 * u, { ...o, seg: 7 }); for (let k = 0; k < 8; k++) { const u = (k + 0.5) / 8, r = 0.55; S(c * (1.4 + 7.1 * u) - r, 21 + 8.5 * u - r, s * (1.4 + 7.1 * u) - r, c * (1.4 + 7.1 * u) + r, 21 + 8.5 * u + r, s * (1.4 + 7.1 * u) + r); } }
  return ends;
}
/** One big soft leaf (4 triangles, seen from both sides). a = direction in the x-y plane. */
export function leaf(b, x, y, z, a, l, c) { const s = Math.sin(a), k = Math.cos(a), w = l * 0.32, P = (u, v, d) => [x + k * u - s * v, y + s * u + k * v, z + d], o = { t: 'leaf', c, m: 1.2 }; b.quad(P(0, 0, 0), P(l * 0.45, -w, 0.06), P(l, 0, 0.02), P(l * 0.45, w, 0.06), o); b.quad(P(0, 0, 0), P(l * 0.45, w, 0.06), P(l, 0, 0.02), P(l * 0.45, -w, 0.06), o); }

