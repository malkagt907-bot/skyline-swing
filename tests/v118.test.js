// v118 (user: "my body is bouncing in the mall"): the drawn floor lies a few cm over its box. Your body found that floor only after it had sunk into the box: popped up, sank, popped up, in every place of the mall.
import test from 'node:test'; import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js'; import { solidAs } from '../src/city/touch.js'; import { createSkin, bodyOverlap } from '../src/physics/skin.js';
import { createGrid } from '../src/physics/collision.js'; import { createRig, createHand } from '../src/rig.js'; import { createWeb } from '../src/physics/web.js'; import { createSimState, runFrame } from '../src/physics/step.js';
/** A floor box up to y = 0 with its drawn surface `up` metres above it. */
function hall(up) { const S = 20, floor = { pos: new Float32Array([-S, up, -S, -S, up, S, S, up, S, S, up, -S]), idx: new Uint32Array([0, 1, 2, 0, 2, 3]) }; return { grid: createGrid([{ min: { x: -S, y: -0.6, z: -S }, max: { x: S, y: 0, z: S }, tag: 'lobby' }]), groundY: -0.17, skin: createSkin({ lists: [{ b: floor }] }), behind: () => null, solidAs: solidAs(1, new Set()) }; }
test('standing with the hands in the air: the body lies still on the drawn floor, however much higher it is than its box', () => {
  for (const up of [0, 0.01, 0.024, 0.04, 0.053]) {
    const w = hall(up), rig = createRig({ x: 0, y: up + 0.3, z: 0 }), hands = ['left', 'right'].map((s) => createHand(s, 3)), s = createSimState(rig, hands, [createWeb('left'), createWeb('right')], w, CONFIG); s.headLocal.y = CONFIG.playerEyeHeight; let lo = 9, hi = -9;
    for (let f = 0; f < 72 * 3; f++) { hands.forEach((h, i) => { h.connected = true; Object.assign(h.gripPos, { x: i ? 0.25 : -0.25, y: 0.5, z: -0.2 }); }); runFrame(s, 1 / 72); if (f > 72) { lo = Math.min(lo, rig.position.y); hi = Math.max(hi, rig.position.y); } }
    assert.ok(hi - lo < 0.004, `floor ${up} m over its box: ${((hi - lo) * 100).toFixed(1)} cm up and down`); assert.ok(Math.abs(hi - up) < 0.01, `stands at ${hi}`);
  }
});
test('the depth in a surface grows evenly, no step where its box begins', () => { const w = hall(0.053), n = { x: 0, y: 0, z: 0 }; let was = 0; for (let y = 0.08; y > -0.05; y -= 0.002) { const d = bodyOverlap(w, { x: 0, y: y + 0.25, z: 0 }, 0.25, n); assert.ok(d - was < 0.0045, `step of ${d - was} at ${y}`); was = d; } });
