// VISIBLE GLITCH CHECK: builds the island without graphics and looks at what you SEE (checkIsland.mjs looks at the solids).
//   node tools/checkLooks.mjs [module] [--all]
// 1 hanging: a modelled piece (box, pipe, placed model ...) that is connected to nothing.  2 flicker: two different surfaces in the same plane.
import { World } from '../src/island/world.js'; import { Builder } from '../src/island/kit.js'; import { TILE_NAMES } from '../src/island/tiles.js'; import { plan, MODS } from '../src/island/modules.js'; import { samePlane, unflicker, unsmear, smeared } from '../src/island/unflicker.js'; import { ground } from '../src/island/walker.js';
const ALL = process.argv.includes('--all'), ONLY = process.argv.slice(2).find((a) => !a.startsWith('--')), w = new World(), P = [], r1 = (v) => Math.round(v * 10) / 10;
let mod = '', depth = 0, on = false; const PR = Builder.prototype;
for (const k of ['box', 'lathe', 'cyl', 'disc', 'blob', 'tube', 'bar', 'poly', 'prism', 'add']) { const f = PR[k]; PR[k] = function (...a) {
  const s = this.vertexCount; depth++; const r = f.apply(this, a); depth--; if (!on || depth || this.vertexCount === s) return r;
  const q = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (let i = s * 3; i < this.pos.length; i += 3) for (let j = 0; j < 3; j++) { const v = this.pos[i + j]; if (v < q[j]) q[j] = v; if (v > q[j + 3]) q[j + 3] = v; }
  P.push({ q, mod, k: k === 'add' ? w.lastPut || 'model' : k, layer: this.layer }); return r;
}; }
const put = w.put; w.put = function (n, ...a) { w.lastPut = n; const r = put.call(this, n, ...a); w.lastPut = null; return r; };
/** code lines that asked for this piece, e.g. buildings.js:113 < buildingKit.js:340 */
Error.stackTraceLimit = 12; const src = new Map(), where = () => { const l = new Error().stack.split('\n').map((q) => /mods\/(?:[a-z]+\/)?(\w+\.js:\d+)/.exec(q.replace(/\\/g, '/'))).filter(Boolean).map((q) => q[1]).filter((q, i, a) => i === 0 || q !== a[i - 1]); return l.filter((q) => !/Kit\.js:(4\d|5\d):?$/.test(q)).slice(0, 3).join(' < '); };
const ch = w.chunk; w.chunk = function (l, x, z) { const b = ch.call(this, l, x, z); b.layer = l; if (on) { let q = src.get(b); if (!q) src.set(b, (q = [])); q.push([b.idx.length, where()]); } return b; };
const own = new Map();
for (const [n, m] of Object.entries(MODS)) if (m.prefabs) m.prefabs(w);
on = true; for (const step of ['build', 'dress']) for (const [n, m] of Object.entries(MODS)) if (m[step]) { mod = n; m[step](w); for (const [k, c] of w.cells) { const l = own.get(k) || own.set(k, []).get(k), e = c.b.idx.length; if (!l.length || l[l.length - 1][0] < e) l.push([e, n]); } } on = false;
const out = []; const say = (kind, m, p, t, by) => { if (!ONLY || m.includes(ONLY)) out.push([kind, m, p, t, by]); };

// 1 hanging
{ const A = P.filter((p) => p.layer !== 'far' && p.mod !== 'lobby' && p.mod !== 'traffic').concat(w.boxes.map((b) => ({ q: [b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z], solid: 1 }))), C = 8, g = new Map(), T = 0.12, seen = new Uint8Array(A.length), st = [];
  const cells = (q, t, f) => { for (let i = Math.floor((q[0] - t) / C); i <= Math.floor((q[3] + t) / C); i++) for (let j = Math.floor((q[2] - t) / C); j <= Math.floor((q[5] + t) / C); j++) f(i * 4096 + j); };
  for (const p of A) if (p.k === 'vine') { p.q = p.q.map((v, i) => (i < 3 ? v - 0.3 : v + 0.3)); }
  A.forEach((p, i) => { cells(p.q, 0, (k) => { const l = g.get(k); l ? l.push(i) : g.set(k, [i]); }); const q = p.q, x = (q[0] + q[3]) / 2, z = (q[2] + q[5]) / 2; if ([[x, z], [q[0], q[2]], [q[3], q[5]], [q[0], q[5]], [q[3], q[2]]].some(([a, b]) => q[1] <= ground(a, b) + 0.2)) { seen[i] = 1; st.push(i); } });
  while (st.length) { const q = A[st.pop()].q; cells(q, T, (k) => { for (const i of g.get(k) || []) if (!seen[i]) { const o = A[i].q; if (o[0] <= q[3] + T && o[3] >= q[0] - T && o[1] <= q[4] + T && o[4] >= q[1] - T && o[2] <= q[5] + T && o[5] >= q[2] - T) { seen[i] = 1; st.push(i); } } }); }
  A.forEach((p, i) => { const q = p.q; if (!seen[i] && !p.solid && Math.max(q[3] - q[0], q[4] - q[1], q[5] - q[2]) > 0.28) { say('hanging', p.mod, [(q[0] + q[3]) / 2, q[1], (q[2] + q[5]) / 2], `${p.k} ${r1(q[3] - q[0])}x${r1(q[4] - q[1])}x${r1(q[5] - q[2])}`); } }); }

// 2 flicker (what is left after the automatic unflicker step)
{ const raw = process.argv.includes('--raw'), t0 = Date.now(); if (!raw) { unsmear(w); console.log('unsmear repaired ' + w.data.unsmear + ' triangles'); unflicker(w); console.log('unflicker moved ' + w.data.unflicker + ' points in ' + (Date.now() - t0) + ' ms'); }
  const spots = new Map(), key = new Map([...w.cells].map(([k, c]) => [c, k])), who = (T) => { const l = own.get(key.get(T.c)) || []; return (l.find((q) => T.t < q[0]) || [0, '?'])[1]; }, by = (T) => { const l = src.get(T.c.b) || []; let r = '?'; for (const q of l) { if (q[0] > T.t) break; r = q[1]; } return r; };
  samePlane(w, (a, b, s) => { const X = b.c.b.pos, i = b.c.b.idx[b.t] * 3, p = [X[i], X[i + 1], X[i + 2]], m = [who(a), who(b)].sort().join('+'), k = m + p.map((q) => Math.round(q / 3)).join(), z = spots.get(k); if (z) z.s += s; else spots.set(k, { s, m, p, by: [by(a), by(b)].sort().join('  ~  ') }); });
  for (const q of spots.values()) if (q.s > 0.1 && !q.m.includes('lobby')) say('flicker', q.m, q.p, q.s.toFixed(1) + ' m2', q.by); }
// 3 stretched: the picture on a surface is pulled or squeezed much more than it should be (window tiles may vary more)
for (const [k, c] of w.cells) { if (c.layer === 'far') continue; const b = c.b, X = b.pos, ls = own.get(k), sl = src.get(b) || []; let li = 0, si = 0;
  for (let t = 0; t < b.idx.length; t += 3) {
    while (ls[li] && t >= ls[li][0]) li++; while (sl[si + 1] && t >= sl[si + 1][0]) si++; const bad = smeared(b, t), i = b.idx[t] * 3; if (bad && (ls[li] || [0, ''])[1] !== 'lobby') say('stretched', (ls[li] || [0, '?'])[1], [X[i], X[i + 1], X[i + 2]], TILE_NAMES[b.fx[b.idx[t] * 4]] + ' one tile = ' + bad.map((q) => q.toFixed(1)).join(' x ') + ' m', sl[si] ? sl[si][1] : '?'); } }
const g = new Map(); for (const o of out) { const k = o[0] + ' ' + o[1] + (o[4] ? '   ' + o[4] : ''); (g.get(k) || g.set(k, []).get(k)).push(o); }
for (const [k, l] of [...g].sort((a, b) => b[1].length - a[1].length)) { console.log(`${k}: ${l.length}`); for (const o of ALL ? l : l.filter((_, i) => i % Math.ceil(l.length / 3) === 0)) console.log(`   (${o[2].map(r1).join(', ')}) ${o[3]}`); }
console.log(`pieces ${P.length}, problems ${out.length}`); process.exitCode = out.length ? 1 : 0;
