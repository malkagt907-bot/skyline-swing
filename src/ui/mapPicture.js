// The picture of the city on the map page and your mark on it. You look down at a slant from the south: every house stands up from the ground,
// taller ones higher, with its front, its roof and its shadow. Drawn once, a little in every picture of the game so that it never stands still
// (createWorldPicture, work), from the buildings that are really there;
// what lies on the ground and the colours come from mapFromScene.js, for the big city from its plan (bigCity.js). Slant and what covers what: mapCore.js.
import { AREA, TILT, toPoint, drawOrder, nameSpot } from './mapCore.js';

export const PIN = '#ff4f5e';
const FONT = '"Arial Rounded MT Bold", ui-rounded, "Nunito", "Roboto", "Segoe UI", sans-serif', SPARE = [0xe0b98f, 0xd98c6c, 0x9fb7c9, 0xa9c0a0, 0xc9b98a];
const ROAD = '#66748a', LAND = '#3f9150', TREES = 110,   // TREES: metres until the jungle round the city repeats
  PIECE = 128, SHARP = 4, KEEP = 20;                                          // a big city is not sharp when you look closely: there the part you see is drawn again in pieces: m wide, points per metre, how many are kept

/** A house colour as the map shows it: the same colour, a bit happier. light: −1 … 1 darker / lighter. */
export function shade(hex, light = 0, sat = 1.7) {
  const p = [hex >> 16 & 255, hex >> 8 & 255, hex & 255], m = p[0] * 0.3 + p[1] * 0.55 + p[2] * 0.15;
  return 'rgb(' + p.map((v) => { let q = m + (v - m) * sat + 8; q = light > 0 ? q + (255 - q) * light : q * (1 + light); return Math.round(Math.min(255, Math.max(0, q))); }).join(',') + ')';
}

/**
 * city = { houses, ground } (mapFromScene.js) or { houses, shapes, sea } (bigCity.js). Left out = the big city: { plan } comes back, a promise of what to make it from.
 * The picture: work(ms) draws on for about that long, true = something new to see; done = all of it is there.
 */
export function createWorldPicture(boxes, range, city) {
  if (!city) return { plan: import('./bigCity.js').then((m) => m.PLAN) };
  const wide = range.x1 - range.x0, long = range.z1 - range.z0, k = Math.min(4, 3072 / Math.max(wide, long)), order = drawOrder(boxes), pieces = new Map();
  const sheet = (w, h, by, x0, z0) => { const s = document.createElement('canvas'); s.width = Math.round(w); s.height = Math.round(h); const c = s.getContext('2d', { willReadFrequently: true }); c.scale(by, by); c.translate(-x0, -z0); return [s, c]; };
  const [image, c] = sheet(wide * k, long * k, k, range.x0, range.z0), all = { x0: -Infinity, x1: Infinity, z0: -Infinity, z1: Infinity };
  const pic = { image, small: null, around: city.sea ? waves(city.sea) : jungle(), perMetre: k, range, pieces, done: false, work, want };
  function* everything() {
    yield* world(c, boxes, order, range, city, all);
    // half as big, for when you look at everything: fine lines stay calm
    const small = document.createElement('canvas'); small.width = image.width >> 1; small.height = image.height >> 1; const s = small.getContext('2d', { willReadFrequently: true }); s.imageSmoothingQuality = 'high';
    for (let y = 0; y < small.height; y += 128) { const h = Math.min(128, small.height - y); s.drawImage(image, 0, y * 2, small.width * 2, h * 2, 0, y, small.width, h); now(s); yield; }
    pic.small = small; pic.done = true;
  }
  // the browser only notes what is drawn and really paints it when the picture is first used, all in one go (0.4 s): asking for one point makes it paint now
  const now = (c) => c.getImageData(0, 0, 1, 1); let on = c, job = everything(), wanted = [], fresh = false, count = 0;
  /** The part you look at, when the picture is too coarse for it. */
  function want({ x0, x1, z0, z1 }, zoom) {
    wanted.length = 0; if (zoom < k * 1.3) return; const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    for (let i = Math.floor(x0 / PIECE); i * PIECE < x1; i++) for (let j = Math.floor(z0 / PIECE); j * PIECE < z1; j++) { const p = pieces.get(i + ',' + j); if (p) p.used = ++count; else wanted.push([i, j]); }
    wanted.sort((p, q) => Math.hypot((p[0] + 0.5) * PIECE - mx, (p[1] + 0.5) * PIECE - mz) - Math.hypot((q[0] + 0.5) * PIECE - mx, (q[1] + 0.5) * PIECE - mz));
  }
  function* piece([i, j]) {
    const x0 = i * PIECE, z0 = j * PIECE, [s, d] = sheet(PIECE * SHARP, PIECE * SHARP, SHARP, x0, z0); on = d; yield; yield* world(d, boxes, order, range, city, { x0, x1: x0 + PIECE, z0, z1: z0 + PIECE });
    if (pieces.size >= KEEP) { let old = null; for (const [n, p] of pieces) if (!old || p.used < pieces.get(old).used) old = n; pieces.delete(old); }
    pieces.set(i + ',' + j, { image: s, x0, z0, used: ++count }); fresh = true;
  }
  function work(ms = 2, most = 16) {
    while (!job && pic.done && wanted.length) { const w = wanted.shift(); if (!pieces.has(w[0] + ',' + w[1])) job = piece(w); } if (!job) return false;
    const end = performance.now() + ms, whole = !pic.done; for (let n = 0; n < most && performance.now() < end; n++) { if (job.next().done) { job = null; break; } if (n % 4 === 3) now(on); }
    now(on);
    const seen = fresh || whole; fresh = false; return seen;
  }
  return pic;
}

/** Everything on the ground, then the shadows, then the houses from the back to the front; it may stop after every part. see = only what touches this part of the world. */
function* world(c, boxes, order, range, city, see) {
  const rect = (x0, z0, x1, z1, r, fill) => { c.fillStyle = fill; c.beginPath(); c.roundRect(x0, z0, x1 - x0, z1 - z0, Math.max(0, Math.min(r, (x1 - x0) / 2, (z1 - z0) / 2))); c.fill(); };
  const touches = (x0, x1, z0, z1) => x1 > see.x0 && x0 < see.x1 && z1 > see.z0 && z0 < see.z1;
  if (city.shapes) { for (const s of city.shapes) if (touches(s.x0, s.x1, s.z0, s.z1)) { shape(c, rect, s); yield; } }
  else { rect(range.x0 + 5, range.z0 + 5, range.x1 - 5, range.z1 - 5, 16, '#e8d9b2'); rect(range.x0 + 8, range.z0 + 8, range.x1 - 8, range.z1 - 8, 13, ROAD); yield; }
  for (const [x0, z0, x1, z1] of city.ground || []) {
    const w = x1 - x0, l = z1 - z0; if (!touches(x0 - 1, x1 + 1, z0 - 1, z1 + 2)) continue;
    if (w > 12 && l > 12) { rect(x0 - 0.5, z0 - 0.5, x1 + 0.5, z1 + 1.1, 4.5, '#4f5c70'); rect(x0, z0, x1, z1, 4, '#efe3c8'); rect(x0 + 1.3, z0 + 1.3, x1 - 1.3, z1 - 1.3, 3, '#e2d2ae'); }     // a pavement with its kerb
    else if (Math.min(w, l) < 0.6) { const g = 0.3; rect(x0 - (w < l ? g : 0), z0 - (w < l ? 0 : g), x1 + (w < l ? g : 0), z1 + (w < l ? 0 : g), 0.4, '#ffd966'); }                                  // a middle line, a bit wider so that you see it
    else rect(x0, z0, x1, z1, 0.15, '#ffffff');                                                                                                                                      // a crossing
    yield;
  }
  const seen = order.filter((i) => { const { min: a, max: b } = boxes[i]; return touches(a.x, b.x + 26, a.z - b.y * TILT, b.z + 13); });
  const under = (b, i) => order.find((j) => j !== i && Math.abs(boxes[j].max.y - b.min.y) < 0.5 && boxes[j].min.x <= b.min.x && boxes[j].max.x >= b.max.x && boxes[j].min.z <= b.min.z && boxes[j].max.z >= b.max.z); yield;
  c.fillStyle = 'rgba(38,40,78,0.34)'; c.beginPath();                                                                             // all shadows on the ground at once: where two meet it does not get darker
  for (const i of seen) {
    const { min: a, max: b } = boxes[i]; if (b.y < 1) continue; const s = Math.min(26, b.y * 0.2), f = Math.min(26, a.y * 0.2), z = 0.5;
    c.moveTo(a.x + f, a.z + f * z); c.lineTo(b.x + f, a.z + f * z); c.lineTo(b.x + s, a.z + s * z); c.lineTo(b.x + s, b.z + s * z); c.lineTo(a.x + s, b.z + s * z); c.lineTo(a.x + f, b.z + f * z); c.closePath();
  }
  c.fill(); yield;
  for (const i of seen) {
    const b = boxes[i], on = b.min.y > 1 ? boxes[under(b, i)] : null;
    if (on) {   // it stands on a roof: its shadow falls on that roof
      const u = b.min.y * TILT, s = Math.min(16, (b.max.y - b.min.y) * 0.2), { min: a, max: e } = b; c.save(); c.beginPath(); c.rect(on.min.x + 1, on.min.z - u + 1, on.max.x - on.min.x - 2, on.max.z - on.min.z - 2); c.clip();
      c.fillStyle = 'rgba(38,40,78,0.3)'; c.beginPath(); c.moveTo(e.x, a.z - u); c.lineTo(e.x + s, a.z - u + s / 2); c.lineTo(e.x + s, e.z - u + s / 2); c.lineTo(a.x + s, e.z - u + s / 2); c.lineTo(a.x, e.z - u); c.closePath(); c.fill(); c.restore();
    }
    house(c, rect, boxes[i], city.houses[i] ?? SPARE[(i * 7 + (i >> 2)) % SPARE.length]); yield;
  }
}

/** One thing that lies on the ground of the big city (bigCity.js). */
function shape(c, rect, s) {
  if (s.tree) { const { x, z, tree: r, leaf } = s, dot = (dx, dz, q, f) => { c.fillStyle = f; c.beginPath(); c.arc(x + dx * r, z + dz * r, q * r, 0, 7); c.fill(); }; dot(0.25, 0.3, 1, 'rgba(20,70,55,0.25)'); dot(0, 0, 1, leaf[0]); dot(-0.1, -0.12, 0.78, leaf[1]); dot(-0.24, -0.28, 0.4, leaf[2]); return; }
  if (s.many) { c.fillStyle = s.fill; for (const [x0, z0, x1, z1] of s.many) c.fillRect(x0, z0, x1 - x0, z1 - z0); return; }
  if (s.dot) { c.fillStyle = s.fill; c.beginPath(); c.arc((s.x0 + s.x1) / 2, (s.z0 + s.z1) / 2, s.dot, 0, 7); c.fill(); return; }
  if (!s.pts) { rect(s.x0, s.z0, s.x1, s.z1, s.r, s.fill); return; }
  c.beginPath(); for (const p of s.pts) c.lineTo(p[0], p[1]);
  if (s.stroke) { c.strokeStyle = s.stroke; c.lineWidth = s.w; c.lineCap = c.lineJoin = 'round'; c.stroke(); } else { c.closePath(); c.fillStyle = s.fill; c.fill(); }
}

/** Calm sea with a few light waves, a piece that repeats without a seam. */
function waves(color) {
  const t = document.createElement('canvas'), n = 440; t.width = t.height = n; const c = t.getContext('2d'); c.fillStyle = color; c.fillRect(0, 0, n, n); c.strokeStyle = 'rgba(255,255,255,0.3)'; c.lineWidth = 7; c.lineCap = 'round';
  for (const [x, y, w] of [[70, 80, 26], [250, 50, 18], [350, 170, 28], [150, 220, 20], [60, 350, 24], [270, 330, 26], [390, 395, 18]]) { c.beginPath(); c.moveTo(x - w, y); c.quadraticCurveTo(x - w / 2, y - 13, x, y); c.quadraticCurveTo(x + w / 2, y + 13, x + w, y); c.stroke(); }
  return t;
}

/** Round treetops from above, a piece that repeats without a seam. */
function jungle() {
  const t = document.createElement('canvas'), n = 440, k = n / TREES; t.width = t.height = n; const c = t.getContext('2d'); c.fillStyle = LAND; c.fillRect(0, 0, n, n);
  const all = [], away = (d) => Math.min(d, n - d); let seed = 7; const any = () => (seed = (seed * 16807) % 2147483647) / 2147483647;   // always the same jungle
  for (let i = 0; i < 1500; i++) { const x = any() * n, y = any() * n, r = (5 + any() * 4.5) * k; if (all.every((t) => Math.hypot(away(Math.abs(t[0] - x)), away(Math.abs(t[1] - y))) > (t[2] + r) * 0.72)) all.push([x, y, r, Math.floor(any() * 3)]); }
  all.sort((a, b) => a[1] - b[1]);
  for (const [x0, y0, r, kind] of all) for (const dx of [-n, 0, n]) for (const dy of [-n, 0, n]) {
    const x = x0 + dx, y = y0 + dy, dot = (ox, oy, q, f) => { c.fillStyle = f; c.beginPath(); c.arc(x + ox * r, y + oy * r, q * r, 0, 7); c.fill(); };
    dot(0.2, 0.25, 1, 'rgba(20,70,55,0.22)'); dot(0, 0, 1, ['#459a53', '#4da657', '#59ae58'][kind]); dot(-0.14, -0.16, 0.72, ['#4fa65a', '#59b260', '#67bb62'][kind]); dot(-0.28, -0.32, 0.34, ['#5cb163', '#68bd69', '#78c86d'][kind]);
  }
  return t;
}

function house(c, rect, { min: a, max: b }, hex) {
  const w = b.x - a.x, l = b.z - a.z, h = b.y - a.y, up = b.y * TILT, foot = b.z - a.y * TILT, top = b.z - up, small = Math.min(w, l) < 7, r = small ? 1 : 1.8, tall = Math.min(1, b.y / 100);
  // the front: darker toward the street, with rows of windows
  const g = c.createLinearGradient(0, top, 0, foot); g.addColorStop(0, shade(hex, -0.24)); g.addColorStop(1, shade(hex, -0.46)); rect(a.x, top - r * 2, b.x, foot, r * 0.6, g);
  if (!small && h > 8) {
    const n = Math.max(2, Math.round((w - 2) / 4.4)), step = (w - 2) / n, rows = Math.max(1, Math.floor((foot - top - 0.8) / 2));
    for (let y = 0; y < rows; y++) for (let x = 0; x < n; x++) { c.fillStyle = (x * 5 + y * 3 + Math.round(a.x)) % 7 < 2 ? '#ffe9a8' : 'rgba(214,240,255,0.62)'; c.fillRect(a.x + 1 + step * (x + 0.22), top + 0.9 + y * 2, step * 0.56, 1.15); }
  }
  // the roof: a light edge all round, lighter the taller the house is
  rect(a.x, a.z - up, b.x, top, r, shade(hex, 0.42 + 0.3 * tall));
  if (small) { rect(a.x + 0.7, a.z - up + 0.7, b.x - 0.7, top - 0.7, 0.8, shade(hex, 0.1)); return; }
  const e = 1.5, shine = c.createLinearGradient(a.x, a.z - up, b.x, top); shine.addColorStop(0, shade(hex, 0.16 + 0.34 * tall)); shine.addColorStop(1, shade(hex, -0.02 + 0.3 * tall)); rect(a.x + e, a.z - up + e, b.x - e, top - e, r * 0.7, shade(hex, -0.12 + 0.3 * tall)); rect(a.x + e + 0.9, a.z - up + e + 0.9, b.x - e, top - e, r * 0.6, shine);   // the edge's shadow, then the roof itself
}

/** Paints the part you look at, with the names and your pin. */
export function paintMap(c, map, pic) {
  const { cx, cz, zoom } = map.view, r = pic.range, tiny = pic.small && zoom < pic.perMetre / 2, k = tiny ? pic.perMetre / 2 : pic.perMetre, w = AREA.w / zoom, h = AREA.h / zoom;
  c.save(); c.beginPath(); c.roundRect(AREA.x, AREA.y, AREA.w, AREA.h, 34); c.clip(); const o = toPoint(map, 0, 0), f = zoom * TREES / pic.around.width;
  c.save(); c.translate(o.x, o.y); c.scale(f, f); c.fillStyle = pic.pattern ??= c.createPattern(pic.around, 'repeat'); c.fillRect((AREA.x - o.x) / f, (AREA.y - o.y) / f, AREA.w / f, AREA.h / f); c.restore();   // jungle or sea around the city
  const x0 = Math.max(r.x0, cx - w / 2), x1 = Math.min(r.x1, cx + w / 2), z0 = Math.max(r.z0, cz - h / 2), z1 = Math.min(r.z1, cz + h / 2), a = toPoint(map, x0, z0);
  c.imageSmoothingQuality = 'high'; c.drawImage(tiny ? pic.small : pic.image, (x0 - r.x0) * k, (z0 - r.z0) * k, (x1 - x0) * k, (z1 - z0) * k, a.x, a.y, (x1 - x0) * zoom, (z1 - z0) * zoom);
  pic.want({ x0, x1, z0, z1 }, zoom); if (zoom >= pic.perMetre * 1.3) for (const p of pic.pieces.values()) { if (p.x0 > x1 || p.x0 + PIECE < x0 || p.z0 > z1 || p.z0 + PIECE < z0) continue; const q = toPoint(map, p.x0, p.z0); c.drawImage(p.image, q.x, q.y, PIECE * zoom, PIECE * zoom); }
  names(c, map);
  if (map.mark) {
    const p = toPoint(map, map.mark.x, map.mark.z, {}, map.mark.y); c.fillStyle = 'rgba(50,30,20,0.35)'; c.beginPath(); c.ellipse(p.x, p.y, 17, 7, 0, 0, 7); c.fill();
    c.fillStyle = '#ffffff'; pinShape(c, p.x, p.y + 4, 33); c.fillStyle = PIN; pinShape(c, p.x, p.y - 4, 26); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(p.x, p.y - 42, 11, 0, 7); c.fill();
  }
  c.restore();
}
/** The names: always the same size on the board, the main ones first; one that would cover another is left out until you are closer. */
function names(c, map) {
  const taken = []; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  for (const p of map.places) {
    if (!p.big && map.step < 1) continue;
    const size = p.big ? 34 : 29; c.font = `bold ${size}px ${FONT}`; const w = c.measureText(p.name).width / 2 + 16, q = nameSpot(map, p, w); if (!q) continue; const y = q.top;
    if (taken.some((t) => Math.abs(t.x - q.at) < t.w + w && Math.abs(t.y - y) < 48)) continue; taken.push({ x: q.at, y, w }); if (p.start) taken.push({ x: q.x, y: q.y, w: 30 });   // its star too
    if (p.start) star(c, q.x, q.y, 25);
    c.fillStyle = p.start ? '#ffc93c' : 'rgba(74,44,23,0.88)'; c.beginPath(); c.roundRect(q.at - w, y - size * 0.68, 2 * w, size * 1.36, size * 0.68); c.fill(); c.fillStyle = p.start ? '#4a2c17' : '#fff3d6'; c.fillText(p.name, q.at, y + 2);
  }
}
function star(c, x, y, r) {
  c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * 0.52 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath();
  c.strokeStyle = '#ffffff'; c.lineWidth = 12; c.stroke(); c.fillStyle = c.strokeStyle = '#ffb300'; c.lineWidth = 3; c.fill(); c.stroke();
}
/** A round pin with its point at (x, y). */
export function pinShape(c, x, y, r) { const top = y - r * 1.55; c.beginPath(); c.arc(x, top, r, Math.PI * 0.86, Math.PI * 0.14); c.quadraticCurveTo(x + r * 0.45, y - r * 0.45, x, y); c.quadraticCurveTo(x - r * 0.45, y - r * 0.45, x - r * Math.cos(Math.PI * 0.14), top + r * Math.sin(Math.PI * 0.14)); c.fill(); }
