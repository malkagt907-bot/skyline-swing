// v47 (user 2026-12-17: "we only checked forward and back — check left, right, drift: fast, close to a building, a web
// to the right side → round right, a half circle"). BattleGlide free play: a web on the wall beside you near the
// block's corner carries you round it. Probe: tests/v47cases.mjs (arena street, first crossing).
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { drift, DRIFTS } from './v47cases.mjs';
import { chain } from './chainSim.mjs';

const OFF = { ...CONFIG, features: { ...CONFIG.features, swingCorner: false } };

test('swingCorner: web the wall beside you near its corner = you swing round it, left AND right, looking ahead', () => {
  for (const side of [1, -1]) {
    let now = 0, before = 0, n = 0;
    for (const c of DRIFTS) { if (c.side !== side || c.webZ !== -62 || c.look > 30) continue; n++;
      if (drift(CONFIG, c).round) now++; if (drift(OFF, c).round) before++; }
    assert.equal(before, 0, `v46 side ${side}: never`);
    assert.ok(now >= n * 0.75, `side ${side}: round ${now}/${n}`);
  }
});

test('swingCorner: a side web far from any corner still swings you straight on (the street swing is unchanged)', () => {
  for (const c of DRIFTS) { if (c.webZ !== -56 || c.look > 0) continue;
    const r = drift(CONFIG, c); assert.ok(!r.round && Math.abs(r.heading) < 20, JSON.stringify(c)); }
  const now = chain(CONFIG, { yank: 0 }), before = chain(OFF, { yank: 0 });
  assert.equal(now.dist.toFixed(1), before.dist.toFixed(1), 'swing bot down the street: same');
});

test('swingCorner: getting stuck at a building corner stays as rare as v46', async () => {
  const { stressCounts } = await import('./cornerStress.mjs');
  assert.ok(stressCounts(CONFIG).stuck <= stressCounts(OFF).stuck + 1);
});
