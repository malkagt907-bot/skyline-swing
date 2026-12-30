// The big city's own painted tiles: ground, roads, water edge, roofs. See index.js.
// Rule for all of them: sharp small grain (1 to 3 px), NO big single marks (they show the repeat from above). Big soft patches come from vertex colours
// in roads.js / park.js, cracks and repairs from single pictures ('roadmarks') laid on the road. A tile that lies beside asphalt starts with road().
import { KIT } from '../../island/textures.js';
const U = 512, { PAINT, css } = KIT, TAU = 6.2832, rand = (r, a, b) => a + (b - a) * r();
/** n tiny grains in colour only (tint mask and height stay). box = [x0, y0, x1, y1]. */
function grain(P, r, n, s0, s1, cols, box = [0, 0, U, U]) {
  const x = P.c, C = cols.map(css); for (let i = 0; i < n; i++) { const s = rand(r, s0, s1), a = rand(r, box[0], box[2] - s), b = rand(r, box[1], box[3] - s); x.fillStyle = C[(r() * C.length) | 0]; x.beginPath(); x.ellipse(a + s / 2, b + s / 2, s / 2, s * rand(r, 0.32, 0.5), r() * 3.14, 0, 7); x.fill(); }
}
/** Small stones you could pick up: colour + height. */
const pebbles = (P, r, n, s0, s1, cols, box = [0, 0, U, U]) => { for (let i = 0; i < n; i++) { const s = rand(r, s0, s1), c = cols[(r() * cols.length) | 0]; P.blob(rand(r, box[0], box[2]), rand(r, box[1], box[3]), s * 1.2, s, r, c, 165 + r() * 40, 1, 7, 0.25); } };
/** Thin broken line. */
const crackle = (P, r, x, y, n, st, a, c, w, h = null, bend = 1) => { const p = [[x, y]]; for (let i = 0; i < n; i++) { a += (r() - 0.5) * bend; x += Math.cos(a) * st; y += Math.sin(a) * st; p.push([x, y]); } P.draw((q) => p.forEach((v, i) => q[i ? 'lineTo' : 'moveTo'](v[0], v[1])), [Math.min(...p.map((v) => v[0])), Math.min(...p.map((v) => v[1])), Math.max(...p.map((v) => v[0])), Math.max(...p.map((v) => v[1]))], c, h, 1, w); return p; };
/** Fine wood-like or brushed lines along U. */
const fibres = (P, r, n, l0, l1, cols, box = [0, 0, U, U]) => { for (let i = 0; i < n; i++) { const x = rand(r, box[0], box[2]), y = rand(r, box[1], box[3]), l = rand(r, l0, l1); P.line([[x, y], [x + l / 2, y + rand(r, -1.5, 1.5)], [x + l, y]], rand(r, 0.7, 1.5), cols[(r() * cols.length) | 0]); } };
const CRISP = { soft: 1, brush: 0.006, big: 0.004, fine: 0.012 };

// ---------------------------------------------------------------- road
const ROAD = [208, 201, 190], STONES = [[255, 250, 238, 0.42], [255, 246, 228, 0.28], [226, 214, 196, 0.5], [128, 120, 116, 0.42], [148, 140, 134, 0.5], [112, 104, 104, 0.3]], PAINTW = [246, 243, 232], PAINTY = [240, 184, 62];
function road(P, r, dense = 1) { P.start(ROAD, 128, 1); grain(P, r, 9000 * dense, 1.1, 2.3, STONES); grain(P, r, 700 * dense, 2.3, 3.2, STONES.slice(0, 3)); }
/** Road paint, a little worn: grains of asphalt show through, more near the ends. f draws one shape: [x0, y0, x1, y1]. */
function painted(P, r, x0, y0, x1, y1, c, wear = 1) {
  const w = x1 - x0, h = y1 - y0; P.rr(x0, y0, w, h, 2, c, 134, 0); grain(P, r, (w * h) / 90, 1, 2.2, [[190, 180, 168, 0.35], [255, 255, 252, 0.6]], [x0, y0, x1, y1]);
  const n = Math.round(((w * h) / 210) * wear); for (let i = 0; i < n; i++) { const s = rand(r, 0.6, 1.5), e = r() < 0.5, near = (a, b) => (r() < 0.5 ? a + r() * 3 : b - r() * 3), x = e && h > w ? near(x0, x1) : rand(r, x0, x1), y = e && h <= w ? near(y0, y1) : rand(r, y0, y1); P.ell(x, y, s, s * 0.7, r() * 3, ROAD, 128, 1); }
}
const cell = (P, r, x, y, w, h, f) => { const c = [P.c, P.g]; for (const q of c) { q.save(); q.beginPath(); q.rect(x, y, w, h); q.clip(); } f(); for (const q of c) q.restore(); };
const steel = (P, r, x, y, R) => { P.ell(x, y, R, R, 0, [92, 88, 86], 70, 0); P.ell(x, y, R - 6, R - 6, 0, [142, 140, 138], 140, 0); };

export const TILES = {
  asphalt: { m: 4, paint: (P, r) => { road(P, r); return CRISP; } },
  // rows of 64 px along U, one repeat = 6.6 m: 0 dashed white, 1 yellow, 2 double yellow, 3 white, 4+5 worn wheel track, 6 broken yellow, 7 plain
  roadlines: { m: 6.6, paint: (P, r) => {
    road(P, r, 1.1); const row = (i, x0, x1, a, b, c, k) => painted(P, r, x0, i * 64 + a, x1, i * 64 + b, c, k);
    row(0, 0, 190, 21, 43, PAINTW); row(1, -4, 516, 22, 42, PAINTY); row(2, -4, 516, 12, 26, PAINTY); row(2, -4, 516, 38, 52, PAINTY); row(3, -4, 516, 22, 42, PAINTW);
    P.draw((q) => q.rect(-2, 256, 516, 128), [1, 256, 511, 384], (q) => { const g = q.createLinearGradient(0, 256, 0, 384); g.addColorStop(0, css([236, 228, 214, 0])); g.addColorStop(0.35, css([236, 228, 214, 0.34])); g.addColorStop(0.65, css([236, 228, 214, 0.34])); g.addColorStop(1, css([236, 228, 214, 0])); return g; });
    fibres(P, r, 60, 40, 160, [[120, 112, 108, 0.12], [250, 244, 232, 0.14]], [0, 285, U, 355]); return CRISP;
  } },
  // two stripes across U (2.2 m), V = the 2.7 m you walk
  zebra: { m: 2.2, paint: (P, r) => { road(P, r); for (const x of [62, 318]) painted(P, r, x, 12, x + 132, 500, PAINTW, 2.4); for (let i = 0; i < 26; i++) crackle(P, r, (r() < 0.5 ? 62 : 318) + r() * 132, r() * 480 + 16, 3, 8, r() * 6, [...ROAD, 0.8], rand(r, 0.8, 1.8), 128); return CRISP; } },
  // pictures laid on the road: arrow, arrow + right, manhole, drain, valve, two repairs. Cells in roads.js (MARK)
  roadmarks: { m: 1, paint: (P, r) => {
    road(P, r, 1.1); const arrow = (x, right) => {
      const c = PAINTW, bar = (p) => P.poly(p, c, 134, 0); bar([[x + 54, 312], [x + 74, 312], [x + 74, 116], [x + 54, 116]]); bar([[x + 64, 8], [x + 104, 124], [x + 64, 108], [x + 24, 124]]);
      if (right) { bar([[x + 74, 226], [x + 92, 202], [x + 104, 214], [x + 74, 256]]); bar([[x + 120, 176], [x + 80, 186], [x + 112, 232]]); }
      grain(P, r, 260, 1, 2, [[190, 180, 168, 0.3]], [x + 24, 8, x + 104, 312]); for (let i = 0; i < 150; i++) P.ell(x + rand(r, 22, 106), rand(r, 8, 312), rand(r, 0.8, 2.4), rand(r, 0.7, 1.6), r() * 3, ROAD, 128, 1);
    }; arrow(0, false); arrow(128, true);
    // manhole 256 px = 0.8 m
    const mx = 384, my = 128; P.ell(mx, my, 119, 119, 0, [150, 144, 136, 0.55]); P.ell(mx, my, 110, 110, 0, [84, 80, 78], 60, 0); P.ell(mx, my, 104, 104, 0, [150, 147, 143], 140, 0); P.ell(mx, my, 90, 90, 0, [96, 92, 90], 90, 0); P.ell(mx, my, 86, 86, 0, [138, 135, 132], 128, 0);
    cell(P, r, 0, 0, U, U, () => { for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) { const x = mx + i * 15 + (j & 1) * 7.5, y = my + j * 14; if (Math.hypot(x - mx, y - my) < 76 && Math.hypot(x - mx, y - my) > 25) P.rr(x - 5, y - 4.5, 10, 9, 2.5, [172, 169, 164], 190, 0); } });
    P.ell(mx, my, 20, 20, 0, [170, 166, 160], 185, 0); P.ell(mx, my, 13, 13, 0, [128, 124, 122], 130, 0); for (const s of [-1, 1]) P.rr(mx + s * 66 - 7, my - 4, 14, 8, 3, [58, 54, 54], 40, 0);
    // drain 128 px = 0.42 m, valve cover
    P.rr(258, 258, 124, 124, 5, [178, 172, 162], 120, 1); P.rr(268, 268, 104, 104, 6, [98, 94, 92], 150, 0); for (let i = 0; i < 6; i++) P.rr(276, 277 + i * 15, 88, 8, 3.5, [34, 31, 34], 30, 0); P.rr(316, 270, 8, 100, 2, [118, 114, 110], 160, 0);
    steel(P, r, 448, 320, 40); P.rr(424, 314, 48, 12, 4, [104, 100, 98], 95, 0);
    // repair 256 x 192 px = 2.2 x 1.65 m; darker asphalt with a sealed edge
    P.rr(12, 334, 232, 164, 5, [150, 143, 138], 118, 1); P.rr(17, 339, 222, 154, 4, [178, 171, 163], 132, 1); grain(P, r, 1300, 1.2, 2.4, STONES, [17, 339, 239, 493]);
    // fine cracks 256 x 128 px = 3 x 1.5 m, some sealed with tar
    const p = crackle(P, r, 266, 452, 15, 16, -0.05, [138, 130, 126], 2.2, 112, 0.9); for (const i of [4, 8, 11]) crackle(P, r, p[i][0], p[i][1], 4, 9, i === 8 ? 1.3 : -1.2, [146, 138, 134], 1.5, 118, 1);
    return { ...CRISP, ao: 0.7, r: 4, sx: 1, sy: 2 };
  } },
  // rows, U = 2 m along: kerb top 0-112, kerb face 112-184, gutter 184-352, tactile strip 352-512 (KERB_V in roads.js)
  curb: { m: 2, paint: (P, r) => {
    P.start([150, 144, 136], 60); const tint = [[236, 231, 222], [226, 221, 213], [240, 236, 228], [230, 227, 221]];
    for (let i = 0; i < 2; i++) { const c = tint[i], d = tint[i + 2], x = i * 256; P.rr(x + 2, 2, 252, 108, 6, c, 160, 1); P.rr(x + 2, 113, 252, 69, 5, d, 150, 1); }
    grain(P, r, 1900, 1, 2.6, [[255, 253, 246, 0.55], [168, 160, 152, 0.4], [196, 186, 176, 0.5]], [0, 4, U, 180]); for (const [x, y] of [[250, 104], [8, 102], [262, 6]]) P.blob(x, y, 8, 5, r, [196, 189, 178], 110, 1, 7);
    P.draw((q) => q.rect(-2, 158, 516, 26), [1, 158, 511, 184], (q) => { const g = q.createLinearGradient(0, 158, 0, 184); g.addColorStop(0, css([120, 108, 104, 0])); g.addColorStop(1, css([120, 108, 104, 0.4])); return g; });
    P.band(184, 168, [204, 199, 190], 120, 1); grain(P, r, 2600, 1, 2.6, [[245, 240, 230, 0.4], [150, 142, 136, 0.4], [178, 170, 162, 0.5]], [0, 186, U, 350]); P.rr(253, 184, 6, 168, 1, [140, 133, 126], 90, 1);
    P.draw((q) => q.rect(-2, 184, 516, 40), [1, 184, 511, 224], (q) => { const g = q.createLinearGradient(0, 184, 0, 224); g.addColorStop(0, css([92, 82, 80, 0.5])); g.addColorStop(1, css([92, 82, 80, 0])); return g; }); P.band(345, 7, [168, 161, 153], 112, 1);
    P.band(352, 160, [214, 160, 62], 110, 0); for (const x of [0, 256]) { P.rr(x + 1, 354, 254, 156, 3, [238, 188, 84], 122, 0); for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) P.ell(x + 24 + i * 41.6, 374 + j * 39, 11, 11, 0, [247, 203, 104], 200, 0); }
    grain(P, r, 700, 1, 2.2, [[255, 236, 180, 0.4], [176, 128, 52, 0.35]], [0, 354, U, 510]); return { ...CRISP, soft: 2, r: 5, sx: 1, sy: 2, ao: 0.7, k: 0.6 };
  } },

  // ---------------------------------------------------------------- walking surfaces
  sidewalk: { m: 3.2, paint: (P, r) => {      // 4 x 4 slabs of 0.8 m, chiselled joints
    P.start([164, 156, 146], 70); const warm = [[242, 237, 228], [236, 231, 223], [246, 241, 231], [238, 231, 219], [233, 230, 225]];
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const c = warm[(i * 2 + j * 3 + ((i * j) & 1)) % 5], x = i * 128, y = j * 128; P.rr(x + 1.6, y + 1.6, 124.8, 124.8, 4, c, 150, 1); P.rr(x + 5, y + 5, 118, 118, 3, KIT.mul(c, 1.018)); }
    grain(P, r, 5200, 1, 2.2, [[255, 253, 246, 0.55], [186, 176, 164, 0.32], [206, 194, 178, 0.45], [214, 208, 200, 0.5]]); for (let i = 0; i < 9; i++) { const x = ((r() * 4) | 0) * 128 + (r() < 0.5 ? 4 : 124), y = ((r() * 4) | 0) * 128 + rand(r, 8, 120); P.blob(x, y, rand(r, 3, 5), rand(r, 4, 8), r, [204, 197, 186], 118, 1, 7); }
    return { ...CRISP, k: 0.55, ao: 0.6, r: 4, sx: 1, sy: 2 };
  } },
  // yards between the houses: eight-sided slabs with small clay squares, 0.8 m
  pave: { m: 3.2, paint: (P, r) => {
    P.start([160, 150, 138], 70); const tone = [[240, 231, 214], [232, 224, 208], [244, 236, 221], [236, 226, 206]], q = 128, k = 24;
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const x = i * q, y = j * q, c = tone[(i + j * 2 + ((r() * 2) | 0)) % 4], a = 2; P.poly([[x + k + a, y + a], [x + q - k - a, y + a], [x + q - a, y + k + a], [x + q - a, y + q - k - a], [x + q - k - a, y + q - a], [x + k + a, y + q - a], [x + a, y + q - k - a], [x + a, y + k + a]], c, 150, 1); P.poly([[x, y - k + 3], [x + k - 3, y], [x, y + k - 3], [x - k + 3, y]], [[214, 150, 116], [204, 140, 108], [222, 162, 126]][(i + j) % 3], 146, 1); }
    grain(P, r, 5000, 1, 2.2, [[255, 251, 240, 0.5], [180, 166, 148, 0.34], [206, 190, 168, 0.45]]); return { ...CRISP, k: 0.55, ao: 0.6, r: 4, sx: 1, sy: 2 };
  } },
  concrete: { m: 4, paint: (P, r) => {
    P.start([176, 170, 163], 90); for (const [x, y, k] of [[0, 0, 1], [256, 0, 0.975], [0, 256, 0.98], [256, 256, 1.005]]) { P.rr(x + 1.5, y + 1.5, 253, 253, 3, [234 * k, 230 * k, 223 * k], 145, 1); for (const [a, b] of [[30, 30], [226, 30], [30, 226], [226, 226]]) { P.ell(x + a, y + b, 4.5, 4.5, 0, [188, 182, 174], 96, 1); P.ell(x + a, y + b, 3, 3, 0, [204, 198, 190]); } }
    grain(P, r, 6000, 1, 2.4, [[255, 253, 247, 0.45], [186, 178, 170, 0.35], [210, 203, 195, 0.5]]); for (let i = 0; i < 60; i++) P.ell(r() * U, r() * U, rand(r, 1, 2.6), rand(r, 1, 2), 0, [190, 183, 175], 120, 1); fibres(P, r, 90, 14, 60, [[255, 253, 248, 0.25], [170, 162, 156, 0.14]]); return { ...CRISP, ao: 0.6, r: 4, sx: 1, sy: 2 };
  } },
  cobble: { m: 3, paint: (P, r) => {      // flat stones of many sizes, tight joints
    P.start([158, 146, 130], 60); const n = 12, q = U / n, used = new Uint8Array(n * n), K = [[3, 2], [2, 2], [2, 3], [3, 3], [2, 1], [1, 2], [1, 1]], tone = [[238, 230, 216], [230, 222, 208], [227, 223, 214], [242, 236, 224], [232, 219, 202], [221, 213, 201]], jj = () => (r() - 0.5) * 3, g = 2.2;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      if (used[j * n + i]) continue; const s0 = (r() * 4) | 0, cells = (w, h) => { const a = []; for (let b = 0; b < h; b++) for (let e = 0; e < w; e++) a.push(((j + b) % n) * n + (i + e) % n); return a; }, [w, h] = K.map((_, t) => K[t < 4 ? (s0 + t) % 4 : t]).find(([a, b]) => cells(a, b).every((v) => !used[v])); for (const v of cells(w, h)) used[v] = 1;
      const x = i * q, y = j * q, X = x + w * q, Y = y + h * q, c = KIT.mul(tone[(r() * 6) | 0], rand(r, 0.95, 1.02)), p = [[x + g + jj(), y + g + jj()], [X - g + jj(), y + g + jj()], [X - g + jj(), Y - g + jj()], [x + g + jj(), Y - g + jj()]];
      P.draw((z) => { z.moveTo((p[3][0] + p[0][0]) / 2, (p[3][1] + p[0][1]) / 2); for (let v = 0; v < 4; v++) z.arcTo(p[v][0], p[v][1], p[(v + 1) % 4][0], p[(v + 1) % 4][1], 7); z.closePath(); }, [x, y, X, Y], c, 140 + r() * 25, 1);
    }
    grain(P, r, 8000, 1, 2.4, [[255, 252, 240, 0.5], [168, 150, 130, 0.36], [206, 188, 164, 0.45]]); fibres(P, r, 260, 6, 22, [[255, 251, 238, 0.35], [164, 148, 130, 0.25]]); return { ...CRISP, soft: 1.5, k: 0.55, ao: 0.6, r: 4, sx: 1, sy: 2 };
  } },
  // ---------------------------------------------------------------- nature
  grass: { m: 3, paint: (P, r) => { lawn(P, r, 9500); clover(P, r, 11); flowers(P, r, 13); return { k: 0, ao: 0, brush: 0.008, big: 0.004, fine: 0.012 }; } },
  // two rows, U = 3 m along the path, V = 0 at the path, 1 at the lawn: 0-256 earth to grass, 256-512 border stones to grass. Blades take the vertex colour (the lawn's), earth and stones keep their own
  grassedge: { m: 3, paint: (P, r) => {
    P.start([200, 162, 110], 120, 0); grain(P, r, 5200, 1, 3, EARTH); for (let i = 0; i < 90; i++) P.blob(r() * U, 256 - r() * 150, rand(r, 2, 5), rand(r, 2, 4), r, [210, 174, 122], 160, 0, 7);
    P.band(256, 256, [142, 122, 92], 70, 0); for (let i = 0, x = 0; i < 9; i++) { const w = [60, 52, 64, 50, 58, 62, 54, 60, 52][i], c = [[226, 212, 186], [212, 198, 174], [234, 222, 198]][i % 3]; P.rr(x + 2, 512 - 128, w - 4, 124, 12, c, 165, 0); grain(P, r, 150, 1, 2.6, [[255, 250, 236, 0.5], [168, 150, 128, 0.35]], [x + 4, 388, x + w - 4, 506]); x += w; }
    for (const [y0, y1, reach] of [[0, 256, 170], [256, 512, 116]]) cell(P, r, 0, y0, U, y1 - y0, () => { P.draw((q) => q.rect(-2, y0, 516, reach * 0.55), [1, y0, 511, y0 + reach * 0.55], BASEG, 128, 1); for (let i = 0; i < 2300; i++) { const t = r(), y = y0 + t * reach, a = 1.57 + (r() - 0.5) * 2.6, l = rand(r, 10, 24) * (y0 && t > 0.7 ? 0.8 : 1), x = r() * U; if (t > 0.72 && Math.sin(x * 0.0736) + Math.sin(x * 0.1227 + 2) * 0.8 < (t - 0.72) * 7 - 0.6) continue; blade(P, r, x, y, a, l, 128); } });
    return { ...CRISP, k: 0.45, ao: 0.6, r: 4, sx: 1, sy: 2 };
  } },
  sand: { m: 4, paint: (P, r) => {
    P.start([238, 231, 216], 128); for (let j = 0; j < 12; j++) { const a = 5 + r() * 4, ph = r() * 6, f = (x) => j * (U / 12) + Math.sin((x / U) * TAU * 2 + ph) * a + Math.sin((x / U) * TAU * 5 + j) * 2.5, L = (d, w, c, h) => { const p = []; for (let k = -1; k <= 33; k++) p.push([k * 16, f(k * 16) + d]); const Y = p.map((v) => v[1]); P.draw((q) => p.forEach((v, i) => q[i ? 'lineTo' : 'moveTo'](v[0], v[1])), [1, Math.min(...Y) - w, U - 1, Math.max(...Y) + w], c, h, 1, w); }; L(0, 9, [255, 250, 236, 0.35], 142); L(9, 7, [206, 188, 160, 0.22], 118); }
    grain(P, r, 9000, 1, 2.2, [[255, 253, 244, 0.6], [196, 172, 138, 0.4], [222, 204, 174, 0.5], [170, 148, 122, 0.25]]); pebbles(P, r, 20, 1.6, 3.4, [[252, 246, 234], [206, 188, 164], [232, 214, 196]]); return { ...CRISP, soft: 3, k: 0.4, ao: 0.25, r: 5 };
  } },
  dirt: { m: 3, paint: (P, r) => {
    P.start([226, 212, 190], 120); for (let i = 0; i < 40; i++) P.soft(r() * U, r() * U, rand(r, 20, 60), rand(r, 14, 40), r() < 0.5 ? [250, 238, 214, 0.2] : [168, 142, 116, 0.14]); grain(P, r, 9000, 1, 3, [[252, 242, 220, 0.5], [166, 140, 112, 0.42], [196, 172, 140, 0.5], [138, 114, 94, 0.28]]);
    pebbles(P, r, 150, 1.6, 4.2, [[242, 232, 214], [206, 190, 168], [228, 210, 184], [190, 172, 152]]); fibres(P, r, 60, 6, 18, [[150, 122, 92, 0.4], [250, 236, 206, 0.45]]); return { ...CRISP, soft: 2, k: 0.45, r: 4, sx: 1, sy: 2 };
  } },
  rock: { m: 6, paint: (P, r) => { const o = PAINT.rock(P, r); grain(P, r, 8000, 1, 3, [[255, 250, 240, 0.32], [150, 138, 132, 0.28], [206, 196, 184, 0.35]]); for (let i = 0; i < 26; i++) crackle(P, r, r() * U, r() * U, 5, rand(r, 6, 14), r() * 6, [150, 138, 130, 0.55], rand(r, 0.9, 1.8), null, 1.2); return { ...o, brush: 0.012, big: 0.006, fine: 0.02 }; } },
  // ---------------------------------------------------------------- building stuff
  rooftar: { m: 5, paint: (P, r) => {      // felt strips with welded seams and fine gravel
    P.start([228, 223, 215], 120); for (let j = 0; j < 4; j++) { const k = [1, 0.975, 1.01, 0.985][j]; P.band(j * 128, 128, [230 * k, 225 * k, 216 * k], 120, 1); }
    grain(P, r, 9000, 1, 2.4, [[255, 251, 242, 0.5], [168, 160, 152, 0.4], [198, 190, 180, 0.5]]); for (let j = 0; j < 4; j++) { P.band(j * 128, 9, [240, 236, 228], 160, 1); P.band(j * 128 + 9, 2.5, [170, 162, 154], 96, 1); P.rr(((j * 0.37 + 0.1) % 1) * U, j * 128 + 10, 7, 118, 2, [240, 236, 228], 156, 1); }
    grain(P, r, 900, 1, 2, [[186, 178, 170, 0.4]]); return { ...CRISP, soft: 2, ao: 0.6, r: 4, sx: 1, sy: 3 };
  } },
  stone: { m: 2.4, paint: (P, r) => { const o = PAINT.stone(P, r); grain(P, r, 5200, 1, 2.8, [[255, 253, 245, 0.42], [178, 168, 156, 0.32], [212, 202, 190, 0.4]]); fibres(P, r, 120, 5, 14, [[255, 253, 246, 0.42], [168, 156, 146, 0.26]]); return { ...o, soft: 2.5, brush: 0.01, big: 0.005, fine: 0.014 }; } },
  wood: { m: 2, paint: (P, r) => { const o = PAINT.wood(P, r); fibres(P, r, 420, 30, 130, [[255, 246, 226, 0.3], [126, 98, 78, 0.24], [170, 140, 112, 0.28]]); grain(P, r, 700, 1, 2, [[130, 104, 84, 0.3]]); return { ...o, soft: 2, brush: 0.01, big: 0.005, fine: 0.012 }; } },
  metal: { m: 2, paint: (P, r) => { const o = PAINT.metal(P, r); fibres(P, r, 240, 12, 70, [[255, 255, 255, 0.24], [140, 146, 156, 0.18]]); grain(P, r, 900, 1, 2, [[255, 255, 255, 0.3], [150, 154, 162, 0.25]]); return { ...o, soft: 2, brush: 0.01, big: 0.005, fine: 0.008 }; } },
};

const EARTH = [[223, 185, 128, 0.5], [147, 107, 65, 0.42], [174, 132, 81, 0.5], [122, 87, 55, 0.28]];      // = the dirt tile times the colour of the paths in park.js
const BASEG = [176, 194, 150], BLADES = [[250, 248, 204], [232, 240, 188], [220, 232, 176], [206, 222, 166], [190, 210, 156], [170, 192, 144]];
function blade(P, r, x, y, a, l, h = null) { const b = (r() - 0.5) * 0.9, c = BLADES[(r() * 6) | 0], x1 = x + Math.cos(a) * l * 0.55, y1 = y + Math.sin(a) * l * 0.55, x2 = x1 + Math.cos(a + b) * l * 0.45, y2 = y1 + Math.sin(a + b) * l * 0.45, w = rand(r, 1.5, 2.6), nx = -Math.sin(a) * w * 0.5, ny = Math.cos(a) * w * 0.5; P.poly([[x + nx, y + ny], [x1 + nx * 0.8, y1 + ny * 0.8], [x2, y2], [x1 - nx * 0.8, y1 - ny * 0.8], [x - nx, y - ny]], c, h, 1); }
function lawn(P, r, n) { P.start(BASEG); grain(P, r, 1500, 2, 5, [[146, 168, 128, 0.4], [196, 212, 158, 0.4]]); for (let i = 0; i < n; i++) blade(P, r, r() * U, r() * U, r() * TAU, rand(r, 9, 22)); }
function clover(P, r, n) { for (let i = 0; i < n; i++) { const X = r() * U, Y = r() * U; for (let k = 0; k < 9; k++) { const x = X + rand(r, -22, 22), y = Y + rand(r, -18, 18), a0 = r() * 6, c = r() < 0.5 ? [156, 200, 146] : [178, 214, 158]; for (let q = 0; q < 3; q++) P.ell(x + Math.cos(a0 + q * 2.09) * 3.2, y + Math.sin(a0 + q * 2.09) * 3.2, 3.1, 2.7, 0, c, 128, 1); P.ell(x, y, 1, 1, 0, [214, 236, 190], 128, 1); } } }
function flowers(P, r, n) { for (let i = 0; i < n; i++) { const x = r() * U, y = r() * U, c = i % 4 === 3 ? [250, 206, 70] : [250, 248, 240], R = i % 4 === 3 ? 2.4 : 3; for (let q = 0; q < 6; q++) P.ell(x + Math.cos(q * 1.047) * R, y + Math.sin(q * 1.047) * R, 1.9, 1.5, q * 1.047, c, 128, 0); P.ell(x, y, 1.7, 1.7, 0, [240, 186, 52], 128, 0); } }
