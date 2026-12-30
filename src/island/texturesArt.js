// The picture tiles of the texture set: signs, billboards, graffiti, icons, car and boat details. Used by textures.js only.
// Everything is drawn with shade(): light from the top left, darker and cooler to the bottom right.
const css = (c) => (typeof c === 'string' ? c : `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${c[3] ?? 1})`);
const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const lite = (c, k = 0.3) => mix(c, [255, 248, 214], k), dark = (c, k = 0.3) => mix(c, [62, 34, 78], k);
const C = { yel: [246, 196, 62], org: [236, 134, 52], red: [214, 74, 58], grn: [98, 152, 72], dgr: [56, 112, 66], brn: [140, 88, 54], crm: [250, 238, 208], nav: [44, 78, 112], tea: [58, 150, 140], pnk: [236, 128, 130], wht: [250, 246, 236], gry: [158, 164, 168], ink: [66, 52, 66] };

const at = (x, cx, cy, s, rot, f) => { x.save(); x.translate(cx, cy); if (rot) x.rotate(rot); x.scale(s, s); f(x); x.restore(); };
const path = (x, f) => { x.beginPath(); f(x); };
/** Filled shape with painted light; b = [x0,y0,x1,y1] of the light direction. */
const shade = (x, f, c, b, k = 0.3) => { const g = x.createLinearGradient(b[0], b[1], b[2], b[3]); g.addColorStop(0, css(lite(c, k))); g.addColorStop(0.45, css(c)); g.addColorStop(1, css(dark(c, k))); path(x, f); x.fillStyle = g; x.fill(); };
const fill = (x, f, c) => { path(x, f); x.fillStyle = css(c); x.fill(); };
const line = (x, w, c, f) => { path(x, f); x.lineWidth = w; x.strokeStyle = css(c); x.stroke(); };
const ball = (x, cx, cy, r, c, k) => { shade(x, (q) => q.arc(cx, cy, r, 0, 7), c, [cx - r * 0.7, cy - r * 0.8, cx + r * 0.6, cy + r * 0.9], k); fill(x, (q) => q.ellipse(cx - r * 0.36, cy - r * 0.42, r * 0.26, r * 0.15, -0.6, 0, 7), [255, 250, 226, 0.5]); };
const rect = (x, a, b, w, h, r, c, k) => shade(x, (q) => q.roundRect(a, b, w, h, r), c, [a, b, a + w * 0.3, b + h], k);
const leaf = (x, cx, cy, l, w, a, c = C.grn) => at(x, cx, cy, 1, a, (q) => { shade(q, (p) => { p.moveTo(0, 0); p.bezierCurveTo(l * 0.3, -w, l * 0.75, -w * 0.7, l, 0); p.bezierCurveTo(l * 0.75, w * 0.6, l * 0.3, w, 0, 0); }, c, [0, -w, l * 0.5, w]); line(q, Math.max(1.4, w * 0.1), lite(c, 0.45), (p) => { p.moveTo(l * 0.08, 0); p.lineTo(l * 0.85, 0); }); });

// ---- fruit and friends, each about 100 units big around (0,0)
const banana1 = (x, c = C.yel) => {
  shade(x, (q) => { q.moveTo(-46, -34); q.bezierCurveTo(-40, 22, 8, 44, 50, 20); q.quadraticCurveTo(56, 14, 50, 8); q.bezierCurveTo(16, 14, -18, -2, -34, -40); q.closePath(); }, c, [-20, -30, 10, 44], 0.35);
  line(x, 3, dark(c, 0.22), (q) => { q.moveTo(-40, -30); q.bezierCurveTo(-30, 12, 8, 30, 48, 15); }); fill(x, (q) => q.ellipse(50, 14, 6, 7, 0.4, 0, 7), [116, 82, 46]); rect(x, -48, -46, 14, 14, 4, [150, 130, 60]);
};
const bananas = (x) => { at(x, 4, 18, 0.95, 0.42, (q) => banana1(q, [232, 172, 50])); at(x, 2, 6, 1, 0.12, (q) => banana1(q, [242, 188, 56])); at(x, 4, -8, 1, -0.2, (q) => banana1(q, [250, 206, 78])); rect(x, -56, -48, 20, 22, 6, [128, 110, 54]); };
const pineapple = (x) => {
  for (const [a, l] of [[-2.5, 44], [-0.64, 44], [-2.1, 54], [-1.04, 54], [-1.8, 60], [-1.34, 60], [-1.57, 64]]) leaf(x, 0, -16, l, 11, a, a === -1.57 ? [128, 176, 84] : C.grn);
  x.save(); shade(x, (q) => q.ellipse(0, 22, 33, 42, 0, 0, 7), [236, 168, 56], [-24, -16, 24, 62]); x.clip();
  for (let i = -5; i < 6; i++) for (const s of [-60, 60]) line(x, 3, [186, 112, 44, 0.75], (q) => { q.moveTo(i * 17 + s, -30); q.lineTo(i * 17 - s, 74); });
  for (let i = -4; i < 5; i++) for (let j = -3; j < 6; j++) fill(x, (q) => q.arc(i * 17 + (j & 1 ? 8.5 : 0), 22 + j * 14.7, 3, 0, 7), [255, 222, 126, 0.8]); x.restore();
};
const orange = (x, c = C.org) => { ball(x, 0, 4, 38, c); leaf(x, 2, -32, 34, 11, -0.5); fill(x, (q) => q.arc(0, -32, 4, 0, 7), C.brn); };
const apple = (x) => { shade(x, (q) => { q.moveTo(0, -24); q.bezierCurveTo(30, -44, 52, -8, 34, 24); q.bezierCurveTo(24, 44, 10, 42, 0, 36); q.bezierCurveTo(-10, 42, -24, 44, -34, 24); q.bezierCurveTo(-52, -8, -30, -44, 0, -24); }, C.red, [-30, -34, 26, 42]); line(x, 5, C.brn, (q) => { q.moveTo(0, -22); q.quadraticCurveTo(2, -36, 8, -44); }); leaf(x, 6, -36, 30, 10, -0.2); fill(x, (q) => q.ellipse(-20, -10, 7, 12, 0.4, 0, 7), [255, 236, 214, 0.5]); };
const melon = (x) => { const s = (R) => (q) => { q.arc(0, -18, R, 0, Math.PI); q.closePath(); }; shade(x, s(54), C.dgr, [-40, -18, 30, 36]); fill(x, s(48), [222, 232, 176]); shade(x, s(43), [226, 84, 76], [-30, -20, 20, 26]); for (const [a, b] of [[-24, -4], [-8, 4], [8, -6], [24, 0], [0, 16], [-16, 12], [15, 12]]) fill(x, (q) => q.ellipse(a, b, 2.6, 4.2, 0.2, 0, 7), [72, 44, 44]); };
const berry = (x) => { shade(x, (q) => { q.moveTo(0, 46); q.bezierCurveTo(-50, 14, -42, -28, 0, -24); q.bezierCurveTo(42, -28, 50, 14, 0, 46); }, [220, 66, 70], [-26, -24, 20, 40]); for (let i = 0; i < 12; i++) fill(x, (q) => q.ellipse(-20 + (i % 4) * 13 + ((i / 4) & 1) * 5, -8 + ((i / 4) | 0) * 13, 2, 3.2, 0, 0, 7), [255, 222, 130]); for (const a of [-2.8, -2.1, -1.57, -1, -0.34]) leaf(x, 0, -20, 24, 7, a); };
const citrus = (x, c = C.org) => { fill(x, (q) => q.arc(0, 0, 30, 0, 7), c); fill(x, (q) => q.arc(0, 0, 26, 0, 7), C.crm); for (let i = 0; i < 8; i++) at(x, 0, 0, 1, i * Math.PI / 4, (q) => fill(q, (p) => { p.moveTo(4, 0); p.lineTo(22, -7); p.quadraticCurveTo(25, 0, 22, 7); p.closePath(); }, lite(c, 0.15))); };
const coconut = (x) => {
  ball(x, 0, 6, 42, [134, 88, 56]); fill(x, (q) => q.ellipse(0, -10, 34, 16, 0, 0, 7), [250, 244, 228]); fill(x, (q) => q.ellipse(0, -7, 26, 11, 0, 0, 7), [206, 226, 218]); line(x, 6, C.red, (q) => { q.moveTo(8, -8); q.lineTo(24, -56); q.lineTo(40, -60); });
  for (let i = 0; i < 5; i++) line(x, 2.4, [176, 126, 84, 0.8], (q) => { q.moveTo(-30 + i * 14, 14 + (i % 2) * 6); q.lineTo(-26 + i * 14, 30 + (i % 3) * 4); });
  at(x, -22, -28, 0.8, -0.4, (q) => { line(q, 3, C.brn, (p) => { p.moveTo(0, -18); p.lineTo(0, 26); }); shade(q, (p) => { p.moveTo(-30, -14); p.quadraticCurveTo(0, -50, 30, -14); p.closePath(); }, C.pnk, [-20, -40, 20, -10]); fill(q, (p) => { p.moveTo(-10, -14); p.quadraticCurveTo(0, -44, 0, -32); p.quadraticCurveTo(0, -44, 10, -14); p.closePath(); }, C.crm); });
};
const drink = (x, c = C.org) => {
  line(x, 6, C.red, (q) => { q.moveTo(2, 20); q.lineTo(20, -56); q.lineTo(36, -62); });
  shade(x, (q) => { q.moveTo(-30, -30); q.lineTo(30, -30); q.lineTo(23, 48); q.quadraticCurveTo(0, 54, -23, 48); q.closePath(); }, [196, 226, 230], [-30, -30, 24, 50], 0.2);
  shade(x, (q) => { q.moveTo(-26, -14); q.lineTo(26, -14); q.lineTo(20, 44); q.quadraticCurveTo(0, 49, -20, 44); q.closePath(); }, c, [-20, -20, 20, 46]);
  for (const [a, b, r] of [[-10, -8, 0.3], [9, -4, -0.2], [-4, 10, 0.1]]) at(x, a, b, 1, r, (q) => fill(q, (p) => p.roundRect(-8, -8, 16, 16, 4), [255, 244, 214, 0.55])); at(x, -28, -32, 0.6, 0.2, (q) => citrus(q, C.yel));
};
const cone = (x, a = C.pnk, b = C.crm, d = [150, 100, 74]) => { shade(x, (q) => { q.moveTo(-24, 4); q.lineTo(24, 4); q.lineTo(3, 58); q.quadraticCurveTo(0, 62, -3, 58); q.closePath(); }, [224, 164, 92], [-20, 0, 16, 50]); for (let i = -2; i < 3; i++) line(x, 2, [176, 116, 62, 0.7], (q) => { q.moveTo(i * 9, 6); q.lineTo(i * 3.6 + 3, 40); }); ball(x, -15, -8, 20, a); ball(x, 15, -8, 20, d); ball(x, 0, -32, 21, b); ball(x, 3, -54, 7, C.red); };
const monkey = (x) => {
  const b = [136, 88, 56], t = [232, 188, 142]; for (const s of [-1, 1]) { ball(x, s * 44, 0, 17, b); fill(x, (q) => q.arc(s * 44, 1, 10, 0, 7), t); }
  for (const a of [-0.4, 0, 0.4]) leaf(x, 0, -34, 20, 5, -1.57 + a, b); shade(x, (q) => q.ellipse(0, -2, 43, 41, 0, 0, 7), b, [-30, -40, 30, 38]);
  for (const e of [[-13, -8, 17, 18], [13, -8, 17, 18], [0, 16, 31, 22]]) fill(x, (q) => q.ellipse(...e, 0, 0, 7), t);
  for (const s of [-1, 1]) { fill(x, (q) => q.ellipse(s * 13, -8, 6, 8, 0, 0, 7), [58, 42, 42]); fill(x, (q) => q.arc(s * 13 - 2, -11, 2.2, 0, 7), C.wht); fill(x, (q) => q.arc(s * 4, 8, 2, 0, 7), [112, 70, 54]); }
  fill(x, (q) => { q.moveTo(-16, 17); q.quadraticCurveTo(0, 22, 16, 17); q.quadraticCurveTo(10, 34, 0, 34); q.quadraticCurveTo(-10, 34, -16, 17); }, [176, 62, 60]);
};

// ---- lettering: thick hand-drawn strokes, so it looks the same on every device
const arc = (q, a0, a1) => q.ellipse(0.4, 0.5, 0.33, 0.42, 0, a0, a1, true);
const GLYPH = {
  C: [0.8, (q) => arc(q, -0.85, 0.85)], O: [0.86, (q) => q.ellipse(0.43, 0.5, 0.35, 0.42, 0, 0, 6.3)], G: [0.86, (q) => { arc(q, -0.85, 0.5); q.lineTo(0.74, 0.54); q.lineTo(0.5, 0.54); }],
  M: [1.06, (q) => { q.moveTo(0.1, 0.92); q.lineTo(0.16, 0.08); q.lineTo(0.53, 0.66); q.lineTo(0.9, 0.08); q.lineTo(0.96, 0.92); }], I: [0.32, (q) => { q.moveTo(0.16, 0.08); q.lineTo(0.16, 0.92); }], N: [0.9, (q) => { q.moveTo(0.13, 0.92); q.lineTo(0.13, 0.08); q.lineTo(0.77, 0.92); q.lineTo(0.77, 0.08); }],
  S: [0.78, (q) => { q.moveTo(0.66, 0.2); q.bezierCurveTo(0.52, 0.0, 0.1, 0.04, 0.12, 0.29); q.bezierCurveTo(0.14, 0.52, 0.64, 0.46, 0.66, 0.71); q.bezierCurveTo(0.68, 0.97, 0.24, 1.02, 0.1, 0.78); }], ' ': [0.42, null],
};
function lettering(x, text, cx, cy, h, sx, thick, cols, r) {
  const gap = 0.14, L = [...text].map((t) => GLYPH[t]), tot = (L.reduce((s, g) => s + g[0] + gap, 0) - gap) * h * sx, wob = L.map(() => [(r() - 0.5) * 0.05, (r() - 0.5) * 3.5]);
  for (const [w, c, dx, dy] of cols) { let X = cx - tot / 2; x.strokeStyle = css(c); L.forEach((g, i) => { if (g[1]) { x.save(); x.translate(X + (g[0] * h * sx) / 2 + dx, cy + wob[i][1] + dy); x.rotate(wob[i][0]); x.scale(h * sx, h); x.translate(-g[0] / 2, -0.5); x.beginPath(); g[1](x); x.restore(); x.lineWidth = thick * w; x.stroke(); } X += (g[0] + gap) * h * sx; }); }
}
const board = (P, x, y, w, h, frame, face, t = 9) => { P.rr(x, y, w, h, 12, frame, 190, 0); P.rr(x + t, y + t, w - t * 2, h - t * 2, 8, face, 120, 0); };
const rays = (x, cx, cy, n, R, c) => { for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832; fill(x, (q) => { q.moveTo(cx, cy); q.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); q.lineTo(cx + Math.cos(a + 3.1416 / n) * R, cy + Math.sin(a + 3.1416 / n) * R); q.closePath(); }, c); } };
const clipTo = (x, a, b, w, h, f) => { x.save(); x.beginPath(); x.rect(a, b, w, h); x.clip(); f(); x.restore(); };
const bg = (x, a, b, w, h, c0, c1) => { const g = x.createLinearGradient(0, b, 0, b + h); g.addColorStop(0, css(c0)); g.addColorStop(1, css(c1)); x.fillStyle = g; x.fillRect(a, b, w, h); };

function billboard(P, y0, c0, c1, ray, f) {
  P.rr(0, y0, 512, 256, 6, [228, 214, 188], 200, 0); P.rr(12, y0 + 12, 488, 232, 6, c0, 120, 0); const x = P.c;
  clipTo(x, 12, y0 + 12, 488, 232, () => {
    bg(x, 12, y0 + 12, 488, 232, c0, c1); rays(x, 256, y0 + 140, 14, 420, ray);
    for (const [a, b, d] of [[12, 12, 0.5], [500, 12, 2.6], [12, 244, -0.6], [500, 244, -2.5]]) for (const t of [-0.55, 0, 0.55]) leaf(x, a, y0 + b, 92, 21, d + t, t ? C.dgr : C.grn); f(x, y0 + 128);
  });
}
function graffiti(P, y0, r, cols, seed) {
  const x = P.c, ink = [72, 48, 92], cy = y0 + 132; for (let i = 0; i < 2; i++) P.rr(i * 256 + 2, y0 + 2, 252, 252, 4, [196, 189, 178], 140, 0);
  clipTo(x, 0, y0, 512, 256, () => {
    for (let i = 0; i < 7; i++) fill(x, (q) => q.ellipse(40 + i * 72, cy + Math.sin(i * 2 + seed) * 30, 62, 50 + r() * 26, 0, 0, 7), [...cols[3], 0.85]);
    const B = []; for (let i = 0; i < 6; i++) B.push([66 + i * 76, cy + Math.sin(i * 1.7 + seed) * 26, 44 + r() * 16, 56 + r() * 18, (r() - 0.5) * 0.9, cols[i % 3]]);
    for (const [a, b, w, h, t] of B) fill(x, (q) => q.ellipse(a + 5, b + 8, w + 9, h + 9, t, 0, 7), ink);
    for (const [a, b, w, h, t, c] of B) { fill(x, (q) => q.ellipse(a, b, w + 6, h + 6, t, 0, 7), ink); shade(x, (q) => q.ellipse(a, b, w, h, t, 0, 7), c, [a - w * 0.5, b - h, a + w * 0.4, b + h], 0.42); line(x, 9, lite(c, 0.65), (q) => q.ellipse(a, b, w * 0.7, h * 0.74, t, 3.5, 4.7)); }
    for (let i = 0; i < 5; i++) { const a = 100 + i * 78, b = cy + Math.cos(i * 2.2 + seed) * 34, s = i & 1 ? -1 : 1, sp = (q) => { for (let k = 0; k <= 40; k++) { const u = k / 40, R = 34 * (1 - u * 0.85), g = u * 8 * s + i; q[k ? 'lineTo' : 'moveTo'](a + Math.cos(g) * R, b + Math.sin(g) * R); } }; line(x, 17, ink, sp); line(x, 10, i & 1 ? C.wht : cols[(i + 1) % 3], sp); }
    for (let i = 0; i < 16; i++) ball(x, 20 + r() * 472, y0 + (r() < 0.5 ? 18 + r() * 34 : 206 + r() * 34), 4 + r() * 9, cols[i % 3]);
    for (let i = 0; i < 6; i++) { const a = 40 + r() * 430, l = 80 + r() * 34; line(x, 5, cols[i % 3], (q) => { q.moveTo(a, cy + 50); q.lineTo(a, cy + l); }); }
  });
}
// a 4 x 4 sheet of 128-pixel pictures; f(ctx) draws around (0,0), 100 units = the cell
const sheet = (P, cells) => cells.forEach(([back, f], i) => { const x = (i % 4) * 128, y = ((i / 4) | 0) * 128; P.draw((q) => q.rect(x, y, 128, 128), [x + 1, y + 1, x + 127, y + 127], back, 120, 0); clipTo(P.c, x, y, 128, 128, () => at(P.c, x + 64, y + 64, 1.28, 0, f)); });
const star = (q, R, k = 0.46, n = 5) => { for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + (i * Math.PI) / n, d = i & 1 ? R * k : R; q[i ? 'lineTo' : 'moveTo'](Math.cos(a) * d, Math.sin(a) * d); } q.closePath(); };
const pic = (c, f) => [c, (x) => { bg(x, -50, -50, 100, 100, lite(c, 0.12), dark(c, 0.1)); f(x); }];
const FLAT = { k: 0, ao: 0, brush: 0.014, big: 0.002, fine: 0.006 }, RELIEF = { k: 0.3, ao: 0.6, brush: 0.017, big: 0.004 };

export const SIGNS = {
  soon: (P, r) => {
    P.start([120, 100, 90], 60, 0); const W = [[[204, 70, 54], C.crm, [204, 70, 54], [246, 204, 150]], [[74, 54, 60], [246, 190, 66], [92, 52, 54], [255, 226, 140]], [[238, 222, 186], [44, 136, 130], C.crm, [24, 84, 92]], [[250, 216, 120], [222, 96, 58], [255, 244, 214], [146, 48, 50]]];
    W.forEach(([fr, face, ink, sh], i) => { const y = i * 128; board(P, 2, y + 2, 508, 124, fr, (q) => { const g = q.createLinearGradient(0, y, 0, y + 128); g.addColorStop(0, css(lite(face, 0.2))); g.addColorStop(1, css(dark(face, 0.08))); return g; }, 10); lettering(P.c, 'COMING SOON', 256, y + 64, 70, 0.66, 14.5, [[1.05, sh, 2.5, 4.5], [1, ink, 0, 0]], r); });
    return RELIEF;
  },
  vsign: (P) => {
    P.start([90, 74, 70], 60, 0); const S = [[[200, 76, 58], [252, 232, 178], [248, 206, 120], bananas, orange], [[60, 112, 92], [246, 200, 92], [238, 150, 72], pineapple, (x) => citrus(x, C.org)], [[230, 168, 70], [92, 178, 182], [44, 128, 146], drink, (x) => citrus(x, [150, 186, 78])], [[116, 78, 60], [242, 152, 134], [222, 104, 96], coconut, berry]];
    S.forEach(([fr, a, b, f, g], i) => { const x = i * 128; board(P, x + 3, 3, 122, 506, fr, a, 10); const q = P.c; clipTo(q, x + 13, 13, 102, 486, () => {
      bg(q, x + 13, 13, 102, 486, a, b); rays(q, x + 64, 256, 12, 320, [255, 255, 255, 0.14]); for (const [y, d] of [[16, 1], [496, -1]]) for (const t of [0.5, 1.2, 1.94, 2.64]) leaf(q, x + 64, y, 56, 14, t * d, t > 1 && t < 2 ? C.grn : C.dgr);
      fill(q, (p) => p.arc(x + 64, 250, 49, 0, 7), [255, 250, 232, 0.5]); at(q, x + 64, 252, 0.88, 0, f); at(q, x + 64, 122, 0.6, -0.15, g); at(q, x + 64, 388, 0.6, 0.15, g); }); });
    return RELIEF;
  },
  bill_a: (P) => {
    P.start([120, 100, 90], 60, 0);
    billboard(P, 0, [255, 236, 170], [250, 190, 96], [255, 250, 214, 0.4], (x, y) => { fill(x, (q) => q.ellipse(262, y + 76, 170, 18, 0, 0, 7), [190, 110, 60, 0.35]); at(x, 152, y + 22, 1.15, -0.25, bananas); at(x, 368, y + 26, 1.1, 0.35, bananas); at(x, 262, y + 2, 1.9, 0, bananas); });
    billboard(P, 256, [150, 212, 196], [74, 164, 152], [236, 252, 224, 0.25], (x, y) => { fill(x, (q) => q.ellipse(256, y + 80, 200, 18, 0, 0, 7), [30, 84, 92, 0.35]); at(x, 256, y - 8, 1.5, 0, pineapple); at(x, 110, y + 26, 1.25, -0.1, melon); at(x, 402, y + 26, 1.2, 0.2, bananas); at(x, 186, y + 34, 1.1, 0, orange); at(x, 326, y + 34, 1.08, 0.08, apple); at(x, 256, y + 66, 0.66, 0, berry); });
    return RELIEF;
  },
  bill_b: (P) => {
    P.start([120, 100, 90], 60, 0);
    billboard(P, 0, [130, 204, 220], [52, 142, 176], [236, 250, 250, 0.22], (x, y) => { for (const [a, b, s] of [[96, -40, 16], [430, -20, 20], [150, 60, 12], [392, 66, 14], [66, 34, 10]]) ball(x, a, y + b, s, [190, 230, 236], 0.3); at(x, 256, y + 12, 1.7, 0, (q) => drink(q, C.org)); at(x, 138, y + 26, 1.25, -0.12, (q) => drink(q, [226, 88, 96])); at(x, 374, y + 26, 1.25, 0.1, (q) => drink(q, [150, 186, 78])); });
    billboard(P, 256, [252, 190, 170], [236, 118, 112], [255, 240, 220, 0.28], (x, y) => { at(x, 178, y + 14, 1.75, -0.06, monkey); at(x, 338, y + 4, 1.6, 0.16, (q) => cone(q)); at(x, 438, y - 40, 0.7, 0.3, berry); at(x, 438, y + 50, 0.7, -0.2, (q) => cone(q, [150, 200, 170], [240, 196, 90])); });
    return RELIEF;
  },
  graffiti_a: (P, r) => { P.start([170, 164, 156], 80, 0); graffiti(P, 0, r, [[236, 96, 84], [250, 190, 72], [72, 170, 180], [120, 84, 156]], 0.4); graffiti(P, 256, r, [[86, 180, 130], [72, 144, 206], [246, 220, 110], [40, 88, 120]], 2.1); return RELIEF; },
  graffiti_b: (P, r) => { P.start([170, 164, 156], 80, 0); graffiti(P, 0, r, [[240, 130, 160], [140, 104, 190], [252, 206, 120], [92, 56, 120]], 3.4); graffiti(P, 256, r, [[246, 144, 64], [64, 168, 160], [244, 232, 200], [170, 62, 70]], 5.2); return RELIEF; },
  icons: (P) => {
    P.start(C.wht, 120, 0); const W = C.wht, metal = [186, 190, 192], k = C.ink;
    sheet(P, [
      pic([90, 176, 170], (x) => at(x, 0, 0, 0.82, 0, bananas)), pic([250, 214, 130], (x) => { at(x, 2, -16, 0.62, 0, pineapple); at(x, -20, 14, 0.6, 0, (q) => orange(q)); at(x, 22, 16, 0.58, 0, apple); }),
      pic([238, 214, 172], (x) => { line(x, 8, [176, 70, 56], (q) => q.arc(26, 8, 13, -1.4, 1.5)); fill(x, (q) => q.ellipse(-2, 34, 34, 5, 0, 0, 7), [250, 240, 220]); shade(x, (q) => { q.moveTo(-30, -14); q.lineTo(26, -14); q.quadraticCurveTo(26, 30, 8, 32); q.lineTo(-12, 32); q.quadraticCurveTo(-30, 30, -30, -14); }, C.red, [-26, -14, 20, 32]); fill(x, (q) => q.ellipse(-2, -14, 28, 7, 0, 0, 7), [104, 64, 48]); for (const a of [-12, 6]) line(x, 5, [255, 252, 240], (q) => { q.moveTo(a, -25); q.bezierCurveTo(a - 8, -32, a + 8, -36, a, -44); }); }),
      pic([244, 168, 160], (x) => at(x, 0, 4, 0.76, 0, (q) => cone(q, [150, 200, 170]))),
      pic([86, 164, 190], (x) => { shade(x, (q) => { q.moveTo(-34, 0); q.quadraticCurveTo(-6, -30, 22, -2); q.lineTo(38, -18); q.quadraticCurveTo(32, 0, 38, 18); q.lineTo(22, 2); q.quadraticCurveTo(-6, 30, -34, 0); }, C.org, [-10, -24, 0, 24]); fill(x, (q) => q.arc(-20, -4, 4.4, 0, 7), k); line(x, 3, lite(C.org, 0.5), (q) => q.arc(-20, 0, 16, -0.8, 0.8)); }),
      pic(C.nav, (x) => { line(x, 8, W, (q) => { q.moveTo(0, -20); q.lineTo(0, 32); q.moveTo(-17, -10); q.lineTo(17, -10); q.moveTo(-32, 8); q.quadraticCurveTo(-26, 34, 0, 34); q.quadraticCurveTo(26, 34, 32, 8); }); line(x, 7, W, (q) => q.arc(0, -28, 8, 0, 7)); for (const s of [-1, 1]) fill(x, (q) => { q.moveTo(s * 34, -4); q.lineTo(s * 42, 14); q.lineTo(s * 22, 12); q.closePath(); }, W); }),
      pic([110, 182, 216], (x) => at(x, 0, 0, 1, -0.5, (q) => { shade(q, (p) => { p.moveTo(-6, -4); p.lineTo(-18, -40); p.lineTo(-8, -40); p.lineTo(16, -4); p.lineTo(16, 4); p.lineTo(-8, 40); p.lineTo(-18, 40); p.lineTo(-6, 4); p.closePath(); }, [226, 92, 70], [0, -40, 0, 40]); shade(q, (p) => { p.moveTo(-40, -16); p.lineTo(-30, -16); p.lineTo(-20, -8); p.lineTo(26, -8); p.quadraticCurveTo(44, 0, 26, 8); p.lineTo(-20, 8); p.lineTo(-30, 16); p.lineTo(-40, 16); p.lineTo(-34, 0); p.closePath(); }, W, [0, -12, 0, 14]); })),
      pic([240, 214, 160], (x) => { shade(x, (q) => { q.moveTo(-50, 50); q.lineTo(-50, 8); q.bezierCurveTo(-30, -40, 24, -46, 34, -10); q.bezierCurveTo(20, -24, 0, -12, 6, 8); q.bezierCurveTo(12, 24, 34, 20, 50, 10); q.lineTo(50, 50); q.closePath(); }, [58, 148, 176], [-20, -36, 0, 46]); line(x, 6, W, (q) => { q.moveTo(-50, 6); q.bezierCurveTo(-30, -42, 24, -48, 34, -10); }); line(x, 5, [160, 214, 222], (q) => { q.moveTo(-40, 28); q.quadraticCurveTo(-10, 12, 20, 34); }); }),
      [metal, (x) => { const o = (R) => (q) => { for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + (i * Math.PI) / 4; q[i ? 'lineTo' : 'moveTo'](Math.cos(a) * R, Math.sin(a) * R); } q.closePath(); }; fill(x, o(53), W); shade(x, o(47), [204, 60, 52], [-30, -40, 30, 44], 0.15); fill(x, (q) => { q.roundRect(-16, -2, 32, 30, 11); for (const [i, h] of [[0, 22], [1, 28], [2, 27], [3, 20]]) q.roundRect(-16 + i * 8.3, -h - 2, 7, h + 14, 3.5); }, W); line(x, 8, W, (q) => { q.moveTo(14, 18); q.lineTo(25, 3); }); }],
      [metal, (x) => { fill(x, (q) => q.arc(0, 0, 49, 0, 7), W); shade(x, (q) => q.arc(0, 0, 45, 0, 7), [206, 60, 52], [-30, -40, 30, 44], 0.15); fill(x, (q) => q.roundRect(-32, -9, 64, 18, 4), W); }],
      pic([52, 116, 168], (x) => fill(x, (q) => { q.moveTo(-34, -9); q.lineTo(4, -9); q.lineTo(4, -28); q.lineTo(38, 0); q.lineTo(4, 28); q.lineTo(4, 9); q.lineTo(-34, 9); q.closePath(); }, W)),
      pic([52, 116, 168], (x) => { fill(x, (q) => { q.moveTo(0, -44); q.lineTo(44, 40); q.lineTo(-44, 40); q.closePath(); }, W); fill(x, (q) => q.arc(2, -16, 6, 0, 7), k); line(x, 8, k, (q) => { q.moveTo(1, -6); q.lineTo(-1, 10); }); line(x, 5.5, k, (q) => { q.moveTo(-1, 10); q.lineTo(-10, 25); q.moveTo(-1, 10); q.lineTo(9, 25); q.moveTo(1, -4); q.lineTo(-11, 5); q.moveTo(1, -4); q.lineTo(12, 4); }); for (let i = -2; i < 3; i++) fill(x, (q) => q.rect(i * 13 - 4, 30, 8, 7), k); }),
      pic([250, 216, 160], (x) => { const t = [204, 158, 100]; fill(x, (q) => q.ellipse(0, 46, 48, 10, 0, 0, 7), C.grn); for (const [a, b, h] of [[30, 40, 18], [24, 22, 18], [18, 4, 18], [12, -14, 18], [6, -32, 14]]) { rect(x, -a, b - h + 2, a * 2, h, 3, t); for (let i = -1; i < 2; i++) if (a > 10) fill(x, (q) => q.roundRect((i * a) / 1.8 - 2.6, b - h + 8, 5.2, h - 7, 2.6), [120, 78, 66]); } }),
      pic([104, 164, 88], (x) => { ball(x, 0, 0, 37, [246, 242, 232], 0.22); const n = [74, 66, 78]; fill(x, (q) => star(q, 15, 0.81), n); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * 1.2566; line(x, 3, n, (q) => { q.moveTo(Math.cos(a) * 13, Math.sin(a) * 13); q.lineTo(Math.cos(a) * 26, Math.sin(a) * 26); }); at(x, Math.cos(a) * 31, Math.sin(a) * 31, 1, a, (q) => fill(q, (p) => p.ellipse(0, 0, 5, 9, 0, 0, 7), n)); } }),
      pic([72, 92, 148], (x) => { line(x, 8, [250, 204, 84], (q) => star(q, 36)); shade(x, (q) => star(q, 36), [250, 204, 84], [-20, -30, 20, 34]); }),
      [[246, 244, 238], () => {}],
    ]); return FLAT;
  },
  dial: (P) => {
    P.start(C.gry, 120, 0); const chrome = [200, 204, 204], rub = [58, 56, 58];
    const diag = (a, b) => (x) => { bg(x, -50, -50, 100, 100, lite(a, 0.1), dark(a, 0.08)); for (let i = -2; i < 4; i++) fill(x, (q) => { q.moveTo(i * 50 - 25, 50); q.lineTo(i * 50, 50); q.lineTo(i * 50 + 100, -50); q.lineTo(i * 50 + 75, -50); q.closePath(); }, b); };
    sheet(P, [
      [[66, 66, 70], (x) => { shade(x, (q) => q.arc(0, 0, 47, 0, 7), chrome, [-30, -40, 30, 40]); const g = x.createRadialGradient(-6, -8, 4, 0, 0, 40); g.addColorStop(0, '#fffbe2'); g.addColorStop(0.55, '#ffeeb4'); g.addColorStop(1, '#dcb878'); path(x, (q) => q.arc(0, 0, 39, 0, 7)); x.fillStyle = g; x.fill(); for (const a of [-18, 0, 18]) line(x, 2, [206, 170, 110, 0.5], (q) => { q.moveTo(a, -32); q.lineTo(a, 32); }); }],
      [[120, 34, 36], (x) => { rect(x, -46, -46, 92, 92, 12, [212, 58, 48], 0.25); rect(x, -38, 12, 76, 26, 6, [240, 150, 64], 0.25); for (const b of [-32, -18, -4]) line(x, 3, [150, 34, 40, 0.5], (q) => { q.moveTo(-38, b); q.lineTo(38, b); }); fill(x, (q) => q.ellipse(-20, -34, 16, 5, -0.1, 0, 7), [255, 190, 170, 0.5]); }],
      [chrome, (x) => { rect(x, -50, -50, 100, 100, 6, chrome, 0.2); fill(x, (q) => q.roundRect(-43, -42, 86, 84, 6), [52, 50, 54]); for (let i = 0; i < 5; i++) rect(x, -43, -38 + i * 16.4, 86, 9, 3, [176, 180, 182], 0.3); }],
      [[190, 190, 184], (x) => { rect(x, -50, -50, 100, 100, 8, [196, 198, 196], 0.2); rect(x, -45, -45, 90, 90, 8, [248, 240, 214], 0.08); fill(x, (q) => q.rect(-45, 26, 90, 12), C.tea); at(x, 0, -6, 0.5, 0, bananas); for (const a of [-36, 36]) fill(x, (q) => q.arc(a, -36, 3.4, 0, 7), [132, 128, 124]); }],
      [C.yel, (x) => { bg(x, -50, -50, 100, 100, lite(C.yel, 0.1), dark(C.yel, 0.06)); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) if ((i + j) & 1) fill(x, (q) => q.rect(-50 + i * 25, -50 + j * 25, 25, 25), [58, 52, 56]); }],
      [rub, (x) => { shade(x, (q) => q.arc(0, 0, 49, 0, 7), [76, 74, 76], [-30, -40, 30, 40], 0.15); shade(x, (q) => q.arc(0, 0, 33, 0, 7), [206, 208, 204], [-24, -30, 24, 32]); for (let i = 0; i < 5; i++) at(x, 0, 0, 1, i * 1.2566, (q) => fill(q, (p) => p.ellipse(0, -20, 6, 8, 0, 0, 7), [92, 90, 94])); ball(x, 0, 0, 9, [226, 226, 218]); }],
      [[198, 198, 190], (x) => { rect(x, -50, -50, 100, 100, 5, [206, 206, 196], 0.12); fill(x, (q) => q.arc(0, 0, 43, 0, 7), [66, 64, 68]); for (let i = 0; i < 5; i++) at(x, 0, 0, 1, i * 1.2566, (q) => shade(q, (p) => { p.moveTo(0, 0); p.bezierCurveTo(6, -18, 24, -30, 8, -39); p.bezierCurveTo(-12, -40, -14, -18, 0, 0); }, [128, 130, 134], [-10, -38, 14, 0])); for (const R of [16, 26, 36]) line(x, 2.4, [186, 186, 180], (q) => q.arc(0, 0, R, 0, 7)); line(x, 4, [206, 206, 196], (q) => { q.moveTo(-43, 0); q.lineTo(43, 0); q.moveTo(0, -43); q.lineTo(0, 43); }); ball(x, 0, 0, 9, [196, 196, 188]); }],
      [C.wht, (x) => { rect(x, -50, -50, 100, 100, 2, [238, 234, 222], 0.05); shade(x, (q) => q.arc(0, 0, 42, 0, 7), [206, 170, 104], [-30, -36, 30, 38]); for (let i = 0; i < 8; i++) fill(x, (q) => q.arc(Math.cos(i * 0.785) * 37, Math.sin(i * 0.785) * 37, 2.6, 0, 7), [140, 104, 62]); shade(x, (q) => q.arc(0, 0, 31, 0, 7), [84, 130, 160], [-10, -30, 10, 34], 0.3); }],
      [[198, 178, 140], (x) => { shade(x, (q) => q.arc(0, 0, 49, 0, 7), [146, 100, 66], [-34, -40, 34, 40]); shade(x, (q) => q.arc(0, 0, 41, 0, 7), [250, 242, 220], [-30, -38, 30, 40], 0.1); for (let i = 0; i < 12; i++) at(x, 0, 0, 1, (i * Math.PI) / 6, (q) => fill(q, (p) => p.roundRect(-2, -37, i % 3 ? 3 : 5, i % 3 ? 7 : 11, 1.5), C.ink)); line(x, 6, C.ink, (q) => { q.moveTo(0, 0); q.lineTo(-17, -11); }); line(x, 4.4, C.ink, (q) => { q.moveTo(0, 0); q.lineTo(14, -27); }); fill(x, (q) => q.arc(0, 0, 5, 0, 7), C.red); }],
      [[120, 70, 50], (x) => { shade(x, (q) => q.arc(0, 0, 49, 0, 7), [178, 72, 56], [-34, -40, 34, 40]); shade(x, (q) => q.arc(0, 0, 41, 0, 7), [242, 222, 186], [-30, -36, 30, 40], 0.16); line(x, 3, [214, 182, 138, 0.8], (q) => q.arc(0, 0, 28, 0, 7)); for (let i = 0; i < 8; i++) ball(x, Math.cos(i * 0.785 + 0.4) * 45, Math.sin(i * 0.785 + 0.4) * 45, 3.6, C.yel); }],
      [[92, 156, 172], (x) => { line(x, 22, [66, 84, 104], (q) => q.arc(1.5, 3, 34, 0, 7)); line(x, 22, [248, 242, 228], (q) => q.arc(0, 0, 34, 0, 7)); x.lineCap = 'butt'; for (let i = 0; i < 4; i++) line(x, 22, [216, 74, 58], (q) => q.arc(0, 0, 34, i * 1.5708 + 0.4, i * 1.5708 + 1.18)); x.lineCap = 'round'; line(x, 4, [255, 250, 236, 0.6], (q) => q.arc(0, 0, 38, 3.5, 5)); }],
      [[168, 120, 76], (x) => { rect(x, -50, -50, 100, 100, 8, [186, 138, 90], 0.2); rect(x, -39, -39, 78, 78, 6, [158, 110, 70], 0.2); for (const a of [-13, 13]) line(x, 3, [104, 70, 50, 0.7], (q) => { q.moveTo(a, -38); q.lineTo(a, 38); }); line(x, 6, [206, 200, 184], (q) => q.arc(0, 8, 11, 0, Math.PI)); for (const a of [-24, 24]) rect(x, a - 8, -48, 16, 14, 3, [196, 190, 174]); }],
      [C.wht, diag([246, 240, 226], [212, 70, 56])], [C.yel, diag([246, 192, 60], [62, 56, 60])],
      [C.org, (x) => { bg(x, -50, -50, 100, 100, [246, 142, 62], [232, 112, 46]); for (const b of [-26, 10]) { fill(x, (q) => q.rect(-50, b, 100, 18), [240, 226, 120]); fill(x, (q) => q.rect(-50, b + 4, 100, 10), [246, 244, 226]); } }],
      [[104, 72, 50], (x) => { for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const a = -50 + i * 33.4, b = -50 + j * 33.4; rect(x, a + 1.5, b + 1.5, 30.4, 30.4, 4, mix([206, 158, 104], [176, 124, 78], ((i * 5 + j * 3) % 4) / 3), 0.2); for (const R of [4, 8, 12]) line(x, 1.4, [134, 88, 56, 0.6], (q) => q.ellipse(a + 15 + i, b + 17 - j, R, R * 0.85, 0, 0, 7)); } }],
    ]); return FLAT;
  },
};
