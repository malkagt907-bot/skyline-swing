// The big city's own painted tiles: walls, windows, shops. See index.js.
// One facade tile = one bay (3 m) x one storey (3.2 m), shop tiles 3 x 4.4 m, 512 x 512 units, y DOWN. Window glass is blue with mask 0
// (the shader finds it that way: blinds, lit rooms, reflections). Curtains, frames and stone keep mask 0 but are never blue.
import { KIT } from '../../island/textures.js';
const { U, vg, hg, mul, SH, under, drip, st, goods } = KIT;
const WHITE = [240, 235, 224], STONE = [226, 215, 194], IRON = [62, 66, 72], TEAL = [54, 98, 100], WARM = [250, 206, 132];
const GA = [158, 204, 226], GB = [66, 112, 150], LEAF = [[96, 150, 78], [124, 176, 88], [70, 124, 74]], BLOOM = [[232, 96, 88], [250, 196, 84], [240, 150, 176], [250, 240, 224]];
const tone = (r, lo, c, hue = 0.08) => { const s = lo + (1 - lo) * r(), t = (r() - 0.5) * 2 * hue; return [c[0] * s * (1 + t * 0.5), c[1] * s, c[2] * s * (1 - t)]; };

/** Small bricks in running bond: every brick its own shade, a few burnt and a few pale ones, light mortar. rows must be even. */
function brickwork(P, r, cols, rows) {
  P.start([226, 214, 200], 88, 0.42); const w = U / cols, h = U / rows, g = Math.max(3, h * 0.15);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const q = r(), x = (i + (j & 1 ? 0.5 : 0)) * w + g / 2 + r() - 0.5, y = j * h + g / 2, bw = w - g, bh = h - g, c = q < 0.09 ? tone(r, 0.86, [176, 160, 164]) : q < 0.2 ? tone(r, 0.92, [255, 246, 232]) : tone(r, 0.8, [246, 236, 228], 0.1);
    P.rr(x, y, bw, bh, 3, vg(y, y + bh, mul(c, 1.05), mul(c, 0.92)), 138 + r() * 30, 1); if (r() < 0.3) P.rr(x + bw * (0.1 + r() * 0.4), y + bh * 0.2, bw * 0.35, bh * 0.3, 2, [255, 250, 240, 0.25]);
  }
  for (let i = 0; i < 5; i++) P.soft(r() * U, r() * U, 70 + r() * 60, 50 + r() * 50, r() < 0.5 ? [90, 64, 70, 0.1] : [255, 240, 220, 0.12]);
}
/** Painted plaster: soft patches, faint trowel marks and rain streaks. Quiet, because it repeats at every window. */
function paintwork(P, r) { P.start(KIT.W, 128, 1); for (let i = 0; i < 5; i++) P.soft(r() * U, r() * U, 70 + r() * 90, 50 + r() * 60, r() < 0.5 ? [255, 253, 246, 0.3] : [160, 144, 156, 0.09]); for (let i = 0; i < 6; i++) { const x = r() * U, y = r() * U; P.line([[x, y], [x + 30, y - 6], [x + 60 + r() * 30, y - 2]], 5, [255, 253, 246, 0.25]); } for (let i = 0; i < 4; i++) drip(P, r() * U, r() * 120, 12 + r() * 16, 150 + r() * 200, 0.035); }

/** Glass with a sky gradient, a darker room below and two slanted reflections. */
function pane(P, x, y, w, h, a = GA, b = GB) {
  P.rr(x, y, w, h, 2, vg(y, y + h, a, b), 60, 0); const s = (u, t, k) => P.poly([[x + w * u, y + h], [x + w * (u + t), y + h], [x + w * Math.min(1, u + t + 0.42), y], [x + w * Math.min(1, u + 0.42), y]], [206, 232, 246, k]); s(0.04, 0.24, 0.24); s(0.36, 0.08, 0.2);
}
/** Curtain hanging on one side (dir 1 = left, -1 = right), gathered at the bottom third. */
function curtain(P, x, y, w, h, dir, c) {
  const e = x + w * dir; P.draw((q) => { q.moveTo(x, y); q.lineTo(e, y); q.bezierCurveTo(e, y + h * 0.4, x + w * 0.45 * dir, y + h * 0.55, x + w * 0.35 * dir, y + h * 0.66); q.quadraticCurveTo(x + w * 0.7 * dir, y + h * 0.8, x + w * 0.6 * dir, y + h); q.lineTo(x, y + h); q.closePath(); }, [Math.min(x, e), y, Math.max(x, e), y + h], hg(x, e, mul(c, 0.86), mul(c, 1.04), mul(c, 0.92)), 72, 0);
  for (const t of [0.3, 0.6]) P.line([[x + w * t * dir, y + 3], [x + w * t * 0.7 * dir, y + h * 0.4], [x + w * t * 0.35 * dir, y + h * 0.64]], 3, [130, 100, 92, 0.35]);
}
/** Leaves and flowers growing out of a box along the bottom of a window. */
function plants(P, r, x, y, w, k = 1) {
  P.rr(x, y - 2, w, 26 * k, 4, vg(y, y + 26 * k, [190, 112, 74], [146, 80, 54]), 200, 0);
  for (let i = 0; i < w / (7 * k); i++) { const a = x + r() * w, b = y - 4 - r() * 24 * k; P.ell(a, b, 9 * k, 7 * k, r() * 3, tone(r, 0.8, LEAF[(r() * 3) | 0]), 170 + r() * 40, 0); }
  const c = BLOOM[(r() * 4) | 0]; for (let i = 0; i < w / (17 * k); i++) P.ell(x + r() * w, y - 8 - r() * 20 * k, 5.5 * k, 5 * k, 0, tone(r, 0.9, c), 225, 0);
}
/** One window: glass, curtains, bars, frame, deep shade under the lintel. o: cols, rows, t bar, f frame colour, cur curtain colour, side 'both' | 'l' | 'r', shade = roller blind height 0..1 */
function win(P, r, x, y, w, h, o = {}) {
  const t = o.t || 8, f = o.f || WHITE, T = o.edge || t * 1.7; P.rr(x - 6, y - 6, w + 12, h + 10, 3, [58, 50, 54], 40, 0); pane(P, x, y, w, h, o.a, o.b);
  if (o.cur) { if (o.side !== 'r') curtain(P, x, y, w * 0.4, h, 1, o.cur); if (o.side !== 'l') curtain(P, x + w, y, w * 0.4, h, -1, o.cur); }
  if (o.net) { P.rr(x, y + h * 0.56, w, h * 0.44, 1, vg(y + h * 0.5, y + h, [246, 240, 230, 0.92], [214, 204, 196, 0.92]), 70, 0); for (let i = 1; i < 9; i++) P.rr(x + (w * i) / 9, y + h * 0.57, 3, h * 0.42, 1, [150, 136, 136, 0.3]); P.rr(x, y + h * 0.555, w, 5, 2, [170, 128, 84], 90, 0); }
  if (o.shade) { const c = o.sc || [236, 222, 190]; P.rr(x, y, w, h * o.shade, 1, vg(y, y + h * o.shade, mul(c, 0.86), mul(c, 1.02)), 76, 0); P.rr(x, y + h * o.shade - 5, w, 6, 2, mul(c, 0.72), 84, 0); }
  P.rr(x, y, w, h * 0.2, 1, vg(y, y + h * 0.2, [40, 34, 52, 0.5], [40, 34, 52, 0])); P.rr(x, y, w * 0.12, h, 1, hg(x, x + w * 0.12, [40, 34, 52, 0.35], [40, 34, 52, 0]));
  const c = o.cols || 2, n = o.rows || 2, bar = (a, b, W, H) => P.rr(a, b, W, H, 2, W > H ? vg(b, b + H, mul(f, 1.06), mul(f, 0.86)) : hg(a, a + W, mul(f, 1.05), mul(f, 0.88)), 150, 0);
  for (let i = 1; i < c; i++) bar(x + (w * i) / c - t / 2, y, t, h); for (let j = 1; j < n; j++) bar(x, y + h * (o.split || j / n) - t / 2, w, t);
  bar(x - 4, y - 4, T, h + 8); bar(x + w + 4 - T, y - 4, T, h + 8); bar(x - 4, y - 4, w + 8, T); bar(x - 4, y + h + 4 - T, w + 8, T);
}
const sillAt = (P, x, y, w, h = 22, c = STONE) => { under(P, x + 4, y + h - 2, w - 8, 44, 0.32); drip(P, x + 10, y + h, 9, 80, 0.12); drip(P, x + w - 20, y + h, 8, 100, 0.1); st(P, x + 9, y + h - 4, w - 18, 10, 180, mul(c, 0.84), 3); st(P, x, y, w, h, 228, c, 5); };
const surround = (P, x, y, w, h, t, c = STONE) => { for (const a of [x - t, x + w]) st(P, a, y - 2, t, h + 4, 186, c, 2); };
const lintel = (P, x, y, w, h, c = STONE, key) => { under(P, x + 4, y + h - 2, w - 8, 30, 0.38); st(P, x, y, w, h, 220, c, 3); st(P, x - 8, y - 11, w + 16, 13, 240, mul(c, 1.04), 4); if (key) st(P, x + w / 2 - 20, y - 16, 40, h + 24, 246, mul(c, 1.05), 4); };
/** Lamp on the wall with a warm glow. */
const lamp = (P, x, y) => { P.soft(x, y + 18, 66, 66, [255, 226, 150, 0.5]); P.rr(x - 5, y - 18, 10, 18, 2, IRON, 200, 0); P.rr(x - 14, y, 28, 40, 7, vg(y, y + 40, [255, 240, 190], [248, 198, 112]), 220, 0); for (const b of [y - 5, y + 38]) P.rr(x - 17, b, 34, 8, 3, IRON, 235, 0); };
const FR = { brush: 0.015, big: 0.005, r: 6, soft: 1.4, k: 0.6 }, BR = { gain: 1.03, r: 5, soft: 1.3, k: 0.55, sy: 5, sx: 3 };

// ---------------------------------------------------------------- shop fronts: a = 1 on the painted wood, the display keeps its colours
const LIT = [252, 248, 240];
/** Painted wooden shop frame: fascia panel on top, moulded base panels below. */
function shopWood(P, low = 412) {
  P.start([232, 228, 220], 160, 1); P.band(0, 12, LIT, 230, 1); P.rr(20, 26, 472, 62, 4, [204, 198, 190], 128, 1); P.rr(27, 32, 458, 50, 4, [240, 235, 226], 158, 1); P.band(94, 16, LIT, 232, 1); under(P, -10, 108, 532, 22, 0.35);
  if (low) { P.band(low - 16, 16, LIT, 232, 1); under(P, -10, low, 532, 16, 0.35); for (const x of [22, 184, 346]) { P.rr(x, low + 14, 144, 68, 3, [190, 184, 178], 120, 1); P.rr(x + 9, low + 21, 126, 54, 3, vg(low + 20, low + 76, [246, 241, 232], [222, 216, 208]), 172, 1); } } P.band(500, 12, [176, 168, 164], 190, 1);
}
/** Warm room behind the glass, lamps hanging in it. */
function room(P, x, y, w, h, a = [255, 214, 142], b = [190, 118, 74], lamps = 3) {
  P.rr(x - 8, y - 8, w + 16, h + 16, 4, [72, 52, 46], 50, 0); P.rr(x, y, w, h, 2, vg(y, y + h, a, b), 70, 0);
  for (let i = 0; i < lamps; i++) { const c = x + (w * (i + 0.5)) / lamps; P.soft(c, y + 48, 70, 66, [255, 244, 194, 0.75]); P.rr(c - 1.5, y, 3, 24, 1, [92, 66, 54], 90, 0); P.draw((q) => { q.moveTo(c - 19, y + 42); q.quadraticCurveTo(c - 14, y + 20, c, y + 20); q.quadraticCurveTo(c + 14, y + 20, c + 19, y + 42); q.closePath(); }, [c - 19, y + 20, c + 19, y + 42], TEAL, 110, 0); P.ell(c, y + 43, 9, 5, 0, [255, 250, 220], 110, 0); }
}
const shelf = (P, x, y, w) => { P.rr(x, y, w, 9, 2, vg(y, y + 9, [206, 150, 96], [146, 98, 62]), 120, 0); under(P, x, y + 8, w, 20, 0.35); };
const sheen = (P, x, y, w, h) => { for (const [u, t, k] of [[0.02, 0.2, 0.2], [0.3, 0.07, 0.16]]) P.poly([[x + w * u, y + h], [x + w * (u + t), y + h], [x + w * (u + t + 0.4), y], [x + w * (u + 0.4), y]], [255, 255, 255, k]); P.rr(x, y, w, h * 0.16, 1, vg(y, y + h * 0.16, [40, 30, 40, 0.42], [40, 30, 40, 0])); };
const bars = (P, xs, y, h, t = 12) => { for (const x of xs) P.rr(x - t / 2, y, t, h, 2, hg(x - t / 2, x + t / 2, LIT, [206, 200, 194]), 205, 1); };
const FOOD = [[232, 124, 50], [222, 76, 58], [246, 200, 76], [140, 176, 82], [226, 104, 100], [244, 226, 176]], CAKE = [[250, 196, 206], [255, 236, 200], [176, 108, 72], [246, 150, 150], [214, 236, 214]];

export const TILES = {
  brick: { m: 2.4, paint: (P, r) => { brickwork(P, r, 6, 16); return BR; } },
  plaster: { m: 4, paint: (P, r) => { paintwork(P, r); for (let i = 0; i < 3; i++) P.soft(r() * U, r() * U, 120, 80, [255, 250, 238, 0.25]); KIT.crack(P, r, 130, 90, 6, 14, 1.2, [176, 160, 156, 0.4], null, 1.6); return { brush: 0.016, big: 0.006, fine: 0.012 }; } },
  win_plaster: { m: 1, paint: (P, r) => {
    paintwork(P, r); surround(P, 154, 102, 204, 290, 26); win(P, r, 160, 106, 192, 282, { cols: 2, rows: 2, split: 0.42, cur: [250, 236, 212], t: 9 }); plants(P, r, 176, 376, 160, 0.8); lintel(P, 120, 64, 272, 38, STONE, true); sillAt(P, 116, 390, 280); return FR;
  } },
  win_brick: { m: 1, paint: (P, r) => {
    brickwork(P, r, 8, 20); win(P, r, 160, 106, 192, 282, { cols: 2, rows: 2, split: 0.5, f: [236, 228, 212], net: true, t: 8 }); under(P, 136, 98, 240, 34, 0.35);
    for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.11, x = 256 + (i - 3) * 38; P.poly([[x - 17, 100], [x + 17, 100], [x + 17 + a * 60 + 3, 56], [x - 17 + a * 60 - 3, 56]], tone(r, 0.92, i === 3 ? [250, 240, 220] : STONE, 0.02), i === 3 ? 240 : 212, 0); } sillAt(P, 128, 390, 256); return BR;
  } },
  win_arch: { m: 1, paint: (P, r) => {
    brickwork(P, r, 8, 20); const cx = 256, cy = 186, R = 98, box = [60, 20, 450, 400], arch = (e) => (q) => { q.moveTo(cx - R - e, 388); q.lineTo(cx - R - e, cy); q.arc(cx, cy, R + e, Math.PI, 0); q.lineTo(cx + R + e, 388); q.closePath(); };
    P.draw(arch(4), box, [58, 50, 54], 44, 0); P.draw(arch(-2), box, vg(90, 388, mul(TEAL, 1.15), mul(TEAL, 0.95)), 140, 0); const d = R - 14;
    P.draw((q) => { q.moveTo(cx - d, cy - 5); q.arc(cx, cy - 5, d, Math.PI, 0); q.closePath(); }, box, vg(90, 184, [170, 214, 232], [118, 168, 198]), 62, 0); for (const a of [-0.55, 0, 0.55]) P.line([[cx, cy - 6], [cx + Math.sin(a) * d * 0.5, cy - 6 - Math.cos(a) * d * 0.5], [cx + Math.sin(a) * d, cy - 6 - Math.cos(a) * d]], 7, TEAL, 150, 0);
    for (const s of [0, 1]) { const x = cx - d + s * (d + 4), w = d - 4; pane(P, x, cy + 6, w, 188, [132, 182, 208], GB); curtain(P, s ? x + w : x, cy + 6, w * 0.7, 188, s ? -1 : 1, [244, 214, 190]); P.rr(x, cy + 96, w, 7, 1, TEAL, 146, 0); } P.rr(cx - d, cy + 6, 2 * d, 30, 1, vg(cy + 6, cy + 36, [40, 34, 52, 0.4], [40, 34, 52, 0]));
    for (let i = 0; i < 11; i++) { const a0 = Math.PI * (1 + i / 11) + 0.012, a1 = Math.PI * (1 + (i + 1) / 11) - 0.012, key = i === 5, c = tone(r, 0.9, STONE, 0.03); P.draw((q) => { q.arc(cx, cy, R + (key ? 50 : 34), a0, a1); q.arc(cx, cy, R, a1, a0, true); q.closePath(); }, box, vg(40, 200, mul(c, 1.08), mul(c, 0.95)), key ? 246 : 214, 0); }
    for (const x of [cx - R - 42, cx + R - 2]) st(P, x, cy + 2, 44, 20, 228, STONE); sillAt(P, 124, 388, 264); return BR;
  } },
  win_shutter: { m: 1, paint: (P, r) => {      // shutters: the wall colour, much deeper
    paintwork(P, r); win(P, r, 178, 116, 156, 268, { cols: 2, rows: 3, t: 8, f: WHITE, cur: [252, 240, 220] }); st(P, 160, 86, 192, 26, 216, STONE); under(P, 164, 110, 184, 26, 0.4);
    for (const x of [82, 342]) { under(P, x + 4, 390, 84, 28, 0.32); P.rr(x, 108, 88, 284, 5, vg(108, 392, [142, 138, 136], [116, 112, 114]), 205, 1); for (const [y, h] of [[120, 124], [256, 124]]) { P.rr(x + 11, y, 66, h, 2, [84, 80, 86], 140, 1); for (let i = 0; i < 10; i++) P.rr(x + 11, y + 2 + i * 12.2, 66, 9.5, 2, vg(y + i * 12.2, y + i * 12.2 + 11, [166, 162, 158], [112, 108, 110]), 186, 1); } }
    plants(P, r, 168, 372, 176, 1); sillAt(P, 160, 392, 192, 16); return FR;
  } },
  win_balcony: { m: 1, paint: (P, r) => {      // tall french doors behind a small iron rail
    paintwork(P, r); surround(P, 140, 84, 232, 412, 24); win(P, r, 146, 88, 220, 402, { cols: 2, rows: 4, split: 0, t: 0.01, edge: 13, f: WHITE, cur: [250, 232, 208] }); for (const x of [146, 262]) for (const y of [168, 268, 368]) P.rr(x, y, 104, 7, 1, WHITE, 150, 0); P.rr(246, 88, 20, 402, 2, hg(246, 266, mul(WHITE, 1.05), mul(WHITE, 0.82)), 160, 0); P.ell(270, 300, 4, 9, 0, [222, 180, 96], 220, 0);
    under(P, 128, 470, 256, 42, 0.2); for (let i = 0; i < 15; i++) P.rr(122 + i * 18.6, 366, 6, 122, 2, IRON, 214, 0); for (const y of [358, 484]) P.rr(114, y, 284, 9, 3, vg(y, y + 9, mul(IRON, 1.5), IRON), 232, 0); for (let i = 0; i < 5; i++) P.draw((q) => q.arc(150 + i * 53, 424, 13, 0, 7), [130 + i * 53, 400, 170 + i * 53, 448], IRON, 220, 0, 4);
    lintel(P, 108, 48, 296, 36, STONE, true); return FR;
  } },
  win_wide: { m: 1, paint: (P, r) => {         // broad three-part window
    paintwork(P, r); surround(P, 86, 104, 340, 286, 18, WHITE); win(P, r, 92, 108, 328, 278, { cols: 1, rows: 1, t: 8, f: TEAL, shade: 0.24, sc: [244, 206, 140] }); for (const x of [174, 330]) P.rr(x, 104, 10, 286, 2, hg(x, x + 10, mul(TEAL, 1.2), mul(TEAL, 0.86)), 160, 0); P.rr(92, 182, 328, 8, 1, TEAL, 150, 0);
    curtain(P, 106, 190, 48, 190, 1, [244, 222, 196]); curtain(P, 406, 190, 48, 190, -1, [244, 222, 196]); P.ell(256, 356, 13, 18, 0, [214, 120, 78], 90, 0); for (let i = 0; i < 9; i++) P.ell(256 + (i - 4) * 7, 326 - (4 - Math.abs(i - 4)) * 8, 7, 15, (i - 4) * 0.28, tone(r, 0.8, LEAF[i % 3]), 100, 0); st(P, 72, 80, 368, 24, 214, WHITE); under(P, 78, 102, 356, 28, 0.36); sillAt(P, 66, 388, 380, 22, WHITE); return FR;
  } },
  win_loft: { m: 1, paint: (P, r) => {         // workshop window with many small panes
    brickwork(P, r, 8, 20); const x = 74, y = 92, w = 364, h = 304; P.rr(x - 6, y - 6, w + 12, h + 12, 2, [44, 42, 46], 40, 0); for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) { const k = 0.86 + r() * 0.22; P.rr(x + i * w / 5, y + j * h / 4, w / 5, h / 4, 1, vg(y + j * h / 4, y + (j + 1) * h / 4, mul([150 - j * 22, 196 - j * 24, 220 - j * 20], k), mul([128 - j * 22, 174 - j * 24, 202 - j * 20], k)), 60, 0); }
    P.poly([[x + 40, y + h], [x + 120, y + h], [x + 260, y], [x + 180, y]], [214, 236, 246, 0.2]); P.rr(x, y, w, 44, 1, vg(y, y + 44, [30, 26, 40, 0.5], [30, 26, 40, 0])); for (let i = 0; i <= 5; i++) P.rr(x + i * w / 5 - 4, y, 8, h, 1, IRON, 150, 0); for (let j = 0; j <= 4; j++) P.rr(x - 4, y + j * h / 4 - 4, w + 8, 8, 1, IRON, 154, 0); P.rr(x + w * 0.4 - 6, y + h / 4 - 6, w * 0.2 + 12, h / 2 + 12, 2, [0, 0, 0, 0]);
    for (const [a, b, W, H] of [[x + w * 0.4 - 7, y + h / 4 - 7, w * 0.2 + 14, 12], [x + w * 0.4 - 7, y + h * 0.75 - 5, w * 0.2 + 14, 12], [x + w * 0.4 - 7, y + h / 4 - 7, 12, h / 2 + 12], [x + w * 0.6 - 5, y + h / 4 - 7, 12, h / 2 + 12]]) P.rr(a, b, W, H, 2, mul(IRON, 1.3), 178, 0);
    for (let i = 0; i < 15; i++) P.rr(x - 14 + i * 26.2, y - 48, 23, 42, 2, tone(r, 0.82, [240, 206, 178]), 190 + r() * 20, 1); under(P, x - 8, y - 6, w + 16, 26, 0.4); sillAt(P, x - 18, y + h + 2, w + 36, 20); return BR;
  } },
  win_pair: { m: 1, paint: (P, r) => {
    paintwork(P, r); for (const [x, side] of [[84, 'l'], [298, 'r']]) { surround(P, x, 104, 130, 286, 16); win(P, r, x + 5, 108, 120, 278, { cols: 1, rows: 2, split: 0.45, t: 9, cur: [246, 222, 214], side, shade: side === 'r' ? 0.3 : 0 }); lintel(P, x - 22, 74, 174, 28); } sillAt(P, 60, 390, 392, 20); return FR;
  } },
  win_yard: { m: 1, paint: (P, r) => {         // simple back window: no stone round it
    paintwork(P, r); P.band(502, 6, [232, 226, 220], 140, 1); win(P, r, 168, 132, 176, 228, { cols: 2, rows: 1, t: 10, f: [232, 230, 224], shade: 0.36, sc: [214, 226, 206] }); under(P, 160, 124, 192, 26, 0.3); sillAt(P, 154, 362, 204, 14, [218, 212, 204]);
    return FR;
  } },
  win_blank: { m: 1, paint: (P, r) => { paintwork(P, r); P.band(502, 6, [232, 226, 220], 140, 1); P.soft(200, 260, 150, 190, [255, 250, 238, 0.2]); return FR; } },
  door_yard: { m: 1, paint: (P, r) => {        // back door: 1.2 x 2.35 m on a 3 x 3.2 m bay
    paintwork(P, r); P.band(478, 34, [176, 168, 164], 150, 1); surround(P, 92, 138, 204, 374, 18, [214, 206, 194]); P.rr(92, 138, 204, 374, 3, [56, 48, 50], 40, 0); const c = [66, 128, 124]; P.rr(100, 146, 188, 366, 3, hg(100, 288, mul(c, 1.1), mul(c, 0.88)), 130, 0);
    pane(P, 126, 172, 136, 96, [168, 208, 226], [96, 142, 172]); for (const x of [191]) P.rr(x, 172, 7, 96, 1, c, 150, 0); for (const y of [288, 392]) { P.rr(122, y, 144, 88, 3, mul(c, 0.72), 96, 0); P.rr(130, y + 7, 128, 74, 3, vg(y, y + 80, mul(c, 1.16), mul(c, 0.96)), 146, 0); } P.ell(272, 330, 8, 8, 0, [232, 190, 100], 220, 0); P.rr(100, 496, 188, 16, 2, [150, 142, 136], 200, 0);
    under(P, 76, 134, 236, 34, 0.4); st(P, 70, 112, 248, 24, 226, [204, 92, 70]); lamp(P, 194, 62); win(P, r, 366, 190, 96, 130, { cols: 1, rows: 1, t: 8, f: [228, 224, 216] }); for (let i = 1; i < 5; i++) P.rr(364 + i * 20, 184, 5, 142, 1, IRON, 190, 0); sillAt(P, 354, 326, 122, 14, [218, 212, 204]); return FR;
  } },

  shop_a: { m: 1, paint: (P, r) => {           // grocer: shelves of fruit under warm lamps
    shopWood(P); room(P, 30, 128, 452, 262); for (const y of [246, 312]) { goods(P, r, 36, 476, y, FOOD, 10); shelf(P, 30, y, 452); }
    for (let i = 0; i < 4; i++) { const x = 38 + i * 112, c = FOOD[(i * 2 + 1) % 6]; for (let q = 0; q < 14; q++) P.ell(x + 10 + (q % 7) * 13, 352 - ((q / 7) | 0) * 9 + (q % 2) * 3, 8.5, 8, 0, vg(340, 362, mul(c, 1.2), mul(c, 0.82)), 130, 0); P.rr(x, 354, 104, 36, 4, vg(354, 390, [216, 166, 108], [160, 110, 70]), 150, 0); P.rr(x + 4, 370, 96, 4, 1, [120, 80, 54, 0.6]); }
    sheen(P, 30, 128, 452, 262); bars(P, [181, 331], 120, 276); bars(P, [22, 490], 112, 284, 18); return { sx: 3, r: 7, k: 0.55, brush: 0.012, big: 0.006 };
  } },
  shop_b: { m: 1, paint: (P, r) => {           // big panes: books, toys and things on stands, cooler light
    shopWood(P); P.rr(24, 120, 464, 278, 4, [60, 56, 60], 50, 0); for (const x of [34, 264]) { P.rr(x, 128, 214, 262, 2, vg(128, 390, [126, 178, 200], [86, 126, 150]), 66, 0); P.soft(x + 107, 180, 110, 90, [255, 232, 170, 0.75]); }
    for (const x of [34, 264]) { for (const y of [230]) { for (let a = x + 8; a < x + 200;) { const w = 9 + r() * 11, h = 34 + r() * 22; P.rr(a, y - h, w, h, 2, tone(r, 0.8, FOOD[(r() * 6) | 0]), 104, 0); a += w + 2; } shelf(P, x, y, 214); } for (let i = 0; i < 3; i++) { const X = x + 40 + i * 66, c = [[232, 108, 88], [250, 200, 90], [240, 240, 232], [226, 132, 160]][(r() * 4) | 0]; P.rr(X - 22, 344, 44, 46, 3, vg(344, 390, [240, 230, 212], [190, 176, 160]), 130, 0); if (i % 2) { P.ell(X, 318, 21, 25, 0, vg(296, 344, mul(c, 1.15), mul(c, 0.78)), 140, 0); P.ell(X, 292, 9, 7, 0, mul(c, 0.8), 140, 0); } else { P.rr(X - 15, 288, 30, 56, 9, hg(X - 15, X + 15, mul(c, 1.14), mul(c, 0.8)), 140, 0); } } sheen(P, x, 128, 214, 262); }
    bars(P, [256], 112, 286, 16); bars(P, [22, 490], 112, 286, 18); return { sx: 3, r: 7, k: 0.55, brush: 0.012, big: 0.006 };
  } },
  shop_c: { m: 1, paint: (P, r) => {           // cafe: half curtain, tables, hanging plants
    shopWood(P); room(P, 30, 128, 452, 262, [255, 224, 160], [168, 104, 78], 2); P.rr(44, 214, 150, 78, 3, [82, 56, 48], 80, 0); for (let i = 0; i < 9; i++) P.rr(54 + i * 15, 236 - (i % 3) * 6, 9, 30 + (i % 3) * 6, 3, FOOD[i % 6], 90, 0); shelf(P, 44, 268, 150);
    for (const x of [286, 408]) { P.rr(x - 38, 300, 76, 8, 3, [240, 226, 200], 110, 0); P.rr(x - 4, 306, 8, 60, 1, [96, 70, 58], 90, 0); P.rr(x - 12, 284, 16, 16, 3, [250, 244, 232], 116, 0); P.ell(x + 16, 292, 8, 9, 0, [232, 108, 88], 116, 0); }
    P.rr(30, 326, 452, 64, 1, vg(326, 390, [250, 244, 232], [220, 206, 196]), 88, 0); for (let i = 0; i < 23; i++) P.rr(32 + i * 20, 328, 6, 60, 2, [172, 150, 146, 0.35]); P.rr(26, 318, 460, 8, 3, [226, 180, 98], 140, 0);
    for (const x of [100, 256, 412]) for (let q = 0; q < 16; q++) P.ell(x + (r() - 0.5) * 66, 134 + r() * 38 * (1 - Math.abs(q - 8) / 14), 10, 7, r() * 3, tone(r, 0.78, LEAF[q % 3]), 130, 0);
    sheen(P, 30, 128, 452, 262); bars(P, [256], 120, 276); bars(P, [22, 490], 112, 284, 18); return { sx: 3, r: 7, k: 0.55, brush: 0.012, big: 0.006 };
  } },
  shop_d: { m: 1, paint: (P, r) => {           // cakes and flowers, small panes on top
    shopWood(P); room(P, 30, 186, 452, 204, [255, 232, 214], [226, 160, 140], 3); for (let i = 0; i < 6; i++) { P.rr(28 + i * 76.5, 122, 70, 52, 3, vg(122, 174, [172, 214, 232], [118, 168, 196]), 70, 0); }
    shelf(P, 30, 300, 452); for (let i = 0; i < 6; i++) { const x = 68 + i * 75, c = CAKE[i % 5]; P.rr(x - 24, 268, 48, 32, 6, vg(268, 300, mul(c, 1.05), mul(c, 0.82)), 130, 0); P.rr(x - 26, 262, 52, 12, 6, [255, 248, 240], 150, 0); P.ell(x, 258, 6, 6, 0, [222, 60, 66], 170, 0); }
    for (let i = 0; i < 5; i++) { const x = 74 + i * 91; P.poly([[x - 20, 352], [x + 20, 352], [x + 14, 390], [x - 14, 390]], [206, 112, 76], 140, 0); for (let q = 0; q < 12; q++) P.ell(x + (r() - 0.5) * 62, 346 - r() * 30, 8, 7, r() * 3, tone(r, 0.82, q % 2 ? LEAF[q % 3] : BLOOM[i % 4]), 150 + r() * 30, 0); }
    sheen(P, 30, 186, 452, 204); bars(P, [22, 490], 112, 284, 18); bars(P, [256], 180, 214); P.rr(20, 174, 472, 12, 2, LIT, 205, 1); return { sx: 3, r: 7, k: 0.55, brush: 0.012, big: 0.006 };
  } },
  shop_door: { m: 1, paint: (P, r) => {        // double door, 2.45 m high, small windows beside it
    shopWood(P, 0); for (const x of [26, 412]) { P.rr(x, 120, 74, 270, 3, [66, 60, 62], 60, 0); pane(P, x + 6, 126, 62, 258); P.rr(x - 6, 392, 86, 14, 3, LIT, 226, 1); P.rr(x, 418, 74, 72, 3, [190, 184, 178], 120, 1); P.rr(x + 8, 425, 58, 58, 3, [240, 235, 226], 172, 1); }
    P.rr(120, 114, 272, 398, 4, [52, 46, 50], 36, 0); pane(P, 132, 124, 248, 68, [186, 222, 236], [128, 176, 202]); P.rr(120, 196, 272, 14, 2, LIT, 190, 1);
    for (const x of [130, 259]) { P.rr(x, 214, 123, 290, 3, hg(x, x + 123, [250, 245, 236], [214, 208, 200]), 146, 1); P.rr(x + 15, 230, 93, 178, 3, [60, 54, 58], 70, 0); pane(P, x + 20, 235, 83, 168); P.rr(x + 15, 424, 93, 64, 3, [186, 180, 174], 106, 1); P.rr(x + 22, 431, 79, 50, 3, [242, 236, 228], 158, 1); } for (const x of [240, 264]) P.rr(x, 330, 8, 70, 4, vg(330, 400, [248, 216, 136], [186, 140, 74]), 232, 0);
    P.rr(152, 262, 70, 44, 5, [248, 240, 222], 110, 0); for (const [a, b] of [[172, 278], [187, 288], [202, 278]]) P.ell(a, b, 7, 8, 0, tone(r, 0.9, BLOOM[a % 3]), 118, 0); P.rr(162, 298, 50, 3, 1, [120, 160, 120], 112, 0); P.rr(120, 502, 272, 10, 1, [150, 142, 138], 210, 0); return { sx: 3, r: 7, k: 0.55, brush: 0.012, big: 0.006 };
  } },
  door_apt: { m: 1, paint: (P, r) => { aptDoor(P, r, [172, 74, 56], false); return FR; } },
  door_apt_b: { m: 1, paint: (P, r) => { aptDoor(P, r, [52, 108, 116], true); return FR; } },
  garage: { m: 1, paint: (P, r) => {
    paintwork(P, r); const x = 48, w = 416; P.rr(x, 90, w, 422, 3, [54, 48, 50], 40, 0); for (const a of [24, 460]) st(P, a, 86, 28, 426, 190, STONE); for (let i = 0; i < 18; i++) { const y = 98 + i * 22, c = tone(r, 0.93, [122, 160, 162], 0.03); P.rr(x + 8, y, w - 16, 20, 4, vg(y, y + 20, mul(c, 1.16), mul(c, 0.78)), 122, 0); }
    P.rr(x + 8, 492, w - 16, 18, 3, [96, 104, 106], 156, 0); P.rr(236, 470, 40, 12, 4, [70, 72, 76], 200, 0); for (let i = 0; i < 5; i++) drip(P, x + 30 + r() * 340, 110, 14, 120 + r() * 200, 0.14); under(P, 28, 86, 460, 48, 0.45); st(P, 18, 50, 476, 38, 222, STONE); return FR;
  } },
  stripe: { m: 1, paint: (P) => {              // cloth: woven, sewn edges, light falling from above
    P.start([250, 246, 236], 128, 0); const x = P.c; P.g.fillStyle = 'rgb(134,255,0)'; P.g.fillRect(256, 0, 256, U); x.fillStyle = 'rgb(246,244,240)'; x.fillRect(256, 0, 256, U);
    for (let i = 0; i < 128; i++) { x.fillStyle = i % 2 ? 'rgba(255,255,255,.10)' : 'rgba(70,50,80,.05)'; x.fillRect(0, i * 4, U, 2); } for (const a of [0, 256, 512]) { x.fillStyle = hg(a - 20, a + 20, [...SH, 0], [...SH, 0.2], [...SH, 0])(x); x.fillRect(a - 20, 0, 40, U); } for (const a of [128, 384]) { x.fillStyle = hg(a - 90, a + 80, [255, 255, 255, 0], [255, 255, 255, 0.5], [255, 255, 255, 0])(x); x.fillRect(a - 90, 0, 170, U); } return { brush: 0.014, big: 0.004, ao: 0.3 };
  } },
  rooftile: { m: 2, paint: (P, r) => {         // barrel tiles, 7 rows x 8
    P.start([104, 84, 88], 20); const rows = 7, cols = 8, h = U / rows, w = U / cols, T = Array.from({ length: rows * cols }, () => (r() < 0.12 ? tone(r, 0.8, [204, 178, 172]) : tone(r, 0.82, [250, 240, 230], 0.12)));
    for (let j = rows; j >= -1; j--) for (let i = 0; i < cols; i++) { const c = T[((j + rows) % rows) * cols + i], x = i * w, y = j * h, y1 = y + h + 12, f = (q) => { q.moveTo(x + 1, y - 8); q.lineTo(x + w - 1, y - 8); q.lineTo(x + w - 3, y1 - 16); q.quadraticCurveTo(x + w / 2, y1 + 10, x + 3, y1 - 16); q.closePath(); }; P.draw(f, [x + 1, 1, x + w - 1, U - 1], hg(x, x + w, mul(c, 0.68), mul(c, 1.0), mul(c, 1.08), mul(c, 0.94), mul(c, 0.62)), vg(y, y1, [90, 255, 0], [196, 255, 0])); P.rr(x + w * 0.32, y + 8, w * 0.14, h * 0.7, 4, [255, 250, 236, 0.28]); }
    return { k: 0.75, ao: 1.1, sy: 9, sx: 2, r: 6, gain: 1.08 };
  } },
  corrugated: { m: 2, paint: (P, r) => {
    P.start([236, 234, 230]); const n = 14, w = U / n; for (let i = 0; i < n; i++) { const x = i * w; P.c.fillStyle = hg(x, x + w, [160, 162, 172], [206, 209, 214], [255, 254, 250], [246, 245, 242], [204, 205, 211], [160, 162, 172])(P.c); P.c.fillRect(x, 0, w + 1, U); }
    for (const y of [0, 256]) { P.band(y - 4, 8, [255, 255, 255, 0.4], 180, 1); under(P, -10, y + 4, U + 20, 14, 0.3); for (let i = 0; i < n; i += 2) P.ell((i + 0.5) * w, y - 14, 4, 4, 0, [186, 188, 194], 210, 1); } for (let i = 0; i < 7; i++) drip(P, r() * U, r() < 0.5 ? 4 : 260, 10 + r() * 10, 60 + r() * 110, 0.13); for (let i = 0; i < 4; i++) P.soft(r() * U, 250, 60, 30, [150, 90, 60, 0.18]); return { brush: 0.02, gain: 1.02 };
  } },
  mural: { m: 1, paint: (P, r) => { murals(P, r); return { brush: 0.04, big: 0.012, fine: 0.016, k: 0.1, ao: 0 }; } },
};

/** Street door of the flats: 1.15 x 2.6 m, lit fanlight, two lamps, stone steps. */
function aptDoor(P, r, c, two) {
  paintwork(P, r); const x = two ? 150 : 166, w = 512 - 2 * x; surround(P, x, 104, w, 390, 36); for (const a of [x - 36, x + w]) for (const y of [180, 260, 340, 420]) P.rr(a, y, 36, 4, 1, [160, 146, 130], 120, 0);
  P.rr(x, 104, w, 390, 2, [54, 46, 50], 36, 0); P.rr(x + 8, 112, w - 16, 54, 2, vg(112, 166, [255, 220, 146], [226, 158, 90]), 66, 0); for (const u of [0.33, 0.66]) P.rr(x + w * u - 3, 110, 6, 58, 1, mul(c, 0.8), 130, 0); P.rr(x, 166, w, 12, 1, mul(c, 0.8), 150, 0);
  const leafs = two ? [[x + 6, w / 2 - 8], [x + w / 2 + 2, w / 2 - 8]] : [[x + 7, w - 14]]; for (const [a, W] of leafs) {
    P.rr(a, 182, W, 306, 2, hg(a, a + W, mul(c, 1.1), mul(c, 0.86)), 130, 0); const m = 12, cols = two ? 1 : 2, pw = (W - m * (cols + 1)) / cols;
    for (let i = 0; i < cols; i++) { const px = a + m + i * (pw + m); for (const [y, h, g] of [[196, 104, true], [314, 60], [386, 90]]) { P.rr(px, y, pw, h, 3, mul(c, 0.62), 84, 0); if (g && two) pane(P, px + 5, y + 5, pw - 10, h - 10); else P.rr(px + 6, y + 6, pw - 12, h - 12, 3, vg(y, y + h, mul(c, 1.22), mul(c, 0.96)), 146, 0); } }
  }
  for (const a of two ? [246, 266] : [330]) P.ell(a, 346, 7, 7, 0, [244, 204, 116], 236, 0); P.rr(236, 306, 40, 8, 3, [236, 196, 108], 200, 0); under(P, x - 40, 98, w + 80, 32, 0.4); st(P, x - 50, 66, w + 100, 34, 224, STONE); st(P, x - 60, 54, w + 120, 15, 246, mul(STONE, 1.04)); st(P, x - 44, 470, w + 88, 20, 224, mul(STONE, 0.94)); st(P, x - 70, 489, w + 140, 23, 242, STONE); lamp(P, x - 74, 190); lamp(P, 512 - x + 74, 190);
}
/** Two tall wall paintings (1 : 2): a toucan in the jungle, a whale under the moon. */
function murals(P, r) {
  P.start([246, 178, 96], 120, 0); const X = P.c, clip = (x, f) => { X.save(); X.beginPath(); X.rect(x, 0, 256, U); X.clip(); f(); X.restore(); }, fill = (c, f) => { X.fillStyle = Array.isArray(c) ? `rgb(${c})` : c; X.beginPath(); f(X); X.fill(); }, circ = (x, y, R, c) => fill(c, (q) => q.arc(x, y, R, 0, 7));
  const leaf = (x, y, l, w, a, c) => { X.save(); X.translate(x, y); X.rotate(a); fill(c, (q) => { q.moveTo(0, 0); q.bezierCurveTo(l * 0.3, -w, l * 0.8, -w * 0.7, l, 0); q.bezierCurveTo(l * 0.8, w * 0.7, l * 0.3, w, 0, 0); }); X.strokeStyle = 'rgba(255,255,220,.35)'; X.lineWidth = 3; X.beginPath(); X.moveTo(6, 0); X.lineTo(l * 0.9, 0); X.stroke(); X.restore(); };
  clip(0, () => {
    fill(vg(0, 512, [250, 206, 110], [236, 110, 92])(X), (q) => q.rect(0, 0, 256, U)); circ(150, 150, 92, 'rgb(255,232,160)'); circ(150, 150, 70, 'rgb(255,246,208)'); for (let i = 0; i < 12; i++) leaf(i % 2 ? 262 : -6, 40 + i * 40, 104, 30, i % 2 ? Math.PI - 0.5 + r() * 0.8 : -0.4 + r() * 0.8, ['rgb(38,120,104)', 'rgb(66,156,104)', 'rgb(28,92,96)'][i % 3]);
    X.strokeStyle = 'rgb(110,66,56)'; X.lineWidth = 16; X.beginPath(); X.moveTo(-10, 392); X.quadraticCurveTo(120, 356, 270, 384); X.stroke();
    fill('rgb(34,40,66)', (q) => { q.moveTo(96, 212); q.bezierCurveTo(150, 176, 186, 236, 176, 300); q.bezierCurveTo(170, 350, 130, 372, 112, 470); q.lineTo(84, 470); q.bezierCurveTo(86, 380, 62, 330, 72, 270); q.closePath(); }); fill('rgb(255,240,214)', (q) => q.ellipse(124, 258, 32, 40, -0.3, 0, 7)); fill('rgb(240,92,72)', (q) => q.ellipse(136, 318, 20, 16, 0.3, 0, 7));
    fill('rgb(250,150,52)', (q) => { q.moveTo(138, 212); q.bezierCurveTo(196, 184, 236, 214, 236, 270); q.bezierCurveTo(214, 246, 180, 250, 142, 252); q.closePath(); }); fill('rgb(214,70,58)', (q) => q.ellipse(228, 250, 12, 22, -0.35, 0, 7)); circ(122, 226, 14, 'rgb(86,186,196)'); circ(124, 226, 7, 'rgb(24,26,40)'); circ(127, 223, 2.5, 'rgb(255,255,255)');
    for (let i = 0; i < 9; i++) leaf(i * 34 - 10, 530, 130, 26, -1.57 + (i - 4) * 0.12, ['rgb(28,92,96)', 'rgb(66,156,104)', 'rgb(120,188,100)'][i % 3]); for (const [x, y] of [[40, 440], [206, 430], [228, 470]]) { for (let i = 0; i < 5; i++) circ(x + Math.cos(i * 1.257) * 13, y + Math.sin(i * 1.257) * 13, 10, 'rgb(250,150,170)'); circ(x, y, 8, 'rgb(255,226,120)'); }
  });
  clip(256, () => {
    fill(vg(0, 512, [44, 62, 118], [70, 170, 178])(X), (q) => q.rect(256, 0, 256, U)); circ(420, 104, 52, 'rgb(255,238,196)'); circ(404, 92, 9, 'rgb(240,214,168)'); circ(436, 122, 12, 'rgb(240,214,168)'); for (let i = 0; i < 26; i++) circ(262 + r() * 244, r() * 220, 1.5 + r() * 3, 'rgb(255,244,214)');
    fill('rgb(52,112,160)', (q) => { q.moveTo(280, 330); q.bezierCurveTo(280, 230, 400, 200, 470, 268); q.bezierCurveTo(500, 296, 484, 200, 512, 190); q.lineTo(512, 330); q.bezierCurveTo(470, 392, 320, 402, 280, 330); }); fill('rgb(232,240,236)', (q) => { q.moveTo(282, 334); q.bezierCurveTo(340, 356, 420, 350, 470, 330); q.bezierCurveTo(430, 392, 320, 396, 282, 334); }); X.strokeStyle = 'rgb(150,180,190)'; X.lineWidth = 3; for (let i = 0; i < 4; i++) { X.beginPath(); X.moveTo(306 + i * 10, 348 + i * 7); X.quadraticCurveTo(370, 368 + i * 6, 430 - i * 8, 352 + i * 6); X.stroke(); } circ(318, 314, 9, 'rgb(24,32,54)'); circ(321, 311, 3, 'rgb(255,255,255)');
    X.strokeStyle = 'rgb(214,240,244)'; X.lineWidth = 9; X.lineCap = 'round'; for (const s of [-1, 1]) { X.beginPath(); X.moveTo(366, 222); X.quadraticCurveTo(366 + s * 6, 168, 366 + s * 38, 176); X.stroke(); } for (let j = 0; j < 4; j++) fill(['rgb(58,146,170)', 'rgb(94,190,188)', 'rgb(168,224,206)', 'rgb(250,240,214)'][j], (q) => { q.moveTo(256, 520); for (let x = 256; x <= 512; x += 8) q.lineTo(x, 386 + j * 32 + Math.sin(x * 0.05 + j * 1.7) * 11); q.lineTo(512, 520); q.closePath(); });
  });
  X.fillStyle = 'rgb(250,240,220)'; for (const x of [0, 250, 256, 506]) X.fillRect(x, 0, 6, U); for (const y of [0, 506]) X.fillRect(0, y, U, 6);
}
