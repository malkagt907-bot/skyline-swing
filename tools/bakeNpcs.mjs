// Step 2 of making the island's NPC monkeys (step 1: tools/recordNpcs.mjs): recordings → src/island/npcData.js
//   node tools/bakeNpcs.mjs <folder with <name>.json and <name>.webp>
// Per monkey: 5 levels of detail (the first only for the one right in front of you) (one mesh, up to 4 bones per point) and every pose of every clip as bone matrices.
// The builder's jobs are clips of the builder (hammer, bricks, ...); the tools and machines of each job are a model of their own (tool: true) with the same clip.
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib';
const DIR = process.argv[2], NAMES = ['kid_cap', 'girl_bow', 'dad_green', 'mom_red', 'grandpa', 'grandma', 'baller', 'hippie', 'runner', 'tourist', 'hipster', 'builder'], JOBS = ['hammer', 'excavator', 'jackhammer', 'bricks', 'welder'], LOOPS = ['idle', 'walk', 'turn', 'talk', 'dance', 'party', 'ride', 'cheer'];
const KEEP = [
  { body: 9200, paw: 3600, arm: 1e6, eye: 1e6, tape: 800, camera: 988, strap: 32, flash: 32 }, { body: 3600, paw: 1100, arm: 520, eye: 160, tape: 160, camera: 520, strap: 32, flash: 32 }, { body: 1700, paw: 400, arm: 180, eye: 60, tape: 60, camera: 200, strap: 32, flash: 32 },
  { body: 480, paw: 90, arm: 54, eye: 14, tape: 14, camera: 44, strap: 0, flash: 32 }, { body: 190, paw: 14, arm: 16, eye: 6, tape: 6, camera: 12, strap: 0, flash: 32 }], BONES = [4, 4, 2, 1, 1];

/** Quadric edge collapse. Points keep their place in the picture (uv): a seam point may only slide along its seam. */
function simplify(P, UV, idx, target, rough = false) {
  const key = new Map(), pid = [], X = []; for (let i = 0; i < P.length / 3; i++) { const k = [0, 1, 2].map((a) => Math.round(P[i * 3 + a] * 2e5)).join(); let p = key.get(k); if (p === undefined) { p = X.length; key.set(k, p); X.push([P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]); } pid.push(p); }
  const wk = new Map(), rep = pid.map((p, i) => { const k = p + '|' + Math.round(UV[i * 2] * 8192) + ',' + Math.round(UV[i * 2 + 1] * 8192); if (!wk.has(k)) wk.set(k, i); return wk.get(k); });       // same place and same uv = same corner
  let T = []; for (let t = 0; t < idx.length; t += 3) { const c = [rep[idx[t]], rep[idx[t + 1]], rep[idx[t + 2]]], q = c.map((i) => pid[i]); if (q[0] !== q[1] && q[1] !== q[2] && q[0] !== q[2]) T.push(c); }
  const of = X.map(() => new Set()); T.forEach((c, t) => c.forEach((i) => of[pid[i]].add(t))); let left = T.length;
  const cross = (a, b, c) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; }, Q = X.map(() => new Float64Array(10));
  const plane = (p, n, d, w) => { const q = Q[p], [a, b, c] = n; [a * a, a * b, a * c, a * d, b * b, b * c, b * d, c * c, c * d, d * d].forEach((v, i) => { q[i] += v * w; }); }, len = (v) => Math.hypot(...v) || 1e-12;
  for (const c of T) { const p = c.map((i) => pid[i]), n = cross(...p.map((i) => X[i])), l = len(n), m = n.map((v) => v / l), d = -(m[0] * X[p[0]][0] + m[1] * X[p[0]][1] + m[2] * X[p[0]][2]); for (const i of p) plane(i, m, d, l / 2);
    for (let k = 0; k < 3; k++) { const a = p[k], b = p[(k + 1) % 3]; let same = 0; for (const t of of[a]) if (T[t].some((i) => pid[i] === b)) same++; if (same === 1) { const e = X[b].map((v, i) => v - X[a][i]), s = [e[1] * m[2] - e[2] * m[1], e[2] * m[0] - e[0] * m[2], e[0] * m[1] - e[1] * m[0]], L = len(s), o = s.map((v) => v / L), D = -(o[0] * X[a][0] + o[1] * X[a][1] + o[2] * X[a][2]); plane(a, o, D, L * L * 4); plane(b, o, D, L * L * 4); } } }
  const err = (a, b) => { const x = X[b], q = Q[a].map((v, i) => v + Q[b][i]); return q[0] * x[0] * x[0] + 2 * q[1] * x[0] * x[1] + 2 * q[2] * x[0] * x[2] + 2 * q[3] * x[0] + q[4] * x[1] * x[1] + 2 * q[5] * x[1] * x[2] + 2 * q[6] * x[1] + q[7] * x[2] * x[2] + 2 * q[8] * x[2] + q[9]; };
  const ver = new Int32Array(X.length), heap = [], up = (e) => { let i = heap.push(e) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= e[0]) break; heap[i] = heap[p]; i = p; } heap[i] = e; }, pop = () => { const r = heap[0], e = heap.pop(); if (heap.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= e[0]) break; heap[i] = heap[c]; i = c; } heap[i] = e; } return r; };
  const near = (p) => { const s = new Set(); for (const t of of[p]) for (const i of T[t]) if (pid[i] !== p) s.add(pid[i]); return s; }, push = (a, b) => up([Math.max(0, err(a, b)) + 1e-9 * len(X[a].map((v, i) => v - X[b][i])) ** 2, a, b, ver[a], ver[b]]);
  X.forEach((_, p) => { for (const q of near(p)) push(p, q); });
  while (left > target && heap.length) {
    const [, a, b, va, vb] = pop(); if (ver[a] !== va || ver[b] !== vb || !of[a].size) continue; const map = new Map(); let shared = 0, ok = true;
    for (const t of of[a]) { const c = T[t], ib = c.find((i) => pid[i] === b); if (ib === undefined) continue; shared++; const ia = c.find((i) => pid[i] === a); if (map.has(ia) && map.get(ia) !== ib) ok = false; map.set(ia, ib); }
    if (!shared || !ok) continue; const nb = near(b); let common = 0; for (const q of near(a)) if (nb.has(q)) common++; if (common > shared && !rough) continue;                          // would pinch the surface
    for (const t of of[a]) { const c = T[t]; if (c.some((i) => pid[i] === b)) continue; const ia = c.find((i) => pid[i] === a); if (!map.has(ia)) { ok = false; break; } const p = c.map((i) => X[pid[i]]), n0 = cross(...p), n1 = cross(...c.map((i) => X[i === ia ? b : pid[i]])); if (n0[0] * n1[0] + n0[1] * n1[1] + n0[2] * n1[2] < (rough ? -0.3 : 0.2) * len(n0) * len(n1)) { ok = false; break; } }
    if (!ok) continue;
    for (const t of [...of[a]]) { const c = T[t]; if (c.some((i) => pid[i] === b)) { for (const i of c) of[pid[i]].delete(t); T[t] = null; left--; } else { const k = c.findIndex((i) => pid[i] === a); c[k] = map.get(c[k]); of[b].add(t); } }
    of[a].clear(); Q[b] = Q[b].map((v, i) => v + Q[a][i]); ver[a]++; ver[b]++; for (const q of near(b)) { push(b, q); push(q, b); }
  }
  T = T.filter(Boolean); return T;
}
const half = (v) => { const f = new Float32Array([v]), x = new Int32Array(f.buffer)[0], s = (x >>> 16) & 0x8000, m = x & 0x7fffff, e = ((x >>> 23) & 255) - 112; if (e <= 0) return e < -10 ? s : s | (((m | 0x800000) >> (1 - e)) + 0x1000) >> 13; return s | ((e << 10) + ((m + 0x1000) >> 13)); };
const b64 = (a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64');
const out = [], u8 = (a) => b64(Uint8Array.from(a, (v) => Math.round(v * 255))), poseOf = (rows, cols) => { const pose = new Uint16Array(rows.length * cols * 4); rows.forEach((r, y) => r.forEach((v, i) => { pose[y * cols * 4 + i] = half(v); })); return zlib.deflateSync(Buffer.from(pose.buffer), { level: 9 }).toString('base64'); };
/** Every pose must be a whole monkey: body and head keep their size. A broken pose = a monkey that blinks away. */
const sound = (name, rows) => { const len = (q, o) => Math.hypot(q[o + 1], q[o + 5], q[o + 9]); rows.forEach((r, y) => { if (!r.every(Number.isFinite)) throw new Error(`${name}: pose ${y} has holes`); const k = []; for (let o = 0; o < r.length; o += 12) k.push(len(r, o) / (len(rows[0], o) || 1)); k.sort((a, b) => a - b); const m = k[k.length >> 1]; if (m < 0.8 || m > 1.25) throw new Error(`${name}: pose ${y} has size ${m.toFixed(2)}`); }); };      // the middle bone: eyelids may shrink
/** Tools and machines: plain colours, one bone per piece. Far away the small pieces are left out. */
function bakeTool(name, R, rows, clips, list, slot) {
  const reach = R.geos.map((g) => { const r = Math.max(...Array.from({ length: g.pos.length / 3 }, (_, i) => Math.hypot(...g.pos.slice(i * 3, i * 3 + 3)))), o = slot.get(g.base) * 12; let k = 0; for (let y = 0; y < rows.length; y += 5) k = Math.max(k, Math.cbrt(Math.hypot(rows[y][o], rows[y][o + 4], rows[y][o + 8]) * Math.hypot(rows[y][o + 1], rows[y][o + 5], rows[y][o + 9]) * Math.hypot(rows[y][o + 2], rows[y][o + 6], rows[y][o + 10]))); return r * k; });
  const lods = [1, 0.6, 0.3, 0.14, 0.05].map((keep, L) => {
    const pos = [], nor = [], col = [], bone = [], idx = [];
    R.geos.forEach((g, q) => {
      if (reach[q] < [0, 0.008, 0.02, 0.05, 0.16][L]) return; const map = new Map(), n = g.idx.length / 3, k = g.many > 20 ? keep * 0.5 : keep;
      const T = simplify(Float64Array.from(g.pos), new Float64Array((g.pos.length / 3) * 2), g.idx, Math.max(12, n * k), L === 4), C = (i) => g.col.slice(i * 3, i * 3 + 3);
      for (const c of T) { const p = c.map((i) => g.pos.slice(i * 3, i * 3 + 3)), u = [0, 1, 2].map((a) => p[1][a] - p[0][a]), v = [0, 1, 2].map((a) => p[2][a] - p[0][a]), f = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...f) || 1; for (const i of c) {
        const N = L > 2 ? f.map((x) => x / l) : g.nor.slice(i * 3, i * 3 + 3), key = i + '|' + N.map((x) => Math.round(x * 8)); if (!map.has(key)) { map.set(key, pos.length / 3); pos.push(...g.pos.slice(i * 3, i * 3 + 3)); nor.push(...N); col.push(...C(i).map((x) => Math.sqrt(Math.min(1, Math.max(0, x)))), 0); bone.push(slot.get(g.base), 0, 0, 0); } idx.push(map.get(key)); } }
    });
    const n = pos.length / 3; if (Math.max(...pos.map(Math.abs)) > 1.99 || n > 65535) throw new Error('model too big for its number format');
    return { tris: idx.length / 3, pos: b64(Int16Array.from(pos, (v) => Math.round((v / 2) * 32767))), nor: b64(Int8Array.from(nor, (v) => Math.round(v * 127))), uv: b64(new Uint16Array(n * 2)), col: u8(col), bone: b64(Uint8Array.from(bone)), wei: u8(Array.from({ length: n * 4 }, (_, i) => (i % 4 ? 0 : 1))), mask: b64(new Uint8Array(n * 2)), idx: b64(Uint16Array.from(idx)) };
  });
  const cols = list.length * 3; out.push({ name, tool: true, radius: R.radius, neck: [0, 0, 0], fx: R.fx, clips, cols, rows: rows.length, pose: poseOf(rows, cols), lods });
  console.log(name, 'pieces', list.length, 'poses', rows.length, 'triangles', lods.map((l) => l.tris).join(' / '), 'dust and sparks', R.fx.length);
}
for (const name of [...NAMES, ...JOBS]) {
  const tool = JOBS.includes(name), R = JSON.parse(fs.readFileSync(path.join(DIR, (tool ? 'builder__' : '') + name + '.json'), 'utf8')), rows = [], clips = {};
  if (tool) { R.geos.forEach((g) => { const m = Math.max(...g.pos.map(Math.abs)); if (m < 1.9) return; const k = m / 1.8; for (let i = 0; i < g.col.length; i += 3) { g.col[i] = 0.42; g.col[i + 1] = 0.225; g.col[i + 2] = 0.095; } g.pos = g.pos.map((v) => v / k); for (const r of R.props) for (const c of [0, 1, 2, 4, 5, 6, 8, 9, 10]) r[g.bone * 12 + c] *= k; });      // big pieces (the ground under the digger) are stored smaller, their bone makes them big again; coloured like the site's earth
    R.clips = { [name]: { rows: R.props, sec: R.sec } }; R.look = { speed: 0, acts: [] }; }
  if (name === 'builder') for (const j of JOBS) { const J = JSON.parse(fs.readFileSync(path.join(DIR, 'builder__' + j + '.json'), 'utf8')); R.clips[j] = { rows: J.rows, sec: J.sec }; }
  // two bones that always move alike are one bone
  const all = Object.values(R.clips).flatMap((c) => c.rows), same = []; for (let b = 0; b < R.bones; b++) { let a = 0; while (a < b && !all.every((r, i) => (!tool && i % 7) || [0, 1, 3, 5, 7, 10, 11].every((k) => Math.abs(r[a * 12 + k] - r[b * 12 + k]) < 2e-4))) a++; same.push(a); }
  for (const g of R.geos) if (g.skinned) { g.si = g.si.map((i, k) => (g.sw[k] > 0 ? same[g.bone + i] : 0)); g.base = 0; } else g.base = same[g.bone];
  // only the bones that move a point get a place in the table
  const used = new Set(); for (const g of R.geos) if (g.skinned) g.sw.forEach((w, i) => { if (w > 0.02) used.add(g.base + g.si[i]); }); else used.add(g.base); const list = [...used].sort((a, b) => a - b), slot = new Map(list.map((b, i) => [b, i]));
  for (const [k, c] of Object.entries(R.clips)) {
    let q = c.rows; if (['idle', 'talk', 'dance', 'party', 'ride', 'cheer', 'excavator', 'bricks'].includes(k)) { const N = Math.round(q.length * 0.67); q = Array.from({ length: N }, (_, i) => { const u = (i * c.rows.length) / N, a = Math.floor(u), f = u - a, B = c.rows[(a + 1) % c.rows.length]; return c.rows[a].map((v, z) => v + (B[z] - v) * f); }); }      // slow clips: 10 poses a second are enough
    const loop = LOOPS.includes(k) || JOBS.includes(k), e = (clips[k] = { start: rows.length, n: loop ? q.length : q.length - 1, sec: +c.sec.toFixed(3), loop }); if (c.stride) e.stride = +c.stride.toFixed(4); if (c.rate !== undefined) e.rate = +((c.rate * 3 + (c.rate < 0 ? 2 * Math.PI : 0)) / 3).toFixed(4);
    for (const r of loop ? [...q, q[0]] : q) rows.push(list.flatMap((b) => r.slice(b * 12, b * 12 + 12)));
  }
  if (tool) { bakeTool(name, R, rows, clips, list, slot); continue; }
  const body = R.geos.find((g) => g.kind === 'body'), head = body.bone + 1, hb = rows[clips.idle.start].slice(slot.get(head) * 12, slot.get(head) * 12 + 12), neck = [0, 1, 2].map((k) => +(hb[k * 4 + 1] * 0.64 + hb[k * 4 + 2] * 0.02 + hb[k * 4 + 3]).toFixed(4));
  const at = (row, b, p, k) => { const o = slot.get(b) * 12 + k * 4; return row[o] * p[0] + row[o + 1] * p[1] + row[o + 2] * p[2] + row[o + 3]; }; let top = 0; for (let i = 0; i < body.pos.length; i += 3) if (body.sw[(i / 3) * 4 + 1] > 0.9) top = Math.max(top, at(rows[clips.idle.start], head, body.pos.slice(i, i + 3), 1));
  let seat = 9; { const r = rows[clips.ride.start]; for (let i = 0; i < body.pos.length; i += 3) if (body.sw[(i / 3) * 4] > 0.95) seat = Math.min(seat, at(r, 0, body.pos.slice(i, i + 3), 1)); }      // how high the bottom is when sitting
  const lods = KEEP.map((keep, L) => {
    const pos = [], nor = [], uv = [], col = [], bone = [], wei = [], mask = [], idx = [];
    for (const g of R.geos) {
      if (!keep[g.kind]) continue; const box = R.BOX[g.kind], map = new Map(), n = g.pos.length / 3, U = new Float64Array(n * 2), cl = (v) => Math.min(1, Math.max(0, v)); if (g.uv) for (let i = 0; i < n; i++) { U[i * 2] = cl(g.uv[i * 2] / (g.kind === 'paw' ? 1.4 : 1)); U[i * 2 + 1] = cl(g.flip ? 1 - g.uv[i * 2 + 1] : g.uv[i * 2 + 1]); }
      const far = L === 4, first = new Map(), one = (i) => { if (!far) return i; const k = [0, 1, 2].map((a) => Math.round(g.pos[i * 3 + a] * 2e5)).join(); if (!first.has(k)) first.set(k, i); return first.get(k); }, paint = (i) => { if (!far || !box) return [1, 1, 1]; const x = Math.min(255, Math.floor((box[0] + U[i * 2] * (box[2] - 1)) / 8)), y = Math.min(127, Math.floor((box[1] + U[i * 2 + 1] * (box[3] - 1)) / 8)); return [0, 1, 2].map((k) => (R.mini[(y * 256 + x) * 4 + k] / 255) ** 2.2); };      // far away: no picture seams, the colours sit in the points
      for (const c of simplify(Float64Array.from(g.pos), far ? new Float64Array(n * 2) : U, g.idx, keep[g.kind], far)) for (const i of c.map(one)) {
        if (!map.has(i)) {
          map.set(i, pos.length / 3); pos.push(...g.pos.slice(i * 3, i * 3 + 3)); nor.push(...g.nor.slice(i * 3, i * 3 + 3));
          const e = 3, u = box && !far ? (box[0] + e + U[i * 2] * (box[2] - 2 * e)) / 2048 : 2000 / 2048, v = box && !far ? (box[1] + e + U[i * 2 + 1] * (box[3] - 2 * e)) / 1024 : 1000 / 1024; uv.push(u, v);
          for (let k = 0, q = paint(i); k < 3; k++) col.push(Math.sqrt(cl((g.col ? g.col[i * 3 + k] : 1) * q[k])));                                      // colours are stored as square roots
          col.push(g.kind === 'flash' ? 1 : 0);                                                                                      // the camera's flash shines by itself
          let B = g.skinned ? [0, 1, 2, 3].map((k) => [slot.get(g.base + g.si[i * 4 + k]) ?? 0, g.sw[i * 4 + k]]) : [[slot.get(g.base), 1]]; B = B.filter((q) => q[1] > 0.02).sort((x, y) => y[1] - x[1]).slice(0, BONES[L]); const s = B.reduce((x, q) => x + q[1], 0); while (B.length < 4) B.push([0, 0]);
          bone.push(...B.map((q) => q[0])); wei.push(...B.map((q) => q[1] / s)); mask.push(g.kind === 'eye' ? 1 : g.kind === 'body' ? g.sw[i * 4 + 1] : 0, Array.isArray(g.cloth) ? g.cloth[i] : g.cloth);
        }
        idx.push(map.get(i));
      }
    }
    if (Math.max(...pos.map(Math.abs)) > 1.99) throw new Error('model too big for its number format');
    return { tris: idx.length / 3, pos: b64(Int16Array.from(pos, (v) => Math.round((v / 2) * 32767))), nor: b64(Int8Array.from(nor, (v) => Math.round(v * 127))), uv: b64(Uint16Array.from(uv, (v) => Math.round(v * 65535))), col: u8(col), bone: b64(Uint8Array.from(bone)), wei: u8(wei), mask: u8(mask), idx: b64(Uint16Array.from(idx)) };
  });
  const cols = list.length * 3; sound(name, rows);
  out.push({ name, own: R.look.size, height: +top.toFixed(3), seat: +seat.toFixed(3), speed: R.look.speed, acts: R.look.acts.filter((k, i, a) => k !== 'look' && k !== 'groove' && a.indexOf(k) === i), photo: !!R.look.photo, neck, clips, cols, rows: rows.length, pose: poseOf(rows, cols), lods, tex: fs.readFileSync(path.join(DIR, name + '.webp')).toString('base64') });
  console.log(name, 'height', top.toFixed(2), 'seat', seat.toFixed(3), 'bones', list.length, 'poses', rows.length, 'triangles', lods.map((l) => l.tris).join(' / '), 'turn', clips.turn.rate);
}
fs.writeFileSync('src/island/npcData.js', `// Made by tools/recordNpcs.mjs + tools/bakeNpcs.mjs from the user's NPC pack v6. Do not edit by hand.\nexport const NPCS = ${JSON.stringify(out)};\n`); console.log('file', (fs.statSync('src/island/npcData.js').size / 1048576).toFixed(2), 'MB');
