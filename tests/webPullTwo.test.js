// The web pull of v87 (pullFree) together with the two weapons with loose parts, and with pullFree off (v86).
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createFetch } from '../src/weapons/fetch.js';
import { HALF } from '../src/weapons/nunchucks.js';
import { setup, dt, len, sub } from './twoHands.mjs';

const V = CONFIG.featureValues, TWO = ['slingshot', 'nunchucks'];
/** Longer than the chain (m), for a held or a loose pair. */
const over = (p, q, S) => { const ux = 2 * (q.x * q.y - q.w * q.z), uy = 1 - 2 * (q.x * q.x + q.z * q.z), uz = 2 * (q.y * q.z + q.w * q.x); return Math.hypot(p.x + ux * HALF - S.c.x - S.u.x * HALF, p.y + uy * HALF - S.c.y - S.u.y * HALF, p.z + uz * HALF - S.c.z - S.u.z * HALF) - V.chuckSwing.chuckChain; };
function ready(name, d, free = V.pullFree, vel = null) {
  const s = setup(); s.give(1, name); s.frame(10); s.h[1].gripDown = false; s.frame(300); const n = s.combat.items[0], h = s.h[0], f = createFetch(s.combat, s.c, V.webFetch, (w) => s.log.push({ type: w }), free); h.gripPos.z = n.p.z + d; if (vel) Object.assign(s.vel, vel);
  let was = false, worst = -9; const go = (k, each = () => {}) => { for (let j = 0; j < k; j++) { each(j); Object.assign(h.aimOrigin, { x: s.origin.x + h.gripPos.x, y: s.origin.y + h.gripPos.y, z: s.origin.z + h.gripPos.z }); const v = sub(n.p, h.aimOrigin), l = len(v); if (!f.hands[0].pulled) h.aimDir = { x: v.x / l, y: v.y / l, z: v.z / l };
    h.triggerPressed = h.triggerDown && !was; was = h.triggerDown; f.input(0, h, !s.c.use[0]); f.hold(0, h, dt, h.aimOrigin, { x: 0, y: 0, z: 0, w: 1 }, s.vel); s.frame(1);
    const H = s.c.hands[0]; if (H.chuck) worst = Math.max(worst, over(H.p, H.q, H.chuck)); else if (n.chuck && !n.dead) worst = Math.max(worst, over(n.p, n.q, n.chuck)); } };
  go(2); h.triggerDown = true; go(15); const yank = () => { let k = 0; while (!f.hands[0].pulled && k++ < 30) go(1, () => { h.gripPos.z += 2.6 * dt; }); assert.ok(n.fetch, name); };
  return { s, n, h, f, go, yank, worst: () => worst, away: () => len(sub(n.p, h.aimOrigin)) };
}

test('pulled by the web, both come into the hand from near and far, whole, and work at once', () => {
  for (const name of TWO) for (const d of [2, 6, 15]) {
    const t = ready(name, d), { s, h } = t; t.yank(); t.go(110); assert.equal(s.c.hands[0].name, name, `${name} ${d}`); assert.ok(t.worst() < 0.003, `chain ${t.worst()}`); h.triggerDown = false; t.go(5);
    if (name === 'slingshot') { assert.equal(s.count('shoot'), 0); const b = s.c.pouchRest(0), g = s.h[1].gripPos; g.x = b.x; g.y = b.y; g.z = b.z; t.go(2); s.h[1].gripDown = true; t.go(2); assert.equal(s.c.slots[1].pull, 0); t.go(20, () => { g.z += 0.015; }); s.h[1].gripDown = false; t.go(2); assert.equal(s.count('shoot'), 1); }
    else { t.go(300); const S = s.c.hands[0].chuck; assert.ok(S.u.y > 0.97, `hangs ${S.u.y}`); assert.equal(s.count('hit'), 0); }
  }
});
test('the web on them does not move them until you pull', () => { for (const name of TWO) { const t = ready(name, 5), a = { ...t.n.p }, c = t.n.chuck && { ...t.n.chuck.c }; t.go(150); assert.ok(len(sub(t.n.p, a)) < 0.005); if (c) assert.ok(len(sub(t.n.chuck.c, c)) < 0.005); } });
test('Trigger let go on the way: they fly on past you, land behind you in one piece, lie flat and can be taken again', () => {
  for (const name of TWO) for (const d of [6, 14]) {
    const t = ready(name, d), { s, n, h, f } = t; t.yank(); t.go(4); assert.ok(t.away() > 0.6, `${t.away()}`); const v = { ...n.vel }; h.triggerDown = false; t.go(1); assert.equal(n.fetch, null); assert.equal(f.hands[0].item, null); assert.ok(len(sub(n.vel, v)) < 0.5);
    t.go(400); assert.equal(s.c.hands[0].name, null); assert.ok(n.p.z > h.gripPos.z + 0.5, `${name} ${d}: ${n.p.z} ${h.gripPos.z}`); assert.ok(n.rest); assert.ok(t.worst() < 0.003, `chain ${t.worst()}`);
    if (name === 'nunchucks') { assert.ok(Math.abs(n.chuck.u.y) < 0.1); assert.ok(n.chuck.c.y < 0.06 && n.chuck.calm > 0.3); }
    const g = s.h[1].gripPos; g.x = n.p.x; g.y = n.p.y + 0.03; g.z = n.p.z; t.go(2); s.h[1].gripDown = true; t.go(3); assert.equal(s.c.hands[1].name, name);
  }
});
test('while flying at 20 m/s the pull works and the chain holds', () => { for (const name of TWO) { const t = ready(name, 4, V.pullFree, { x: 4, y: 0, z: 19 }); t.yank(); t.go(140); assert.equal(t.s.c.hands[0].name, name); assert.ok(t.worst() < 0.003, `${t.worst()}`); assert.equal(t.s.count('hit'), 0); } });
test('v87: a weapon 30 cm from the hand is caught when the Trigger is let go', () => { const t = ready('slingshot', 6); t.yank(); t.n.fetch.to = { ...t.n.p, z: t.n.p.z + 0.3 }; t.h.triggerDown = false; t.f.input(0, t.h, true); assert.ok(t.n.fetch && t.n.fetch.here); });
test('pullFree off (v86): let go on the way and it still comes into the hand', () => { for (const name of TWO) { const t = ready(name, 6, null); t.yank(); t.go(3); t.h.triggerDown = false; t.go(80); assert.equal(t.s.c.hands[0].name, name); } });
