// v94, as in the user's videos of 27 December: one web on a monkey = you fly to it; both webs = it is thrown to you and flies past, it never sticks to a hand; a held one stays upright.
import test from 'node:test'; import assert from 'node:assert/strict';
import { room } from './v90cases.mjs'; import { CONFIG } from '../src/config.js'; import { featureOn } from '../src/physics/features.js';
import { play } from './twoWebs.mjs';
import { startGo, goStep, tossSpeed } from '../src/physics/goTo.js'; import { copyOf } from '../src/weapons/copy.js';
const F = CONFIG.featureValues, T = F.folkTwoWebs;

test('one web: you are told to fly there, the monkey stays on its feet', () => { const a = play({ hands: [1] }); a.go(0.5); assert.deepEqual(a.said.filter((x) => x !== 'stick'), ['go']); assert.equal(a.n.state, 'stand'); assert.equal(a.held, 0); });
test('both webs let go: it flies past you, in no hand, and lands behind', () => { const a = play({ let: true }); assert.ok(a.said.includes('pull') && !a.said.includes('go')); a.go(1.6); assert.equal(a.held, 0); assert.ok(a.n.p.z > a.you() + 0.6, 'behind: ' + (a.n.p.z - a.you())); assert.ok(!a.f.hands[0].item && !a.f.hands[1].item); });
test('both webs held: it ends in front of you, still on the webs, in no hand', () => { const a = play(); a.go(1.6); assert.equal(a.held, 0); const d = a.you() - a.n.p.z; assert.ok(d > 0.3 && d < 2, 'in front: ' + d); assert.ok(a.f.hands[0].item && a.f.hands[1].item); });
test('whole fists squeezed while hauling: still not stuck to the hand', () => { const a = play({ fist: true }); a.go(1.6); assert.equal(a.held, 0); });
test('a Grip pressed as it comes by catches it, the web comes off', () => {
  const a = play({ let: true }); let k = 0; a.go(1.6, 0, () => { const p = a.h[1].gripPos, s = a.c.bodies.place(a.n).spotAt(p.x, p.y, p.z); if (!k && s.d < 0.28) { k = 1; a.h[1].gripDown = true; } }); if (!k) { a.h[1].gripPos = { ...a.n.p }; a.go(0.05); a.h[1].gripDown = true; a.go(0.1); }
  assert.ok(a.g.holds(1)); a.h[1].gripDown = false; a.go(0.05); assert.ok(!a.g.holds(1));
});
test('it flies upright, and from 25 m too', () => { for (const far of [5, 25]) { const a = play({ far }); let low = 1; a.go(0.6, 0, () => { const b = a.n.body, u = b.world(1, { x: 0, y: 1, z: 0 }, {}); low = Math.min(low, u.y - b.P[4]); }); assert.ok(low > 0.85, far + ' m: ' + low); a.go(1.4); assert.ok(Math.abs(a.you() - a.n.p.z) < 2.2, far + ' m: ends ' + (a.you() - a.n.p.z)); } });
test('a held one that stood stays upright; when it is hurt too much it sinks down', () => {
  const { c, n, run } = room(); c.bodies.how.two = T; const s = c.bodies.place(n).spotAt(n.p.x + 0.2, n.p.y + 0.12, n.p.z), h = c.bodies.seize(n, s), up = () => n.body.world(1, { x: 0, y: 1, z: 0 }, {}).y - n.body.P[4]; run(1.5, () => {}); assert.ok(up() > 0.85, 'upright ' + up()); n.hp = -1; run(2.5, () => {}); assert.equal(n.body.fall.B.on, 0); c.bodies.release(h); run(1.5, () => {}); assert.ok(n.p.y < 0.4);
});
test('the flight: low, quick, stops in front, never past it', () => {
  for (const d of [3, 12, 30, 44]) for (const y of [0, 6, -4]) {
    const goal = { x: 0, y: 0.45 + y, z: 0 }, r = { position: { x: 0, y: 0, z: d }, velocity: { x: 0, y: 0, z: 0 } }, g = startGo(goal, { x: 0, y: 0.7, z: d }, T); let t = 0, top = 0, on = true; while (on && t < 4) { const p = r.position; on = goStep(g, r, { x: p.x, y: p.y + 0.7, z: p.z }, T, 1 / 120); for (const k of 'xyz') p[k] += r.velocity[k] / 120; top = Math.max(top, Math.hypot(r.velocity.x, r.velocity.z)); t += 1 / 120; }
    assert.ok(Math.abs(r.position.z - T.goStop) < 0.1, `${d} m: stops at ${r.position.z}`); assert.ok(t < 2.2, d + ' m takes ' + t); assert.ok(top <= T.goFast + 0.01); assert.equal(r.velocity.z, 0); assert.ok(Math.abs(r.position.y + 0.7 - goal.y - T.goHigh) < 0.6, 'height ' + r.position.y);
  }
  assert.equal(startGo({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1.1 }, T), null);
});
test('a wall in the way ends it', () => { const g = startGo({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 20 }, T), r = { velocity: { x: 0, y: 0, z: 0 } }; let k = 0; while (goStep(g, r, { x: 0, y: 0, z: 20 }, T, 1 / 120) && k++ < 400) r.velocity.z = 0; assert.ok(k < 60); });
test('the throw meets its aim', () => { const G = 13.5, v = tossSpeed({ x: 0, y: 0.5, z: 0 }, { x: 0, y: 1.2, z: 15 }, 1, G, T); assert.ok(Math.abs(0.5 + v.y * v.T - G * v.T ** 2 / 2 - 1.2) < 0.01); assert.ok(v.z * v.T > 15 && v.z * v.T < 16.5); });
test('own switches, off in v27; the blood of v90 without folkSoak', () => { for (const k of ['folkTwoWebs', 'folkSoak']) { assert.equal(featureOn(CONFIG, k), true); assert.equal(featureOn({ ...CONFIG, v27Mode: true }, k), false); } assert.equal(copyOf(F, { blood: true }).blade.stainStart, F.folkBlood.stainStart); assert.equal(copyOf(F, { blood: true, soak: true }).blade.stainStart, F.folkSoak.stainStart); });
