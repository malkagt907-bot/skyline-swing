// v49 bug hunt (user 2026-12-20: "it's really good, still some tiny bugs, search for them"). Found with tests/playFuzz.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { v3, set, len } from '../src/physics/vec.js';
import { createRig, createHand } from '../src/rig.js';
import { createGrid, makeBox } from '../src/physics/collision.js';
import { createWeb, attachWeb, slackWeb } from '../src/physics/web.js';
import { createSimState, physicsStep, resetMotion, runFrame } from '../src/physics/step.js';
import { hunt } from './playFuzz.mjs';
const OFF = { ...CONFIG, features: { ...CONFIG.features, swingClose: false, swingHold: false } };
const wall = () => createGrid([makeBox(8, 0, -60, 20, 60, 40)], 8);
function fly(cfg, vel, x = 0) {
  const rig = createRig({ x, y: 25, z: 0 }), s = createSimState(rig, [createHand('left', 3), createHand('right', 3)], [createWeb('left'), createWeb('right')], { grid: wall(), groundY: 0 }, cfg);
  s.headLocal.y = cfg.playerEyeHeight; set(rig.velocity, vel.x, vel.y, vel.z); rig.grounded = false;
  s.hands.forEach((h, i) => { set(h.gripPos, i ? 0.3 : -0.3, 0.3, -0.3); h.connected = true; }); runFrame(s, 1 / 60); return s;
}
const chest = (s) => v3(s.rig.position.x, s.rig.position.y + s.headLocal.y - s.cfg.chestOffset, s.rig.position.z);
const web = (s, p, look = v3(0, 0, -1)) => { attachWeb(s.webs[1], p, chest(s), s.cfg, 0, s.headLocal.y - s.cfg.chestOffset, v3(-1, 0, 0), s.rig.velocity, false, look, s.world.grid); return s.webs[1]; };

test('v49: a pull against the way you fly never flips your speed round in one step (was 86 g)', () => {
  const s = fly(CONFIG, v3(0, 17, -3)), v = s.rig.velocity, al = -v.y;       // rising 17 m/s, pull straight down
  s.handPull = { x: 0, y: -1, z: 0, dv: 0, t: 0, T: 0.2, carry: true, front: true, aim: { x: v.x, y: v.y + al, z: v.z, k: CONFIG.featureValues.pullAim.pullAimTurn, t: 0, T: CONFIG.featureValues.pullAim.pullAimTime } };
  for (let i = 0; i < 24; i++) { const o = { ...v }; physicsStep(s, 1 / 120); assert.ok(Math.hypot(v.x - o.x, v.y - o.y, v.z - o.z) < 1, `jump ${Math.hypot(v.x - o.x, v.y - o.y, v.z - o.z).toFixed(1)} m/s in one step`); }
});
test('v49: Grip reels you to the real web spot, at speed and on a web that already went loose', () => {
  for (const loose of [false, true]) {
    const s = fly(CONFIG, v3(0, 0, -12)), w = web(s, v3(8, 45, -12)); if (loose) slackWeb(w, s.rig.velocity, s.cfg, s.rig);
    s.hands[1].grip = 1; s.hands[1].gripDown = true; for (let i = 0; i < 150; i++) runFrame(s, 1 / 60);
    const d = Math.hypot(s.rig.position.x - 8, s.rig.position.y - 45, s.rig.position.z + 12); assert.ok(d < 5, `loose ${loose}: ${d.toFixed(1)} m away`);
  }
});
test('v49 swingClose: a web on a wall beside you, 3 m away, swings you on a real rope (was ~3 m); slow = unchanged', () => {
  const rope = (cfg, sp) => { const s = fly(cfg, v3(0, 0, -sp), 6); return web(s, v3(8, 27, -3)).length; };
  assert.ok(rope(OFF, 14) < 4 && rope(CONFIG, 14) > 9.5, `${rope(OFF, 14)} → ${rope(CONFIG, 14)}`);
  assert.equal(rope(CONFIG, 3), rope(OFF, 3));
});
test('v49: respawn forgets every push in progress', () => {
  const s = fly(CONFIG, v3(0, 5, -12)); s.handPull = { x: 1, y: 0, z: 0, dv: 10, t: 0, T: 0.2, front: true }; s.rig.boostLeft = s.rig.liftLeft = 3; s.zipPending = 1;
  resetMotion(s); set(s.rig.velocity, 0, 0, 0); physicsStep(s, 1 / 120);
  assert.ok(len(s.rig.velocity) < 0.2 && !s.handPull && s.zipPending === -1);
});
test('v49 random play (both hands, every direction): far fewer dead ropes and body stops, nobody inside a building', () => {
  const now = hunt(CONFIG, 100).tot, before = hunt(OFF, 100).tot, rate = (t, k) => t[k] / t.webs;
  assert.equal(now.inside + now.nan, 0);
  assert.ok(rate(now, 'deadEarly') < rate(before, 'deadEarly') * 0.75, JSON.stringify({ now, before }));
  assert.ok(rate(now, 'jumpPos') < rate(before, 'jumpPos') * 0.5, JSON.stringify({ now, before }));
});
