import { test } from 'node:test'; import assert from 'node:assert/strict';
import { makeSoundscape, toSea } from '../src/city/soundscape.js';
import { waterTop } from '../src/city/waters.js'; import { FALL } from '../src/city/parkPlan.js'; import { SITES } from '../src/city/layout.js';
/** A sound player that only writes down what it is asked. */
const recorder = () => { const log = [], on = new Map(); return { log, on, once: (n, v, d) => log.push(['once', n, v, d]), hit: (m, s) => log.push(['hit', m, s]), monkey: (o, k) => log.push(['monkey', o.id, k]), loop: (id, n, d) => on.set(id, [n, d]), stopLoop: (id) => on.delete(id) }; };
const T = { clips: { hammer: { sec: 1 } } }, npc = (id, x, z, clip) => ({ id, name: 'kid_cap', x, y: 0, z, clip, T });
const world = (data) => ({ data, boxes: [], cells: new Map(), items: new Map(), prefabs: new Map() });
const run = (S, p, sec = 1) => { for (let i = 0; i < sec * 60; i++) S.update(1 / 60, p); };

test('traffic: only the nearest three cars, and they stop when you leave', () => {
  const c = recorder(), cars = [1, 3, 5, 7, 9].map((x, id) => ({ id, type: id ? 'taxi' : 'bus', x, y: 0, z: 0, v: 5 })), S = makeSoundscape(world({ traffic: { cars } }), c);
  run(S, { x: 0, y: 1.6, z: 0 }); const ids = [...c.on.keys()].filter((k) => k.startsWith('car')); assert.deepEqual(ids.sort(), ['car 0', 'car 1', 'car 2']); assert.equal(c.on.get('car 0')[0], 'bus');
  run(S, { x: 0, y: 200, z: 0 }, 2); assert.equal(c.on.size, 0);
});
test('monkeys: hi when one waves at you, ouch when you run into one, quiet otherwise', () => {
  const c = recorder(), list = [npc(1, 3, 0, 'wave'), npc(2, 0, 3, 'idle'), npc(3, 40, 0, 'wave')], S = makeSoundscape(world({ npcs: { list, workers: [] } }), c);
  run(S, { x: 0, y: 1.6, z: 0 }); assert.ok(c.log.length && c.log.every((l) => l[0] === 'monkey' && l[1] === 1 && l[2] === 'hi'));
  c.log.length = 0; for (let i = 0; i < 40; i++) S.update(1 / 60, { x: 0, y: 1.6, z: i * 0.075 }); assert.ok(c.log.some((l) => l[1] === 2 && l[2] === 'bump'));
  c.log.length = 0; S.touch(0, 0.7, 3, 0, 0, 1, { tag: 'npc' }, 4); assert.deepEqual(c.log[0], ['monkey', 2, 'bump']);
});
test('places: waterfall, building site, sea; nothing of the city in the lobby', () => {
  const c = recorder(), S = makeSoundscape(world({}), c), names = () => [...c.on.values()].map((q) => q[0]);
  run(S, { x: FALL.x0, y: 2, z: FALL.z }); assert.ok(names().includes('waterfall')); run(S, { x: SITES[0].x, y: 2, z: SITES[0].z }); assert.ok(names().includes('building')); run(S, { x: -640, y: 1, z: -20 }); assert.ok(names().includes('waves'));
  assert.equal(toSea(0, 0), 99); run(S, { x: 0, y: -198, z: 0 }, 2); assert.equal(c.on.size, 0);
});
test('a dance party chatters and cheers, the ice cream truck plays its tune', () => {
  const c = recorder(), m = [npc(1, 9, 0, 'dance'), npc(2, 10, 0, 'dance'), npc(3, 11, 0, 'dance')], truck = { id: 1, type: 'icecream_truck', x: 0, y: 0, z: 9, v: 5 }, S = makeSoundscape(world({ npcs: { list: m, workers: [], groups: [{ mode: 'dance', m }] }, traffic: { cars: [truck] } }), c);
  run(S, { x: 0, y: 1.6, z: 0 }, 8); const n = (k) => c.log.filter((l) => l[1] === k).length; assert.equal(c.on.get('party')[0], 'monkeys'); assert.equal(n('monkeyhoot'), 1); assert.equal(n('icecream'), 1);
});
test('a hand takes hold and lets go: two sounds of the same thing, the second softer; the voices get your place and side', () => {
  const c = recorder(), S = makeSoundscape(world({}), c); let ask = null; c.follow = (w) => { ask = w; }; run(S, { x: 0, y: 1.6, z: 0, yaw: 0 }, 0.1);
  const m = S.stick(1, 1.6, 0, -1, 0, 0, null, 1); S.letGo(1); S.letGo(1); const hits = c.log.filter((l) => l[0] === 'hit'); assert.equal(hits.length, 2); assert.equal(hits[0][1], m); assert.equal(hits[1][1], m); assert.ok(hits[1][2] < hits[0][2]);
  const right = ask({ x: 5, y: 0.9, z: 0 }), left = ask({ x: -5, y: 0.9, z: 0 }); assert.ok(right.pan > 0.9 && left.pan < -0.9 && Math.abs(right.d - 5) < 0.01);      // looking north, east is on the right
});
test('water: a hand that goes in splashes, a hand over it is silent', () => {
  const c = recorder(), S = makeSoundscape(world({}), c), wet = []; S.onSplash = (...a) => wet.push(a); const top = waterTop(-60, -0.6, -81); assert.ok(top < 0 && top > -2, 'the lake ' + top);
  for (let i = 0; i < 30; i++) S.paddle('hand', -60, top + 1.5 - i * 0.01, -81, 1 / 60); assert.equal(wet.length, 0);
  for (let i = 0; i < 30; i++) S.paddle('hand', -60, top + 1.2 - i * 0.05, -81, 1 / 60); assert.equal(wet.length, 1);
});
test('landing: air just before the ground, one tap on it; a small hop only taps; into water neither', () => {
  const drop = (h, x = 0, z = 0, floor = 0) => { const log = [], c = { ...recorder(), landAir: () => log.push('air'), landTap: () => log.push('tap'), stopAir: () => log.push('stop') }, S = makeSoundscape(world({}), c); let y = floor + h, v = 0; while (y > floor) { S.fall(x, y, z, false, v, y - floor); v -= 28 / 120; y += v / 120; } for (let i = 0; i < 9; i++) S.fall(x, floor, z, true, 0, 0); return log.join(' '); };
  assert.equal(drop(30), 'air tap'); assert.equal(drop(1.2), 'tap'); assert.equal(drop(0.1), ''); assert.equal(drop(20, -60, -81, -1.7), '');
});
