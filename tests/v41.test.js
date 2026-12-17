// v41 (user, Quest 2026-12-15): a loose rope pulled you back / down to the floor; the pull only went forward.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { run, cases } from './v41cases.mjs';
import { steer } from './v40cases.mjs';

const F = (o) => ({ ...CONFIG, features: { ...CONFIG.features, ...o } });

test('v41 swingNoBackCatch: holding a web, a loose rope no longer yanks you backward or down', () => {
  // (v45 ropeSoftCatch off on both sides: the soft catch on its own also ends the down-yanks — tests/v45.test.js)
  const OFF = F({ swingNoBackCatch: false, ropeSoftCatch: false, swingPivotRope: false }), ON = F({ ropeSoftCatch: false });
  const n = { back: [0, 0], down: [0, 0] };
  for (const c of cases()) { const a = run(OFF, c), b = run(ON, c); if (!a) continue;
    if (a.yankBack) n.back[0]++; if (b.yankBack) n.back[1]++; if (a.yankDown) n.down[0]++; if (b.yankDown) n.down[1]++; }
  assert.ok(n.back[0] > 100 && n.back[1] < n.back[0] * 0.4, `pulled backward > 2 m: ${n.back[1]} (v40 ${n.back[0]})`);
  assert.ok(n.down[0] > 10 && n.down[1] <= 4, `yanked down: ${n.down[1]} (v40 ${n.down[0]})`);
});

test('v41 pullToWeb: an air pull goes where your web is — right, left, up, down — and a web ahead gives forward + up', () => {
  // the v41 switch as it shipped (v43 pullAim off, v41 lift/forward values)
  const V41 = { ...F({ pullAim: false }), featureValues: { ...CONFIG.featureValues, pullToWeb: { ...CONFIG.featureValues.pullToWeb, pullWebUp: 0.55, pullWebMinFwd: 0.5 } } };
  const W = (w, nn) => steer(V41, [0, 0, 1], { web: w, n: nn });
  const ahead = W([0, 15, -45], [0, 0, 1]), right = W([11, 17, -30], [-1, 0, 0]), left = W([-11, 17, -30], [1, 0, 0]);
  const low = W([11, 4, -32], [-1, 0, 0]), high = W([-11, 32, -28], [1, 0, 0]);
  assert.ok(ahead.fwd > 8 && ahead.up > 2 && Math.abs(ahead.side) < 0.5, `ahead: fwd ${ahead.fwd} up ${ahead.up}`);
  assert.ok(right.side > 3 && left.side < -3, `right web → right (${right.side}), left web → left (${left.side})`);
  assert.ok(low.up < 0, `low web → down (${low.up})`);
  assert.ok(high.up > right.up + 3, `high web → up (${high.up})`);
  for (const r of [ahead, right, left, low, high]) assert.ok(r.fwd > 4, `never backward (fwd ${r.fwd})`);
  const OFF = { ...V41, features: { ...V41.features, pullToWeb: false } };
  assert.ok(Math.abs(steer(OFF, [0, 0, 1], { web: [11, 17, -30], n: [-1, 0, 0] }).side) < 0.5, 'v40: a right web pull went only forward');
});
