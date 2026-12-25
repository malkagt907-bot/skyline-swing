// v77: the aim mark shows exactly where the web will stick (landingSpot = what attachWeb does), also when it catches a building's edge.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { effectiveConfig } from '../src/physics/features.js';
import { createWeb, attachWeb, findWebTarget, landingSpot, createLanding } from '../src/physics/web.js';
import { createGrid, raycast } from '../src/physics/collision.js';
import { cityBoxes } from '../src/world/testCity.js';

const cfg = effectiveConfig(CONFIG), grid = createGrid(cityBoxes(), 8), ray = (o, d, m, h) => raycast(grid, o, d, m, null, h);
const d3 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
function shots(c, grounded = false) {
  let n = 0, edges = 0, worst = 0, dotOff = 0, badEdge = 0; const out = createLanding();
  for (let z = 0; z > -160; z -= 4) for (const y of [8, 14, 25]) for (const vz of [-14, -4, -0.5, 9]) for (let a = -160; a <= 160; a += 20) for (const up of [0.1, 0.5]) {
    const chest = { x: 0, y, z }, l = Math.hypot(1, up), dir = { x: Math.sin(a / 57.3) / l, y: up / l, z: -Math.cos(a / 57.3) / l }, vel = { x: 0, y: -1, z: vz }, look = { x: Math.sin(a / 114.6), y: 0, z: -Math.cos(a / 114.6) };
    const t = findWebTarget(ray, { x: 0.2, y: y + 0.1, z }, dir, CONFIG.webMaxRange, CONFIG.aimAssistAngle, {}); if (!t) continue;
    const s = landingSpot(t.point, t.normal, chest, c, vel, grounded, look, grid, out), shown = { ...s.point }, w = createWeb('left');
    attachWeb(w, t.point, chest, c, 0, 1, t.normal, vel, grounded, look, grid);
    n++; worst = Math.max(worst, d3(shown, w.visualAnchor)); dotOff = Math.max(dotOff, d3(t.point, w.visualAnchor)); assert.equal(s.corner, w.corner);
    if (s.corner) {   // the lit edge really is the end of that wall: wall just before it, none just after
      edges++; const m = { x: -s.normal.x, y: 0, z: -s.normal.z }, wall = (k) => ray({ x: s.edge.x + s.normal.x * 0.5 + s.fx * k, y: s.edge.y, z: s.edge.z + s.normal.z * 0.5 + s.fz * k }, m, 1.5, {});
      if (!wall(-0.2) || wall(0.2)) badEdge++;
    }
  }
  return { n, edges, worst, dotOff, badEdge };
}
test('v77: the mark is exactly where the web sticks; the old dot was up to 12 m off at an edge', () => {
  const r = shots(cfg); console.log(JSON.stringify(r));
  assert.ok(r.n > 3000 && r.edges > 100); assert.ok(r.worst < 1e-9); assert.ok(r.dotOff > 3); assert.equal(r.badEdge, 0);
});
test('v77: on the ground and in ?mode=v27 the web sticks where you point, and so does the mark', () => {
  for (const r of [shots(cfg, true), shots(effectiveConfig({ ...CONFIG, v27Mode: true }))]) { assert.equal(r.edges, 0); assert.ok(r.worst < 1e-9 && r.dotOff < 1e-9); }
});
