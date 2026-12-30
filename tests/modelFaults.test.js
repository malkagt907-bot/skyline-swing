// Faults a player would see on the 100 cosmetics and 50 weapons: shapes built inside out, wrong sizes in the lists, broken numbers.
// The slower look from 26 sides (holes, flicker): blender -b --factory-startup -P tools/cosmetics/look.py -- <file.glb>
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { readGlb, readFar } from '../src/city/lobby/cosmetics.js';
import { WARES } from '../src/city/lobby/wares.js';
const load = (f) => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
const box = (m) => { const lo = [9, 9, 9], hi = [-9, -9, -9]; for (const i of m.idx) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], m.pos[i * 3 + k]); hi[k] = Math.max(hi[k], m.pos[i * 3 + k]); } return [lo, hi]; };
/** Volume of every closed part (points in the same place count as one). A part that is inside out has a negative one. */
function volumes(m) {
  const id = new Map(), w = [], par = []; for (let v = 0; v < m.pos.length / 3; v++) { const k = [0, 1, 2].map((c) => Math.round(m.pos[v * 3 + c] * 2e4)).join(); if (!id.has(k)) { id.set(k, par.length); par.push(par.length); } w.push(id.get(k)); }
  const top = (a) => { while (par[a] !== a) a = par[a] = par[par[a]]; return a; }; for (let t = 0; t < m.idx.length; t += 3) { par[top(w[m.idx[t]])] = top(w[m.idx[t + 1]]); par[top(w[m.idx[t + 1]])] = top(w[m.idx[t + 2]]); }
  const vol = new Map(); for (let t = 0; t < m.idx.length; t += 3) { const [a, b, c] = [0, 1, 2].map((k) => Array.from(m.pos.subarray(m.idx[t + k] * 3, m.idx[t + k] * 3 + 3))), k = top(w[m.idx[t]]); vol.set(k, (vol.get(k) || 0) + (a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6); }
  return [...vol.values()];
}
for (const [what, dir, count] of [['cosmetics', 'assets/cosmetics/cosmetics', 100], ['weapons', 'assets/weapons/weapons', 50]]) {
  const { models } = readGlb(load(dir + '.glb')), list = JSON.parse(fs.readFileSync(dir + '.json', 'utf8'));
  test(`${what}: every model is there, and nothing is inside out`, () => { assert.equal(list.length, count); assert.deepEqual(Object.keys(models).sort(), list.map((e) => e.name).sort()); const bad = Object.entries(models).filter(([, m]) => volumes(m).some((v) => v < -1e-7)).map(([n]) => n); assert.deepEqual(bad, []); });
  test(`${what}: sizes and triangles in the list are the real ones`, () => { const bad = []; for (const e of list) { const m = models[e.name], [lo, hi] = box(m); if (e.tris !== m.idx.length / 3) bad.push(`${e.name} tris ${e.tris} / ${m.idx.length / 3}`); for (let k = 0; k < 3; k++) if (Math.abs(lo[k] - e.min[k]) > 0.0011 || Math.abs(hi[k] - e.max[k]) > 0.0011) bad.push(`${e.name} size`); } assert.deepEqual([...new Set(bad)], []); });
  test(`${what}: no broken numbers, not too heavy for the Quest`, () => { for (const [n, m] of Object.entries(models)) { assert.ok(m.pos.every(Number.isFinite), n); assert.ok(m.idx.length / 3 <= 7100, n); } });
}
test('mall: its list and the light copies belong to the cosmetics of today', () => {
  const list = JSON.parse(fs.readFileSync('assets/cosmetics/cosmetics.json', 'utf8')), { models } = readGlb(load('assets/cosmetics/cosmetics.glb')), far = readFar(load('assets/cosmetics/cosmetics-far.bin'));
  const show = (e) => [e.name, e.min.join(), e.max.join()].join(' '); assert.deepEqual(WARES.map(show), list.map(show));
  assert.equal(far.length, 2); for (const lev of far) for (const e of list) { const a = box(models[e.name]).flat(), b = box(lev[e.name]).flat(); a.forEach((v, k) => assert.ok(Math.abs(v - b[k]) < 0.045, `${e.name} light copy ${v} / ${b[k]}`)); }
});
