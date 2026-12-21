// v55 (user's own video 2026-12-21, BattleGlide next to our v54): webs dragged them into the walls.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { CONFIG as V54 } from './pre55.mjs';
import { flightStats } from './v55cases.mjs';
import { drifts } from './v54cases.mjs';
import { start, shootWeb } from './v50cases.mjs';
import { runFrame } from '../src/physics/step.js';

test('flying like the video (the head turns to the web): (almost) no walls, faster, fewer falls', () => {
  const a = flightStats(CONFIG), b = flightStats(V54), m = JSON.stringify({ a, b });
  assert.ok(b.hits > 100 && a.hits <= 15 && a.nearPct <= 3 && a.slowPct <= 5, m);
  assert.ok(a.fwd >= b.fwd + 2 && a.street <= b.street - 10, m);
});
test('also with the head turned all the way to the web', () => {
  const a = flightStats(CONFIG, 120, { turn: 1 }), b = flightStats(V54, 120, { turn: 1 }); assert.ok(a.hits <= b.hits * 0.35 && a.fwd >= b.fwd + 1.5, JSON.stringify({ a, b }));
});
test('looking AT the building you web mid-street = straight swing; left and right the same', () => {
  const end = [1, -1].map((side) => { const s = start(CONFIG, { map: 'arena', x: 0, y: 22, z: -10, sp: 14 }), i = side > 0 ? 1 : 0; shootWeb(s, i, side * 35, 30); s.headFwd.x = side * Math.sin(0.55); s.headFwd.z = -Math.cos(0.55);
    for (let k = 0; k < 110; k++) runFrame(s, 1 / 72); return s.rig.position.x * side; });
  assert.ok(Math.abs(end[0] - end[1]) < 0.05 && Math.abs(end[0]) < 3, JSON.stringify(end));
});
test('wallFlow: flying at a wall at 45° on a web you run along it, speed kept', () => {
  for (const side of [1, -1]) { const run = (cfg) => { const s = start(cfg, { map: 'arena', x: 0, y: 24, z: -12, sp: 12 }); s.rig.velocity.x = side * 12; assert.ok(shootWeb(s, side > 0 ? 1 : 0, side * 40, 35)); let touch = 0; for (let k = 0; k < 80; k++) { runFrame(s, 1 / 72); if (s.wallTouch) touch++; } return { touch, sp: Math.hypot(s.rig.velocity.x, s.rig.velocity.z) }; };
    const a = run(CONFIG), b = run({ ...CONFIG, features: { ...CONFIG.features, wallFlow: false } }), m = JSON.stringify({ a, b }); assert.ok(b.touch > 3 && a.touch === 0 && a.sp > b.sp + 2, m); }
});
test('drifting with a real head turn still works, left = right, fewer end on a wall', () => {
  const a = drifts(CONFIG), b = drifts(V54), m = JSON.stringify({ a, b }); assert.ok(a.ok >= 225 && Math.abs(a.left - a.right) <= 4 && a.wall < b.wall, m);
});
