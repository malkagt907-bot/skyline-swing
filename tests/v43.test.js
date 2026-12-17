// v43 (user 2026-12-17: "everything to upgrade and fix, do it now"): pullAim, the last rope down-yanks, swing jump (A/X),
// Grip reel. Each has its own switch (CONFIG.features).
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { steer } from './v40cases.mjs';
import { run, cases } from './v41cases.mjs';
import { jump, reel } from './v43cases.mjs';

const F = (o) => ({ ...CONFIG, features: { ...CONFIG.features, ...o } });
// flight direction after the pull: degrees to the side and up (forward = -z)
const dir = (r, sp) => { const vz = sp + r.fwd; return { side: Math.atan2(r.side, vz) * 57.3, up: Math.atan2(r.up, Math.hypot(vz, r.side)) * 57.3, sp: Math.hypot(vz, r.side, r.up) }; };

test('pullAim: a pull turns you where you pulled (side / up / down), speed kept', () => {
  const W = { right: { web: [11, 22, -40], n: [-1, 0, 0] }, low: { web: [11, 6, -30], n: [-1, 0, 0] }, high: { web: [-11, 40, -40], n: [1, 0, 0] } };
  for (const sp of [14, 20]) {
    const on = {}, off = {};
    for (const [k, w] of Object.entries(W)) { on[k] = dir(steer(CONFIG, [0, 0, 1], { sp, ...w }), sp); off[k] = dir(steer(F({ pullAim: false }), [0, 0, 1], { sp, ...w }), sp); }
    assert.ok(on.right.side > off.right.side + 4 && on.right.up > off.right.up + 4, `right web: more right + up (${JSON.stringify([on.right, off.right])})`);
    assert.ok(on.low.up < -6, `low web → down (${on.low.up.toFixed(0)}°)`);
    assert.ok(on.high.up > 22 && on.high.up > off.high.up + 10, `high web → up (${on.high.up.toFixed(0)}°)`);
    for (const k of Object.keys(W)) assert.ok(on[k].sp > off[k].sp - 1, `${k}: speed kept (${on[k].sp.toFixed(1)} vs ${off[k].sp.toFixed(1)})`);
  }
});

test('rope: a loose rope never yanks you down (v41 probe: 3 → 0), back pulls stay ≤ 9 (side webs circling)', () => {
  let back = 0, down = 0, street = 0;
  const C = { ...CONFIG, features: { ...CONFIG.features, ropeSoftCatch: false } };   // (v45 soft catch: tests/v45.test.js)
  for (const c of cases()) { const r = run(C, c); if (!r) continue; back += r.yankBack; down += r.yankDown; street += r.street; }
  assert.ok(down === 0 && back <= 9 && street === 0, `back ${back} down ${down} street ${street}`);
});

test('swingJump: A in the air on a web = let go + launch up and on, steered by your look', () => {
  for (const sp of [10, 14, 18]) for (const tLet of [0.5, 0.9]) {
    const a = jump(CONFIG, { sp, tLet }), b = jump(CONFIG, { sp, tLet, useA: false });
    assert.ok(!a.webs, 'webs let go');
    assert.ok(a.rise > b.rise + 1.5, `higher than a plain let-go (${a.rise.toFixed(1)} vs ${b.rise.toFixed(1)} m)`);
    assert.ok(a.endSp >= a.v0 - 0.5 || a.endSp > 15, `speed kept (${a.v0.toFixed(1)} → ${a.endSp.toFixed(1)})`);
    const r = jump(CONFIG, { sp, tLet, look: [0.7, 0, -0.7] });
    assert.ok(r.side > a.side + 3, `look right → goes right (${r.side.toFixed(1)} vs ${a.side.toFixed(1)})`);
  }
  const off = jump(F({ swingJump: false }), { sp: 14, tLet: 0.9 });
  assert.ok(off.webs, 'switch off: A does nothing to the web');
});

test('gripReel: hold Grip on a web hand = reeled in to the web spot (half squeeze = slower), off = nothing', () => {
  const full = reel(CONFIG, { g: 1 }), half = reel(CONFIG, { g: 0.5 }), off = reel(F({ gripReel: false }), { g: 1 });
  assert.ok(full.dEnd < 7 && full.on, `full grip: ${full.d0.toFixed(1)} → ${full.dEnd.toFixed(1)} m`);
  assert.ok(half.dEnd > full.dEnd + 3 && half.dEnd < half.d0 - 5, `half grip reels less (${half.dEnd.toFixed(1)} m)`);
  assert.ok(Math.abs(off.dEnd - off.d0) < 0.5, 'off: Grip does nothing on a web');
});
