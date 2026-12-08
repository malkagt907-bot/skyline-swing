import { test } from 'node:test';
import assert from 'node:assert/strict';
import { v3, len } from '../src/physics/vec.js';
import { createHandTracker, updateHandTracker, resetHandTracker } from '../src/physics/handTracker.js';
import { makeBox, sphereVsBox, rayVsBox, createGrid, querySphere, raycast } from '../src/physics/collision.js';
import { arenaBoxes } from '../src/world/arenaLayout.js';

const near = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} ≈ ${b}`);

test('hand tracker: steady motion gives exact velocity', () => {
  const t = createHandTracker(3);
  const dt = 1 / 120;
  for (let i = 0; i < 10; i++) updateHandTracker(t, v3(0, -2 * dt * i, 0), dt, 10);
  near(t.velocity.y, -2);
  near(t.velocity.x, 0);
});

test('hand tracker: a single tracking glitch is capped and averaged', () => {
  const t = createHandTracker(3);
  const dt = 1 / 120;
  updateHandTracker(t, v3(0, 0, 0), dt, 10);
  updateHandTracker(t, v3(0, 0, 0), dt, 10);
  updateHandTracker(t, v3(0, 0, 0), dt, 10);
  updateHandTracker(t, v3(5, 0, 0), dt, 10); // teleport 5 m in one step = 600 m/s
  assert.ok(len(t.velocity) <= 10 / 3 + 1e-9, `velocity ${len(t.velocity)} should be ≤ cap/3`);
});

test('hand tracker: reset prevents a spike after respawn', () => {
  const t = createHandTracker(3);
  updateHandTracker(t, v3(0, 0, 0), 0.01, 10);
  resetHandTracker(t);
  updateHandTracker(t, v3(100, 0, 0), 0.01, 10);
  near(len(t.velocity), 0);
});

test('sphere vs box: outside, touching, overlapping, inside', () => {
  const b = makeBox(0, 0, 0, 1, 1, 1);
  const n = v3();
  assert.equal(sphereVsBox(v3(2, 0.5, 0.5), 0.5, b, n), 0);
  const d = sphereVsBox(v3(1.3, 0.5, 0.5), 0.5, b, n);
  near(d, 0.2); near(n.x, 1);
  const d2 = sphereVsBox(v3(0.5, 0.9, 0.5), 0.1, b, n); // inside, nearest face is top
  near(n.y, 1); near(d2, 0.2);
});

test('ray vs box', () => {
  const b = makeBox(5, 0, -1, 6, 10, 1);
  near(rayVsBox(v3(0, 1, 0), v3(1, 0, 0), b, 100), 5);
  assert.equal(rayVsBox(v3(0, 1, 0), v3(-1, 0, 0), b, 100), -1);
  assert.equal(rayVsBox(v3(0, 1, 0), v3(1, 0, 0), b, 4), -1); // out of range
});

test('grid raycast finds nearest box across cells and reports face normal', () => {
  const boxes = [makeBox(30, 0, -2, 32, 20, 2), makeBox(10, 0, -2, 12, 20, 2)];
  const g = createGrid(boxes, 8);
  const hit = raycast(g, v3(0, 5, 0), v3(1, 0, 0), 80, 0, {});
  assert.ok(hit);
  assert.equal(hit.boxIndex, 1);
  near(hit.t, 10);
  near(hit.normal.x, -1);
});

test('grid raycast hits ground when aiming down, misses when out of range', () => {
  const g = createGrid([], 8);
  const s = Math.SQRT1_2;
  const hit = raycast(g, v3(0, 2, 0), v3(s, -s, 0), 80, 0, {});
  assert.equal(hit.boxIndex, -1);
  near(hit.t, 2 * Math.SQRT2);
  assert.equal(raycast(g, v3(0, 2, 0), v3(1, 0, 0), 80, 0, {}), null);
});

test('grid raycast works in negative coordinates', () => {
  const g = createGrid([makeBox(-20, 0, -20, -18, 10, -18)], 8);
  const d = Math.SQRT1_2;
  const hit = raycast(g, v3(0, 5, 0), v3(-d, 0, -d), 80, null, {});
  assert.ok(hit);
  assert.equal(hit.boxIndex, 0);
});

test('querySphere returns each nearby box once', () => {
  const g = createGrid([makeBox(0, 0, 0, 20, 5, 20)], 8); // spans many cells
  const out = [];
  querySphere(g, v3(10, 1, 10), 9, out);
  assert.deepEqual(out, [0]);
});

test('arena layout: boxes are valid and spawn is clear', () => {
  const boxes = arenaBoxes();
  assert.equal(boxes.length, 2);
  const n = v3();
  for (const b of boxes) {
    assert.ok(b.min.x < b.max.x && b.min.y < b.max.y && b.min.z < b.max.z);
    assert.equal(sphereVsBox(v3(0, 1, 3), 1.0, b, n), 0, 'spawn area must be free');
  }
});
