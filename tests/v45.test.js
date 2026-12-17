// v45 (user 2026-12-17: "make sure the web will pull you 360 from where you are, how you are — still and moving — and
// the swing 360, there are glitches"). Probe tests/v45cases.mjs: a closed plaza, you still / moving 4 ways / falling,
// a web every 45° round you at 4 heights.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { STATES, dirs, pull360, swing360 } from './v45cases.mjs';
import { cases, run } from './v41cases.mjs';

const OFF = (...f) => ({ ...CONFIG, features: { ...CONFIG.features, ...Object.fromEntries(f.map((k) => [k, false])) } });

test('pull 360: from standing, hanging and moving, every pull fires and goes toward the web (≤ 45°)', () => {
  for (const k of ['stillGround', 'stillAir', 'fwd', 'back', 'right']) for (const d of dirs()) {
    const r = pull360(CONFIG, STATES[k], d); if (!r) continue;
    assert.ok(r.fired, `${k} ${d.az}/${d.el}: pull fired`);
    assert.ok(Math.min(r.angle, r.endAngle) <= 45, `${k} ${d.az}/${d.el}: ${r.angle}° off the web (end ${r.endAngle}°)`);
  }
});

test('pullBack: moving on, a pull at a web BEHIND you takes you back to it (v44: braked/turned only ~119° off)', () => {
  for (const [k, az] of [['fwd', 180], ['back', 0], ['right', 270]]) {
    const now = pull360(CONFIG, STATES[k], { az, el: 0 }), v44 = pull360(OFF('pullBack'), STATES[k], { az, el: 0 });
    assert.ok(now.endAngle < 20, `${k}: heading back at the web (${now.endAngle}° off it)`);
    assert.ok(v44.angle > 90, `v44 was ${v44.angle}° off`);
  }
});

test('swing 360: no whip round a pivot beside you, no rope pinning you dead — far fewer hard jolts than v44', () => {
  const sum = (cfg) => { let worst = 0, over6 = 0;
    for (const st of Object.values(STATES)) for (const d of dirs()) { const r = swing360(cfg, st, d); if (!r) continue;
      worst = Math.max(worst, r.peakG); if (r.peakG > 6) over6++; assert.equal(r.street, 0); }
    return { worst, over6 }; };
  const now = sum(CONFIG), v44 = sum(OFF('ropeSoftCatch', 'swingPivotRope', 'pullBack'));
  assert.ok(now.worst < 11 && now.worst < v44.worst - 3, `worst ${now.worst} g (v44 ${v44.worst})`);
  assert.ok(now.over6 <= 20 && now.over6 < v44.over6, `over 6 g: ${now.over6} (v44 ${v44.over6})`);
  const side = swing360(CONFIG, STATES.fwd, { az: 90, el: 0 }), sideV44 = swing360(OFF('swingPivotRope'), STATES.fwd, { az: 90, el: 0 });
  assert.ok(side.peakG < 6 && sideV44.peakG > 12, `fast side web level with you: ${side.peakG} g (v44 ${sideV44.peakG} g, a 1.5 m pivot)`);
});

test('ropeSoftCatch: a loose rope never yanks you down or onto the street; slow side webs a bit behind may swing you back', () => {
  let back = 0, down = 0, street = 0;
  for (const c of cases()) { const r = run(CONFIG, c); if (!r) continue; back += r.yankBack; down += r.yankDown; street += r.street; }
  assert.ok(down === 0 && street === 0 && back <= 17, `back ${back} down ${down} street ${street}`);
});
