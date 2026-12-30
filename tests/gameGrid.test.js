import test from 'node:test';
import assert from 'node:assert/strict';
import { createGameGrid } from '../src/city/gameGrid.js';
import { raycast, sphereVsWorld, queryGrid, makeBox } from '../src/physics/collision.js';
import { ground } from '../src/city/ground.js';

const down = { x: 0, y: -1, z: 0 }, box = (tag, ...a) => ({ ...makeBox(...a), tag });
test('the ground of the city is solid everywhere: a ray down finds the height you walk on', () => {
  const g = createGameGrid([], ground); let most = 0, n = 0;
  for (let i = 0; i < 1500; i++) { const x = Math.sin(i * 12.9) * 640, z = Math.cos(i * 7.7) * 900 + 150, h = raycast(g.grid, { x, y: 40, z }, down, 80, null, {}); assert.ok(h, `hole at ${x}, ${z}`); const e = Math.abs(40 - h.t - ground(x, z)); if (e > 0.06) n++; most = Math.max(most, e); }
  assert.ok(n < 45, `${n} places more than 6 cm wrong, worst ${most}`);
});
test('flat street: one box a cell; the floor for the game is exactly the street', () => {
  const g = createGameGrid([], (x) => (x > 100 ? 1 : 0)); assert.equal(g.grid.cells.get(g.grid.key(2, 3)).length, 1); assert.equal(g.floorAt(20, 0, 20), 0); assert.equal(g.floorAt(101, 1, 0), 0); assert.equal(g.floorAt(110, 1, 0), 1); assert.equal(g.floorAt(0, -150, 0), -200.17);
  const n = {}; assert.equal(sphereVsWorld({ grid: g.grid, groundY: 0 }, { x: 24, y: 0.0999, z: 3 }, 0.1, n) > 0, true); assert.equal(n.y, 1);
});
test('webs do not stick to the street, to cars or to the air walls of the lobby; the body does meet them', () => {
  const g = createGameGrid([box('house', 10, 0, 0, 20, 30, 10), box('lobby_air', 0, 0, 0, 2, 30, 10)], () => 0); g.move([box('bus', 5, 0, 0, 7, 3, 10)]);
  const ray = (w, from, d) => raycast(w, from, d, 90, null, {}), at = { x: -5, y: 1, z: 5 }, right = { x: 1, y: 0, z: 0 };
  assert.equal(g.webs.boxes[ray(g.webs, at, right).boxIndex].tag, 'house'); assert.equal(g.grid.boxes[ray(g.grid, at, right).boxIndex].tag, 'lobby_air'); assert.equal(ray(g.webs, { x: 40, y: 9, z: 40 }, down), null);
  assert.equal(g.grid.boxes[ray(g.grid, { x: 3, y: 1, z: 5 }, right).boxIndex].tag, 'bus'); g.move([]); assert.equal(g.grid.boxes[ray(g.grid, { x: 3, y: 1, z: 5 }, right).boxIndex].tag, 'house');
});
test('too much ground: it starts over and still answers', () => {
  const g = createGameGrid([], (x, z) => Math.sin(x) + z * 0.1, { room: 30000 }); for (let i = 0; i < 300; i++) { g.tend(i * 9, 0); assert.ok(raycast(g.grid, { x: i * 9, y: 60, z: 1 }, down, 90, null, {})); assert.ok(g.grid.boxes.length < g.grid.stamp.length); }
  const o = []; assert.ok(queryGrid(g.grid, 0, 0, 5, 5, o).length > 0);
});
