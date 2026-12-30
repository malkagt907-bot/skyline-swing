import test from 'node:test';
import assert from 'node:assert/strict';
import { solveArm, elbowDir, rollWith, bodyYaw, followYaw } from '../src/render/armIK.js';

const out = () => ({ elbow: { x: 0, y: 0, z: 0 }, stretch: 1 });
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const S = { x: 0, y: 0, z: 0 };
const pole = { x: 0, y: -1, z: 0 };

test('reachable target: both bones keep their length, elbow bends toward the pole', () => {
  const W = { x: 0, y: 0, z: -0.4 };
  const o = solveArm(S, W, 0.3, 0.3, pole, 2, out());
  assert.equal(o.stretch, 1);
  assert.ok(Math.abs(dist(S, o.elbow) - 0.3) < 1e-9);
  assert.ok(Math.abs(dist(o.elbow, W) - 0.3) < 1e-9);
  assert.ok(o.elbow.y < 0, 'elbow points down (pole)');
});

test('too far: arm stretches so the hand still reaches, capped by maxStretch', () => {
  const W = { x: 0.9, y: 0, z: 0 };
  const o = solveArm(S, W, 0.3, 0.3, pole, 2, out());
  assert.ok(Math.abs(o.stretch - 1.5) < 1e-9);
  assert.ok(Math.abs(dist(o.elbow, W) - 0.45) < 1e-6);
  const o2 = solveArm(S, { x: 5, y: 0, z: 0 }, 0.3, 0.3, pole, 2, out());
  assert.equal(o2.stretch, 2);
});

test('degenerate inputs never produce NaN', () => {
  for (const W of [{ x: 0, y: 0, z: 0 }, { x: 0, y: -0.5, z: 0 }, { x: 0, y: 0.01, z: 0 }]) {
    const o = solveArm(S, W, 0.3, 0.25, pole, 2, out());
    assert.ok(Number.isFinite(o.elbow.x + o.elbow.y + o.elbow.z + o.stretch));
  }
});

test('followYaw turns the short way round', () => {
  const y = followYaw(3.1, -3.1, 1);
  assert.ok(Math.abs(Math.atan2(Math.sin(y - -3.1), Math.cos(y - -3.1))) < 1e-9);
  assert.ok(followYaw(3.1, -3.1, 0.5) > 3.1);
});

// --- bugs found on 29 Dec ---
const u3 = (x, y, z) => { const l = Math.hypot(x, y, z); return { x: x / l, y: y / l, z: z / l }; };
const angle = (a, b) => Math.acos(Math.min(1, Math.max(-1, a.x * b.x + a.y * b.y + a.z * b.z)));

test('the elbow never flips: a small move of the hand is a small turn of the elbow (face, hip, overhead, across)', () => {
  let worst = 0, n = 0;
  for (const sx of [1, -1]) for (let x = -0.45; x <= 0.61; x += 0.06) for (let y = -0.65; y <= 0.61; y += 0.06) for (let z = -0.1; z <= 0.61; z += 0.06) {
    if (Math.hypot(x, y, z) < 0.2) continue;
    const at = (dx, dy, dz) => ({ ...elbowDir(S, { x: (x + dx) * sx, y: y + dy, z: z + dz }, sx, {}) }), a = at(0, 0, 0);
    assert.ok(Math.abs(Math.hypot(a.x, a.y, a.z) - 1) < 1e-6 && Math.abs(a.x * x * sx + a.y * y + a.z * z) < 1e-6, 'unit, at a right angle to the arm');
    for (const d of [[0.02, 0, 0], [0, 0.02, 0], [0, 0, 0.02]]) worst = Math.max(worst, angle(a, at(...d)));
    n++;
  }
  assert.ok(n > 4000 && worst < 0.65, `2 cm of hand turned the elbow ${worst.toFixed(2)} rad`);
});
test('elbow: out and down with the hand in front, the same on both sides, never NaN', () => {
  const l = { ...elbowDir(S, { x: 0, y: 0, z: 0.5 }, 1, {}) }, r = { ...elbowDir(S, { x: 0, y: 0, z: 0.5 }, -1, {}) };
  assert.ok(l.x > 0.3 && l.y < -0.6 && Math.abs(l.x + r.x) < 1e-9 && Math.abs(l.y - r.y) < 1e-9);
  for (const W of [S, { x: -0.59, y: 0.15, z: -0.8 }]) { const o = elbowDir(S, W, 1, {}); assert.ok(Number.isFinite(o.x + o.y + o.z)); }
});
test('the wrist cuff rolls with the hand past half a turn without spinning round, and comes back', () => {
  const t = { at: 0, gap: 0, out: 0 }, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)); let last = 0, worst = 0;
  for (let i = 0; i <= 2000; i++) { const roll = 5 * Math.sin(i / 2000 * Math.PI * 2), o = rollWith(t, wrap(roll), 0.6, 1 / 72); worst = Math.max(worst, Math.abs(o - last)); last = o; }
  assert.ok(worst < 0.5, 'biggest step ' + worst.toFixed(2)); assert.ok(Math.abs(last) < 0.05, 'back at rest ' + last);
  assert.ok(Math.abs(rollWith({ at: 0, gap: 0, out: 0 }, 1, 0.6, 1 / 72) - 0.6) < 1e-9, 'normal rolls as before');
});
test('the body does not spin when you look straight down or up and past it', () => {
  const look = (yaw, pitch) => { const c = Math.cos(pitch), s = Math.sin(pitch), x = Math.sin(yaw), z = Math.cos(yaw); return bodyYaw({ x: x * c, y: s, z: z * c }, { x: -x * s, y: c, z: -z * s }); };
  for (const yaw of [0, 1, 2.5, -2]) for (let p = -1.9; p <= 1.9; p += 0.05) assert.ok(angle(u3(Math.sin(look(yaw, p)), 0, Math.cos(look(yaw, p))), u3(Math.sin(yaw), 0, Math.cos(yaw))) < 1e-3, `yaw ${yaw} pitch ${p.toFixed(2)}`);
});
