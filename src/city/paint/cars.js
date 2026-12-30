// The big city's own painted tiles: car paint, glass, lamps. See index.js.
// Alpha = tint mask. Blue-ish paint with alpha below 1 also picks up the live sky reflection of the material (needs `vary` > 0 on the model).
import { KIT } from '../../island/textures.js';
const { rng, vg } = KIT, U = 512, SMOOTH = { k: 0.12, ao: 0.15, brush: 0.006, big: 0.008, fine: 0.004, soft: 1 };
const lerp = (a, b, t) => a + (b - a) * t;
/** Vertical blend over the whole tile. stops = [[v (0 = bottom), [r, g, b], tint mask], ...] */
function sheet(P, stops) {
  P.start([255, 255, 255], 128, 1);
  for (const [x, f] of [[P.c, (s) => `rgb(${s[1]})`], [P.g, (s) => `rgb(128,${Math.round(s[2] * 255)},0)`]]) { const g = x.createLinearGradient(0, U, 0, 0); for (const s of stops) g.addColorStop(s[0], f(s)); x.fillStyle = g; x.fillRect(0, 0, U, U); }
}
/** Draws inside one box of the tile: nothing leaks into the neighbours. */
function clip(P, x, y, w, h, fn) { for (const q of [P.c, P.g]) { q.save(); q.beginPath(); q.rect(x, y, w, h); q.clip(); } fn(); for (const q of [P.c, P.g]) q.restore(); }

/** Bottom half = car side from sill (v 0) to shoulder (v .5), top half = bonnet / roof from the edge (v .5) to the middle (v 1). */
function carPaint(P) {
  const r = rng(5);
  sheet(P, [[0, [198, 202, 212], 0.96], [0.08, [220, 224, 233], 0.96], [0.24, [226, 230, 239], 0.95], [0.33, [226, 231, 242], 0.94], [0.37, [244, 248, 255], 0.88], [0.45, [244, 248, 255], 0.86], [0.5, [246, 250, 255], 0.84], [0.56, [238, 243, 252], 0.9], [0.72, [232, 238, 249], 0.92], [0.86, [242, 246, 255], 0.88], [1, [238, 243, 252], 0.9]]);
  // the far houses and trees mirrored low in the side, a soft bright edge above them
  const wave = (y, A, ph, w, c, m) => { const p = []; for (let k = -1; k <= 17; k++) p.push([k * 32, y + Math.sin((k / 16) * 6.2832 + ph) * A + Math.sin((k / 16) * 18.85 + ph * 2) * A * 0.5]); P.draw((q) => p.forEach((v, i) => q[i ? 'lineTo' : 'moveTo'](v[0], v[1])), [1, y - 30, U - 1, y + 30], c, m === undefined ? null : 128, m, w); };
  for (let i = 0; i < 10; i++) wave(U * 0.70 + i * 5, 5, 1.2, 9, [150, 158, 176, 0.05]);
  wave(U * 0.668, 5, 1.2, 5, [255, 255, 255, 0.35]); wave(U * 0.54, 1.5, 0.4, 7, [255, 255, 255, 0.75], 0.74);
  for (let i = 0; i < 7; i++) P.soft(r() * U, U * (0.08 + r() * 0.3), 70 + r() * 60, 14 + r() * 16, [255, 255, 255, 0.4]);
  return SMOOTH;
}

/** One window: paint frame (tinted), rubber seal, bright trim, glass with the city mirrored in it and dim seats behind. */
function pane(P, x, y, w, h, seats, wheel) {
  clip(P, x, y, w, h, () => {
    const m = 9, X = x + m, Y = y + m + 3, W = w - 2 * m, H = h - 2 * m - 2, rr = 34;
    P.rr(X, Y, W, H, rr, [58, 64, 72], 120, 0); P.rr(X + 5, Y + 5, W - 10, H - 10, rr - 5, vg(Y, Y + H, [122, 160, 186], [58, 86, 110]), 90, 0);
    for (const q of [P.c]) { q.save(); q.beginPath(); q.roundRect(X + 5, Y + 5, W - 10, H - 10, rr - 5); q.clip();
      q.fillStyle = 'rgba(34,52,70,.55)';
      for (const s of seats) { const sx = x + s * w, sw = 25; q.beginPath(); q.roundRect(sx - sw, y + h * 0.52, sw * 2, h, 16); q.fill(); q.beginPath(); q.roundRect(sx - sw * 0.62, y + h * 0.33, sw * 1.24, h * 0.16, 9); q.fill(); q.fillRect(sx - 9, y + h * 0.46, 4, 20); q.fillRect(sx + 5, y + h * 0.46, 4, 20); }
      if (wheel) { q.strokeStyle = 'rgba(30,46,62,.7)'; q.lineWidth = 7; q.beginPath(); q.ellipse(x + wheel[0] * w, y + h * 0.78, wheel[1], 34, wheel[2] || 0, 0, 7); q.stroke(); }
      const g = q.createLinearGradient(x, y, x, y + h); g.addColorStop(0, 'rgba(205,228,240,.62)'); g.addColorStop(0.45, 'rgba(170,205,225,.12)'); g.addColorStop(1, 'rgba(170,205,225,0)'); q.fillStyle = g; q.fillRect(x, y, w, h);
      for (const [a, b, al] of [[0.12, 0.2, 0.2], [0.38, 0.07, 0.13]]) { q.fillStyle = `rgba(225,240,248,${al})`; q.beginPath(); q.moveTo(x + w * (a + b + 0.28), y); q.lineTo(x + w * (a + 0.28), y); q.lineTo(x + w * (a - 0.02), y + h); q.lineTo(x + w * (a + b - 0.02), y + h); q.fill(); }
      q.fillStyle = 'rgba(30,48,60,.34)'; q.beginPath(); q.moveTo(x, y + h); q.lineTo(x, y + h * 0.8); for (let i = 0; i <= 8; i++) q.lineTo(x + (w * i) / 8, y + h * (0.8 - 0.05 * Math.abs(Math.sin(i * 1.7)))); q.lineTo(x + w, y + h); q.fill(); q.restore(); }
    P.draw((q) => q.roundRect(X + 4, Y + 4, W - 8, H - 8, rr - 4), [X, Y, X + W, Y + H], [176, 186, 196], null, 0, 2.5);
  });
}
function carWin(P) {
  P.start([240, 245, 254], 128, 0.92);
  pane(P, 0, 0, 256, 256, [0.66], [0.3, 12, -0.25]); pane(P, 256, 0, 256, 256, [0.55]); pane(P, 0, 256, 512, 256, [0.27, 0.73], [0.27, 46]);
  return SMOOTH;
}

const ring = (P, x, y, r, c, h = 150) => P.ell(x, y, r, r, 0, c, h, 0);
/** Four wheels: 0 five-spoke alloy, 1 chrome dish, 2 steel with holes, 3 many thin spokes. */
function carRim(P) {
  P.start([44, 47, 52], 60, 0);
  const at = (x, y, fn) => clip(P, x, y, 256, 256, () => fn(x + 128, y + 128)), pol = (cx, cy, a, r) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
  const rim = (x, y, c = [198, 206, 214]) => { ring(P, x, y, 127, c, 190); ring(P, x, y, 112, [96, 104, 112], 110); ring(P, x, y, 106, [46, 50, 56], 60); };
  const bolts = (x, y, n, R, r = 6) => { for (let i = 0; i < n; i++) { const [a, b] = pol(x, y, (i / n) * 6.2832 + 0.3, R); ring(P, a, b, r, [120, 128, 136], 120); } };
  at(0, 0, (x, y) => { rim(x, y); for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.2832 - 1.571; P.poly([pol(x, y, a - 0.5, 34), pol(x, y, a - 0.24, 116), pol(x, y, a + 0.24, 116), pol(x, y, a + 0.5, 34)], [206, 213, 220], 200, 0); P.line([pol(x, y, a, 40), pol(x, y, a, 104)], 7, [164, 173, 182], 150, 0); } ring(P, x, y, 36, [206, 213, 220], 205); bolts(x, y, 5, 25, 4.5); ring(P, x, y, 14, [92, 102, 112], 215); });
  at(256, 0, (x, y) => { ring(P, x, y, 127, [236, 226, 204], 170); ring(P, x, y, 100, [212, 220, 228], 200); ring(P, x, y, 88, [168, 180, 192], 150); ring(P, x, y, 74, vg(y - 74, y + 74, [236, 242, 248], [146, 160, 176]), 205); ring(P, x, y, 30, [186, 60, 50], 215); ring(P, x, y, 22, [226, 92, 74], 225); });
  at(0, 256, (x, y) => { rim(x, y, [222, 222, 216]); ring(P, x, y, 100, [214, 214, 208], 170); for (let i = 0; i < 8; i++) { const [a, b] = pol(x, y, (i / 8) * 6.2832, 74); ring(P, a, b, 13, [48, 52, 58], 60); } ring(P, x, y, 46, [190, 192, 190], 200); bolts(x, y, 8, 35, 5); ring(P, x, y, 20, [150, 156, 160], 225); });
  at(256, 256, (x, y) => { rim(x, y); for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.2832; P.line([pol(x, y, a, 24), pol(x, y, a, 114)], 13, [208, 215, 222], 200, 0); } ring(P, x, y, 30, [206, 213, 220], 210); ring(P, x, y, 13, [214, 156, 60], 220); });
  return { k: 0.7, ao: 0.7, brush: 0.01, big: 0, fine: 0.006, soft: 2, r: 6 };
}
/** v 0-.5 tread, .5-.75 black side wall, .75-1 side wall with a white band. */
function carTyre(P) {
  P.start([66, 68, 73], 130, 0);
  for (let k = 0; k < 16; k++) { const x = k * 32; for (const [y, d] of [[262, 14], [330, -12], [398, 12], [466, -14]]) P.line([[x, y + 6], [x + d, y + 40]], 9, [40, 42, 46], 50, 0); }
  for (const y of [318, 386, 454]) P.band(y, 7, [38, 40, 44], 40, 0);
  P.band(128, 128, [70, 72, 77], 140, 0); P.band(0, 128, [70, 72, 77], 140, 0); P.band(30, 52, [236, 230, 216], 150, 0);
  for (const y of [146, 238]) P.band(y, 5, [92, 94, 100], 170, 0);
  for (let k = 0; k < 32; k++) P.rr(k * 16 + 3, 243, 9, 13, 2, [44, 46, 50], 70, 0);
  for (let k = 0; k < 8; k++) P.rr(k * 64 + 10, 180, 34, 12, 5, [88, 90, 96], 170, 0);
  return { k: 0.6, ao: 0.6, brush: 0.015, big: 0.01, fine: 0.015 };
}
/** 4 x 4 small parts, see BITS in carModels.js. All keep their own colours. */
function carBits(P) {
  P.start([70, 76, 84], 110, 0); const Z = 128, at = (i, j, w, fn) => clip(P, i * Z, j * Z, w * Z, Z, () => fn(i * Z, j * Z)), CH = [206, 214, 222];
  const box = (x, y, w, h, r, a, b, hh) => P.rr(x, y, w, h, r, vg(y, y + h, a, b), hh, 0);
  at(0, 0, 1, (x, y) => { P.rr(x, y, 128, 128, 0, CH, 170, 0); ring(P, x + 64, y + 64, 64, CH, 200); ring(P, x + 64, y + 64, 53, [128, 140, 152], 120); ring(P, x + 64, y + 64, 49, vg(y + 14, y + 114, [255, 252, 236], [226, 226, 206]), 170); for (let k = -3; k <= 3; k++) P.line([[x + 64 + k * 12, y + 64 - 40 + Math.abs(k) * 6], [x + 64 + k * 12, y + 64 + 40 - Math.abs(k) * 6]], 2, [196, 200, 190, 0.7], null); ring(P, x + 64, y + 66, 17, [255, 244, 190], 190); P.soft(x + 46, y + 40, 20, 13, [255, 255, 255, 1]); });
  at(1, 0, 1, (x, y) => { P.rr(x, y, 128, 128, 0, CH, 170, 0); ring(P, x + 64, y + 64, 64, CH, 200); ring(P, x + 64, y + 64, 53, vg(y + 10, y + 118, [226, 66, 52], [168, 30, 30]), 170); ring(P, x + 64, y + 64, 26, [246, 116, 84], 190); P.soft(x + 46, y + 38, 20, 12, [255, 222, 210, 0.9]); });
  at(2, 0, 1, (x, y) => { box(x, y, 128, 128, 0, [92, 102, 112], [70, 78, 88], 90); box(x + 6, y + 8, 116, 112, 26, [224, 232, 238], [150, 164, 176], 130); ring(P, x + 42, y + 62, 32, [120, 132, 144], 110); ring(P, x + 42, y + 62, 27, [255, 250, 226], 180); ring(P, x + 92, y + 64, 21, [130, 142, 154], 110); ring(P, x + 92, y + 64, 17, [255, 246, 214], 180); box(x + 12, y + 98, 104, 12, 6, [255, 255, 255], [240, 244, 250], 190); P.soft(x + 40, y + 34, 40, 12, [255, 255, 255, 0.9]); });
  at(3, 0, 1, (x, y) => { box(x, y, 128, 128, 0, [96, 26, 26], [70, 20, 22], 90); box(x + 6, y + 6, 116, 60, 14, [234, 74, 58], [186, 34, 32], 150); box(x + 6, y + 70, 56, 52, 12, [246, 168, 62], [214, 122, 34], 150); box(x + 66, y + 70, 56, 52, 12, [246, 242, 232], [206, 204, 196], 150); P.soft(x + 50, y + 22, 44, 10, [255, 220, 206, 0.9]); });
  at(0, 1, 2, (x, y) => { box(x, y, 256, 128, 0, CH, [160, 170, 180], 200); box(x + 9, y + 11, 238, 106, 16, [48, 54, 60], [34, 38, 44], 40); for (let k = 0; k < 5; k++) box(x + 9, y + 18 + k * 20, 238, 11, 5, [222, 229, 235], [146, 157, 168], 190); ring(P, x + 128, y + 64, 24, CH, 220); ring(P, x + 128, y + 64, 18, [66, 120, 150], 230); });
  at(2, 1, 2, (x, y) => { box(x, y, 256, 128, 0, [64, 70, 78], [50, 55, 62], 120); box(x + 8, y + 8, 240, 112, 22, [36, 40, 46], [28, 32, 37], 40); for (let j = 0; j < 5; j++) for (let k = 0; k < 11; k++) { const cx = x + 18 + k * 22 + (j & 1 ? 11 : 0), cy = y + 22 + j * 21; P.draw((q) => { for (let n = 0; n < 6; n++) { const a = (n / 6) * 6.2832 + 0.524; q[n ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * 11.5, cy + Math.sin(a) * 11.5); } q.closePath(); }, [cx - 13, cy - 13, cx + 13, cy + 13], [104, 113, 123], 140, 0, 3.5); } });
  at(0, 2, 1, (x, y) => { box(x, y, 128, 128, 0, [180, 190, 198], [150, 160, 170], 120); box(x + 5, y + 10, 118, 108, 14, [250, 247, 236], [230, 226, 212], 170); box(x + 14, y + 24, 100, 80, 10, [122, 178, 170], [92, 150, 146], 160); P.draw((q) => { q.moveTo(x + 30, y + 84); q.quadraticCurveTo(x + 62, y + 118, x + 100, y + 48); q.quadraticCurveTo(x + 66, y + 82, x + 30, y + 84); }, [x + 30, y + 40, x + 100, y + 110], [250, 212, 84], 180, 0); for (const k of [20, 108]) ring(P, x + k, y + 18, 4, [120, 126, 130], 200); });
  at(1, 2, 1, (x, y) => { box(x, y, 128, 128, 0, [66, 72, 80], [52, 57, 64], 110); for (let k = 0; k < 6; k++) box(x + 10, y + 10 + k * 19, 108, 10, 5, [40, 44, 50], [96, 104, 113], 60); });
  at(2, 2, 1, (x, y) => { box(x, y, 128, 128, 0, [54, 60, 68], [44, 49, 56], 110); box(x + 6, y + 6, 116, 116, 18, [196, 220, 234], [104, 138, 160], 90); P.poly([[x + 70, y + 8], [x + 98, y + 8], [x + 50, y + 120], [x + 22, y + 120]], [232, 243, 249, 0.4], null); });
  at(3, 2, 1, (x, y) => { box(x, y, 128, 128, 0, [246, 178, 70], [214, 126, 36], 130); P.soft(x + 50, y + 36, 40, 18, [255, 236, 190, 0.9]); });
  at(0, 3, 2, (x, y) => { P.rr(x, y, 256, 128, 0, [248, 240, 220], 140, 0); for (let j = 0; j < 2; j++) for (let k = 0; k < 4; k++) if ((j + k) & 1) P.rr(x + k * 64, y + j * 64, 64, 64, 0, [52, 52, 56], 130, 0); });
  at(2, 3, 2, (x, y) => { box(x, y, 256, 128, 0, [255, 232, 150], [250, 196, 84], 160); P.draw((q) => { q.moveTo(x + 66, y + 44); q.quadraticCurveTo(x + 128, y + 130, x + 196, y + 34); q.quadraticCurveTo(x + 130, y + 76, x + 66, y + 44); }, [x + 60, y + 20, x + 200, y + 110], [92, 66, 44], 180, 0); });
  void lerp; return { k: 0.45, ao: 0.4, brush: 0.008, big: 0, fine: 0.004, soft: 1, r: 5 };
}
/** name: { m: metres one repeat covers, paint: (P, r) => options for bake() } — a known name replaces the island's tile, a new name adds one. */
export const TILES = {
  car_paint: { m: 4, paint: carPaint }, car_win: { m: 1, paint: carWin }, car_rim: { m: 1, paint: carRim }, car_tyre: { m: 1, paint: carTyre }, car_bits: { m: 1, paint: carBits },
};
