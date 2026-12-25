import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { WEAPONS } from '../src/weapons/specs.js';
import { SOUNDS, OWN } from '../src/weapons/soundList.js';
import { pick, pickTake, loops, ticking, tickGap, BORROWED } from '../src/weapons/soundPick.js';

const ids = new Set(SOUNDS.map((s) => s.id)), at = { x: 0, y: 1, z: -3 }, npc = { p: at }, W = Object.values(WEAPONS), used = new Set();
const ask = (e) => { const l = pick(e, () => 0); for (const s of l) { assert.ok(ids.has(s.id), `${e.type}: no sound "${s.id}" in the list`); assert.ok(s.loop || Number.isFinite(s.k), s.id); used.add(s.id); } return l; };

test('every weapon has its own sounds, names are unique', () => { for (const w of W) assert.ok(OWN[w.name], w.name); assert.equal(ids.size, SOUNDS.length); for (const w in OWN) assert.ok(WEAPONS[w], w); });
test('every moment has a sound that exists, and every sound on the list is played by something', () => {
  for (const w of W) {
    const name = w.name;
    if (w.use === 'gun') { assert.ok(ask({ type: 'shoot', W: w }).length); if (w.every) ask({ type: 'shoot', W: w, boss: true }); assert.ok(ask({ type: 'reload', name })[0].id); ask({ type: 'hit', weapon: name, at, push: at, mess: w.shot === 'banana' ? 'banana' : null, bonk: false }); ask({ type: 'hit', weapon: name, at, push: at, bonk: true }); }
    else assert.ok(ask({ type: 'hit', weapon: name, at, push: { x: 0, y: 0, z: 1 } }).length);
    if (w.use === 'bomb') ask({ type: 'arm', name });
    if (w.use === 'melee') { ask({ type: 'whoosh', W: w, speed: 9 }); for (const crate of [true, false]) ask({ type: 'clash', W: w, at, crate, speed: 6 }); }
    ask({ type: 'throw', item: { name } }); ask({ type: 'stick', name, at }); ask({ type: 'bounce', kind: name, at, speed: 4 }); for (const s of pickTake(name)) used.add(s.id);
  }
  ask({ type: 'hit', weapon: 'brass_knuckles', at, push: { x: 0, y: 7, z: 0 } }); for (const kind of ['bat', 'ball', 'nade']) ask({ type: 'bounce', kind, at, speed: 4 }); for (const crate of [true, false]) ask({ type: 'impact', kind: 'bullet', at, crate });
  for (const R of [3, 5, 7]) ask({ type: 'boom', at, R }); for (const type of ['homerun', 'squash', 'stop', 'plop', 'catch', 'splat', 'quake', 'slip', 'thud', 'ko', 'poof', 'stick']) ask({ type, at, npc, speed: 5 }); ask({ type: 'break', box: { min: at } });
  const l = loops([{ name: 'minigun', spin: 1 }], { items: [{ name: 'dynamite', fuse: 2, p: at }], shots: [{ kind: 'rocket', p: at }] }, true); for (const id in l) { assert.ok(ids.has(id), id); used.add(id); }
  assert.ok(ticking([{ name: 'grenade', armed: 2 }], null)); assert.ok(tickGap(0.2) < tickGap(2)); used.add('grenade_tick').add('minigun_tail');
  assert.deepEqual([...ids].filter((i) => !used.has(i)), []);
});
test('a sound taken from another weapon is loaded from the start', () => {
  const by = Object.fromEntries(SOUNDS.map((s) => [s.id, s.weapon])), ok = (name, e) => { for (const s of pick(e, () => 0)) if (s.id && by[s.id] && by[s.id] !== name) assert.ok(BORROWED.has(s.id), `${name} ${e.type}: ${s.id}`); };
  for (const w of W) { const name = w.name; for (const bonk of [true, false]) ok(name, { type: 'hit', weapon: name, at, push: at, bonk, mess: !bonk && w.shot === 'banana' ? 'banana' : null }); for (const kind of [name, w.shot].filter(Boolean)) ok(name, { type: 'bounce', kind, at, speed: 4 }); if (w.use === 'gun') ok(name, { type: 'shoot', W: w }); ok(name, { type: 'slip', at }); ok(name, { type: 'stick', name, at }); ok(name, { type: 'throw', item: { name } }); }
});
test('an explosion hits monkeys without a second sound, a home run replaces the normal crack', () => { assert.equal(pick({ type: 'hit', at, push: at })[0].k, 0); assert.equal(pick({ type: 'homerun', at })[0].instead, 'baseball_bat_hit'); });
test('finished files have names from the list', () => { const d = new URL('../assets/weapons/sounds/', import.meta.url); if (!fs.existsSync(d)) return; const ok = new Set(SOUNDS.flatMap((s) => s.files)); assert.deepEqual(fs.readdirSync(d).filter((f) => /\.(mp3|ogg)$/.test(f) && !ok.has(f)), []); });
