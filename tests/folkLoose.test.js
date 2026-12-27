// v93: a monkey pulled in with the web is held by your fingers, never glued to the hand; and the drawn hand knows that it holds a monkey.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { room } from './v90cases.mjs'; import { CONFIG } from '../src/config.js'; import { featureOn } from '../src/physics/features.js';
import { createGrab } from '../src/weapons/grab.js'; import { createFetch } from '../src/weapons/fetch.js'; import { createCarry } from '../src/weapons/carry.js'; import { heldKind } from '../src/weapons/bodyGrip.js';
const F = CONFIG.featureValues, Q = { x: 0, y: 0, z: 0, w: 1 }, O = { x: 0, y: 0, z: 0 };
/** Points at the monkey, Trigger, hauls back for 0.25 s. quick = the Trigger is let go right after the haul; grip = squeezed at this picture. */
function haul(loose, { quick = false, grip = -1 } = {}) {
  const { c, n, run } = room(), g = createGrab(c, F.folkGrab, () => {}, null, loose), carry = createCarry(c, CONFIG.weapons), f = createFetch(c, carry, F.webFetch, () => {}, F.pullFree, F.folkPull, g), h = { connected: true, gripPos: { x: n.p.x, y: 0.8, z: n.p.z + 3 }, gripDown: false, triggerDown: false, triggerPressed: false, aimOrigin: {}, aimDir: { x: 0, y: -0.1, z: -0.995 } }; let was = false, k = 0;
  const go = (s, move = 0) => run(s, (dt) => { h.gripPos.z += move * dt; const at = { ...h.gripPos }; h.aimOrigin = at; const l = Math.hypot(n.p.x - at.x, n.p.y - at.y, n.p.z - at.z); if (!f.hands[1].item) h.aimDir = { x: (n.p.x - at.x) / l, y: (n.p.y - at.y) / l, z: (n.p.z - at.z) / l }; h.triggerPressed = h.triggerDown && !was; was = h.triggerDown; if (k++ === grip) h.gripDown = true;
    g.input(1, h, !f.hands[1].item, O); f.input(1, h, !g.holds(1)); f.hold(1, h, dt, at, Q, O); g.hold(1, h, dt, at, Q, false); });
  go(0.3); h.triggerDown = true; go(0.4); assert.ok(f.hands[1].item, 'web on'); go(0.25, 1.8); if (quick) h.triggerDown = false; return { g, h, go, n, f };
}
test('pulled in and held with the Trigger; let go of it and the monkey falls', () => {
  const a = haul(true); a.go(1); assert.ok(a.g.holds(1), 'the pull itself still works'); a.h.triggerDown = false; a.go(0.05); assert.ok(!a.g.holds(1)); assert.equal(a.n.held, 0); a.go(1); assert.ok(!a.g.holds(1), 'and it does not come back');
  const old = haul(false); old.go(1); old.h.triggerDown = false; old.go(1); assert.ok(old.g.holds(1), 'v92: glued');
});
test('Grip keeps it, also when the Trigger goes; letting go of Grip drops it', () => {
  const a = haul(true); a.go(1); a.h.gripDown = true; a.go(0.1); a.h.triggerDown = false; a.go(0.5); assert.ok(a.g.holds(1)); a.h.gripDown = false; a.go(0.05); assert.ok(!a.g.holds(1));
  const b = haul(true, { grip: 60 }); b.go(1); b.h.triggerDown = false; b.go(0.5); assert.ok(b.g.holds(1), 'caught with Grip'); b.h.gripDown = false; b.go(0.05); assert.ok(!b.g.holds(1));
});
test('Trigger let go in the haul and no Grip: no hand gets it', () => { const a = haul(true, { quick: true }); a.go(1.2); assert.ok(!a.g.holds(1)); });
test('the drawn hand knows a held monkey although the hand counts as taken', () => {
  assert.equal(heldKind(true, undefined, true), 'body'); assert.equal(heldKind(false, 'gun', true), 'gun'); assert.equal(heldKind(false, undefined, true), 'melee'); assert.equal(heldKind(false, undefined, false), null);
  assert.match(fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'), /holdKind\[i\] = heldKind\(/);
});
test('own switch, off in v27', () => { assert.equal(featureOn(CONFIG, 'folkLoose'), true); assert.equal(featureOn({ ...CONFIG, v27Mode: true }, 'folkLoose'), false); });
