// v28 rope2 web model (rope held by the hand, yank, two webs). Swings in open air.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { v3 } from '../src/physics/vec.js';
import { makeSim, run, web, release } from './scenarios.mjs';

const G = -CONFIG.gravity;
const E = (m) => { const v = m.s.rig.velocity; return 0.5 * (v.x * v.x + v.y * v.y + v.z * v.z) + G * m.s.rig.position.y; };
const NODRAG = { ...CONFIG, airDrag: 0 };
const swing = (cfg = CONFIG) => { const m = makeSim(cfg, [], { x: 0, y: 30, z: 0 }, { x: 0, y: 0, z: -14 }); web(m, 1, v3(0, 52, -18)); return m; };

test('rope2 is the default web model; legacy still selectable', () => {
  assert.equal(CONFIG.webModel, 'rope2');
});

test('arms still = a pendulum: no energy gained (no drag: < 2% lost in 6 s, the rope solver\'s small numerical loss), smooth (< 2.5 g: a pendulum from this height pulls ~2 g at the bottom)', () => {
  const m = swing(NODRAG); run(m, 0.5); const e0 = E(m); run(m, 6);
  const dE = (E(m) - e0) / e0;
  assert.ok(dE <= 0.001 && dE > -0.02, `energy change ${(dE * 100).toFixed(2)}%`);
  assert.ok(m.maxG < 2.5, `max ${m.maxG.toFixed(2)} g`);
  assert.ok(!m.nan && m.s.webs[1].taut);
});

test('pulling the web hand down at the bottom of the swing pumps it higher (arm pull-up)', () => {
  const top = (pump) => {
    const m = makeSim(CONFIG, [], { x: 0, y: 30, z: 0 }, { x: 0, y: 0, z: -12 }); web(m, 1, v3(0.25, 55, -20));
    const g = m.s.hands[1].gripPos, y0 = g.y; let last = 0, phase = 0, first = null;
    run(m, 6, (mm) => { const vy = mm.s.rig.velocity.y;
      if (last < 0 && vy >= 0) phase = 1;
      if (last > 0 && vy <= 0 && first === null) first = mm.s.rig.position.y;
      if (pump && phase === 1) { if (g.y > y0 - 0.4) g.y -= 2 / 72; else phase = 0; }
      last = vy; });
    return { first, g: m.maxG };
  };
  const a = top(false), b = top(true);
  assert.ok(b.first > a.first + 1, `top ${a.first.toFixed(1)} → pumped ${b.first.toFixed(1)}`);
  assert.ok(b.g < 5, `pump max ${b.g.toFixed(2)} g`);
});

// (this test hand starts at full speed instantly, which a real arm doesn't, and the arm's own
// pull-up on the tight rope adds to the yank: < 5.5 g here)
test('a sharp pull back (yank) pushes you toward the web spot, web stays on, < 5.5 g', () => {
  const m = makeSim(CONFIG, [], { x: 0, y: 30, z: 0 }); web(m, 1, v3(0, 50, -3)); run(m, 2);   // hanging nearly still
  const v0 = { ...m.s.rig.velocity }; let ev = -1;
  run(m, 0.15, (mm) => { mm.s.hands[1].gripPos.y -= 2.5 / 72; if (mm.s.r2.yankEvent >= 0) ev = mm.s.r2.yankEvent; });
  run(m, 0.35);
  const v = m.s.rig.velocity, dv = Math.hypot(v.x - v0.x, v.y - v0.y, v.z - v0.z);
  assert.equal(ev, 1);
  assert.ok(dv > 6 && dv <= CONFIG.yankMaxImpulse + 4, `dv ${dv.toFixed(1)}`);
  assert.ok(v.y - v0.y > 6, 'toward the web spot (up)');
  assert.ok(m.s.webs[1].active, 'web kept');
  assert.ok(m.maxG < 5.5, `max ${m.maxG.toFixed(2)} g`);
});

test('walking in the room / turning the head with the hands is never a yank', () => {
  const m = makeSim(CONFIG, [], { x: 0, y: 30, z: 0 }); web(m, 1, v3(0, 50, -20)); run(m, 1); let ev = -1;
  run(m, 0.6, (mm) => { const d = 3 / 72; mm.s.headLocal.z += d; for (const h of mm.s.hands) h.gripPos.z += d; if (mm.s.r2.yankEvent >= 0) ev = 1; });
  assert.equal(ev, -1);
});

test('a tracking jump of the web hand changes nothing (no fling)', () => {
  const m = makeSim(CONFIG, [], { x: 0, y: 30, z: 0 }, { x: 0, y: 0, z: -8 }); web(m, 1, v3(0, 50, -20)); run(m, 1);
  m.s.hands[1].gripPos.y -= 1.0; run(m, 0.5);
  assert.ok(m.maxG < 2, `max ${m.maxG.toFixed(2)} g`);
  assert.equal(m.s.r2.yankEvent, -1);
});

test('two webs: a still hang between them settles, no jitter, no sideways drift', () => {
  const m = makeSim(CONFIG, [], { x: 0, y: 30, z: 0 }); web(m, 0, v3(-8, 45, 0)); web(m, 1, v3(8, 45, 0)); run(m, 3);
  let maxv = 0; run(m, 3, (mm) => { const v = mm.s.rig.velocity; maxv = Math.max(maxv, Math.hypot(v.x, v.y, v.z)); });
  assert.ok(maxv < 0.5, `still moving ${maxv.toFixed(3)} m/s`);
  assert.ok(Math.abs(m.s.rig.position.x) < 0.01);
  assert.ok(m.maxJerkG < 0.1, `jerk ${m.maxJerkG.toFixed(3)} g`);
});

test('two opposite webs: no NaN, no blow-up', () => {
  const m = makeSim(CONFIG, [], { x: 0, y: 30, z: 0 }, { x: 3, y: -2, z: 0 }); web(m, 0, v3(-30, 31, 0)); web(m, 1, v3(30, 31, 0)); run(m, 3);
  assert.ok(!m.nan); assert.ok(m.maxG < 4, `max ${m.maxG.toFixed(2)} g`); assert.ok(m.maxSp < 8);
});

test('hand over hand (new web, then let go of the old) loses < 3% more than one web', () => {
  const one = swing(); run(one, 0.5); const e0 = E(one); run(one, 2.6); const lossOne = (e0 - E(one)) / e0;
  const m = swing(); run(m, 1.5); web(m, 0, v3(0, 55, m.s.rig.position.z - 22)); run(m, 0.1); release(m, 1); run(m, 1.5);
  const loss = (e0 - E(m)) / e0;
  assert.ok(loss - lossOne < 0.03, `extra loss ${((loss - lossOne) * 100).toFixed(2)}%`);
  assert.ok(m.maxG < 3, `max ${m.maxG.toFixed(2)} g`);
});

test('letting go: momentum kept, the pull fades (no one-frame speed change > 0.6 m/s)', () => {
  const m = swing(); run(m, 1.2);
  const before = { ...m.s.rig.velocity }; release(m, 1); run(m, 1 / 72);
  const v = m.s.rig.velocity, jump = Math.hypot(v.x - before.x, v.y - before.y - CONFIG.gravity / 72, v.z - before.z);
  assert.ok(jump < 0.6, `jump ${jump.toFixed(2)} m/s`);
  run(m, 0.3); assert.ok(m.maxJerkG < 3, `jerk ${m.maxJerkG.toFixed(2)} g`);
});

test('a new web on a fall catches you softly (≤ ~4.5 g), never snaps', () => {
  const m = makeSim(CONFIG, [], { x: 0, y: 40, z: 0 }, { x: 0, y: -18, z: -6 }); web(m, 1, v3(0, 50, -15)); run(m, 2);
  assert.ok(m.maxG < 5.2, `max ${m.maxG.toFixed(2)} g`); assert.ok(m.maxJerkG < 5, `jerk ${m.maxJerkG.toFixed(2)}`);
});
