// Painted walls of the tall buildings: stone, offices and five kinds of glass. See index.js.
// One repeat = one bay (3 m) x one floor (3.2 m); y = 0 is the top of the floor, the floor slab sits at the bottom.
// Alpha: 1 = takes the tower's colour, 0 = keeps its own, in between = a hint of it (so glass can lean to teal, silver, blue).
import { KIT } from '../../island/textures.js';
const { U, css, mul, hg, under, drip, ashlar, st, recess, sill } = KIT;
const SKY = [[186, 222, 238], [116, 172, 208], [66, 116, 162]], TEAL = [[186, 232, 226], [84, 176, 176], [38, 116, 128]], SMOKE = [[204, 220, 232], [138, 150, 168], [84, 90, 108]], ROOM = [[142, 184, 206], [88, 134, 168], [54, 88, 122]];
const vg3 = (y0, y1, C, k = 1) => (x) => { const g = x.createLinearGradient(0, y0, 0, y1); C.forEach((c, i) => g.addColorStop([0, 0.45, 1][i], css(mul(c, k)))); return g; };
/** A pane: sky at the top, darker below, one soft slanted gleam, a shadow under its upper frame. o.blind = part covered by a pale blind. */
function pane(P, x, y, w, h, C = SKY, o = {}) {
  P.rr(x, y, w, h, 3, vg3(y, y + h, C, o.k), 74, o.m ?? 0);
  const q = P.c; q.save(); q.beginPath(); q.rect(x, y, w, h); q.clip();
  if (o.blind) { const b = h * o.blind, g = q.createLinearGradient(0, y, 0, y + b); g.addColorStop(0, 'rgba(206,220,228,.72)'); g.addColorStop(1, 'rgba(228,236,238,.8)'); q.fillStyle = g; q.fillRect(x, y, w, b); q.fillStyle = 'rgba(70,96,124,.16)'; for (let i = y + 12; i < y + b; i += 13) q.fillRect(x, i, w, 3); q.fillStyle = 'rgba(40,58,84,.3)'; q.fillRect(x, y + b, w, 5); }
  if (o.gleam !== 0) { q.fillStyle = `rgba(255,255,255,${o.gleam ?? 0.13})`; for (const [a, b] of [[0.18, 0.3], [0.56, 0.1]]) { q.beginPath(); q.moveTo(x + w * a, y); q.lineTo(x + w * (a + b), y); q.lineTo(x + w * (a + b) - h * 0.45, y + h); q.lineTo(x + w * a - h * 0.45, y + h); q.closePath(); q.fill(); } }
  const s = q.createLinearGradient(0, y, 0, y + 26); s.addColorStop(0, 'rgba(26,40,66,.42)'); s.addColorStop(1, 'rgba(26,40,66,0)'); q.fillStyle = s; q.fillRect(x, y, w, 26); q.restore();
}
/** Frame with panes inside. */
function frame(P, x, y, w, h, cols, rows, t, c, C, split, o = {}) {
  P.rr(x, y, w, h, 4, hg(x, x + w, mul(c, 1.14), c, mul(c, 0.9)), 128, 0); const pw = (w - t * (cols + 1)) / cols, H = h - t * (rows + 1); let py = y + t;
  for (let j = 0; j < rows; j++) { const ph = H * split[j]; for (let i = 0; i < cols; i++) pane(P, x + t + i * (pw + t), py, pw, ph, C, { gleam: j ? 0.12 : 0.05, ...o, blind: j === 0 && o.blinds ? o.blinds[i] : 0 }); py += ph + t; }
}
/** Upright bar through the whole tile, safe over the seam. */
const post = (P, x, w, h, m, a, b, c) => P.draw((q) => q.rect(x, -8, w, U + 16), [x, 1, x + w, U - 1], hg(x, x + w, a, b, c ?? a), h, m);
const slab = (P, y, h, c = [246, 246, 244], hh = 225, m = 1) => { P.band(y, h, (x) => { const g = x.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, css(mul(c, 1.03))); g.addColorStop(0.7, css(c)); g.addColorStop(1, css(mul(c, 0.84))); return g; }, hh, m); };

export const TILES = {
  // ------------------------------------------------------------- the four known ones, new paint
  win_glass: { m: 1, paint: (P) => {
    P.start([232, 236, 238], 160, 1);
    for (let i = 0; i < 2; i++) { const x = i * 256 + 7; pane(P, x, 6, 242, 380, SKY, { k: i ? 0.97 : 1.02, m: 0.34, blind: i ? 0.2 : 0 }); pane(P, x, 400, 242, 66, [[84, 132, 170], [76, 122, 160], [66, 108, 146]], { m: 0.34, gleam: 0.05 }); }
    slab(P, 478, 34, [240, 243, 245]); post(P, 252, 8, 206, 1, [250, 250, 250], [206, 212, 218]); post(P, -5, 10, 214, 1, [252, 252, 252], [204, 210, 216]); return { k: 0.4, sx: 3, sy: 5, brush: 0.014, r: 6 };
  } },
  win_office: { m: 1, paint: (P, r) => {
    P.start([242, 241, 238], 150, 1); P.band(70, 282, [78, 84, 92], 96, 0);
    for (let i = 0; i < 3; i++) { const x = i * (U / 3) + 7, w = U / 3 - 14; pane(P, x, 80, w, 204, ROOM, { m: 0.12, blind: [0, 0.34, 0.14][i] }); pane(P, x, 296, w, 48, [[84, 126, 156], [72, 112, 142], [60, 98, 128]], { m: 0.12, gleam: 0 }); }
    for (let i = 0; i < 3; i++) post(P, i * (U / 3) - 5, 10, 178, 1, [246, 246, 246], [200, 202, 208]);
    P.band(360, 152, (x) => { const g = x.createLinearGradient(0, 360, 0, 512); g.addColorStop(0, css([248, 247, 244])); g.addColorStop(1, css([226, 224, 222])); return g; }, 168, 1); P.band(0, 62, [240, 239, 236], 168, 1);
    slab(P, 344, 24, [252, 251, 248], 232); under(P, -10, 368, U + 20, 38, 0.2); slab(P, 52, 20, [246, 245, 242], 226); under(P, -10, 71, U + 20, 34, 0.42);
    for (const x of [0, 256]) P.rr(x - 2, 370, 5, 206, 1, [178, 176, 180], 104, 1); P.band(450, 5, [190, 188, 190], 110, 1); for (let i = 0; i < 3; i++) drip(P, 20 + r() * 470, 370, 8, 40 + r() * 40, 0.05); return { brush: 0.016 };
  } },
  win_stone: { m: 1, paint: (P, r) => {
    ashlar(P, r, 5, 2, 5, 7); const c = [244, 236, 220];
    for (const x of [50, 278]) { recess(P, x, 78, 184, 336); P.rr(x, 78, 20, 336, 2, hg(x, x + 20, [196, 186, 172], [150, 142, 136]), 100, 1); frame(P, x + 18, 86, 160, 324, 2, 2, 9, [84, 92, 100], ROOM, [0.3, 0.7], { blinds: x < 100 ? [0.9, 0.9] : [0, 0] }); under(P, x, 78, 184, 44, 0.5); st(P, x - 14, 44, 212, 36, 212, c); P.poly([[x + 74, 40], [x + 110, 40], [x + 104, 84], [x + 80, 84]], mul(c, 1.05), 236, 0.6); sill(P, x - 16, 408, 216, 22, c); }
    slab(P, 0, 14, [250, 245, 234], 222); under(P, -10, 14, U + 20, 24, 0.2); return { brush: 0.018, ao: 0.62, gain: 1.07 };
  } },
  win_deco: { m: 1, paint: (P) => {
    P.start([240, 235, 226], 180, 1);
    for (const x of [58, 282]) {
      P.draw((q) => q.rect(x, 0, 172, U), [x, 1, x + 172, U - 1], [170, 160, 152], 66, 1); frame(P, x + 6, 70, 160, 300, 2, 2, 9, [104, 86, 64], ROOM, [0.34, 0.66], { blinds: x < 100 ? [0, 0] : [0.7, 0.7] }); under(P, x, 70, 176, 30, 0.42);
      P.rr(x + 2, 378, 168, 192, 2, hg(x, x + 172, [92, 138, 138], [66, 108, 114]), 104, 0);      // green metal panel with a gold fan
      for (let i = -3; i <= 3; i++) { const X = x + 86; P.line([[X, 560], [X + i * 22, 424 + Math.abs(i) * 9]], 8, [224, 178, 88], 190, 0); } P.ell(x + 86, 560, 26, 26, 0, [236, 194, 104], 220, 0);
      P.rr(x, 372, 172, 12, 2, [232, 190, 102], 216, 0); under(P, x, 384, 172, 18, 0.35);
    }
    for (const [x, w, h] of [[-58, 116, 214], [-36, 72, 238], [-14, 28, 252], [230, 52, 212], [244, 24, 240]]) post(P, x, w, h, 1, [252, 248, 240], [244, 238, 228], [212, 204, 196]);
    return { sx: 8, r: 11, brush: 0.016, ao: 0.7, gain: 1.08 };
  } },
  // ------------------------------------------------------------- new ones
  /** green-blue glass with raised white fins */
  tw_teal: { m: 1, paint: (P) => {
    P.start([238, 242, 240], 160, 1);
    for (let i = 0; i < 4; i++) { const x = i * 128 + 11; pane(P, x, 4, 106, 398, TEAL, { k: [1, 0.96, 1.03, 0.98][i], m: 0.14, gleam: 0.1, blind: i === 2 ? 0.26 : 0 }); pane(P, x, 412, 106, 62, [[56, 134, 142], [48, 122, 132], [40, 106, 118]], { m: 0.1, gleam: 0 }); }
    slab(P, 480, 32, [244, 247, 245]);
    for (let i = 0; i < 4; i++) { const x = i * 128; P.draw((q) => q.rect(x + 9, -8, 20, U + 16), [x + 9, 1, x + 29, U - 1], hg(x + 9, x + 29, [14, 52, 66, 0.42], [14, 52, 66, 0]), null); post(P, x - 9, 18, 244, 1, [255, 255, 255], [240, 244, 244], [196, 208, 210]); }
    return { k: 0.5, sx: 6, sy: 4, brush: 0.014, r: 8 };
  } },
  /** white square frames with deep windows */
  tw_grid: { m: 1, paint: (P) => {
    P.start([248, 247, 244], 210, 1); P.rr(50, 46, 412, 418, 6, [96, 100, 108], 60, 1); P.rr(50, 46, 40, 418, 4, hg(50, 90, [214, 214, 216], [158, 162, 172]), 120, 1); P.rr(50, 430, 412, 34, 4, [252, 250, 246], 150, 1);
    frame(P, 88, 62, 370, 370, 1, 1, 10, [70, 78, 88], SKY, [1], { gleam: 0.14 }); P.rr(330, 70, 10, 354, 1, [70, 78, 88], 150, 0); pane(P, 341, 72, 107, 350, ROOM, { blind: 0.42, gleam: 0 }); P.rr(330, 300, 122, 9, 1, [70, 78, 88], 150, 0);
    under(P, 50, 46, 412, 54, 0.46); P.rr(0, 506, U, 7, 0, [196, 196, 200], 150, 1); post(P, -3, 6, 160, 1, [200, 200, 204], [200, 200, 204]); return { sx: 10, sy: 9, r: 12, brush: 0.014 };
  } },
  /** smoky glass, bronze frames */
  tw_bronze: { m: 1, paint: (P) => {
    P.start([226, 196, 158], 170, 0.6);
    for (let i = 0; i < 2; i++) { const x = i * 256 + 9; pane(P, x, 6, 238, 404, SMOKE, { k: i ? 0.96 : 1.03, m: 0.08, gleam: 0.12, blind: i ? 0.2 : 0 }); P.rr(x, 424, 238, 50, 4, hg(x, x + 238, [150, 112, 82], [122, 90, 66]), 110, 0.2); }
    slab(P, 482, 30, [240, 208, 164], 225, 0.6); for (let i = 0; i < 2; i++) post(P, i * 256 - 8, 16, 240, 0.6, [246, 216, 172], [222, 186, 142], [168, 130, 92]); return { k: 0.5, sx: 5, sy: 4, brush: 0.014, r: 7 };
  } },
  /** homes: tall balcony door, wooden panel, glass railing over the floor slab */
  tw_balcony: { m: 1, paint: (P, r) => {
    KIT.plaster(P, r); P.rr(46, 44, 420, 470, 3, [70, 66, 70], 58, 0); P.rr(46, 44, 22, 470, 2, hg(46, 68, [208, 202, 196], [156, 150, 150]), 100, 1);
    frame(P, 70, 56, 268, 450, 2, 1, 10, [236, 236, 234], ROOM, [1], { gleam: 0.12 }); P.rr(82, 66, 52, 430, 3, hg(82, 134, [246, 238, 222], [214, 204, 190], [238, 230, 214]), 88, 0);
    for (let i = 0; i < 5; i++) P.rr(342 + i * 24, 56, 22, 456, 3, hg(342 + i * 24, 364 + i * 24, [214, 158, 104], [184, 128, 80]), 130 + (i % 2) * 14, 0);
    under(P, 46, 44, 420, 60, 0.5);
    P.band(330, 146, (x) => { const g = x.createLinearGradient(0, 330, 0, 476); g.addColorStop(0, css([196, 226, 232, 0.86])); g.addColorStop(1, css([136, 184, 200, 0.92])); return g; }, 176, 0); for (const x of [0, 170, 341]) P.rr(x - 5, 324, 10, 154, 2, [240, 242, 242], 214, 0); slab(P, 318, 15, [252, 252, 250], 240, 0); slab(P, 474, 38, [250, 249, 246], 240, 0.4); under(P, -10, 0, U + 20, 40, 0.34);
    return { brush: 0.016, sx: 5, sy: 9 };
  } },
  /** warm entrance hall, 7.6 m high: bay between stone posts, bronze frames, lamps inside. The lower 0.58 is the street floor. */
  tw_lobby: { m: 1, paint: (P) => {
    P.start([244, 240, 232], 190, 1); P.rr(36, 20, 440, 476, 3, [96, 72, 48], 80, 0); 
    for (const x of [48, 262]) pane(P, x, 30, 202, 160, SKY, { gleam: 0.12 });
    P.rr(48, 222, 416, 264, 2, (x) => { const g = x.createLinearGradient(0, 222, 0, 486); g.addColorStop(0, css([255, 226, 166])); g.addColorStop(0.6, css([226, 164, 100])); g.addColorStop(0.7, css([150, 102, 72])); g.addColorStop(1, css([104, 80, 72])); return g; }, 76, 0);      // warm back wall, dark shiny floor
    for (const x of [110, 256, 402]) { P.soft(x, 252, 84, 40, [255, 250, 214, 0.95]); P.ell(x, 238, 26, 5, 0, [255, 253, 232], 90, 0); P.soft(x, 452, 50, 14, [255, 214, 150, 0.5]); }
    P.rr(190, 398, 132, 40, 3, [122, 76, 50], 84, 0); P.rr(182, 393, 148, 8, 2, [250, 226, 184], 90, 0);
    for (const x of [92, 420]) { P.rr(x - 18, 430, 36, 26, 4, [240, 232, 218], 84, 0); for (const [a, b] of [[-20, 420], [20, 416], [0, 404], [-8, 412], [14, 426]]) P.ell(x + a, b, 24, 8, 0, [74 + a, 128 + a, 70], 84, 0); }
    const q = P.c, sk = q.createLinearGradient(0, 222, 0, 430); sk.addColorStop(0, 'rgba(120,186,222,.5)'); sk.addColorStop(1, 'rgba(120,186,222,0)'); q.fillStyle = sk; q.fillRect(48, 222, 416, 264); q.fillStyle = 'rgba(255,255,255,.16)'; for (const x of [90, 330]) { q.beginPath(); q.moveTo(x + 40, 222); q.lineTo(x + 120, 222); q.lineTo(x + 40, 486); q.lineTo(x - 40, 486); q.fill(); } for (const [x, w] of [[36, 14], [251, 10], [462, 14]]) P.rr(x, 20, w, 476, 1, hg(x, x + w, [120, 92, 66], [80, 60, 46]), 150, 0);
    P.rr(36, 196, 440, 22, 2, [172, 132, 84], 200, 0); under(P, 40, 218, 430, 26, 0.36); P.rr(36, 486, 440, 26, 2, [128, 122, 118], 160, 0); post(P, -34, 68, 232, 1, [252, 249, 242], [242, 237, 228], [212, 206, 198]); P.band(0, 20, [248, 244, 236], 236, 1); return { brush: 0.016, sx: 6 };
  } },
};
