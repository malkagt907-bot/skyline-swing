// v74: v63's softer web and a first web that takes you along, sharper cuts that do not speed you up, a much weaker pull, a calm wind.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { CONFIG as AT74 } from './pre75.mjs';   // v75 changed these on purpose (v63's whole swing, sharper pulls to the side / down): its own limits are in v75.test.js
import { CONFIG as V73 } from './pre74.mjs';
import { cityCuts, startCity } from './v73cases.mjs';
import { streetCuts, lookCircles } from './v63cases.mjs';
import { flyLike } from './v56cases.mjs';
import { chain } from './v64cases.mjs';
import { middles } from './v72cases.mjs';
import { lags } from './v71cases.mjs';
import { pull67 } from './v67cases.mjs';
import { fallHunt } from './v70cases.mjs';
import { shootWeb } from './v50cases.mjs';
import { runFrame } from '../src/physics/step.js';
const J = JSON.stringify, F = 1 / 72;
/** Cuts at a crossing: how far you still fly on ahead while you turn from 10° to 60°, and the share of your speed you have then. */
function bends(cfg) {
  let n = 0, way = 0, kept = 0;
  for (const sp of [8, 12, 17]) for (const before of [4, 8, 12]) for (const yaw of [50, 65, 80]) for (const m of [-1, 1]) {
    const s = startCity(cfg, { x: 0, y: 20, z: -46 + before, sp, vy: 0, look: m * yaw * Math.PI / 180 }); if (!shootWeb(s, m > 0 ? 1 : 0, m * yaw, 28)) continue; let z = null;
    for (let k = 0; k < 144; k++) { runFrame(s, F); const v = s.rig.velocity, a = m * Math.atan2(v.x, -v.z) * 180 / Math.PI; if (z === null && a > 10) z = s.rig.position.z; if (a > 60) { n++; way += z - s.rig.position.z; kept += Math.hypot(v.x, v.z) / sp; break; } }
  }
  return { n, way: way / n, kept: kept / n };
}
test('v74 cutSharp: a cut is tighter and turns your speed instead of adding to it', () => {
  const a = bends(CONFIG), b = bends(V73); assert.ok(a.n >= b.n && a.way < b.way - 1 && a.kept < b.kept - 0.12 && a.kept > 1, J({ a, b }));
  const s = streetCuts(CONFIG), t = streetCuts(V73); assert.ok(s.ok >= t.ok && s.back <= t.back * 0.7 && s.wall <= 1, J({ s, t }));
});
test('v74: slow cuts work more often, fast ones as often', () => {
  const a = cityCuts(CONFIG, { looks: [1] }), b = cityCuts(V73, { looks: [1] }); assert.ok(a[2].ok > b[2].ok && a[5].ok > b[5].ok + 8 && [8, 12, 17].every((k) => a[k].ok >= b[k].ok - 2), J({ a, b }));
});
test('v74 swingClear: the first web takes you along, not yet at full speed; straight swings stay clean', () => {
  const f = chain(AT74, { sp: 0, y: 30 }).fwd; assert.ok(f[0] > 12.5 && f[0] < 15 && f[1] > f[0] + 2, J(f));
  const p = flyLike(AT74, 40, { hold: [0.8, 1.6], gap: [0.1, 0.6] }), m = middles(AT74), l = lookCircles(AT74, 1);
  assert.ok(p.fwd > 19 && p.hits <= 2 && p.street <= 4 && p.pulls === 0, J(p)); assert.ok(m.last < 1.2 && m.wall === 0, J(m)); assert.ok(l.round > 140 && l.hard <= 12, J(l));
});
test('v74 pullLight: about half as strong, starts as soon, never throws you down', () => {
  const a = lags(AT74), b = lags(V73); for (const k in a) assert.ok(a[k].g < b[k].g - 1.5 && a[k].start <= b[k].start + 1 && a[k].t90 < b[k].t90 + 80, `${k} ${J([a[k], b[k]])}`);
  const one = pull67(AT74, { hands: [1] }), two = pull67(AT74), was = pull67(V73); assert.ok(one.top > 3 && two.top > 3.5 && two.top < was.top * 0.6 && two.g < 7, J({ one, two, was }));
  assert.equal(fallHunt(AT74, 200).down, 0);
});
