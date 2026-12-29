// v101: a monkey in both webs hangs upright and looks at you, is put down on its feet, never flies through your head; an even flight; in the air you are drawn a little closer.
import test from 'node:test'; import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js'; import { featureOn } from '../src/physics/features.js'; import { hang, flight, K100, K101 } from './v101cases.mjs'; import { startTug, tugStep } from '../src/physics/goTo.js';

test('both webs on: it hangs upright in front of you, looks at you, and stays as long as you hold (v100: it dropped and rolled over)', () => {
  for (const lie of [false, true]) for (const far of [4, 8, 15]) { const r = hang({ far, lie }); assert.ok(r.up > 0.95 && r.looks < 12 && r.low > 0.8 && r.sink < 0.1 && Math.abs(r.away - 1) < 0.12, JSON.stringify(r)); assert.ok(r.front > 0.9, `the webs sit on your side: ${r.front}`); assert.ok(r.stood > 0 && r.stood < 1 && r.state === 'stand', JSON.stringify(r)); }
  const old = hang({ K: K100 }); assert.ok(old.up < 0.8 && old.low < 0.4 && !old.stood);
});
test('let go on the way: it flies past beside your head', () => { for (const lie of [false, true]) for (const far of [4, 8, 15]) { const r = hang({ far, lie, hold: 0, after: 2 }); assert.ok(r.near > 0.8, JSON.stringify(r)); } assert.ok(hang({ K: K100, hold: 0, after: 2 }).near < 0.55); });
test('swung to the side it comes back in front of you', () => { const r = hang({ hold: 4, swing: 0.5 }); assert.ok(r.sink > 0.6 && r.up > 0.95 && r.near > 0.6 && r.state === 'stand', JSON.stringify(r)); });
test('the flight: one even speed, a softer stop, still quicker than v99', () => {
  for (const far of [3, 6, 10, 20, 40]) { const a = flight(K101, far), b = flight(K100, far); assert.ok(a.top <= b.top && a.g < 10 && a.g < b.g, JSON.stringify(a)); assert.ok(a.time < b.time * 1.25); assert.ok(Math.abs(a.end - 0.97) < 0.06); }
});
test('air tug: about 3 m/s towards it, softly, never on top of a fast flight', () => {
  const C = K101, v = { x: 0, y: 0, z: 0 }, g = startTug({ x: 0, y: 5, z: 0 }, { x: 0, y: 0.5, z: -10 }, v, 1, C); let was = 0, hard = 0; while (tugStep(g, v, C, 1 / 120)) { hard = Math.max(hard, (Math.abs(v.z) - was) * 120); was = Math.abs(v.z); }
  assert.ok(v.z < -2.4 && v.z > -3.2 && v.y > -0.7, JSON.stringify(v)); assert.ok(hard < 25, `${hard}`); assert.equal(startTug({ x: 0, y: 5, z: 0 }, { x: 0, y: 5, z: -10 }, { x: 0, y: 0, z: -15 }, 1, C), null); assert.equal(startTug({ x: 0, y: 5, z: 0 }, { x: 0, y: 5, z: -10 }, v, 1, K100), null);
});
test('?mode=v27 has none of it', () => { for (const k of ['pullHold', 'goEven', 'airTug']) { assert.ok(featureOn(CONFIG, k)); assert.ok(!featureOn({ ...CONFIG, v27Mode: true }, k)); } });
