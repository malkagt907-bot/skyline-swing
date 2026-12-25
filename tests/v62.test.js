// v62 (user 2026-12-22, on v61: "too fast, it's getting the momentum too fast … the cut isn't good at all, make it more easily … the
// web will stretch more … get more easily the circle motion"). Before = v61's values.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { CONFIG as AT74 } from './pre75.mjs';   // v75 changed these on purpose (v63's whole swing, sharper pulls to the side / down): its own limits are in v75.test.js
import { CONFIG as V61 } from './pre62.mjs';
import { humanCuts, circleNeeds } from './v62cases.mjs';
import { flyLike } from './v56cases.mjs';
import { open } from './v57cases.mjs';
import { runFrame } from '../src/physics/step.js';
const J = JSON.stringify;
const build = (cfg) => { const { s } = open(cfg, { yaw: 12, pitch: 40, dist: 25, sp: 10, y: 60 }), o = []; for (let k = 1; k <= 90; k++) { runFrame(s, 1 / 72); if (k % 18 === 0) o.push(Math.hypot(s.rig.velocity.x, s.rig.velocity.y, s.rig.velocity.z)); } return o; };

test('v62: slower, and the speed builds up more gently', () => {
  const a = flyLike(AT74, 40, { hold: [0.8, 1.6], gap: [0.1, 0.6] }), b = flyLike(V61, 40, { hold: [0.8, 1.6], gap: [0.1, 0.6] }), p = build(AT74), q = build(V61);
  assert.ok(a.fwd < b.fwd - 2.5 && a.fwd > 16 && a.hits <= 4 && a.street <= 3, J({ a, b })); assert.ok(p.every((v, i) => v <= q[i] + 0.2) && p[3] < q[3] - 1, J({ p, q }));
});
test('v62: a full circle needs less speed', () => {
  const a = circleNeeds(CONFIG), b = circleNeeds(V61); assert.ok(a.every((v, i) => v <= b[i]) && a.reduce((x, y) => x + y) <= b.reduce((x, y) => x + y) - 4, J({ a, b }));   // (v64: circles are earned: 12/12/12/16 m/s; v62–v63: 12/6/6/12)
});
test('v62 cuts as a person does them: sooner, more speed kept, left = right', () => {
  const a = humanCuts(CONFIG), b = humanCuts(V61), m = J({ a, b }); assert.ok(a.kept >= b.kept + 8 && a.lag9 <= b.lag9 - 0.2 && a.pct >= b.pct && a.g9 < 7.2, m)   // (4.6 before v63: the user asked for sharper cuts);
});
