// v106: the finished city (assets/city/city.bin, near.bin) is the city that src/city builds. When this fails after a change of the city: node --max-old-space-size=7000 tools/bakeCity.mjs
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import zlib from 'node:zlib';
import { finished } from '../tools/finishedCity.mjs'; import { openCity, getShape, fillCity, STORED, putShape } from '../src/city/ready.js';
import { CityWorld, Mute } from '../src/city/world.js'; import { plan } from '../src/city/modules.js'; import { makeNearCells, AROUND } from '../src/city/nearCells.js';
import { createSkin, drawers, TILE, handCast } from '../src/physics/skin.js'; import { makeTurns, turns, inTurn } from '../src/turns.js'; import { CONFIG } from '../src/config.js'; import { featureOn } from '../src/physics/features.js';

const bin = new Uint8Array(zlib.inflateSync(fs.readFileSync('assets/city/city.bin'))), files = { mid: fs.readFileSync('assets/city/mid.bin'), near: fs.readFileSync('assets/city/near.bin') };
const fast = () => { const w = new CityWorld(), steps = plan(), k = steps.findIndex((s) => s[0].endsWith(':build')); w.run(steps.slice(0, k)); w.run(fillCity(w, openCity(bin), steps.slice(k), Mute)); return w; };
let full = null; const F = () => (full ||= finished()), max = (a, b, q = 1) => { let m = 0; assert.equal(a.length, b.length); for (let i = 0; i < a.length; i++) { const d = Math.abs(a[i] * q - b[i]); if (d > m) m = d; } return m; };
/** Two living things are the same when all their numbers and words are (functions left out, circles followed once). */
function same(a, b, path = '', seen = new Set()) {
  if (typeof a === 'function' && typeof b === 'function') return; if (typeof a === 'number' && typeof b === 'number') { assert.ok(Object.is(a, b) || Math.abs(a - b) < 2e-3, `${path}: ${a} / ${b}`); return; }
  if (a === null || typeof a !== 'object') { assert.equal(a, b, path); return; } if (seen.has(a)) return; seen.add(a); assert.ok(b && typeof b === 'object', path);
  if (a instanceof Map || a instanceof Set) { assert.equal(a.size, b.size, path); same([...a], [...b], path, seen); return; } const keys = (o) => Object.keys(o).filter((q) => o[q] !== undefined).sort(), k = keys(a); assert.deepEqual(k, keys(b), path); for (const q of k) same(a[q], b[q], path + '.' + q, seen);
}

test('the stored files are what the city builds today (else run tools/bakeCity.mjs)', () => { const f = F(); assert.ok(Buffer.from(f.city).equals(Buffer.from(bin)), 'city.bin'); for (const k of ['mid', 'near']) assert.ok(Buffer.from(f[k]).equals(files[k]), k + '.bin'); });
test('it opens as the same city: every surface, box, place, car, monkey and shop', () => {
  const { w } = F(), q = fast(); assert.equal(q.errors, undefined); assert.equal(q.boxes.length, w.boxes.length);
  for (let i = 0; i < w.boxes.length; i++) { const a = w.boxes[i], b = q.boxes[i]; if (a.tag !== b.tag || Math.max(Math.abs(a.min.x - b.min.x), Math.abs(a.min.y - b.min.y), Math.abs(a.min.z - b.min.z), Math.abs(a.max.x - b.max.x), Math.abs(a.max.y - b.max.y), Math.abs(a.max.z - b.max.z)) > 1e-4) assert.fail('box ' + i); }
  let n = 0; for (const [k, c] of w.cells) { if (!c.b || !c.b.idx.length) continue; n++; const d = q.cells.get(k), b = c.layer !== 'base' ? getShape({ bytes: new Uint8Array(zlib.inflateSync(files[c.layer].subarray(d.away.at, d.away.at + d.away.n))), at: 0 }, d.away) : d.b;
    assert.ok(max(c.b.pos, b.pos) < 6e-4, k + ' places'); assert.equal(max(c.b.idx, b.idx), 0); assert.equal(max(c.b.fx, b.fx), 0); assert.equal(max(c.b.col, b.col), 0); assert.ok(max(c.b.nor, b.nor, 127) < 0.51, k + ' normals'); }
  assert.equal(n, q.cells.size); assert.deepEqual([...q.items.keys()], [...w.items.keys()]); assert.equal(q.count, w.count);
  for (const k of ['teleports', 'traffic', 'npcs', 'trains', 'parked', 'lights', 'props']) same(w.data[k], q.data[k], k); const { closet, ...a } = w.data.lobby, { closet: c2, ...b } = q.data.lobby; assert.ok(closet && c2); same(a, b, 'lobby'); assert.equal(q.customs.length, w.customs.length); assert.equal(q.chunk, CityWorld.prototype.chunk);
});
test('every step of the plan is either stored or still runs', () => { const names = plan().map((s) => s[0]); for (const s of STORED) if (s !== 'far:build') assert.ok(names.includes(s), s); });
test('shapes come back as they went in, also with more than 65535 points and broken picture places', () => {
  const v = 70000, b = { pos: Float32Array.from({ length: v * 3 }, (_, i) => Math.sin(i) * 900), uvs: Float32Array.from({ length: v * 2 }, (_, i) => (i === 5 ? NaN : i % 97)), nor: new Float32Array(v * 3).fill(-1), col: new Uint8Array(v * 4).fill(200), fx: new Uint8Array(v * 4).fill(3), idx: Uint32Array.from({ length: 300 }, (_, i) => (i * 7919) % v) }, out = [], h = putShape(out, b), r = getShape({ bytes: new Uint8Array(Buffer.concat(out)), at: 0 }, h);
  assert.ok(max(b.pos, r.pos) < 6e-4); assert.equal(max(b.idx, r.idx), 0); assert.ok(r.idx instanceof Uint32Array); assert.equal(r.uvs[5], 0); assert.equal(r.nor[4], -127); assert.equal(r.col[9], 200);
});
test('details come before you are there, at flying speed, nearest first, and go again behind you', () => {
  const cells = []; for (let i = -9; i < 9; i++) for (let j = -2; j < 2; j++) cells.push({ layer: 'near', i, j, b: null, away: {} }); const jobs = [], log = [], N = makeNearCells(cells, (c) => jobs.push([c, 0]), { come: () => log.push('come'), go: () => log.push('go') }); N.step(-500, 0); assert.equal(jobs.length, 0, 'the file is not here yet'); N.have('near');
  let most = 0; for (let t = 0; t < 40; t += 1 / 72) { const x = -500 + 30 * t; N.step(x, 0); for (const j of [...jobs]) { j[1] += 1 / 72; if (j[1] > 0.25) { jobs.splice(jobs.indexOf(j), 1); N.come(j[0], {}, null); } } assert.ok(N.waiting.size <= AROUND.atOnce); if (t > 3) assert.ok(N.ready(x, 0), 'at ' + x); most = Math.max(most, cells.filter((c) => c.b).length); } assert.ok(log.includes('go')); assert.ok(most < 40, String(most));
  const bad = makeNearCells([cells[0]].map((c) => ({ ...c, b: null })), () => {}, { come() {}, go() {} }); bad.have('near'); bad.step(-700, -100); assert.equal(bad.waiting.size, 1);
});
test('hands feel a list that came later, and no longer one that went', () => {
  const b = { pos: Float32Array.from([0, 1, 0, 4, 1, 0, 4, 1, 4, 0, 1, 4]), idx: Uint16Array.from([0, 2, 1, 0, 3, 2]) }, d = drawers(b, TILE), skin = createSkin({}), w = { grid: { boxes: [], cellSize: 8, key: () => 0, cells: new Map(), stamp: new Uint32Array(8), stampId: 0 }, groundY: null, skin }, h = { t: 0, normal: {}, center: {} }, hit = () => handCast(w, { x: 2, y: 3, z: 2 }, { x: 0, y: -1, z: 0 }, 3, 0.05, h);
  assert.equal(hit(), false); skin.add(b, { ...d }); assert.equal(hit(), true); assert.ok(Math.abs(h.center.y - 1.05) < 1e-3); skin.remove(b); assert.equal(hit(), false);
});
test('own switch, off in v27', () => { assert.equal(featureOn(CONFIG, 'readyCity'), true); assert.equal(featureOn({ ...CONFIG, v27Mode: true }, 'readyCity'), false); });
test('v108: the start needs one file under 6 MB', () => { assert.ok(fs.statSync('assets/city/city.bin').size < 6e6, String(fs.statSync('assets/city/city.bin').size)); const h = fs.readFileSync('index.html', 'utf8'); assert.ok(!/preload[^>]*baked\.js/.test(h)); });
test('downloads wait until the game runs, then come one by one, the important ones first, and one that fails does not hold up the rest', async () => {
  const T = makeTurns(['trims', 'mall', 'people']), on = [], tick = () => new Promise((r) => setTimeout(r, 1)); let end = {}; for (const n of ['people', 'mall', 'trims']) T.take(n).then((d) => { on.push(n); end[n] = d; }); await tick(); assert.deepEqual(on, []);
  T.open(); await tick(); assert.deepEqual(on, ['trims']); end.trims(); end.trims(); await tick(); assert.deepEqual(on, ['trims', 'mall']); end.mall(); await tick(); assert.deepEqual(on, ['trims', 'mall', 'people']); end.people();
  turns.open(); await assert.rejects(inTurn('x', async () => { throw new Error('broken'); })); assert.equal(await inTurn('y', async () => 5), 5);
});
