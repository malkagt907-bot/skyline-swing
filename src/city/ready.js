// The finished city, as made by tools/bakeCity.mjs: assets/city/city.bin (all you see from afar, all solid boxes, places, lamps), mid.bin (trims, one packed piece per 160 m cell) and
// near.bin (small details, one per 80 m cell); those two are unpacked only around you. PURE (no three.js): the packer runs in Node, the unpacker in src/city/readyWorker.js and in the tests.
// Every headset used to work out these 8.7 million corner points again at every start, which took minutes there.
//   city.bin = [4 bytes: length of the head][head: JSON][numbers], all of it deflated once.   mid.bin, near.bin = pieces, each deflated; the head knows where each one lies.
import { tie } from './tie.js';
const MM = 1000, UV = 4096, BOX = 10000;      // steps per metre / per repeat of a picture / per metre of a solid box
export const FORMAT = 1;

// ---- number lists: difference to the value one stride before, then byte planes (the same bytes lie side by side, so deflate finds them)
function put(out, a, stride, planes) {
  const n = a.length, o = new Uint8Array(n * planes); for (let i = 0; i < n; i++) { const d = (a[i] - (i >= stride ? a[i - stride] : 0)) | 0; for (let k = 0; k < planes; k++) o[k * n + i] = (d >> (k * 8)) & 255; } out.push(o);
}
/** Reads n numbers back into `to`, divided by `by`. */
function get(R, n, stride, planes, to, by = 1) {
  const B = R.bytes, at = R.at, last = new Int32Array(stride), up = 32 - planes * 8; R.at += n * planes; let s = 0;
  for (let i = 0; i < n; i++) { let d = 0; for (let k = 0; k < planes; k++) d |= B[at + k * n + i] << (k * 8); const v = (last[s] = (last[s] + ((d << up) >> up)) | 0); to[i] = by === 1 ? v : v / by; if (++s === stride) s = 0; }
  return to;
}
const whole = (a, q) => { const o = new Int32Array(a.length); for (let i = 0; i < o.length; i++) o[i] = Number.isFinite(a[i]) ? Math.round(a[i] * q) : 0; return o; };
/** One list of surfaces { pos, nor, uvs, col, fx, idx } → its numbers; returns { v, i } (how many corner points and indices). */
export function putShape(out, b) {
  put(out, whole(b.pos, MM), 3, 4); put(out, whole(b.uvs, UV), 2, 4); put(out, whole(b.nor, 127), 3, 1); put(out, whole(b.col, 1), 4, 1); put(out, whole(b.fx, 1), 4, 1); put(out, whole(b.idx, 1), 1, 3); return { v: b.pos.length / 3, i: b.idx.length };
}
/** Back, in exactly the form the graphics chip gets: small normals (nk = what to multiply them with). */
export function getShape(R, { v, i }) {
  const pos = get(R, v * 3, 3, 4, new Float32Array(v * 3), MM), uvs = get(R, v * 2, 2, 4, new Float32Array(v * 2), UV), nor = get(R, v * 3, 3, 1, new Int8Array(v * 3)), col = get(R, v * 4, 4, 1, new Uint8Array(v * 4)), fx = get(R, v * 4, 4, 1, new Uint8Array(v * 4)), idx = get(R, i, 1, 3, v > 65535 ? new Uint32Array(i) : new Uint16Array(i));
  return { pos, nor, nk: 1 / 127, uvs, col, fx, idx, triangles: i / 3, vertexCount: v };
}

/** Steps of plan() that only put up walls and things: their work is in the file. All others make what lives (cars, trains, monkeys, shops, water) and still run. */
export const STORED = ['roads:build', 'houses:build', 'towers:build', 'sites:build', 'park:build', 'harbor:build', 'bridges:build', 'far:build', 'streets:build', 'park:dress', 'streets:dress', 'cars:dress', 'stand-ins', 'join', 'unflicker', 'settle', 'finish'];
const PLAIN = ['lights', 'props', 'parked', 'unsmear', 'spotSum', 'liftSum'];      // plain data of those steps

/** w = the city, built completely with w.data.marks (world.js keeps how many boxes there were before every step), more = { shade, glow } worked out from it. Gives { head, out: [parts], away: { mid, near: [{ parts, head }] } }; the tool deflates them. */
const r4 = (v) => +v.toFixed(5);
export function packCity(w, more = {}) {
  const out = [], away = { mid: [], near: [] }, tags = [...new Set(w.boxes.map((b) => b.tag))], T = new Map(tags.map((t, i) => [t, i])), names = [...w.prefabs.keys()], N = new Map(names.map((n, i) => [n, i])), cells = [];
  for (const c of w.cells.values()) {
    if (!c.b || !c.b.idx.length) continue; const h = { l: c.layer, x: c.i, z: c.j };
    if (c.layer !== 'base') { const parts = []; Object.assign(h, putShape(parts, c.b)); away[c.layer].push({ parts, head: h }); } else Object.assign(h, putShape(out, c.b)); cells.push(h);
  }
  const B = new Int32Array(w.boxes.length * 6), G = new Int32Array(w.boxes.length); w.boxes.forEach((b, i) => { B.set([b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z].map((v) => Math.round(v * BOX)), i * 6); G[i] = T.get(b.tag); }); put(out, B, 6, 4); put(out, G, 1, 2);
  const head = { format: FORMAT, cells, boxes: w.boxes.length, tags, names, marks: w.data.marks, roofs: w.roofs, items: [...w.items.values()].map((c) => [c.i, c.j, c.list.map((q) => [N.get(q.name), r4(q.x), r4(q.y), r4(q.z), r4(q.ry), r4(q.s), q.tint ?? null])]), count: w.count, data: Object.fromEntries(PLAIN.map((k) => [k, w.data[k]])) };
  if (more.glow) head.glow = more.glow;
  if (more.shade) { const { H, W, D } = more.shade; head.shade = { W, D, dark: more.dark.length }; const q = new Int32Array(W * D); for (let i = 0; i < q.length; i++) q[i] = Math.round(H[i] * 50); put(out, q, W, 2); put(out, more.dark, Math.ceil(W / 3), 1); }
  if (more.spots) { const n = [], p = []; for (let i = 0; i < more.spots.length;) { const c = more.spots[i++]; n.push(c); for (let k = 0; k < c * 3; k++) p.push(more.spots[i++]); } head.spots = { lists: n.length, n: p.length }; put(out, Int32Array.from(n), 1, 3); put(out, Int32Array.from(p), 3, 3); }      // where the monkeys can stand (baked.js)
  if (w.data.lobbyLit) { head.lit = w.data.lobbyLit.map((a) => a.length); for (const a of w.data.lobbyLit) put(out, a, 3, 1); }
  if (w.data.traffic) head.net = tie(w.data.traffic.net, ['held', 'claim', 'req'], 5, 3);      // the streets as the cars know them
  return { head, out, away };
}
/** The bytes of city.bin before deflate. */
export function joinCity({ head, out }) {
  const j = new TextEncoder().encode(JSON.stringify(head)), n = out.reduce((t, a) => t + a.length, 0), all = new Uint8Array(4 + j.length + n); new DataView(all.buffer).setUint32(0, j.length, true); all.set(j, 4); let at = 4 + j.length; for (const a of out) { all.set(a, at); at += a.length; } return all;
}
/** bytes of city.bin (inflated) → { head, cells: [{ layer, i, j, b, far: [at, length] | null }], B, G, H }. */
export function openCity(bytes) {
  const n = new DataView(bytes.buffer, bytes.byteOffset).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(bytes.subarray(4, 4 + n))), R = { bytes, at: 4 + n }; if (head.format !== FORMAT) throw new Error('city.bin has another format');
  const cells = head.cells.map((h) => ({ layer: h.l, i: h.x, j: h.z, b: h.l === 'base' ? getShape(R, h) : null, away: h.l !== 'base' ? { at: h.at, n: h.n, v: h.v, i: h.i, box: h.box } : null }));
  const B = get(R, head.boxes * 6, 6, 4, new Float64Array(head.boxes * 6), BOX), G = get(R, head.boxes, 1, 2, new Uint16Array(head.boxes)); let shade = null; if (head.shade) { const { W, D, dark } = head.shade; shade = { W, D, H: get(R, W * D, W, 2, new Float32Array(W * D), 50), dark: get(R, dark, Math.ceil(W / 3), 1, new Uint8Array(dark)) }; } const spots = head.spots ? { n: get(R, head.spots.lists, 1, 3, new Int32Array(head.spots.lists)), p: get(R, head.spots.n, 3, 3, new Int32Array(head.spots.n)) } : null, lit = (head.lit || []).map((n) => get(R, n, 3, 1, new Uint8Array(n))); return { head, cells, B, G, shade, spots, lit };
}

/** Puts the finished city into a CityWorld whose models (steps ...prefabs) are made, and runs the steps that make what lives. Mute = a builder that draws nothing. */
export function fillCity(w, { head, cells, B, G, shade, spots, lamps, lit }, steps, Mute) {
  const all = new Array(head.boxes); for (let i = 0, k = 0; i < all.length; i++, k += 6) all[i] = { min: { x: B[k], y: B[k + 1], z: B[k + 2] }, max: { x: B[k + 3], y: B[k + 4], z: B[k + 5] }, tag: head.tags[G[i]] };
  for (const c of cells) w.cells.set(`${c.layer}|${c.i}|${c.j}`, c);
  for (const [i, j, l] of head.items) w.items.set(`${i}|${j}`, { i, j, list: l.map(([n, x, y, z, ry, s, t]) => ({ name: head.names[n], x, y, z, ry, s, tint: t === null ? undefined : t })) });
  w.count = head.count; w.roofs = head.roofs; Object.assign(w.data, head.data, { lights: [...head.data.lights] }); w.data.stored = { shade, glow: head.glow, spots, lamps, lit, net: head.net };
  // the steps that still run see the boxes that stood there when it was their turn, and add nothing themselves
  const mute = new Mute(), own = { chunk: w.chunk, solid: w.solid, put: w.put, roof: w.roof }; w.chunk = () => mute; w.solid = w.put = w.roof = () => {};
  return steps.filter((s) => !STORED.includes(s[0])).map(([name, fn]) => [name, (q) => { q.boxes = all.slice(0, head.marks[name] ?? all.length); try { fn(q); } finally { q.boxes = all; } }]).concat([['open', () => { Object.assign(w, own); for (const k of Object.keys(own)) delete w[k]; w.boxes = all; w.data.lights = head.data.lights; }]]);      // (some of those steps hang up lamps, which the file has already)
}
