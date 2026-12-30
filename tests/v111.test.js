// v111: slides and trampolines in VR, bodies meet what is drawn, no holes in the ground (far streets, closed shops), hands let go softly.
import test from 'node:test'; import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js'; import { featureOn } from '../src/physics/features.js';
import { makeRide, RIDE } from '../src/city/lobby/ride.js'; import { solidAs } from '../src/city/touch.js';
import { createGrid } from '../src/physics/collision.js'; import { createSkin, bodyOverlap } from '../src/physics/skin.js';
import { CityWorld } from '../src/city/world.js'; import * as L from '../src/city/layout.js'; import { build } from '../src/city/roads.js';

const v = (x, y, z) => ({ x, y, z }), box = (a, b, c, d, e, f, tag) => ({ min: v(a, b, c), max: v(d, e, f), tag });
test('the switches are on, and all off in the old game', () => { for (const n of ['trueBody', 'handCalm', 'lobbyPlay']) { assert.equal(featureOn(CONFIG, n), true, n); assert.equal(featureOn({ ...CONFIG, v27Mode: true }, n), false, n); } });
test('a slide has no friction, only on the slide; a trampoline gives most of the fall back, and not while you hold on', () => {
  const ride = makeRide({ slides: [[[0, 3, 0], [6, 0, 0]]], pads: [[20, 0.5, 0, 1.5]] }, -200), rig = (x, y, vy) => ({ position: v(x, y, 0), velocity: v(0, vy, 0) }), head = v(0, 1, 0);
  const a = rig(3, -198.5, 0); ride.before(a, head); assert.equal(a.slick, true); const b = rig(3, -200, 0); ride.before(b, head); assert.equal(b.slick, false);
  const c = rig(20, -199.45, -6); ride.before(c, head); c.velocity.y = 0; assert.ok(ride.after(c, head)); assert.ok(Math.abs(c.velocity.y - (6 * RIDE.back + RIDE.plus)) < 1e-9);
  const d = rig(20, -199.45, -6); ride.before(d, head); d.velocity.y = 0; assert.equal(ride.after(d, head, true), null); assert.equal(d.velocity.y, 0);
});
test('a box that is bigger than the drawn thing does not stop the body in the air', () => {
  const list = [box(0, 0, 0, 3, 3, 3, 'lobby_shape')], wall = { pos: Float32Array.from([1, 0, 0, 1, 3, 0, 1, 3, 3, 1, 0, 3]), idx: Uint32Array.from([0, 2, 1, 0, 3, 2]) };
  const grid = createGrid(list), world = { grid, groundY: -10, skin: createSkin({ lists: [{ b: wall }] }) }, n = v(0, 0, 0); assert.ok(bodyOverlap(world, v(-0.1, 1.5, 1.5), 0.25, n) > 0);
  world.solidAs = solidAs(1, new Set()); assert.equal(bodyOverlap(world, v(-0.1, 1.5, 1.5), 0.25, n), 0); assert.ok(bodyOverlap(world, v(0.9, 1.5, 1.5), 0.25, n) > 0.1); assert.ok(n.x < -0.9);
});
test('from far away there is ground under every block: no sky beside the streets', () => {
  const w = new CityWorld(); build(w); w.join(); w.finish(); const tri = []; for (const c of w.cells.values()) if (c.layer === 'base') { const { pos: P, idx: I } = c.b; for (let t = 0; t < I.length; t += 3) tri.push([0, 1, 2].map((k) => [P[I[t + k] * 3], P[I[t + k] * 3 + 2]])); }
  const side = (a, b, x, z) => (b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0]), under = (x, z) => tri.some(([a, b, c]) => { const p = side(a, b, x, z), q = side(b, c, x, z), r = side(c, a, x, z); return (p >= -1e-6 && q >= -1e-6 && r >= -1e-6) || (p <= 1e-6 && q <= 1e-6 && r <= 1e-6); });
  for (const b of L.BLOCKS.filter((_, i) => i % 5 === 0)) for (const [x, z] of [[b.x0 + 0.15, b.z], [b.x1 - 0.15, b.z], [b.x, b.z0 + 0.15], [b.x0 + 0.3, b.z0 + 0.3], [b.x1 - 0.3, b.z1 - 0.3], [b.x0 - 0.2, b.z]]) assert.ok(under(x, z), `hole at ${x} ${z}`);
});
