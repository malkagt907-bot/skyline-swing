// Jungle City Island traffic: cars never touch, never get stuck, never leave the road. Pure Node, no three.js.
import test from 'node:test'; import assert from 'node:assert/strict';
import { createTraffic, carsTouch, carCorners, asphaltAt, TYPES, STEP } from '../src/island/trafficSim.js';
import { World } from '../src/island/world.js';
import * as vehicles from '../src/island/mods/vehicles.js';
import { measureTypes, PARKED } from '../src/island/mods/traffic.js';

const w = new World(); vehicles.prefabs(w); const REAL = measureTypes(w);       // sizes of the real models
const touching = (cars, f) => { for (let a = 0; a < cars.length; a++) for (let b = a + 1; b < cars.length; b++) if (carsTouch(cars[a], cars[b])) f(cars[a], cars[b]); };

for (const seed of [1, 2, 3]) test(`20 minutes of traffic, seed ${seed}`, (t) => {
  const T = createTraffic({ seed, types: REAL }), cars = T.cars, N = Math.round(1200 / STEP), pts = [], hits = []; let still = 0, jump = 0, turn = 0, off = 0;
  assert.ok(cars.length >= 65, `${cars.length} cars`);
  for (let i = 0; i < N; i++) {
    T.step(); touching(cars, (a, b) => hits.push(`${a.type}/${b.type} at ${a.x.toFixed(0)},${a.z.toFixed(0)} step ${i}`));
    for (const c of cars) {
      still = Math.max(still, c.still); jump = Math.max(jump, Math.hypot(c.x - c.px, c.z - c.pz)); turn = Math.max(turn, Math.abs(c.sin * c.pc - c.cos * c.ps));
      if (i % 3 === 0) for (const p of carCorners(c, pts)) if (!asphaltAt(p[0], p[1], 0.02)) off++;
    }
  }
  const avg = cars.map((c) => c.dist / 1200).sort((a, b) => a - b), end = cars.map((c) => c.dist); for (let i = 0; i < 60 / STEP; i++) T.step();
  t.diagnostic(`${cars.length} cars, longest stop ${still.toFixed(1)} s, average speed ${avg[0].toFixed(2)}..${avg[avg.length - 1].toFixed(2)} m/s, hard stops ${T.stats.hardStops}, deadlocks ${T.stats.deadlocks}`);
  assert.deepEqual(hits.slice(0, 3), [], `${hits.length} overlaps`); assert.equal(off, 0, 'car corners off the asphalt');
  assert.ok(still < 45, `a car stood still for ${still} s`); assert.ok(avg[0] > 2.5, `slowest car ${avg[0]} m/s`); assert.equal(T.stats.deadlocks, 0);
  assert.ok(jump < 11 * STEP, `car jumped ${jump} m in a step`); assert.ok(turn < 0.12, `car turned ${turn} rad in a step`);
  cars.forEach((c, i) => assert.ok(c.dist > end[i] + 60, 'still driving at the end'));
});

test('same seed gives the same traffic, another seed another one', () => {
  const run = (seed) => { const T = createTraffic({ seed }); for (let i = 0; i < 1500; i++) T.step(); return T.cars.map((c) => c.x + c.z); };
  assert.deepEqual(run(5), run(5)); assert.notDeepEqual(run(5), run(6));
});

test('cars stop for a monkey on the road, do not block for a monkey on a roof, and recover', (t) => {
  const T = createTraffic({ seed: 2, types: REAL }), cars = T.cars, hits = []; let near = 1e9, stopped = 0, worst = 0;
  for (let i = 0; i < 30 * 60; i++) T.step();
  for (const [x, z] of [[-60, 42.9], [1.9, 42.9], [1.9, 90]]) {                      // in a lane, in the middle of the big crossing, in another lane
    let queue = 0;
    while (cars.some((c) => Math.hypot(c.x - x, c.z - z) < 30)) T.step();
    T.setPlayer({ x, y: 0.5, z });
    for (let i = 0; i < 90 / STEP; i++) {
      T.step(); touching(cars, () => hits.push(i)); queue = Math.max(queue, cars.filter((c) => c.byPlayer && c.v < 0.05).length);
      for (const c of cars) { const dx = x - c.x, dz = z - c.z, f = Math.max(0, Math.abs(dx * c.sin + dz * c.cos) - c.l / 2), s = Math.max(0, Math.abs(dx * c.cos - dz * c.sin) - c.w / 2); near = Math.min(near, Math.hypot(f, s)); }
    }
    stopped += queue ? 1 : 0; T.setPlayer({ x, y: 12, z });                       // up on a roof: traffic must not care
    const d0 = cars.map((c) => c.dist); for (let i = 0; i < 120 / STEP; i++) { T.step(); touching(cars, () => hits.push(i)); if (i > 60 / STEP) for (const c of cars) worst = Math.max(worst, c.still); }
    cars.forEach((c, i) => assert.ok(c.dist - d0[i] > 200, `${c.type} drives again (${(c.dist - d0[i]).toFixed(0)} m in 2 min)`));
  }
  t.diagnostic(`closest a car came to the monkey ${near.toFixed(2)} m, longest stop after recovery ${worst.toFixed(1)} s`);
  assert.equal(hits.length, 0); assert.equal(stopped, 3, 'a car waited for the monkey every time'); assert.ok(near > 0.4, `${near} m`); assert.ok(worst < 45);
});

test('boxes, lights and parked cars', () => {
  const T = createTraffic({ seed: 1 }), B = T.getBoxes(), seen = new Set(); assert.equal(B, T.getBoxes()); assert.equal(B.length, T.cars.length);
  for (let i = 0; i < 1100; i++) { T.step(); assert.ok(T.lights.ew === 'red' || T.lights.ns === 'red'); seen.add(T.lights.ew + T.lights.ns); } T.getBoxes();
  T.cars.forEach((c, i) => { for (const [x, z] of carCorners(c)) assert.ok(x > B[i].min.x - 1e-6 && x < B[i].max.x + 1e-6 && z > B[i].min.z - 1e-6 && z < B[i].max.z + 1e-6); assert.ok(B[i].max.y > 1); });
  assert.equal(seen.size, 5); assert.equal(T.lights.at.length, 2);
  const P = PARKED.map((p) => ({ x: p.x, z: p.z, sin: Math.sin(p.ry), cos: Math.cos(p.ry), l: REAL[p.type].l, w: REAL[p.type].w, rad: 4 })); assert.ok(P.length >= 25);
  for (const c of P) for (const [x, z] of carCorners(c)) assert.ok(!asphaltAt(x, z, 0.2), 'parked car in a driving lane'); touching(P, () => assert.fail('parked cars touch'));
});
