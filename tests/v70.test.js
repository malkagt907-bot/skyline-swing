// v70 (user: "I pulled the web and just fell to the floor", "it's reacting to every single small pull", "I need more space to take my hand back", "hard but not that hard").
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { CONFIG as AT71 } from './pre72.mjs';   // v72 changed these on purpose (faster, sooner, firmer): its own limits are in v72.test.js
import { CONFIG as V69 } from './pre70.mjs';
import { oneHaul, fallHunt, DIRS } from './v70cases.mjs';
import { lag } from './v68cases.mjs';
import { start, chestOf } from './v50cases.mjs';
import { attachWeb } from '../src/physics/web.js';
import { runFrame } from '../src/physics/step.js';
import { createGrid } from '../src/physics/collision.js';
const J = JSON.stringify, F = 1 / 72;

test('a pull never throws you down unless the hand is hauled clearly up (v69: 68 of 504 random pulls did)', () => {
  const a = fallHunt(CONFIG, 400), b = fallHunt(V69, 400); assert.ok(a.pulls > 250 && a.down === 0, J(a)); assert.ok(b.down > 20, J(b.down));
  assert.equal(fallHunt(CONFIG, 200, { ground: true }).down, 0);
});
test('pulling back with the hand rising a little is the same as straight back; hauling clearly up still takes you down', () => {
  for (const pitch of [35, 0, -35]) { const s = oneHaul(CONFIG, { pitch, dir: DIRS.back }); for (const k of ['back, bit up', 'back + up']) { const r = oneHaul(CONFIG, { pitch, dir: DIRS[k] }); assert.ok(Math.abs(r.h - s.h) < 1.5, k + J({ r, s })); } }
  assert.ok(oneHaul(CONFIG, { pitch: 0, dir: DIRS.up }).vy < -15);
});
test('small moves do nothing and keep the web, a real arm movement pulls, and a longer one gives more', () => {
  for (const [len, dur] of [[0.1, 0.15], [0.13, 0.15], [0.16, 0.2], [0.2, 0.28], [0.2, 0.35], [0.25, 0.5]]) { const r = oneHaul(CONFIG, { len, dur, dir: DIRS['back, bit down'] }); assert.ok(!r.ev && !r.off, J({ len, dur, r })); }
  const h = [0.2, 0.3, 0.4, 0.5].map((len) => { const r = oneHaul(CONFIG, { len, dur: 0.2, dir: DIRS['back, bit down'] }); assert.equal(r.ev, 1); return r.dh; }); assert.ok(h[0] < h[1] && h[1] < h[2] && h[2] < h[3], J(h));
});
test('a normal pull is as quick as in v69 and softer', () => {
  for (const o of [{}, { hands: [1] }, { len: 0.6, dur: 0.2 }]) { const a = lag(AT71, o), b = lag(V69, o); assert.ok(a.start <= b.start + 1 && a.t50 <= b.t50 + 15 && a.g < b.g - 0.4 && a.dv > b.dv * 0.75, J({ o, a, b })); }
});
test('flying fast and pulling at a web on the street keeps you off the street', () => {
  for (const y of [6, 12, 20]) for (const d of [12, 25, 40]) {
    const s = start(CONFIG, { map: 'city', x: 0, y, z: 0, sp: 16, vy: -3, look: 0 }); s.world = { grid: createGrid([], 8), groundY: 0 }; const q = chestOf(s); let low = 99;
    for (const i of [0, 1]) attachWeb(s.webs[i], { x: 0, y: 0, z: -d }, q, s.cfg, 0, 0.3, { x: 0, y: 1, z: 0 }, s.rig.velocity, false, s.headFwd, s.world.grid);
    for (let k = 0; k < 90; k++) { const t = k * F - 0.25; if (t >= 0 && t < 0.28) for (const h of s.hands) h.gripPos.z += 0.45 * Math.PI / 2 * Math.sin(Math.PI * t / 0.28) / 0.28 * F; runFrame(s, F); low = Math.min(low, s.rig.position.y); }
    assert.ok(low > 3, J({ y, d, low }));
  }
});
