// All island textures, painted in code when the page opens (no image files). Every tile is drawn twice with the same shapes:
// once in COLOUR and once as HEIGHT + TINT MASK. bake() then lights the height from the top left (light edges, dark
// undersides, soft contact shadows) and adds brush strokes, so bricks, planks and window frames all share one painted look.
// Drawing space is always 512 x 512, y DOWN, whatever the real size. Shapes that cross an edge are drawn again on the other side.
import { TILE_NAMES } from './tiles.js';
import { SIGNS } from './texturesArt.js';

const U = 512;
const rng = (a) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const css = (c) => (typeof c === 'string' ? c : `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${c[3] ?? 1})`);
const mul = (c, k) => [Math.min(255, c[0] * k), Math.min(255, c[1] * k), Math.min(255, c[2] * k), c[3] ?? 1];
const vg = (y0, y1, a, b) => (x) => { const g = x.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, css(a)); g.addColorStop(1, css(b)); return g; };
const hg = (x0, x1, ...s) => (x) => { const g = x.createLinearGradient(x0, 0, x1, 0); s.forEach((c, i) => g.addColorStop(i / (s.length - 1), css(c))); return g; };
const hm = (h, m) => `rgb(${h | 0},${(m * 255) | 0},0)`;

class Pad {
  constructor(size) {
    this.size = size;
    const mk = () => { const c = typeof document === 'undefined' ? new OffscreenCanvas(size, size) : document.createElement('canvas'); c.width = c.height = size; return c.getContext('2d', { willReadFrequently: true }); };
    this.c = mk(); this.g = mk();
  }
  start(c, h = 128, m = 1) { const k = this.size / U; for (const [x, f] of [[this.c, css(c)], [this.g, hm(h, m)]]) { x.setTransform(k, 0, 0, k, 0, 0); x.globalAlpha = 1; x.fillStyle = f; x.fillRect(0, 0, U, U); x.lineCap = x.lineJoin = 'round'; } return this; }
  /** path(ctx) inside box [x0,y0,x1,y1]; c colour (array, css, gradient maker, null = none); h height 0..255 (null = leave); m tint mask; w = stroke width instead of fill. */
  draw(path, box, c, h = null, m = 1, w = 0) {
    for (let oy = -U; oy <= U; oy += U) {
      if (box[3] + oy <= 0 || box[1] + oy >= U) continue;
      for (let ox = -U; ox <= U; ox += U) {
        if (box[2] + ox <= 0 || box[0] + ox >= U) continue;
        for (let k = 0; k < 2; k++) {
          const f = k ? h : c; if (f === null) continue; const x = k ? this.g : this.c;
          x.translate(ox, oy); x.beginPath(); path(x); const s = typeof f === 'function' ? f(x) : k ? hm(f, m) : css(f);
          if (w) { x.lineWidth = w; x.strokeStyle = s; x.stroke(); } else { x.fillStyle = s; x.fill(); }
          x.translate(-ox, -oy);
        }
      }
    }
    return this;
  }
  rr(x, y, w, h, r, c, hh, m) { return this.draw((q) => q.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)), [x, y, x + w, y + h], c, hh, m); }
  /** Band across the whole width (no seams). */
  band(y, h, c, hh, m) { return this.draw((q) => q.rect(-40, y, U + 80, h), [1, y, U - 1, y + h], c, hh, m); }
  ell(x, y, rx, ry, rot, c, hh, m) { const R = Math.max(rx, ry); return this.draw((q) => q.ellipse(x, y, rx, ry, rot, 0, 7), [x - R, y - R, x + R, y + R], c, hh, m); }
  poly(p, c, hh, m) { const X = p.map((v) => v[0]), Y = p.map((v) => v[1]); return this.draw((q) => { p.forEach((v, i) => q[i ? 'lineTo' : 'moveTo'](v[0], v[1])); q.closePath(); }, [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)], c, hh, m); }
  line(p, w, c, hh, m) { const X = p.map((v) => v[0]), Y = p.map((v) => v[1]); return this.draw((q) => { q.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length - 1; i++) q.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2); const e = p[p.length - 1]; q.lineTo(e[0], e[1]); }, [Math.min(...X) - w, Math.min(...Y) - w, Math.max(...X) + w, Math.max(...Y) + w], c, hh, m, w); }
  /** Wobbly round patch. */
  blob(x, y, rx, ry, r, c, hh, m, n = 9, wob = 0.3) {
    const p = []; for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832, k = 1 - wob * r(); p.push([x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]); }
    return this.draw((q) => { const md = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], s = md(p[n - 1], p[0]); q.moveTo(s[0], s[1]); for (let i = 0; i < n; i++) { const e = md(p[i], p[(i + 1) % n]); q.quadraticCurveTo(p[i][0], p[i][1], e[0], e[1]); } }, [x - rx, y - ry, x + rx, y + ry], c, hh, m);
  }
  /** Very soft patch of light or shade (colour only). */
  soft(x, y, rx, ry, c) { return this.draw((q) => q.ellipse(x, y, rx, ry, 0, 0, 7), [x - rx, y - ry, x + rx, y + ry], (q) => { const g = q.createRadialGradient(x, y, 0, x, y, Math.max(rx, ry)); for (const [t, k] of [[0, 1], [0.5, 0.5], [1, 0]]) g.addColorStop(t, css([c[0], c[1], c[2], c[3] * k])); return g; }); }
}

// ---------------------------------------------------------------- lighting
let F = null;                                   // shared brush-stroke fields
function boxBlur(src, S, r) {
  const k = S - 1, q = 1 / (2 * r + 1), tmp = new Float32Array(S * S), dst = new Float32Array(S * S), sum = new Float32Array(S);
  for (let y = 0; y < S; y++) { const o = y * S; let s = 0; for (let x = -r; x <= r; x++) s += src[o + (x & k)]; for (let x = 0; x < S; x++) { tmp[o + x] = s * q; s += src[o + ((x + r + 1) & k)] - src[o + ((x - r) & k)]; } }
  for (let y = -r; y <= r; y++) { const o = (y & k) * S; for (let x = 0; x < S; x++) sum[x] += tmp[o + x]; }
  for (let y = 0; y < S; y++) { const o = y * S, a = ((y + r + 1) & k) * S, b = ((y - r) & k) * S; for (let x = 0; x < S; x++) { dst[o + x] = sum[x] * q; sum[x] += tmp[a + x] - tmp[b + x]; } }
  return dst;
}
function fields(P) {
  const S = P.size, r = rng(77);
  const unit = (g) => { let m = 0, v = 0; for (const x of g) m += x; m /= g.length; for (const x of g) v += (x - m) ** 2; v = Math.sqrt(v / g.length) || 1; for (let i = 0; i < g.length; i++) g[i] = Math.max(-2.2, Math.min(2.2, (g[i] - m) / v)); return g; };
  const read = (blur) => { const d = P.c.getImageData(0, 0, S, S).data, f = new Float32Array(S * S); for (let i = 0; i < f.length; i++) f[i] = d[i * 4]; return unit(blur ? boxBlur(f, S, blur) : f); };
  const strokes = (n, l0, l1, w0, w1, a) => { P.start([128, 128, 128]); for (let i = 0; i < n; i++) { const x = r() * U, y = r() * U, t = -0.35 + (r() - 0.5) * 1.3, l = l0 + r() * (l1 - l0), c = 128 + (r() - 0.5) * 200; P.line([[x, y], [x + Math.cos(t) * l, y + Math.sin(t) * l]], w0 + r() * (w1 - w0), [c, c, c, a], null); } };
  strokes(620, 40, 100, 16, 38, 0.3); const dab = read(Math.max(1, S >> 9)), big = unit(boxBlur(boxBlur(dab, S, S >> 4), S, S >> 5));
  strokes(2600, 8, 26, 3, 7, 0.45); return { dab, big, fine: read(0) };
}
/** o: k edge light, ao contact shade, r its width, sx sy its offset, soft edge roundness, brush / big / fine stroke strength, gain */
function bake(P, out, layer, o, seed) {
  const S = P.size, K = S - 1, N = S * S, z = S / U, c = P.c.getImageData(0, 0, S, S).data, g = P.g.getImageData(0, 0, S, S).data;
  const H = new Float32Array(N); for (let i = 0; i < N; i++) H[i] = g[i * 4] / 255;
  const hs = boxBlur(H, S, Math.max(1, Math.round((o.soft ?? 2) * z))), h2 = S >> 1, K2 = h2 - 1, lo = new Float32Array(h2 * h2);
  for (let y = 0; y < h2; y++) for (let x = 0; x < h2; x++) lo[y * h2 + x] = hs[y * 2 * S + x * 2];
  const R = Math.max(1, Math.round((o.r ?? 9) * z / 2)), hb = boxBlur(boxBlur(lo, h2, R), h2, R), d = Math.max(1, Math.round(2 * z));
  const k = o.k ?? 0.5, ao = o.ao ?? 0.9, br = o.brush ?? 0.022, bg = o.big ?? 0.015, fi = o.fine ?? 0.012, gain = o.gain ?? 1;
  const sx = Math.round((o.sx ?? 4) * z / 2), sy = Math.round((o.sy ?? 8) * z / 2), ox = (seed * 97) & K, oy = (seed * 53) & K, { dab, big, fine } = F;
  for (let y = 0; y < S; y++) {
    const a0 = ((y + d) & K) * S, b0 = ((y - d) & K) * S, r0 = y * S, w0 = (layer * S + (K - y)) * S * 4, n0 = ((y + oy) & K) * S, s0 = (((y >> 1) - sy) & K2) * h2;
    for (let x = 0; x < S; x++) {
      const i = r0 + x, j = i * 4, w = w0 + x * 4, n = n0 + ((x + ox) & K);
      let e = (hs[a0 + ((x + d) & K)] - hs[b0 + ((x - d) & K)]) * k; e = e > 0.16 ? 0.16 : e < -0.3 ? -0.3 : e;
      let a = (hb[s0 + (((x >> 1) - sx) & K2)] - hs[i]) * ao; a = a < 0 ? a * 0.12 : a > 0.62 ? 0.62 : a;
      const L = (1 + dab[n] * br + big[n] * bg + fine[n] * fi + e) * gain, q = dab[(n + 20011) & (N - 1)] * br * 0.35;
      out[w] = c[j] * L * (1 - a) * (1 + q + e * 0.1); out[w + 1] = c[j + 1] * L * (1 - a * 0.96); out[w + 2] = c[j + 2] * L * (1 - a * 0.84) * (1 - q - e * 0.15); out[w + 3] = g[j + 1];
    }
  }
}

// ---------------------------------------------------------------- walls and surfaces
const W = [236, 234, 230], SH = [58, 46, 84];    // near-white paint, painted shadow colour
const shadeOf = (r, lo = 0.86, hue = 0.05, b = W) => { const s = lo + (1 - lo) * r(), t = (r() - 0.5) * 2 * hue; return [b[0] * s * (1 + t * 0.6), b[1] * s, b[2] * s * (1 - t)]; };
/** Shade that fades downwards (under sills, lintels, floor lines). */
const under = (P, x, y, w, h, a = 0.3) => P.draw((q) => { q.moveTo(x, y); q.lineTo(x + w, y); q.lineTo(x + w - 8, y + h); q.lineTo(x + 10, y + h); q.closePath(); }, [Math.max(1, x), y, Math.min(U - 1, x + w), y + h], vg(y, y + h, [...SH, a], [...SH, 0]));
const drip = (P, x, y, w, h, a) => P.rr(x, y, w, h, w / 2, vg(y, y + h, [...SH, a], [...SH, 0]));
const crack = (P, r, x, y, n, st, a, c, h, w = 2.6) => { const p = [[x, y]]; for (let i = 0; i < n; i++) { a += (r() - 0.5) * 1.5; x += Math.cos(a) * st; y += Math.sin(a) * st; p.push([x, y]); } P.line(p, w, c, h, 1); };
const wrapLine = (P, f, w, c, h = null, m = 1) => { const p = []; for (let k = -1; k <= 33; k++) p.push([k * 16, f(k * 16)]); const Y = p.map((v) => v[1]); P.draw((q) => p.forEach((v, i) => q[i ? 'lineTo' : 'moveTo'](v[0], v[1])), [1, Math.min(...Y) - w, U - 1, Math.max(...Y) + w], c, h, m, w); };

function bricks(P, r, cols, rows, g = 7) {
  P.start([232, 222, 208], 70, 0.55); const w = U / cols, h = U / rows;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const x = (i + (j & 1 ? 0.5 : 0)) * w + g / 2 + r() * 2 - 1, y = j * h + g / 2 + r() * 1.5 - 0.7, bw = w - g + r() * 2 - 1, bh = h - g;
    const c = r() < 0.12 ? shadeOf(r, 0.8, 0.09, [206, 198, 200]) : shadeOf(r, 0.84, 0.07, [238, 232, 226]);
    P.rr(x, y, bw, bh, 6, vg(y, y + bh, mul(c, 1.04), mul(c, 0.93)), 140 + r() * 34, 1);
    if (r() < 0.55) P.blob(x + bw * (0.2 + r() * 0.5), y + bh * 0.4, bw * 0.25, bh * 0.22, r, [255, 250, 240, 0.28]);
    if (r() < 0.4) P.blob(x + bw * (0.3 + r() * 0.5), y + bh * 0.72, bw * 0.28, bh * 0.16, r, [...SH, 0.1]);
    if (r() < 0.14) P.blob(x + (r() < 0.5 ? 3 : bw - 3), y + (r() < 0.5 ? 3 : bh - 3), 9, 7, r, [222, 208, 192], 84, 0.7, 6);
  }
}
function plaster(P, r, chips = 0) {
  P.start(W, 128, 1);
  for (let i = 0; i < 9; i++) P.blob(r() * U, r() * U, 40 + r() * 70, 26 + r() * 44, r, r() < 0.5 ? [255, 252, 244, 0.22] : [150, 138, 150, 0.07]);
  for (let i = 0; i < chips; i++) { const x = r() * U, y = r() * U, s = 14 + r() * 20; P.blob(x, y, s * 1.3, s, r, [255, 252, 246], 140, 1, 8, 0.4); P.blob(x, y, s * 1.12, s * 0.82, r, [204, 190, 176], 96, 0.8, 8, 0.4); }
}
function ashlar(P, r, rows, cols, g = 5, round = 9) {
  P.start([186, 178, 170], 70, 1); const h = U / rows;
  for (let j = 0; j < rows; j++) {
    let x = ((j * 0.37) % 1) * U / cols; const ws = Array.from({ length: cols }, () => 0.8 + r() * 0.4), T = ws.reduce((a, b) => a + b) / U;
    for (const v of ws) {
      const w = v / T, y = j * h, c = shadeOf(r, 0.9, 0.04, [240, 235, 226]); P.rr(x + g / 2, y + g / 2, w - g, h - g, round, vg(y, y + h, mul(c, 1.05), mul(c, 0.92)), 138 + r() * 24, 1);
      if (r() < 0.7) P.blob(x + w * (0.3 + r() * 0.4), y + h * (0.3 + r() * 0.3), w * 0.24, h * 0.16, r, [255, 252, 244, 0.35]); if (r() < 0.3) P.blob(x + w * (r() < 0.5 ? 0.06 : 0.94), y + h * 0.9, 12, 9, r, [196, 186, 176], 96, 1, 7); x += w;
    }
  }
}
const leafPath = (x, y, l, w, a) => { const c = Math.cos(a), s = Math.sin(a), t = (u, v) => [x + c * u - s * v, y + s * u + c * v], e = t(l, 0), p = t(l * 0.35, w), p2 = t(l * 0.8, w * 0.45), q2 = t(l * 0.35, -w), q3 = t(l * 0.8, -w * 0.45); return (q) => { q.moveTo(x, y); q.bezierCurveTo(...p, ...p2, ...e); q.bezierCurveTo(...q3, ...q2, x, y); }; };
/** Planks along U: rows of boards with grain, knots and dark gaps. */
function planks(P, r, n, joints = true) {
  const h = U / n, gap = [112, 94, 84]; P.start(gap, 30, 1);
  for (let j = 0; j < n; j++) {
    const c = shadeOf(r, 0.84, 0.05, [240, 231, 218]), y = j * h + 3, bh = h - 6; P.band(y, bh, vg(y, y + bh, mul(c, 1.05), mul(c, 0.93)), 150 + r() * 20, 1);
    for (let i = 0; i < 6; i++) { const gy = y + bh * ((i + 0.6) / 6.4), A = 1.5 + r() * 3, ph = r() * 6.28, dk = r() < 0.6; wrapLine(P, (x) => gy + Math.sin(x / U * 6.2832 + ph) * A + Math.sin(x / U * 12.566 + ph * 2) * A * 0.5, dk ? 2 + r() * 2 : 4 + r() * 4, dk ? [120, 88, 70, 0.26] : [255, 248, 232, 0.4]); }
    if (r() < 0.6) { const kx = r() * U, ky = y + bh * (0.35 + r() * 0.3); P.ell(kx, ky, 22, 11, 0, [120, 88, 70, 0.16]); P.ell(kx, ky, 13, 7, 0, [130, 96, 78, 0.5]); P.ell(kx, ky, 6, 3.4, 0, [108, 78, 66, 0.8]); }
    if (joints) { const x = r() * U; P.rr(x - 3, y - 2, 6, bh + 4, 2, gap, 40, 1); for (const s of [-16, 16]) for (const t of [0.25, 0.75]) P.ell(x + s, y + bh * t, 4.5, 4.5, 0, [134, 120, 112], 190, 1); }
  }
}

// ---------------------------------------------------------------- windows
const CREAM = [222, 209, 186], DARK = [78, 74, 70], G1 = [104, 146, 172], G2 = [50, 80, 110];
const st = (P, x, y, w, h, hh = 215, c = CREAM, r = 5) => P.rr(x, y, w, h, r, vg(y, y + h, mul(c, 1.07), mul(c, 0.9)), hh, 0);
function glass(P, x, y, w, h, a = G1, b = G2) {
  P.rr(x, y, w, h, 3, vg(y, y + h, a, b), 74, 0); const q = P.c; q.save(); q.beginPath(); q.rect(x, y, w, h); q.clip();
  q.beginPath(); q.moveTo(x - 4, y + h * 0.62); q.quadraticCurveTo(x + w * 0.5, y + h * 0.5, x + w + 4, y + h * 0.16); q.lineTo(x + w + 4, y - 4); q.lineTo(x - 4, y - 4); q.closePath(); q.fillStyle = 'rgba(142,184,202,.2)'; q.fill(); q.restore();
}
/** Window frame with cols x rows panes. */
function sash(P, x, y, w, h, cols, rows, t = 11, c = DARK, split) {
  P.rr(x, y, w, h, 4, vg(y, y + h, mul(c, 1.12), mul(c, 0.92)), 118, 0); const pw = (w - t * (cols + 1)) / cols, H = h - t * (rows + 1), m = (k) => G1.map((v, i) => v + (G2[i] - v) * k); let py = y + t;
  for (let j = 0; j < rows; j++) { const ph = H * (split ? split[j] : 1 / rows); for (let i = 0; i < cols; i++) glass(P, x + t + i * (pw + t), py, pw, ph, m((j / rows) * 0.8), m(0.25 + ((j + 1) / rows) * 0.75)); py += ph + t; }
}
function sill(P, x, y, w, h = 24, c = CREAM) { under(P, x + 2, y + h - 2, w, 46, 0.34); drip(P, x + 9, y + h + 4, 8, 60, 0.12); drip(P, x + w - 18, y + h + 2, 7, 80, 0.1); st(P, x + 10, y + h - 3, w - 20, 10, 190, mul(c, 0.86), 4); st(P, x, y, w, h, 226, c, 6); }
const recess = (P, x, y, w, h) => P.rr(x, y, w, h, 3, [60, 54, 52], 60, 0);
const jambs = (P, x0, x1, y, w, h) => { for (const x of [x0, x1]) st(P, x, y, w, h, 180, mul(CREAM, 0.97)); };

const FRUIT = [[226, 120, 48], [214, 72, 56], [238, 190, 72], [134, 164, 76], [216, 96, 92], [236, 214, 160]];
function goods(P, r, x0, x1, y, cols, s = 11) {
  for (let x = x0 + s; x < x1 - s * 0.5;) {
    const c = cols[(r() * cols.length) | 0], q = r();
    if (q < 0.62) { P.ell(x, y - s * 0.8, s, s * 0.82, 0, vg(y - s * 1.7, y, mul(c, 1.2), mul(c, 0.75)), 120, 0); x += s * 1.7; }
    else if (q < 0.85) { P.rr(x - s * 0.7, y - s * 2.7, s * 1.5, s * 2.7, 4, hg(x - s, x + s, mul(c, 1.15), mul(c, 0.78)), 124, 0); P.rr(x - s * 0.3, y - s * 3.3, s * 0.7, s * 0.8, 2, mul(c, 0.7), 124, 0); x += s * 2; }
    else { P.rr(x - s, y - s * 2, s * 2.4, s * 2, 3, vg(y - s * 2, y, [206, 160, 104], [158, 112, 70]), 126, 0); x += s * 2.8; }
  }
}

const PAINT = {
  plain: (P) => { P.start([240, 239, 236]); return { k: 0, ao: 0, brush: 0.02, big: 0.008, fine: 0.006 }; },
  plaster: (P, r) => { plaster(P, r, 3); crack(P, r, 130, 90, 7, 18, 1.2, [186, 174, 170, 0.6], null, 2); crack(P, r, 400, 330, 5, 16, 0.4, [186, 174, 170, 0.5], null, 2); return { brush: 0.03, big: 0.012, fine: 0.014 }; },
  brick: (P, r) => { bricks(P, r, 4, 8, 9); return { gain: 1.04 }; },
  concrete: (P, r) => {
    P.start([222, 219, 215], 100); for (const [x, y] of [[0, 0], [256, 0], [0, 256], [256, 256]]) { P.rr(x + 2, y + 2, 252, 252, 5, shadeOf(r, 0.95, 0.01, [240, 238, 233]), 140, 1); for (const [a, b] of [[40, 40], [216, 40], [40, 216], [216, 216]]) P.ell(x + a, y + b, 6, 6, 0, [196, 192, 188], 100, 1); }
    for (let i = 0; i < 7; i++) drip(P, r() * U, r() < 0.5 ? 2 : 258, 8 + r() * 18, 60 + r() * 120, 0.06); for (let i = 0; i < 4; i++) P.blob(r() * U, r() * U, 12, 9, r, [206, 202, 198], 112, 1, 7); return { brush: 0.028, fine: 0.018 };
  },
  stone: (P, r) => { ashlar(P, r, 4, 2, 8, 14); return { soft: 4, k: 0.45, gain: 1.02 }; },
  metal: (P, r) => {
    P.start([168, 172, 178], 60);
    for (const [x, y, w, h] of [[0, 0, 256, 320], [256, 0, 256, 320], [128, 320, 256, 192], [384, 320, 256, 192]]) {
      const c = shadeOf(r, 0.93, 0.01, [228, 233, 238]); P.rr(x + 3, y + 3, w - 6, h - 6, 12, vg(y, y + h, mul(c, 1.04), mul(c, 0.93)), 140, 1);
      for (let i = 0; i < 5; i++) for (const t of [20, h - 20]) P.ell(x + 22 + i * (w - 44) / 4, y + t, 6.5, 6.5, 0, [236, 240, 244], 215, 1); for (let i = 0; i < 4; i++) { const a = x + 30 + r() * (w - 80), b = y + 50 + r() * (h - 100); P.line([[a, b], [a + 16 + r() * 22, b - 8 - r() * 10]], 2.4, [255, 255, 255, 0.5]); }
    } return { soft: 3, k: 0.55, gain: 1.02 };
  },
  wood: (P, r) => { planks(P, r, 5); return { gain: 1.05, soft: 3 }; },
  bark: (P, r) => {
    P.start([138, 124, 118], 40);
    for (let i = 0; i < 150; i++) {
      const x = ((i * 0.618) % 1) * U, y = r() * U, l = 70 + r() * 90, w = 13 + r() * 13, t = (r() - 0.5) * 14, c = shadeOf(r, 0.78, 0.07, [242, 232, 220]);
      P.draw((q) => { q.moveTo(x, y - l); q.bezierCurveTo(x + w, y - l * 0.5, x + w + t, y + l * 0.4, x + t, y + l); q.bezierCurveTo(x - w + t, y + l * 0.4, x - w, y - l * 0.5, x, y - l); }, [x - w - 14, y - l, x + w + 14, y + l], hg(x - w, x + w, mul(c, 1.05), mul(c, 0.86)), 90 + r() * 110, 1); P.line([[x - w * 0.3, y - l * 0.5], [x + t * 0.5 - w * 0.2, y], [x + t * 0.7, y + l * 0.4]], 2.4, [110, 90, 84, 0.35]);
    } return { k: 0.5, soft: 3, gain: 1.06 };
  },
  leaf: (P, r) => {
    P.start([150, 178, 160], 20); const cl = []; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) cl.push([(i + (j & 1) * 0.5 + (r() - 0.5) * 0.35) * 128, (j + (r() - 0.5) * 0.35) * 128, r()]); cl.sort((a, b) => a[2] - b[2]);
    for (const [cx, cy, z] of cl) {
      P.soft(cx + 6, cy + 22, 100, 90, [60, 90, 84, 0.3]);
      for (let q = 0; q < 30; q++) {
        const t = q / 30, R = (1 - t) * 66, a = q * 2.4 + z * 6, x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R * 0.85, up = 0.5 - (Math.sin(a) * R) / 150, l = 34 + r() * 14, w = 17 + r() * 5, an = Math.atan2(Math.sin(a) * R + 22, Math.cos(a) * R) + (r() - 0.5) * 0.7, ex = x + Math.cos(an) * l, ey = y + Math.sin(an) * l;
        const k = 0.66 + 0.34 * Math.min(1, up * 0.7 + t * 0.42) + (r() - 0.5) * 0.05, c = [252 * k * (0.82 + 0.16 * up), 252 * Math.min(1, k * 1.03), 238 * k * (0.96 - 0.1 * up)];
        P.draw(leafPath(x, y, l, w, an), [x - l, y - l, x + l, y + l], (v) => { const g = v.createLinearGradient(x, y, ex, ey); g.addColorStop(0, css(mul(c, 0.86))); g.addColorStop(1, css(mul(c, 1.04))); return g; }, 70 + t * 130 + r() * 14, 1); P.line([[x, y], [x + Math.cos(an) * l * 0.8, y + Math.sin(an) * l * 0.8]], 2, [255, 255, 226, 0.42]);
      }
    } return { k: 0.42, ao: 0.75, r: 8, gain: 1.04, big: 0.006 };
  },
  grass: (P, r) => {
    P.start([232, 236, 222]); for (let i = 0; i < 26; i++) P.blob(r() * U, r() * U, 26 + r() * 46, 18 + r() * 30, r, r() < 0.55 ? [255, 255, 226, 0.22] : [150, 190, 160, 0.14]);
    for (let i = 0; i < 230; i++) { const x = r() * U, y = r() * U, n = 3 + (r() * 3 | 0), lit = r() < 0.5; for (let q = 0; q < n; q++) { const a = (q - (n - 1) / 2) * 0.36 + (r() - 0.5) * 0.2, l = 9 + r() * 9; P.line([[x + q * 3, y], [x + q * 3 + Math.sin(a) * l * 0.4, y - l * 0.6], [x + q * 3 + Math.sin(a) * l, y - l]], 2.8, lit ? [255, 255, 224, 0.75] : [158, 190, 148, 0.6]); } }
    return { brush: 0.03, big: 0.012, fine: 0.02, ao: 0, k: 0 };
  },
  sand: (P, r) => {
    P.start([240, 235, 224]); for (let j = 0; j < 16; j++) { const a = 5 + r() * 5, ph = r() * 6, f = (x) => j * 32 + Math.sin(x / U * 12.566 + ph) * a + Math.sin(x / U * 18.85 + j) * 4; wrapLine(P, f, 9, [255, 251, 240, 0.5], 150); wrapLine(P, (x) => f(x) + 9, 7, [196, 176, 160, 0.24], 118); }
    for (let i = 0; i < 26; i++) P.ell(r() * U, r() * U, 2 + r() * 3, 2 + r() * 2, 0, r() < 0.5 ? [255, 252, 246] : [204, 186, 170], 170, 1); return { soft: 5, k: 0.5, brush: 0.02, fine: 0.018, ao: 0.4 };
  },
  asphalt: (P, r) => {
    P.start([226, 226, 228]); for (let i = 0; i < 12; i++) P.blob(r() * U, r() * U, 40 + r() * 60, 26 + r() * 40, r, r() < 0.5 ? [250, 250, 246, 0.25] : [150, 150, 164, 0.14]);
    P.blob(372, 130, 62, 44, r, [196, 197, 203, 0.75], 134, 1, 10, 0.2); P.rr(70, 330, 96, 60, 8, [200, 201, 206, 0.65], 134, 1); crack(P, r, 40, 120, 9, 24, 0.6, [168, 168, 178], 112, 3.4); crack(P, r, 300, 300, 10, 22, 1.4, [168, 168, 178], 112, 3.4); crack(P, r, 430, 420, 6, 20, 2.6, [176, 176, 186], 114, 3);
    for (let i = 0; i < 420; i++) { const s = 1.6 + r() * 2.4; P.ell(r() * U, r() * U, s, s * 0.8, 0, r() < 0.5 ? [250, 250, 250, 0.5] : [172, 172, 184, 0.5]); } return { brush: 0.03, big: 0.01, fine: 0.028, ao: 0.6 };
  },
  sidewalk: (P, r) => {
    P.start([170, 164, 160], 70); for (const [x, y] of [[0, 0], [256, 0], [0, 256], [256, 256]]) { const c = shadeOf(r, 0.92, 0.025, [242, 238, 231]); P.rr(x + 4, y + 4, 248, 248, 9, c, 140 + r() * 8, 1); P.rr(x + 16, y + 16, 224, 224, 14, mul(c, 1.025)); for (let i = 0; i < 3; i++) P.blob(x + 40 + r() * 170, y + 40 + r() * 170, 22 + r() * 26, 14 + r() * 18, r, r() < 0.5 ? [255, 253, 248, 0.4] : [150, 140, 150, 0.1]); }
    crack(P, r, 300, 258, 5, 18, 1.3, [184, 176, 172], 108, 2.6); P.blob(252, 252, 13, 9, r, [184, 176, 170], 80, 1, 7); P.blob(252, 506, 10, 14, r, [184, 176, 170], 80, 1, 7); return { soft: 3, brush: 0.024, fine: 0.018 };
  },
  cobble: (P, r) => {
    P.start([176, 164, 152], 60); const n = 12, q = U / n, used = new Uint8Array(n * n), K = [[3, 2], [2, 2], [4, 2], [2, 3], [3, 3], [2, 1], [1, 2], [1, 1]], tone = [[246, 234, 214], [240, 226, 210], [232, 226, 216], [248, 240, 224], [236, 216, 200]], g = 4, jj = () => (r() - 0.5) * 3;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      if (used[j * n + i]) continue; const s0 = (r() * 5) | 0, cells = (w, h) => { const a = []; for (let b = 0; b < h; b++) for (let e = 0; e < w; e++) a.push(((j + b) % n) * n + (i + e) % n); return a; };
      const [w, h] = K.map((_, t) => K[t < 5 ? (s0 + t) % 5 : t]).find(([a, b]) => cells(a, b).every((v) => !used[v])); for (const v of cells(w, h)) used[v] = 1;
      const x = i * q, y = j * q, X = x + w * q, Y = y + h * q, c = shadeOf(r, 0.9, 0.03, tone[(r() * 5) | 0]), p = [[x + g + jj(), y + g + jj()], [X - g + jj(), y + g + jj()], [X - g + jj(), Y - g + jj()], [x + g + jj(), Y - g + jj()]];
      P.draw((z) => { z.moveTo((p[3][0] + p[0][0]) / 2, (p[3][1] + p[0][1]) / 2); for (let v = 0; v < 4; v++) z.arcTo(p[v][0], p[v][1], p[(v + 1) % 4][0], p[(v + 1) % 4][1], 11); z.closePath(); }, [x, y, X, Y], vg(y, Y, mul(c, 1.03), mul(c, 0.95)), 130 + r() * 30, 1); if (r() < 0.6) P.blob(x + w * q * 0.45, y + h * q * 0.42, w * q * 0.28, h * q * 0.2, r, [255, 251, 240, 0.35]);
    } return { soft: 3, gain: 1.02 };
  },
  rooftar: (P, r) => {
    P.start([232, 229, 224]); for (let j = 0; j < 4; j++) P.band(j * 128, 128, shadeOf(r, 0.94, 0.02, [236, 233, 228]), 120, 1);
    for (let j = 0; j < 4; j++) { const y = j * 128; wrapLine(P, (x) => y + Math.sin(x / U * 18.85 + j * 2) * 1.6, 9, [242, 240, 236], 168); P.rr(((j * 0.37 + 0.1) % 1) * U, y + 4, 7, 120, 3, [242, 240, 236], 160, 1); }
    for (let i = 0; i < 5; i++) { const x = r() * U, y = r() * U, s = 34 + r() * 40; P.blob(x, y, s * 1.3, s, r, [140, 134, 150, 0.1]); P.blob(x, y, s, s * 0.74, r, [140, 134, 150, 0.08]); } P.rr(330, 180, 74, 50, 5, [214, 211, 210], 150, 1); P.rr(90, 420, 54, 60, 5, [218, 215, 212], 150, 1);
    for (let i = 0; i < 120; i++) P.ell(r() * U, r() * U, 2.4, 2, 0, r() < 0.5 ? [255, 254, 250, 0.7] : [184, 178, 180, 0.7]); return { brush: 0.03, fine: 0.02, sy: 5 };
  },
  rooftile: (P, r) => {
    P.start([130, 110, 110], 30); const rows = 5, cols = 6, h = U / rows, w = U / cols, T = Array.from({ length: rows * cols }, () => shadeOf(r, 0.8, 0.07, [244, 236, 228]));
    for (let j = rows; j >= -1; j--) for (let i = 0; i < cols; i++) {            // lowest row first: every row lies over the one below it
      const c = T[((j + rows) % rows) * cols + i], x = i * w, y = j * h, y1 = y + h + 16, f = (q) => { q.moveTo(x + 2, y - 10); q.lineTo(x + w - 2, y - 10); q.lineTo(x + w - 2, y1 - 22); q.quadraticCurveTo(x + w / 2, y1 + 16, x + 2, y1 - 22); q.closePath(); };
      P.draw(f, [x + 2, 1, x + w - 2, U - 1], hg(x, x + w, mul(c, 0.82), mul(c, 1.04), mul(c, 1.02), mul(c, 0.9), mul(c, 0.7)), vg(y, y1, [90, 255, 0], [190, 255, 0])); P.draw((q) => q.ellipse(x + w * 0.42, y + h * 0.75, w * 0.18, h * 0.2, 0, 0, 7), [x + 2, 1, x + w - 2, U - 1], [255, 250, 238, 0.2]);
    } return { k: 0.7, ao: 1.1, sy: 12, sx: 2, gain: 1.06 };
  },
  rock: (P, r) => {
    const S = P.size, A = P.c.createImageData(S, S), B = P.g.createImageData(S, S), wob = F.big, res = [0, 0, 0], mk = (n) => Array.from({ length: n * n }, (_, i) => ({ x: ((i % n) + 0.15 + r() * 0.7) / n, y: (((i / n) | 0) + 0.15 + r() * 0.7) / n, gx: (r() - 0.5) * 2, gy: (r() - 0.5) * 2, t: r(), u: r() })), L1 = mk(4), L2 = mk(8);
    const near = (pts, n, x, y) => { const ci = Math.floor(x * n), cj = Math.floor(y * n); let d1 = 9, d2 = 9, b = null, bx = 0, by = 0; for (let j = cj - 1; j <= cj + 1; j++) for (let i = ci - 1; i <= ci + 1; i++) { const p = pts[((j + n) % n) * n + ((i + n) % n)], dx = x - p.x - Math.floor(i / n), dy = y - p.y - Math.floor(j / n), d = dx * dx + dy * dy * 1.5; if (d < d1) { d2 = d1; d1 = d; b = p; bx = dx; by = dy; } else if (d < d2) d2 = d; } res[0] = (Math.sqrt(d2) - Math.sqrt(d1)) * n; res[1] = bx * n; res[2] = by * n; return b; };
    for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i += 4) {
      const q = wob[i >> 2] * 0.012, X = (x / S + q + 1) % 1, Y = (y / S - q + 1) % 1, a = near(L1, 4, X, Y), e1 = Math.min(1, res[0] * 5), pa = a.gx * res[1] + a.gy * res[2], b = near(L2, 8, X, Y), e2 = Math.min(1, res[0] * 4), l2 = -(b.gx * res[1] + b.gy * res[2]) * 0.06 + (b.t - 0.5) * 0.07;
      const v = 222 * (1 - pa * 0.12 + (a.t - 0.5) * 0.16 + l2) * (0.93 + 0.07 * e1), h = a.u - 0.5; A.data[i] = v * (1.03 + h * 0.05); A.data[i + 1] = v; A.data[i + 2] = v * (0.97 - h * 0.07); B.data[i] = 60 + ((0.5 + pa * 0.3 + (a.t - 0.5) * 0.2) * 0.8 + 0.12 * e1 + 0.1 * e2 * b.t) * 150; A.data[i + 3] = B.data[i + 1] = B.data[i + 3] = 255;
    }
    P.start(W); P.c.putImageData(A, 0, 0); P.g.putImageData(B, 0, 0); for (let i = 0; i < 4; i++) crack(P, r, r() * U, r() * U, 6, 20, r() * 6, [150, 136, 138, 0.5], null, 3); return { k: 0.8, soft: 4, r: 16, ao: 0.8, brush: 0.035, gain: 1.04 };
  },
  dirt: (P, r) => { P.start([226, 218, 208]); for (let i = 0; i < 40; i++) P.blob(r() * U, r() * U, 18 + r() * 40, 12 + r() * 26, r, r() < 0.5 ? [255, 246, 230, 0.25] : [140, 116, 116, 0.14]); for (let i = 0; i < 70; i++) { const s = 4 + r() * 9; P.blob(r() * U, r() * U, s * 1.3, s, r, shadeOf(r, 0.8, 0.04, [246, 240, 230]), 160 + r() * 50, 1, 7); } return { brush: 0.05, fine: 0.03, gain: 1.04 }; },
  stripe: (P) => {
    P.start([244, 240, 232], 128, 0); const x = P.c; P.g.fillStyle = hm(134, 1); P.g.fillRect(256, 0, 256, U); x.fillStyle = css([242, 240, 238]); x.fillRect(256, 0, 256, U);
    for (const a of [0, 256, 512]) { x.fillStyle = hg(a - 22, a + 22, [...SH, 0], [...SH, 0.16], [...SH, 0])(x); x.fillRect(a - 22, 0, 44, U); } for (const a of [128, 384]) { x.fillStyle = hg(a - 90, a + 70, [255, 255, 255, 0], [255, 255, 255, 0.5], [255, 255, 255, 0])(x); x.fillRect(a - 90, 0, 160, U); } return { brush: 0.02, big: 0.006, ao: 0.3 };
  },
  rope: (P, r) => {
    P.start([130, 108, 92], 20); const n = 3, w = U / n, bar = (x, t0, t1, c, h) => P.draw((q) => { q.moveTo(x + t0 * w + w, -2); q.lineTo(x + t1 * w + w, -2); q.lineTo(x + t1 * w, U + 2); q.lineTo(x + t0 * w, U + 2); q.closePath(); }, [x + t0 * w, 1, x + t1 * w + w, U - 1], c, h, 1);
    const C = Array.from({ length: n }, () => shadeOf(r, 0.92, 0.04, [246, 234, 214])); for (let i = 0; i < n; i++) { for (const [a, b, k, h] of [[0.04, 0.96, 0.82, 80], [0.12, 0.86, 0.94, 120], [0.2, 0.72, 1.03, 165], [0.28, 0.56, 1.1, 190]]) bar(i * w, a, b, mul(C[0], k), h); for (let q = 0; q < 6; q++) { const t = 0.12 + q * 0.13; bar(i * w, t, t + 0.03, q & 1 ? [255, 246, 226, 0.4] : [134, 104, 84, 0.4], null); } }
    return { soft: 5, k: 0.5, gain: 1.04 };
  },
  pitch: (P, r) => { P.start([232, 236, 222]); const x = P.c; for (const i of [0, 2]) { x.fillStyle = css([252, 255, 228]); x.fillRect(i * 128, 0, 128, U); x.fillStyle = css([206, 220, 202]); x.fillRect(i * 128 + 128, 0, 128, U); } for (let i = 0; i < 900; i++) { const a = r() * U, b = r() * U, d = 6 + r() * 12; P.line([[a, b], [a + (r() - 0.5) * 3, b - d]], 2.4, r() < 0.5 ? [255, 255, 226, 0.4] : [160, 190, 160, 0.3]); } return { k: 0, ao: 0, brush: 0.02, fine: 0.02 }; },
  corrugated: (P, r) => {
    P.start(W); const n = 10, w = U / n; for (let i = 0; i < n; i++) { const x = i * w; P.c.fillStyle = hg(x, x + w, [176, 178, 186], [214, 216, 220], [250, 250, 248], [244, 243, 241], [212, 213, 218], [176, 178, 186])(P.c); P.c.fillRect(x, 0, w + 1, U); }
    for (const y of [0, 256]) { P.band(y - 5, 10, [255, 255, 255, 0.35], 180, 1); under(P, -10, y + 4, U + 20, 16, 0.28); for (let i = 0; i < n; i += 2) P.ell((i + 0.45) * w, y - 14, 5, 5, 0, [220, 220, 222], 210, 1); } for (let i = 0; i < 6; i++) drip(P, r() * U, r() < 0.5 ? 4 : 260, 14, 60 + r() * 80, 0.1); return { brush: 0.02, gain: 1.02 };
  },
  thatch: (P) => {
    P.start([150, 130, 108], 30); const n = 4, h = U / n;
    for (let j = n; j >= 0; j--) { const r = rng(50 + (j % n)); for (let i = 0; i < 130; i++) { const x = r() * U, y = j * h - h - 10, l = h * 1.02 + r() * 34, b = (r() - 0.5) * 24; P.draw((q) => { q.moveTo(x, y); q.quadraticCurveTo(x, y + l * 0.6, x + b, y + l); }, [x - 20, 1, x + 20, U - 1], shadeOf(r, 0.74, 0.08, [250, 238, 212]), 80 + r() * 60 + (i / 130) * 70, 1, 5 + r() * 5); } }
    return { k: 0.5, ao: 1, gain: 1.06 };
  },
  crate: (P, r) => {
    planks(P, r, 5, false); const X = P.c, G = P.g, c = [240, 226, 206];
    const bd = (x, y, w, h, hh, v) => { const c2 = shadeOf(r, 0.94, 0.03, [244, 232, 212]); P.rr(x, y, w, h, 6, v ? hg(x, x + w, mul(c2, 1.04), mul(c2, 0.93)) : vg(y, y + h, mul(c2, 1.04), mul(c2, 0.93)), hh, 1); for (let i = 1; i < 5; i++) { const t = i / 5; P.line(v ? [[x + w * t, y + 8], [x + w * t + 3, y + h / 2], [x + w * t, y + h - 8]] : [[x + 8, y + h * t], [x + w / 2, y + h * t + 3], [x + w - 8, y + h * t]], 2.4, i & 1 ? [120, 88, 70, 0.28] : [255, 248, 232, 0.4]); } };
    for (const [q, f] of [[X, vg(214, 298, mul(c, 1.04), mul(c, 0.9))(X)], [G, hm(190, 1)]]) { q.save(); q.translate(256, 256); q.rotate(-Math.PI / 4); q.translate(-256, -256); q.fillStyle = f; q.beginPath(); q.roundRect(-60, 214, 632, 84, 6); q.fill(); } X.strokeStyle = 'rgba(120,88,70,.3)'; X.lineWidth = 2.6; for (const y of [232, 250, 268, 284]) { X.beginPath(); X.moveTo(-60, y); X.quadraticCurveTo(256, y + 7, 572, y); X.stroke(); } X.restore(); G.restore();
    bd(0, 0, U, 84, 225); bd(0, U - 84, U, 84, 225); bd(0, 84, 84, U - 168, 222, 1); bd(U - 84, 84, 84, U - 168, 222, 1); for (const x of [26, 58, 454, 486]) for (const y of [28, 60, 452, 484]) P.ell(x, y, 6, 6, 0, [150, 138, 130], 190, 1); return { soft: 3, k: 0.6, sy: 12, sx: 7, r: 12 };
  },
  solar: (P, r) => { P.start([176, 182, 186], 200, 0); P.rr(16, 16, 480, 480, 6, [34, 52, 84], 110, 0); for (let j = 0; j < 6; j++) for (let i = 0; i < 4; i++) { const x = 22 + i * 118, y = 22 + j * 78.5, k = 0.9 + r() * 0.2; P.rr(x, y, 113, 74, 7, vg(y, y + 74, mul([64, 98, 148], k), mul([38, 62, 106], k)), 130, 0); for (const a of [36, 74]) P.rr(x + a, y, 3, 74, 1, [120, 150, 186, 0.6]); } return { k: 0.4, ao: 0.7 }; },

  // ---- facades: one bay x one floor
  win_plaster: (P, r) => {
    plaster(P, r); under(P, 136, 78, 252, 70, 0.22); recess(P, 150, 96, 212, 292); jambs(P, 136, 346, 92, 30, 294); sash(P, 166, 100, 180, 284, 2, 2);
    under(P, 124, 98, 270, 34, 0.35); st(P, 118, 62, 276, 40, 222); st(P, 108, 50, 296, 16, 240, mul(CREAM, 1.03)); st(P, 232, 42, 48, 66, 246, mul(CREAM, 1.04)); sill(P, 114, 382, 284, 28); return { brush: 0.028 };
  },
  win_brick: (P, r) => {
    bricks(P, r, 5, 12); recess(P, 150, 96, 212, 292); sash(P, 156, 100, 200, 286, 1, 2, 13); under(P, 136, 96, 242, 40, 0.4);
    for (let i = 0; i < 3; i++) st(P, 122 + i * 89.5, 54, 88, 46, 214 + i, mul(CREAM, 0.95 + r() * 0.08)); st(P, 114, 46, 284, 13, 236, mul(CREAM, 1.02)); sill(P, 120, 384, 272, 26); return { gain: 1.04 };
  },
  win_arch: (P, r) => {
    bricks(P, r, 5, 12); const cx = 256, cy = 186, R = 100, box = [60, 20, 450, 392], arch = (e) => (q) => { q.moveTo(cx - R - e, 388); q.lineTo(cx - R - e, cy); q.arc(cx, cy, R + e, Math.PI, 0); q.lineTo(cx + R + e, 388); q.closePath(); };
    P.draw(arch(0), box, [60, 54, 52], 60, 0); P.draw(arch(-5), box, vg(90, 388, mul(DARK, 1.1), mul(DARK, 0.95)), 118, 0);
    P.draw((q) => { q.moveTo(cx - 84, cy - 4); q.arc(cx, cy - 4, 84, Math.PI, -Math.PI / 2 - 0.06); q.lineTo(cx - 5, cy - 4); q.closePath(); q.moveTo(cx + 5, cy - 4); q.lineTo(cx + 5, cy - 88); q.arc(cx, cy - 4, 84, -Math.PI / 2 + 0.06, 0); q.closePath(); }, box, vg(100, 184, G1, [82, 120, 148]), 74, 0);
    for (const s of [0, 1]) for (const t of [0, 1]) glass(P, cx - 84 + s * 89, 192 + t * 94, 79, 84, t ? [72, 106, 134] : [92, 130, 156], t ? G2 : [70, 104, 132]);
    for (let i = 0; i < 9; i++) { const a0 = Math.PI * (1 + i / 9) + 0.012, a1 = Math.PI * (1 + (i + 1) / 9) - 0.012, key = i === 4, c = mul(CREAM, 0.93 + r() * 0.1); P.draw((q) => { q.arc(cx, cy, R + (key ? 54 : 38), a0, a1); q.arc(cx, cy, R - 4, a1, a0, true); q.closePath(); }, box, vg(40, 200, mul(c, 1.06), mul(c, 0.93)), key ? 244 : 216, 0); }
    for (const x of [cx - R - 44, cx + R - 2]) st(P, x, cy + 2, 46, 22, 226); sill(P, 124, 384, 264, 26); return { gain: 1.04 };
  },
  win_shutter: (P, r) => {
    plaster(P, r); const g = [122, 142, 96]; recess(P, 160, 108, 192, 272); sash(P, 162, 108, 188, 272, 2, 3, 12, [226, 218, 202]); st(P, 150, 84, 212, 28, 218, [214, 198, 172]); under(P, 152, 110, 208, 30, 0.35);
    for (const x of [72, 360]) { under(P, x + 4, 388, 88, 30, 0.3); P.rr(x, 100, 82, 290, 6, vg(100, 390, mul(g, 1.08), mul(g, 0.92)), 205, 0); for (const [y, h] of [[114, 126], [252, 124]]) { P.rr(x + 11, y, 60, h, 3, mul(g, 0.72), 150, 0); for (let i = 0; i < 8; i++) P.rr(x + 11, y + 2 + i * 15.5, 60, 12, 3, vg(y + i * 15.5, y + i * 15.5 + 14, mul(g, 1.16), mul(g, 0.9)), 190, 0); } }
    sill(P, 148, 378, 216, 26); return { brush: 0.028 };
  },
  win_balcony: (P, r) => {
    plaster(P, r); P.rr(136, 66, 240, 445, 3, [60, 54, 52], 60, 0); jambs(P, 112, 366, 62, 34, 449); P.rr(144, 70, 224, 441, 2, vg(70, 512, [104, 88, 74], [84, 70, 62]), 118, 0);
    for (const x of [156, 262]) { glass(P, x, 82, 94, 60, G1, [88, 126, 152]); glass(P, x, 158, 94, 246, [94, 134, 160], G2); P.rr(x, 418, 94, 78, 4, [112, 94, 78], 100, 0); P.rr(x + 10, 428, 74, 58, 4, [126, 106, 88], 140, 0); } for (const x of [246, 266]) P.ell(x, 300, 5, 9, 0, [206, 170, 96], 220, 0);
    under(P, 110, 68, 296, 40, 0.36); st(P, 102, 38, 308, 32, 226); st(P, 92, 26, 328, 15, 244, mul(CREAM, 1.03)); return { brush: 0.028 };
  },
  win_stone: (P, r) => {
    ashlar(P, r, 6, 3); const c = [226, 216, 198]; for (const x of [58, 274]) { recess(P, x, 74, 180, 330); sash(P, x + 8, 84, 164, 316, 2, 2, 10, DARK, [0.32, 0.68]); under(P, x, 74, 184, 34, 0.4); } st(P, 34, 40, 444, 36, 206, c); st(P, 26, 28, 460, 14, 232, mul(c, 1.03)); sill(P, 40, 400, 432, 24, c); return {};
  },
  win_office: (P, r) => {
    P.start([238, 237, 234], 150, 1); P.band(96, 262, [92, 92, 90], 110, 0); for (let i = 0; i < 4; i++) { glass(P, i * 128 + 6, 104, 116, 196, [126, 170, 194], [66, 104, 136]); glass(P, i * 128 + 6, 308, 116, 42, [74, 110, 140], [58, 90, 120]); } for (let i = 0; i < 4; i++) P.rr(i * 128 - 5, 92, 10, 268, 1, hg(i * 128 - 5, i * 128 + 5, [236, 236, 236], [196, 198, 204]), 190, 1);
    P.band(84, 14, vg(84, 98, [226, 226, 226], [196, 196, 202]), 190, 1); P.band(354, 18, [250, 249, 246], 225, 1); under(P, -10, 370, U + 20, 34, 0.2); for (const x of [0, 256]) P.rr(x - 2, 372, 4, 224, 1, [186, 184, 186], 110, 1); for (let i = 0; i < 4; i++) drip(P, 20 + r() * 470, 372, 8, 60 + r() * 40, 0.07); return {};
  },
  win_glass: (P) => { P.start([222, 226, 230], 170, 1); const w = U / 3; for (let i = 0; i < 3; i++) { const k = [1, 0.95, 1.04][i]; glass(P, i * w + 6, 8, w - 12, 366, mul([122, 168, 194], k), mul([70, 112, 146], k)); P.rr(i * w + 6, 386, w - 12, 118, 3, vg(386, 504, mul([84, 124, 152], k), mul([64, 100, 130], k)), 90, 0); } return { k: 0.4, sx: 3, sy: 5, brush: 0.02 }; },
  win_deco: (P) => {
    P.start([234, 229, 220], 190, 1);
    for (const x of [62, 278]) {
      P.draw((q) => q.rect(x, 0, 172, U), [x, 1, x + 172, U - 1], [196, 188, 180], 70, 1); P.rr(x, 394, 172, 204, 1, vg(394, 598, [214, 206, 196], [188, 180, 174]), 120, 1);
      for (const [a, b, h, c] of [[8, 0, 150, 226], [34, 24, 172, 236], [60, 48, 190, 246]]) { const y = 594 - b; P.poly([[x + a, y], [x + a, y - 96 + b], [x + 86, y - 150 + b * 1.4], [x + 172 - a, y - 96 + b], [x + 172 - a, y]], [c, c * 0.98, c * 0.94], h, 1); } sash(P, x + 6, 92, 160, 298, 2, 2, 11, [86, 80, 74], [0.42, 0.58]); under(P, x, 92, 176, 26, 0.35); under(P, x - 2, 388, 180, 26, 0.3);
    }
    for (const [x, w, h] of [[-62, 124, 230], [-36, 72, 250], [234, 44, 226], [246, 20, 248]]) P.draw((q) => q.rect(x, -8, w, U + 16), [x, 1, x + w, U - 1], hg(x, x + w, [250, 246, 238], [242, 237, 228], [212, 205, 198]), h, 1); return { sx: 8, r: 11 };
  },
  win_blank: (P, r) => { plaster(P, r); P.band(499, 12, [246, 243, 238], 165, 1); return { brush: 0.03 }; },

  shop_a: (P, r) => {
    P.start([240, 234, 224], 170, 1); const lit = [250, 245, 236]; P.band(0, 14, lit, 230, 1); P.rr(26, 30, 460, 58, 5, [226, 219, 210], 140, 1); P.rr(34, 37, 444, 44, 5, [246, 240, 231], 160, 1); P.band(92, 16, lit, 225, 1); under(P, -10, 106, 532, 26, 0.3);
    P.rr(28, 122, 456, 278, 6, [84, 58, 44], 60, 0); P.rr(36, 130, 440, 262, 3, vg(130, 392, [246, 196, 118], [176, 104, 60]), 80, 0); for (const x of [140, 256, 372]) { P.soft(x, 176, 74, 74, [255, 236, 170, 0.75]); P.draw((q) => { q.moveTo(x - 20, 172); q.quadraticCurveTo(x, 138, x + 20, 172); q.closePath(); }, [x - 20, 130, x + 20, 174], [120, 92, 66], 130, 0); P.ell(x, 173, 9, 5, 0, [255, 246, 206], 130, 0); }
    for (const y of [258, 326]) { goods(P, r, 42, 470, y, FRUIT, 11.5); P.rr(36, y, 440, 11, 2, vg(y, y + 11, [186, 132, 82], [132, 88, 56]), 130, 0); under(P, 34, y + 10, 448, 24, 0.35); } goods(P, r, 42, 470, 392, FRUIT, 14);
    for (const x of [176, 326]) P.rr(x, 122, 12, 278, 3, hg(x, x + 12, [246, 240, 230], [210, 202, 194]), 200, 1); P.rr(28, 204, 456, 9, 2, [236, 229, 219], 196, 1); P.rr(18, 398, 476, 20, 5, lit, 225, 1); under(P, 18, 416, 480, 22, 0.3);
    for (const x of [30, 186, 342]) { P.rr(x, 432, 140, 60, 5, [216, 209, 201], 140, 1); P.rr(x + 9, 440, 122, 44, 5, [242, 236, 227], 178, 1); } P.band(498, 13, [214, 206, 198], 190, 1); return { sx: 3 };
  },
  shop_b: (P, r) => {
    P.start([238, 235, 230], 170, 1); const lit = [250, 247, 242]; P.band(0, 12, lit, 230, 1); P.band(86, 14, lit, 222, 1); under(P, -10, 98, 532, 26, 0.3);
    for (const x of [22, 264]) {
      P.rr(x, 112, 226, 290, 5, [74, 70, 68], 70, 0); glass(P, x + 9, 121, 208, 272, [108, 148, 170], [60, 92, 118]); P.soft(x + 113, 200, 100, 70, [232, 196, 136, 0.5]); P.rr(x + 9, 336, 208, 57, 2, vg(336, 393, [132, 106, 84], [98, 78, 66]), 80, 0);
      for (let i = 0; i < 3; i++) { const X = x + 24 + i * 64, c = FRUIT[(r() * 6) | 0]; goods(P, r, X - 2, X + 58, 326, [c], 10); P.rr(X, 322, 52, 44, 5, vg(322, 366, [198, 150, 98], [142, 100, 64]), 120, 0); } P.rr(x + 14, 240, 198, 7, 2, [144, 116, 90], 110, 0); goods(P, r, x + 18, x + 206, 241, FRUIT, 8);
    }
    P.rr(10, 400, 492, 18, 5, lit, 226, 1); under(P, 12, 416, 494, 22, 0.3); for (const x of [24, 266]) P.rr(x, 430, 222, 62, 5, [226, 222, 217], 150, 1); P.band(498, 13, [212, 207, 202], 190, 1); return { sx: 3 };
  },
  shop_door: (P) => {
    P.start([238, 234, 227], 170, 1); const lit = [250, 246, 239]; P.band(0, 12, lit, 230, 1); P.band(86, 14, lit, 222, 1); under(P, -10, 98, 532, 26, 0.3); P.band(498, 13, [212, 207, 200], 190, 1);
    for (const x of [26, 406]) { P.rr(x, 118, 80, 284, 4, [74, 70, 68], 70, 0); glass(P, x + 8, 126, 64, 268, [108, 148, 170], [60, 92, 118]); P.rr(x, 428, 80, 64, 5, [220, 215, 208], 146, 1); P.rr(x - 8, 400, 96, 14, 4, lit, 220, 1); }
    P.rr(126, 112, 260, 399, 5, [70, 62, 60], 50, 0); glass(P, 138, 122, 236, 56, [112, 152, 174], [84, 122, 148]); P.rr(126, 182, 260, 12, 2, [228, 222, 214], 170, 1);
    for (const x of [138, 259]) { P.rr(x, 198, 115, 306, 4, vg(198, 504, [240, 234, 226], [214, 207, 200]), 140, 1); P.rr(x + 14, 214, 87, 200, 4, [74, 70, 68], 80, 0); glass(P, x + 19, 219, 77, 190, [104, 144, 166], [58, 88, 114]); P.rr(x + 14, 430, 87, 58, 4, [208, 201, 194], 110, 1); P.rr(x + 21, 437, 73, 44, 4, [236, 230, 222], 150, 1); } for (const x of [242, 263]) P.rr(x, 330, 7, 64, 3, vg(330, 394, [232, 198, 120], [172, 130, 70]), 225, 0); return { sx: 3 };
  },
  door_apt: (P, r) => {
    plaster(P, r); const c = [146, 94, 62]; recess(P, 160, 96, 192, 400); jambs(P, 124, 344, 92, 44, 388); for (const x of [124, 344]) for (const y of [190, 288, 386]) P.rr(x, y, 44, 4, 1, [176, 164, 146], 120, 0);
    P.rr(168, 104, 176, 60, 3, [90, 72, 60], 100, 0); P.rr(177, 112, 158, 44, 3, vg(112, 156, [240, 200, 130], [206, 146, 84]), 74, 0); P.rr(168, 170, 176, 300, 4, hg(168, 344, mul(c, 1.06), mul(c, 0.94)), 130, 0); for (const x of [182, 262]) for (const [y, h] of [[184, 110], [306, 60], [378, 80]]) { P.rr(x, y, 68, h, 4, mul(c, 0.72), 90, 0); P.rr(x + 7, y + 7, 54, h - 14, 4, vg(y, y + h, mul(c, 1.16), mul(c, 0.96)), 140, 0); } P.ell(332, 336, 7, 7, 0, [226, 184, 96], 230, 0); P.rr(236, 296, 40, 8, 3, [214, 172, 92], 200, 0);
    under(P, 118, 92, 286, 34, 0.36); st(P, 112, 60, 288, 34, 224); st(P, 100, 46, 312, 17, 244, mul(CREAM, 1.03)); st(P, 118, 470, 276, 20, 225, [206, 196, 180]); st(P, 92, 490, 328, 21, 240, [216, 206, 190]);
    for (const x of [82, 430]) { P.soft(x, 214, 62, 62, [255, 224, 150, 0.5]); P.rr(x - 5, 176, 10, 16, 2, [70, 64, 62], 200, 0); P.rr(x - 15, 190, 30, 44, 7, vg(190, 234, [255, 238, 182], [246, 196, 108]), 220, 0); for (const y of [184, 232]) P.rr(x - 17, y, 34, 9, 4, [70, 64, 62], 235, 0); } return { brush: 0.028 };
  },
  garage: (P, r) => {
    plaster(P, r); const x = 52, w = 408; P.rr(x, 92, w, 419, 3, [60, 54, 52], 60, 0); for (const a of [30, 454]) st(P, a, 88, 28, 423, 190, [204, 196, 184]); for (let i = 0; i < 14; i++) { const y = 100 + i * 29, k = 0.95 + r() * 0.07; P.rr(x + 8, y, w - 16, 27, 5, (q) => { const g = q.createLinearGradient(0, y, 0, y + 27); g.addColorStop(0, css(mul([176, 178, 176], k))); g.addColorStop(0.35, css(mul([204, 204, 198], k))); g.addColorStop(1, css(mul([150, 150, 150], k))); return g; }, 120, 0); }
    P.rr(x + 8, 486, w - 16, 22, 3, [128, 126, 124], 150, 0); P.rr(236, 464, 40, 12, 4, [92, 88, 86], 200, 0); for (let i = 0; i < 5; i++) drip(P, x + 30 + r() * 340, 110, 14, 120 + r() * 160, 0.12); under(P, 32, 88, 454, 50, 0.42); st(P, 24, 52, 464, 40, 222, [214, 204, 188]); return { brush: 0.028 };
  },
  ...SIGNS,
};

/** Returns { size, data }: RGBA bytes of every tile, layer after layer, row 0 = BOTTOM of the tile (v = 0). size = power of two. */
export function paintTiles(size = 512, own = {}) {      // own = other painters by name (the big city has its own)
  const n = TILE_NAMES.length, data = new Uint8Array(size * size * 4 * n), out = new Uint8ClampedArray(data.buffer), P = new Pad(size); F = fields(P);
  TILE_NAMES.forEach((name, i) => { let o = {}; try { o = (own[name] || PAINT[name] || PAINT.plain)(P, rng(1000 + i * 17)) || {}; } catch (e) { console.error('tile ' + name + ' ' + e.stack); } bake(P, out, i, o, i + 1); });
  F = null; return { size, data };
}
/** The painting helpers, for maps that bring their own tiles. */
export const KIT = { U, rng, css, mul, vg, hg, W, SH, under, drip, crack, bricks, plaster, ashlar, planks, CREAM, DARK, G1, G2, st, glass, sash, sill, recess, jambs, goods, PAINT };
