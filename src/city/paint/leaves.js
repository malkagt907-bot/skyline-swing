// The big city's own painted tiles: leaves, bark, flowers. See index.js.
import { KIT } from '../../island/textures.js';
const { U, css, mul } = KIT;
/** Leaf outline from (x, y), length l, half width w, direction a. */
const outline = (x, y, l, w, a) => { const c = Math.cos(a), s = Math.sin(a), t = (u, v) => [x + c * u - s * v, y + s * u + c * v]; return { t, full: (q) => { q.moveTo(x, y); q.bezierCurveTo(...t(l * 0.18, w * 1.15), ...t(l * 0.62, w * 1.1), ...t(l, 0)); q.bezierCurveTo(...t(l * 0.62, -w * 1.1), ...t(l * 0.18, -w * 1.15), x, y); }, half: (q) => { q.moveTo(x, y); q.bezierCurveTo(...t(l * 0.18, w * 1.15), ...t(l * 0.62, w * 1.1), ...t(l, 0)); q.closePath(); } }; };
/** One painted leaf: shade at the stalk, bright tip, one half lit, midrib and side veins. c = colour, h = height 0..255. */
function leaf(P, x, y, l, w, a, c, h) {
  const o = outline(x, y, l, w, a), e = o.t(l, 0), box = [x - l - 4, y - l - 4, x + l + 4, y + l + 4];
  P.draw(outline(x + 3, y + 7, l, w + 3, a).full, box, [34, 52, 48, 0.42]);
  P.draw(o.full, box, (v) => { const g = v.createLinearGradient(x, y, e[0], e[1]); g.addColorStop(0, css(mul(c, 0.62))); g.addColorStop(0.45, css(mul(c, 0.92))); g.addColorStop(1, css(mul(c, 1.12))); return g; }, h, 1);
  P.draw(o.half, box, [255, 255, 214, 0.2]);
  P.line([[x, y], o.t(l * 0.5, w * 0.06), o.t(l * 0.92, 0)], Math.max(2, l * 0.032), [255, 255, 224, 0.62]);
  for (const q of [0.28, 0.46, 0.64]) for (const s of [-1, 1]) P.line([o.t(l * q, 0), o.t(l * (q + 0.13), s * w * 0.62 * (1.15 - q * 0.6))], Math.max(1.2, l * 0.016), [255, 255, 224, 0.34]);
}
const petals = (P, r, x, y, R, c, h) => {
  const a0 = r() * 6.28; P.ell(x + 3, y + 7, R * 1.05, R * 1.05, 0, [150, 70, 110, 0.26]);
  for (let i = 0; i < 5; i++) { const a = a0 + i * 1.2566; P.ell(x + Math.cos(a) * R * 0.56, y + Math.sin(a) * R * 0.56, R * 0.5, R * 0.38, a, mul(c, 0.94 + r() * 0.1), h + i * 3, 1); P.line([[x, y], [x + Math.cos(a) * R * 0.7, y + Math.sin(a) * R * 0.7]], 2.4, [226, 120, 150, 0.5]); }
  P.ell(x, y, R * 0.2, R * 0.2, 0, [255, 214, 110], h + 26, 0.2);
};
/** name: { m: metres one repeat covers, paint: (P, r) => options for bake() } — a known name replaces the island's tile, a new name adds one. */
export const TILES = {
  /** Many separate leaves in layers: deep ones dark, top ones bright. They hang towards -V (down on a crown). */
  leaf: { m: 2.1, paint: (P, r) => {
    P.start([74, 98, 88], 8); const N = 210;
    for (let i = 0; i < N; i++) {
      const t = i / N, x = ((i * 0.754878) % 1) * U + (r() - 0.5) * 60, y = ((i * 0.569840) % 1) * U + (r() - 0.5) * 40, l = 74 + r() * 34, k = 0.5 + 0.44 * Math.pow(t, 0.8) + (r() - 0.5) * 0.12, warm = r();
      leaf(P, x, y, l, l * (0.23 + r() * 0.05), Math.PI / 2 + (r() - 0.5) * 2.1, [(212 + warm * 42) * k, 252 * k, (196 + (1 - warm) * 44) * k], 30 + t * 185 + r() * 20);
    } return { k: 0.4, ao: 0.62, r: 7, soft: 2, gain: 1.12, big: 0.004, brush: 0.016 };
  } },
  /** One whole leaf: stalk at v 0, tip at v 1, midrib in the middle. Put once on a leaf shape (uv 0..1). */
  leaf_big: { m: 1, paint: (P, r) => {
    P.start([206, 236, 190], 120);
    P.draw((q) => q.rect(0, 0, 256, U), [1, 1, 256, U - 1], (x) => { const g = x.createLinearGradient(0, 0, 256, 0); g.addColorStop(0, 'rgba(150,196,140,.75)'); g.addColorStop(1, 'rgba(150,196,140,0.25)'); return g; });
    P.draw((q) => q.rect(0, 0, U, U), [1, 1, U - 1, U - 1], (x) => { const g = x.createLinearGradient(0, U, 0, 0); g.addColorStop(0, 'rgba(40,80,60,.5)'); g.addColorStop(0.45, 'rgba(40,80,60,.06)'); g.addColorStop(1, 'rgba(255,255,190,.35)'); return g; });
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const y = 520 - i * 58, p = [[256, y], [256 + s * 110, y - 46], [256 + s * 252, y - 128]]; P.line(p.map(([x, z]) => [x, z + 9]), 15, [70, 116, 76, 0.4], 84, 1); P.line(p, 6, [250, 255, 214, 0.8], 176, 1); }
    P.line([[263, U], [262, 256], [260, 0]], 26, [66, 108, 70, 0.45]); P.draw((q) => { q.moveTo(242, U); q.lineTo(252, 0); q.lineTo(260, 0); q.lineTo(270, U); q.closePath(); }, [242, 1, 270, U - 1], [250, 255, 206], 230, 1);
    for (let i = 0; i < 16; i++) P.soft(r() * U, r() * U, 40, 30, r() < 0.5 ? [255, 255, 190, 0.25] : [90, 140, 90, 0.2]);
    return { k: 0.5, ao: 0.6, soft: 2, gain: 1.05 };
  } },
  /** Feather leaf (palm, pine bough): midrib at u 0.5, narrow leaflets running outwards and towards v 1. */
  palm: { m: 1, paint: (P, r) => {
    P.start([112, 146, 106], 30);
    for (let k = 0; k < 2; k++) for (let i = 0; i < 15; i++) for (const s of [-1, 1]) {
      const y = U - ((i + k * 0.5) / 15) * U + (r() - 0.5) * 8, c = 0.78 + k * 0.17 + (r() - 0.5) * 0.14, Q = (d, w) => (q) => { q.moveTo(256, y + d); q.quadraticCurveTo(256 + s * 130, y - 26 - w + d, 256 + s * 268, y - 104 + d); q.quadraticCurveTo(256 + s * 120, y - 8 + w + d, 256, y + 10 + d); q.closePath(); };
      P.draw(Q(8, 10), [0, y - 120, U, y + 34], [60, 92, 64, 0.35]); P.draw(Q(0, 9), [0, y - 120, U, y + 24], (x) => { const g = x.createLinearGradient(256, 0, 256 + s * 256, 0); g.addColorStop(0, css([200 * c, 236 * c, 170 * c])); g.addColorStop(1, css([255 * c, 255 * c, 196 * c])); return g; }, 80 + k * 90 + r() * 20, 1);
      P.line([[256, y + 2], [256 + s * 130, y - 26], [256 + s * 250, y - 96]], 2.4, [255, 255, 220, 0.5]);
    }
    P.draw((q) => q.rect(247, 0, 18, U), [247, 1, 265, U - 1], [255, 250, 190], 240, 1);
    return { k: 0.42, ao: 0.6, r: 7, gain: 1.1 };
  } },
  /** Heaps of five-petal flowers with a few young leaves between. */
  blossom: { m: 1.7, paint: (P, r) => {
    P.start([214, 168, 182], 30);
    for (let i = 0; i < 40; i++) leaf(P, r() * U, r() * U, 60 + r() * 20, 16, r() * 6.28, [176, 214, 130], 40);
    for (let i = 0; i < 150; i++) { const t = i / 150, k = 0.84 + 0.16 * t; petals(P, r, ((i * 0.754878) % 1) * U + (r() - 0.5) * 60, ((i * 0.569840) % 1) * U + (r() - 0.5) * 30, 30 + r() * 13, [255 * k, (236 + r() * 19) * k, (240 + r() * 15) * k], 60 + t * 140); }
    return { k: 0.4, ao: 0.4, r: 7, gain: 1.1 };
  } },
  /** Bark plates with deep grooves between them, running along V, with cracks, wood lines and two knots. */
  bark: { m: 2, paint: (P, r) => {
    P.start([112, 92, 84], 14); const cols = 11, w = U / cols;
    for (let k = 0; k < 2; k++) for (let i = 0; i < cols; i++) {      // long pointed ridges that slip between each other
      const h = 300 + r() * 90, x = (i + 0.5) * w + (r() - 0.5) * 12, y = ((i * 0.382) % 1) * U + k * 256 + (r() - 0.5) * 50, W = w * (0.5 + r() * 0.16), lean = (r() - 0.5) * 34, c0 = 0.84 + r() * 0.16, c = [250 * c0, (230 + r() * 14) * c0, (210 + r() * 20) * c0], n = 7, A = [], B = [];
      for (let q = 0; q <= n; q++) { const t = q / n, f = Math.pow(Math.sin(Math.PI * (0.05 + 0.9 * t)), 0.55) * W, m = x + lean * (t - 0.5) + Math.sin(t * 7 + i) * 5; A.push([m + f + (r() - 0.5) * 7, y + (t - 0.5) * h]); B.unshift([m - f + (r() - 0.5) * 7, y + (t - 0.5) * h]); }
      P.poly(A.concat(B), (q) => { const G = q.createLinearGradient(x - W, 0, x + W, 0); G.addColorStop(0, css(mul(c, 1.1))); G.addColorStop(0.55, css(mul(c, 0.98))); G.addColorStop(1, css(mul(c, 0.7))); return G; }, 120 + r() * 100, 1);
      for (let q = 0; q < 4; q++) { const X = x + W * (q - 1.5) * 0.42, y0 = y - h * (0.38 - r() * 0.2), l = h * (0.3 + r() * 0.4); P.line([[X, y0], [X + (r() - 0.5) * 9, y0 + l * 0.5], [X + (r() - 0.5) * 9 + lean * 0.4, y0 + l]], 2 + r() * 2.4, [112, 88, 78, 0.45], q % 2 ? 92 : null, 1); }
      if (r() < 0.4) { const Y = y + (r() - 0.5) * h * 0.5; P.line([[x - W * 0.8, Y], [x, Y + 6], [x + W * 0.8, Y - 5]], 3.5, [96, 76, 70, 0.7], 60, 1); }
    }
    for (const [x, y, s] of [[150, 170, 0.62]]) { P.ell(x, y, 40 * s, 58 * s, 0.1, [96, 74, 68], 40, 1); P.ell(x, y, 34 * s, 50 * s, 0.1, [226, 204, 182], 215, 1); P.ell(x, y, 22 * s, 35 * s, 0.1, [150, 122, 106], 120, 1); P.ell(x, y, 16 * s, 27 * s, 0.1, [206, 180, 156], 170, 1); P.ell(x, y + 2, 9 * s, 17 * s, 0.1, [70, 52, 50], 16, 1); }
    return { k: 0.55, ao: 0.75, r: 6, soft: 2, gain: 1.14 };
  } },
};
