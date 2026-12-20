// v44 (user, PULL BUG video 2026-12-17): the pull works the same everywhere — a web BELOW you (a lower roof, the street)
// takes you down to it instead of forward + up; swinging fast at a roof keeps the skim. Plus the test playground.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { CASES, pull } from './v44cases.mjs';
import { arenaBoxes, playgroundBoxes } from '../src/world/arenaLayout.js';

const OFF = { ...CONFIG, features: { ...CONFIG.features, pullWhere: false, pull360: false, pullQuick: false } };

test('pullWhere: on a roof, a pull at a lower roof / the street takes you down onto it (v43: up first, overshot)', () => {
  for (const k of ['roofToLowerRoof', 'roofToStreet']) for (const both of [false, true]) {
    const now = pull(CONFIG, CASES[k], { both }), v43 = pull(OFF, CASES[k], { both });
    assert.ok(now.peak <= 0.5 && v43.peak >= 1.5, `${k}${both ? ' two' : ''}: up only ${now.peak} m (v43 ${v43.peak} m)`);
    assert.ok(Math.abs(now.land.y - 20) < 1, `${k}${both ? ' two' : ''}: lands on the lower roof (y ${now.land.y})`);
  }
  const two = pull(CONFIG, CASES.roofToLowerRoof, { both: true });
  assert.ok(Math.abs(two.land.z - CASES.roofToLowerRoof.web[2]) < 5, `two hands land by the web (z ${two.land.z})`);
});

test('pullWhere: in the air, a pull at a spot below goes DOWN at it (v43: 66–84° off, up)', () => {
  for (const k of ['stepOffToLower', 'fallingToLower', 'airSlowToFloor']) {
    const now = pull(CONFIG, CASES[k]), v43 = pull(OFF, CASES[k]);
    assert.ok(now.angle < 40 && v43.angle > 60, `${k}: ${now.angle}° off the web (v43 ${v43.angle}°)`);
    assert.ok(now.up < 0.15 && now.peak < v43.peak - 0.5, `${k}: down (push up ${now.up}, peak ${now.peak} vs ${v43.peak})`);
  }
});

test('pullWhere: swinging fast at a roof still skims (the part that was good), webs above you unchanged', () => {
  for (const k of ['swingFastToRoof', 'roofToHighWall', 'streetToFarRoof']) {
    const C = { ...CONFIG, features: { ...CONFIG.features, pull360: false, pullQuick: false } }, now = pull(C, CASES[k]), v43 = pull(OFF, CASES[k]);
    assert.deepEqual(now.land, v43.land, `${k} same as v43`);
  }
});

test('test playground: new buildings behind the spawn, the street untouched', () => {
  const all = arenaBoxes(), pg = playgroundBoxes();
  assert.equal(all.length, 18 + pg.length);
  assert.ok(pg.length >= 12);
  for (const b of pg) assert.ok(b.min.z > 10, 'behind the spawn (+z)');
  for (const b of all.slice(0, 18)) assert.ok(b.max.z <= 5.01, 'street boxes where they were');
});
