// v54 (Quest video 2026-12-20 21:06): honest held webs (webNext), look-steered swings (swingSteer), roof pulls (pullRoof), soft pulls (pullEase).
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { CONFIG as V53 } from './pre54.mjs';
import { ropeTruth, roofPulls, airPulls, drifts } from './v54cases.mjs';
import { start, shootWeb, chestOf, holdStats, pullTable } from './v50cases.mjs';
import { flyStats } from './v53cases.mjs';
import { CASES, pull } from './v44cases.mjs';
import { cuts } from './v48ropes.mjs';
import { runFrame } from '../src/physics/step.js';

test('webNext: a held web no longer stretches away from where it sticks (v53: 9 of 10 holds, ~18 m)', () => {
  const a = ropeTruth(CONFIG), b = ropeTruth(V53), m = JSON.stringify({ a, b });
  assert.ok(b.awayPct > 80 && a.awayPct <= 10, m);
  assert.ok(a.stretchMed < 1 && a.speed >= b.speed - 0.5, m);
  assert.ok(a.street <= 10, m);   // only past the end of the test street, where there is nothing to web
});
test('webNext: the web that shoots on sticks to a real wall', () => {
  const s = start(CONFIG, { map: 'arena', x: 0, y: 22, z: -10, sp: 16 }); shootWeb(s, 1, 25, 35);
  let n = 0; for (let k = 0; k < 360; k++) { runFrame(s, 1 / 72); if (s.nextEvent < 0) continue; n++;
    const w = s.webs[1], a = w.visualAnchor; assert.ok(s.world.grid.boxes.some((b) => a.x > b.min.x - 0.05 && a.x < b.max.x + 0.05 && a.y > b.min.y - 0.05 && a.y < b.max.y + 0.05 && a.z > b.min.z - 0.05 && a.z < b.max.z + 0.05), 'on a building'); assert.ok(a.y > chestOf(s).y, 'above you'); }
  assert.ok(n >= 1, 'shot on at least once');
});
test('normal and long holds: speed kept, (almost) never dragged back', () => {
  for (const hold of [[0.5, 2.6], [2.5, 5]]) { const a = flyStats(CONFIG, 120, { hold }), b = flyStats(V53, 120, { hold }), m = JSON.stringify({ a, b }); assert.ok(a.fwd >= b.fwd - 0.3 && a.slowPct <= 5 && a.backPct <= 1 && a.street <= 8, m); }
  const h = holdStats(CONFIG); assert.ok(h.street <= 5 && h.back5 <= 20, JSON.stringify(h));
});
test('swingSteer: more drifts round the corner, left = right; sharp cuts as good as v53', () => {
  const a = drifts(CONFIG), b = drifts(V53), m = JSON.stringify({ a, b }); assert.ok(a.ok >= b.ok + 60 && a.left === a.right && a.keep >= b.keep - 0.05, m);
  const c = cuts(CONFIG); assert.ok(c.ok >= 140 && c.left === c.right && c.wall === 0, JSON.stringify(c));
});
test('swingSteer only turns you: looking ahead, the swing is exactly the same', () => {
  const run = (cfg) => { const s = start(cfg, { map: 'arena', x: 0, y: 22, z: -10, sp: 16 }); shootWeb(s, 1, 25, 35); for (let k = 0; k < 90; k++) runFrame(s, 1 / 72); return { ...s.rig.velocity }; };
  assert.deepEqual(run(CONFIG), run({ ...CONFIG, features: { ...CONFIG.features, swingSteer: false } }));
});
test('pullRoof: one pull at a web near a roof edge puts you on that roof (v53: 0 of 72 / 6 of 72), never far above it', () => {
  for (const [h, min] of [[1, 50], [2, 58]]) { const a = roofPulls(CONFIG, h), b = roofPulls(V53, h), m = JSON.stringify({ a: { ...a, rows: 0 }, b: { ...b, rows: 0 } }); assert.ok(a.roof >= min && b.roof <= 8 && a.topMax < 2.5 && a.g < 7, m); }
});
test('pullEase: about half the force and half the suddenness, still a real pull, still where you pull', () => {
  const a = airPulls(CONFIG), b = airPulls(V53), m = JSON.stringify({ a, b });
  assert.ok(a.g < b.g * 0.6 && a.jerk < b.jerk * 0.6 && a.gain >= 3 && a.startMs <= 100, m);
  for (const r of pullTable(CONFIG)) assert.equal(r.fired, r.fired.replace(/^\d+/, r.fired.split('/')[1]), JSON.stringify(r));
  for (const k of ['roofToLowerRoof', 'roofToStreet']) for (const both of [false, true]) { const p = pull(CONFIG, CASES[k], { both }); assert.ok(p.peak <= 0.5 && Math.abs(p.land.y - 20) < 1, `${k} ${JSON.stringify(p.land)}`); }
});
