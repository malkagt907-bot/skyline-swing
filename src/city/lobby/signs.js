// Everything written in the lobby: names over the portals, boards of the areas, the five pictures of the learning trail, the mall. Painted once into one picture = one draw call.
import { SMALL, BIG, AREAS, STATIONS, SHOPS, MALL, PIE, facing, inShop } from './plan.js';
const W = 2048, H = 2304;
/** Picture of the name board of shop q; the two shops that are still empty share one. */
const cellOf = (q) => { const i = ['hats', 'face', 'badges', 'neck', 'back', 'hands'].indexOf(q.id); return i < 0 ? [q.soon ? 0 : 512, 2048] : [(i % 4) * 512, 1792 + (i >> 2) * 128]; };
/** Where each sign hangs: { x, y, z, ry, w, h, cell: [x, y, w, h] in the picture, kind, name, hint }. PURE. Areas have two sides. */
export const SIGNS = [
  ...[BIG, ...SMALL].map((p, i) => { const big = !i; return { kind: 'plank', x: p.x, z: p.z, ry: p.ry, y: 2 * p.r + 1.35, w: big ? 2.9 : 2.25, h: big ? 0.72 : 0.56, off: 0.182, cell: [(i % 4) * 512, (i >> 2) * 128, 512, 128], name: p.name }; }),
  ...AREAS.flatMap((a, i) => [0, Math.PI].map((t) => ({ kind: 'plank', x: a.x, z: a.z, ry: a.ry + t, y: 3.575, w: 4.8, h: 1.2, off: t ? 0.02 : 0.12, cell: [(i % 2) * 1024, 256 + (i >> 1) * 256, 1024, 256], name: a.name, hint: a.hint }))),
  ...STATIONS.map((s, i) => ({ kind: 'lesson', x: s.x, z: s.z, ry: s.ry ?? Math.PI / 2 - 0.35, y: s.y + 1.78, w: 1.9, h: 1.9, off: 0.06, cell: i < 4 ? [i * 512, 768, 512, 512] : [0, 1280, 512, 512], ...{ n: s.n, name: s.name, hint: s.hint } })),
  { kind: 'mall', x: MALL.x - MALL.r - 1.24, z: MALL.z, ry: -Math.PI / 2, y: 9.35, w: 13.6, h: 4.63, off: 0.1, cell: [512, 1280, 1504, 512], name: 'MONKEY MALL', hint: 'Hats, masks, badges, wings and more' },
  ...SHOPS.map((q) => { const [x, z] = inShop(q, 0, MALL.front); return { kind: 'shop', x, z, ry: facing(q.a), off: 0.16, y: 5.62, w: 7.6, h: 1.9, cell: [...cellOf(q), 512, 128], name: q.name, c: q.c, icon: q.soon ? 'soon' : q.id }; }),
  // the picture alone, on the round board at the back of each shop
  ...SHOPS.map((q) => { const [x, z] = inShop(q, 0, q.soon ? MALL.front + 0.16 : MALL.back - 0.04), [cx, cy] = cellOf(q), s = q.soon ? 1.8 : 3.0; return { kind: 'badge', x, z, ry: facing(q.a), off: q.soon ? 0.12 : 0.14, y: q.soon ? 2.62 : 2.35, w: s, h: s, cell: [cx + 28, cy + 14, 100, 100] }; }),
  ...[1, -1].map((k) => ({ kind: 'plank', x: MALL.x + k * 2.2, z: MALL.z, ry: (k * Math.PI) / 2, off: 0.07, y: 4.85, w: 4, h: 1, cell: [1536, 1920, 512, 128], name: 'NEW' })),
  ...SHOPS.filter((q) => q.id === 'drop').map((q) => { const [x, z] = inShop(q, 0, MALL.front + 1.2); return { kind: 'plank', x, z, ry: facing(q.a), off: 0.06, y: 4.06, w: 4.7, h: 0.5875, cell: [1024, 2048, 1024, 128], name: 'NEW THINGS EVERY UPDATE' }; }),
  // the way up to the mirror: over both stairs and on the edge of the upper floor
  ...[-1, 1].map((s) => { const a = Math.PI - s * PIE, u = s * 1.52, v = MALL.front + 1.44; return { kind: 'plank', x: MALL.x + Math.cos(a) * v - Math.sin(a) * u, z: MALL.z + Math.sin(a) * v + Math.cos(a) * u, ry: facing(a), off: 0.075, y: 3.81, w: 1.74, h: 0.44, cell: [1024, 1920, 512, 128], name: '▲ MIRROR' }; }),
  { kind: 'plank', x: MALL.x - MALL.front - 0.1, z: MALL.z, ry: Math.PI / 2, off: 0.13, y: 4.69, w: 2.4, h: 0.6, cell: [1024, 1920, 512, 128], name: '▲ MIRROR' },
];
const FONT = '"Trebuchet MS", "Segoe UI", sans-serif', hex = (c) => '#' + c.toString(16).padStart(6, '0');
/** The drawings on the five boards: brown monkey hands, yellow arrows. x = canvas, 512 x 512. */
function lesson(x, s) {
  const FUR = '#8a5a36', PAD = '#f0c69a', INK = '#4a3020', YEL = '#ffb52e';
  const line = (p, w, c, dash) => { x.strokeStyle = c; x.lineWidth = w; x.lineCap = 'round'; x.setLineDash(dash || []); x.beginPath(); p.forEach((q, i) => x[i ? 'lineTo' : 'moveTo'](...q)); x.stroke(); x.setLineDash([]); };
  const arrow = (a, b, c, d, w = 16) => { line([[a, b], [c, d]], w + 10, INK); const t = Math.atan2(d - b, c - a), h = w * 2.1, tri = (k) => { x.beginPath(); x.moveTo(c + Math.cos(t) * (h + k), d + Math.sin(t) * (h + k)); x.lineTo(c + Math.cos(t + 2.2) * (h + k), d + Math.sin(t + 2.2) * (h + k)); x.lineTo(c + Math.cos(t - 2.2) * (h + k), d + Math.sin(t - 2.2) * (h + k)); x.closePath(); }; tri(8); x.fillStyle = INK; x.fill(); line([[a, b], [c, d]], w, YEL); tri(0); x.fillStyle = YEL; x.fill(); };
  /** Hand from behind: arm end (ax, ay), palm (cx, cy), fist = holds something. */
  const hand = (ax, ay, cx, cy, fist) => { const t = Math.atan2(cy - ay, cx - ax); line([[ax, ay], [cx, cy]], 46, INK); line([[ax, ay], [cx, cy]], 34, FUR); x.save(); x.translate(cx, cy); x.rotate(t); const f = fist ? [[16, -21, 14], [22, -7, 14], [22, 8, 14], [16, 22, 14]] : [[42, -23, 12], [50, -8, 12], [50, 8, 12], [42, 23, 12]]; for (const [u, v, r] of f) { x.beginPath(); x.ellipse(u, v, r * 1.7, r * 0.95, 0, 0, 7); x.fillStyle = FUR; x.strokeStyle = INK; x.lineWidth = 6; x.stroke(); x.fill(); } x.beginPath(); x.ellipse(0, 0, 32, 32, 0, 0, 7); x.strokeStyle = INK; x.lineWidth = 6; x.stroke(); x.fillStyle = FUR; x.fill(); x.beginPath(); x.ellipse(-2, 0, 19, 20, 0, 0, 7); x.fillStyle = PAD; x.fill(); x.restore(); };
  const floor = (y, a = 60, b = 452) => { x.fillStyle = '#7cb84e'; x.strokeStyle = INK; x.lineWidth = 6; x.beginPath(); x.roundRect(a, y, b - a, 24, 10); x.fill(); x.stroke(); };
  if (s.n === 1) { floor(372); hand(150, 170, 176, 322); hand(330, 170, 304, 322); arrow(96, 210, 96, 300); arrow(384, 210, 384, 300); arrow(200, 150, 290, 150, 18); }
  if (s.n === 2) { floor(384); hand(170, 220, 170, 336); hand(342, 220, 342, 336); arrow(256, 340, 256, 168, 26); line([[110, 366], [84, 346]], 8, INK); line([[402, 366], [428, 346]], 8, INK); }
  if (s.n === 3) { x.fillStyle = '#b9ab93'; x.strokeStyle = INK; x.lineWidth = 6; x.beginPath(); x.roundRect(120, 118, 236, 290, 14); x.fill(); x.stroke(); for (const [a, b, c] of [[190, 180, '#d9583f'], [292, 246, '#2f9d98'], [190, 320, '#f0b63c'], [296, 366, '#8a6bc4']]) { x.beginPath(); x.ellipse(a, b, 26, 16, 0, 0, 7); x.fillStyle = c; x.fill(); x.stroke(); } hand(196, 318, 190, 196, true); hand(306, 392, 292, 262, true); arrow(414, 340, 414, 180, 20); }
  if (s.n === 4) { line([[60, 168], [452, 168]], 26, INK); line([[60, 168], [452, 168]], 14, '#c08850'); for (const a of [120, 256, 392]) { x.beginPath(); x.arc(a, 168, 17, 0, 7); x.fillStyle = '#d9583f'; x.strokeStyle = INK; x.lineWidth = 6; x.fill(); x.stroke(); } hand(206, 380, 128, 194, true); hand(250, 380, 256, 194, true); arrow(296, 300, 392, 236, 18); }
  if (s.n === 5) { line([[150, 128], [362, 128]], 40, INK); line([[150, 128], [362, 128]], 28, '#b98052'); line([[256, 134], [134, 300]], 12, INK); line([[256, 134], [134, 300]], 6, '#ffffff'); hand(78, 376, 128, 308, true); x.strokeStyle = INK; x.lineWidth = 12; x.setLineDash([4, 22]); x.lineCap = 'round'; x.beginPath(); x.arc(256, 130, 214, 2.02, 0.95, true); x.stroke(); x.setLineDash([]); arrow(384, 300, 424, 232, 18); }
}
/** Small white picture on the board of a shop, 90 px, round 0, 0. */
function icon(x, id) {
  const ink = 'rgba(50,30,40,.8)', go = (d, fill = '#ffffff') => { const p = new Path2D(d); x.lineJoin = 'round'; x.lineCap = 'round'; x.strokeStyle = ink; x.lineWidth = 10; x.stroke(p); if (fill) { x.fillStyle = fill; x.fill(p); } };
  if (id === 'hats') { go('M-34 16 A32 34 0 0 1 30 16 Z'); go('M8 16 H46 Q50 26 36 26 H8 Z', '#ffe08a'); }
  if (id === 'face') { go('M-6 -4 H6 V6 H-6 Z'); go('M-46 -14 H-6 V6 Q-8 22 -26 22 Q-44 22 -46 6 Z'); go('M46 -14 H6 V6 Q8 22 26 22 Q44 22 46 6 Z'); x.fillStyle = '#7fd0e6'; for (const s of [-26, 26]) { x.beginPath(); x.ellipse(s, 2, 13, 11, 0, 0, 7); x.fill(); } }
  if (id === 'badges') go('M0 -42 L12 -14 L42 -11 L19 9 L26 39 L0 23 L-26 39 L-19 9 L-42 -11 L-12 -14 Z');
  if (id === 'hands') go('M-20 38 V8 L-36 -8 Q-38 -20 -26 -16 L-18 -8 V-28 Q-12 -38 -6 -28 V-34 Q0 -44 6 -34 V-28 Q12 -38 18 -28 V-14 Q26 -22 28 -10 V14 L20 38 Z');
  if (id === 'back') { go('M-14 -30 Q0 -52 14 -30', null); go('M-28 -12 Q-28 -34 0 -34 Q28 -34 28 -12 V36 H-28 Z'); go('M-18 8 H18 V28 H-18 Z', '#d6f0c8'); }
  if (id === 'soon') { go('M-34 -8 H34 V38 H-34 Z'); go('M-40 -24 H40 V-6 H-40 Z', '#ffe08a'); go('M-7 -24 H7 V38 H-7 Z', '#ffe08a'); go('M0 -26 Q-30 -50 -24 -28 Z'); go('M0 -26 Q30 -50 24 -28 Z'); }
  if (id === 'drop') for (const s of [0, Math.PI]) { x.save(); x.rotate(s); const arc = (w, c) => { x.beginPath(); x.arc(0, 0, 28, -2.7, -0.45); x.strokeStyle = c; x.lineWidth = w; x.lineCap = 'round'; x.stroke(); }; arc(22, ink); go('M12 -6 L42 -18 L38 14 Z', s ? '#ffe08a' : '#ffffff'); arc(12, s ? '#ffe08a' : '#ffffff'); x.restore(); }
  if (id === 'neck') { go('M-6 0 L-44 -26 Q-50 0 -44 26 Z'); go('M6 0 L44 -26 Q50 0 44 26 Z'); go('M-10 -12 H10 V12 H-10 Z', '#ffe08a'); }
}
function paint() {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; const seen = new Set();
  for (const s of SIGNS) {
    if (s.kind === 'badge') continue; const [a, b, w, h] = s.cell, key = a + '|' + b; if (seen.has(key)) continue; seen.add(key); x.save(); x.translate(a, b); x.beginPath(); x.rect(0, 0, w, h); x.clip();
    const put = (t, X, y, size, width, fill = '#fff4d8', ink = '#5b3a20') => { x.font = `900 ${size}px ${FONT}`; x.strokeStyle = ink; x.lineWidth = size * 0.18; x.strokeText(t, X, y, width); x.fillStyle = fill; x.fillText(t, X, y, width); };
    if (s.kind === 'plank') { x.fillStyle = '#c98f50'; x.fillRect(0, 0, w, h); for (let i = 0; i < 9; i++) { x.fillStyle = i % 2 ? '#c4894a' : '#ce9656'; x.fillRect(0, (i * h) / 9, w, h / 9); } if (s.hint) { put(s.name, w / 2, 88, 118, 960); put(s.hint, w / 2, 200, 54, 960); } else put(s.name, w / 2, 68, 78, w - 62); }
    if (s.kind === 'shop') { x.fillStyle = hex(s.c); x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(255,255,255,.16)'; x.fillRect(140, 14, w - 154, h / 2 - 14); x.strokeStyle = '#fff4d8'; x.lineWidth = 7; x.strokeRect(9, 9, w - 18, h - 18); x.save(); x.translate(78, 64); icon(x, s.icon); x.restore(); put(s.name, 312, 68, 80, 350, '#ffffff', 'rgba(50,30,40,.75)'); }
    if (s.kind === 'mall') { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2fa39c'); g.addColorStop(1, '#1f7f86'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(255,255,255,.07)'; for (let i = 0; i < 24; i++) { x.save(); x.translate(w / 2, h * 1.1); x.rotate((i / 24) * Math.PI * 2); x.beginPath(); x.moveTo(0, 0); x.lineTo(1100, -90); x.lineTo(1100, 60); x.fill(); x.restore(); } put(s.name, w / 2, 206, 218, 1420, '#ffd84a', '#6b2f1c'); put(s.hint, w / 2, 408, 84, 1300, '#ffffff', '#155a60'); }
    if (s.kind === 'lesson') { x.fillStyle = '#fbf1d8'; x.fillRect(0, 0, w, h); x.strokeStyle = '#e4cf9d'; x.lineWidth = 14; x.strokeRect(7, 7, w - 14, h - 14); lesson(x, s); x.beginPath(); x.arc(62, 60, 42, 0, 7); x.fillStyle = '#d9583f'; x.fill(); put(String(s.n), 62, 64, 62, 80, '#ffffff', '#8c2f1e'); put(s.name, 290, 62, 78, 380, '#d9583f', '#fff8e6'); x.font = `900 33px ${FONT}`; x.fillStyle = '#4a3020'; x.fillText(s.hint, w / 2, 462, 480); }
    x.restore();
  } return c;
}
export function signMesh(THREE) {
  const pos = [], uv = [], idx = []; for (const s of SIGNS) { if (s.kind === 'badge') { const st = pos.length / 3, c = Math.cos(s.ry), n = Math.sin(s.ry), [a, b, w, h] = s.cell, m = 28; for (let i = 0; i < m; i++) { const u = Math.cos((i / m) * Math.PI * 2), v = Math.sin((i / m) * Math.PI * 2), X = (u * s.w) / 2; pos.push(s.x + c * X + n * s.off, s.y + (v * s.h) / 2, s.z - n * X + c * s.off); uv.push((a + ((u + 1) / 2) * w) / W, 1 - (b + ((1 - v) / 2) * h) / H); if (i > 1) idx.push(st, st + i - 1, st + i); } continue; } const st = pos.length / 3, c = Math.cos(s.ry), n = Math.sin(s.ry), [a, b, w, h] = s.cell; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const X = (u * s.w) / 2; pos.push(s.x + c * X + n * s.off, s.y + (v * s.h) / 2, s.z - n * X + c * s.off); uv.push((a + ((u * 0.99 + 1) / 2) * w) / W, 1 - (b + ((1 - v * 0.98) / 2) * h) / H); } idx.push(st, st + 1, st + 2, st, st + 2, st + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeBoundingSphere();
  const t = new THREE.CanvasTexture(paint()); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t })); m.name = 'lobby signs'; m.matrixAutoUpdate = false; return m;
}
