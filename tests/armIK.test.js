import test from 'node:test';
import assert from 'node:assert/strict';
import { solveArm, followYaw } from '../src/render/armIK.js';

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
