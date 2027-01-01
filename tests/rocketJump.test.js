// v116 (the user's wish): the bazooka at the floor bounces you up.
import test from 'node:test'; import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js'; import { featureOn } from '../src/physics/features.js'; import { startBlast } from '../src/physics/blast.js';
import { createGrid } from '../src/physics/collision.js'; import { createRig, createHand } from '../src/rig.js'; import { createWeb } from '../src/physics/web.js'; import { createSimState, runFrame, resetMotion } from '../src/physics/step.js';
const V = CONFIG.featureValues.rocketJump;
/** at = the explosion beside your feet, v = your speed then. Hands rest on the floor as in real play. */
function jump(at, v = [0, 0, 0], y = 0) {
  const rig = createRig({ x: 0, y, z: 0 }), hands = ['left', 'right'].map((s) => createHand(s, 3)), s = createSimState(rig, hands, [createWeb('left'), createWeb('right')], { grid: createGrid([]), groundY: 0 }, CONFIG); s.headLocal.y = CONFIG.playerEyeHeight; let top = y, most = 0, was = null;
  for (let f = 0; f < 72 * 4; f++) { hands.forEach((h, i) => { h.connected = true; Object.assign(h.gripPos, { x: i ? 0.25 : -0.25, y: 0.03, z: -0.3 }); });
    if (f === 20) { Object.assign(rig.velocity, { x: v[0], y: v[1], z: v[2] }); const b = startBlast({ x: rig.position.x + at[0], y: rig.position.y + at[1], z: rig.position.z + at[2] }, { x: rig.position.x, y: rig.position.y + s.headLocal.y - CONFIG.chestOffset, z: rig.position.z }, rig.velocity, V); if (b) { s.blast = b; s.zipGhostT = V.blastFree; } }
    runFrame(s, 1 / 72); if (f >= 20) { top = Math.max(top, rig.position.y); if (was && f < 32) most = Math.max(most, Math.hypot(rig.velocity.x - was.x, rig.velocity.y - was.y, rig.velocity.z - was.z)); } was = { ...rig.velocity }; }
  return { top, most, x: rig.position.x, y: rig.position.y };
}
test('switch: on, off in the old game', () => { assert.ok(featureOn(CONFIG, 'rocketJump')); assert.ok(!featureOn({ ...CONFIG, v27Mode: true }, 'rocketJump')); });
test('at the floor right beside you: high up, though your hands rest on the floor, and you come down again', () => { const r = jump([0, 0, -1]); assert.ok(r.top > 6 && r.top < 14, 'top ' + r.top); assert.ok(r.y < 0.1); });
test('the push is spread over some pictures, not one hit', () => assert.ok(jump([0, 0, -1]).most < V.blastSpeed * 0.45));
test('farther away = weaker, far away = nothing', () => { const a = jump([0, 0, -1]).top, b = jump([0, 0, -3.5]).top, c = jump([0, 0, -7]).top; assert.ok(a > b && b > 0.5 && c < 0.2, [a, b, c].join()); });
test('it throws you away from the explosion, a fall is caught, running speed is kept, never faster than the limit', () => { assert.ok(jump([-1.5, 0, 0]).x > 1); assert.ok(jump([0, 0, -1], [0, -15, 0], 6).top > 10); for (const v of [[18, 0, 0], [0, 18, 0]]) { const b = startBlast({ x: 0, y: 0, z: -1 }, { x: 0, y: 0.4, z: 0 }, { x: v[0], y: v[1], z: 0 }, V); assert.ok(Math.hypot(v[0] + b.x, v[1] + b.y, b.z) <= V.blastMost + 1e-6); } });
test('back at the start nothing of it is left', () => { const rig = createRig({ x: 0, y: 0, z: 0 }), s = createSimState(rig, [createHand('left', 3), createHand('right', 3)], [createWeb('left'), createWeb('right')], { grid: createGrid([]), groundY: 0 }, CONFIG); s.blast = { x: 0, y: 9, z: 0, t: 0 }; resetMotion(s); assert.equal(s.blast, null); });
