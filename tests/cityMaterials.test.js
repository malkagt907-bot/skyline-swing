import { test } from 'node:test'; import assert from 'node:assert/strict';
import { plan } from '../src/city/modules.js'; import { CityWorld } from '../src/city/world.js'; import { TILE_NAMES } from '../src/island/tiles.js';
import { MATERIALS, known, materialOf, makeMaterialAt } from '../src/city/materials.js'; import { LOBBY } from '../src/city/lobby/plan.js';

test('every painted picture has a material', () => { for (const n of TILE_NAMES) { assert.ok(known(n), n); for (const u of [0.05, 0.3, 0.6, 0.9]) for (const v of [0.05, 0.3, 0.6, 0.9]) assert.ok(MATERIALS.includes(materialOf(n, u, v)), n); } });
test('a window and the wall around it differ', () => { assert.equal(materialOf('win_brick', 0.5, 0.6), 'glass'); assert.equal(materialOf('win_brick', 0.05, 0.05), 'brick'); assert.equal(materialOf('win_brick', 7.5, 3.6), 'glass'); assert.equal(materialOf('door_yard', 0.4, 0.3), 'wood'); });
test('the lookup names what is painted at the place that was hit', () => {
  const w = new CityWorld(); w.run(plan('roads,houses,towers,lobby')); const at = makeMaterialAt(w), seen = {}; let n = 0, ok = 0, s = 11; const R = () => (s = (s * 16807) % 2147483647) / 2147483647, C = [...w.cells.values()].filter((c) => c.layer === 'base' && c.b.triangles > 200);
  while (n < 1200) {
    const b = C[Math.floor(R() * C.length)].b, t = Math.floor(R() * b.triangles) * 3, [i, j, k] = [b.idx[t], b.idx[t + 1], b.idx[t + 2]], tile = TILE_NAMES[b.fx[i * 4]]; if (tile === 'plain') continue;
    let u = R(), v = R(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const q = 1 - u - v, P = (d) => b.pos[i * 3 + d] * q + b.pos[j * 3 + d] * u + b.pos[k * 3 + d] * v, U = (d) => b.uvs[i * 2 + d] * q + b.uvs[j * 2 + d] * u + b.uvs[k * 2 + d] * v, N = (d) => b.nor[i * 3 + d], want = materialOf(tile, U(0), U(1));
    n++; if (at(P(0), P(1), P(2), N(0), N(1), N(2)) === want) ok++; seen[want] = 1;
  }
  assert.ok(ok > n * 0.9, `${ok} of ${n}`); for (const m of ['brick', 'glass', 'plaster', 'stone', 'asphalt', 'sidewalk', 'roof']) assert.ok(seen[m], m);
  for (const [x, y, z, m] of [[-3, 0.2, 68, 'grass'], [104, 0.2, -179, 'grass'], [172, 0, 92, 'asphalt'], [249, 0.2, -298, 'sidewalk'], [73, -0.6, 8, 'water']]) assert.equal(at(x, y, z, 0, 1, 0, null), m, `${x}, ${z}`);      // grass sounds like grass
  assert.equal(at(0, LOBBY.y, 9, 0, 1, 0, 'lobby'), 'wood'); assert.equal(at(0, 500, 0, 0, 1, 0, 'train'), 'metal');
});
