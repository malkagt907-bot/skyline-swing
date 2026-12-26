// Real nunchucks: one stick in the hand, the other swings on the chain (src/weapons/nunchucks.js, switch chuckSwing).
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { WEAPONS } from '../src/weapons/specs.js';
import { HALF } from '../src/weapons/nunchucks.js';
import { createFetch } from '../src/weapons/fetch.js';
import { setup, len, sub, dt } from './twoHands.mjs';

const K = CONFIG.featureValues.chuckSwing, NAME = 'nunchucks';
const ready = (i = 1, o) => { const s = setup(o); s.give(i, NAME); return s; };
/** How far the chain is over its length, and how wrong the free stick's length is: both must stay 0. */
const strain = (s, i = 1) => { const S = s.c.hands[i].chuck, p = s.c.hands[i].p, u = s.up(i), T = { x: S.c.x + S.u.x * HALF, y: S.c.y + S.u.y * HALF, z: S.c.z + S.u.z * HALF }, A = { x: p.x + u.x * HALF, y: p.y + u.y * HALF, z: p.z + u.z * HALF }; assert.ok([S.c.x, S.c.y, S.c.z, S.q.x, S.q.w].every(Number.isFinite)); return Math.max(len(sub(T, A)) - K.chuckChain, Math.abs(len(S.u) - 1)); };
const whirl = (s, n, hz = 2.5, r = 0.09, i = 1, each = () => {}) => { const P = s.h[i].gripPos, o = { ...P }; s.frame(n, (k) => { const a = k * dt * hz * 6.2832, b = Math.min(1, k / 20) * r; P.z = o.z + Math.cos(a) * b; P.y = o.y + Math.sin(a) * b; each(k); }); Object.assign(P, o); };
const speed = (s, i = 1) => s.c.hands[i].speed;

test('held still, the free stick hangs down from the chain and comes to rest', () => {
  for (const i of [0, 1]) { const s = ready(i); s.frame(400); const S = s.c.hands[i].chuck; assert.ok(S.u.y > 0.95, `${S.u.y}`); assert.ok(S.c.y < s.c.hands[i].p.y + 0.06); const a = { ...S.c }; let most = 0; s.frame(100, () => { most = Math.max(most, len(sub(S.c, a))); }); assert.ok(most < 0.002, `jitter ${most}`); assert.ok(speed(s, i) < 0.1); }
});
test('small circles of the hand whirl it all the way round, and it keeps its momentum when the hand stops', () => {
  const s = ready(); let hi = -9, lo = 9, top = 0; whirl(s, 200, 2.5, 0.09, 1, (k) => { if (k < 100) return; const S = s.c.hands[1].chuck, y = S.c.y - s.c.hands[1].p.y; hi = Math.max(hi, y); lo = Math.min(lo, y); top = Math.max(top, speed(s)); });
  assert.ok(hi > 0.3 && lo < 0, `${hi} ${lo}`); assert.ok(top > 5, `${top}`); s.frame(8); assert.ok(speed(s) > 2.5, `after: ${speed(s)}`);
});
test('stable: shaking, quick turns, flying at 20 m/s with hard bends, a teleport: the chain never stretches, nothing explodes', () => {
  const s = ready(), P = s.h[1].gripPos, o = { ...P }; let worst = 0, top = 0; const look = () => { worst = Math.max(worst, strain(s)); top = Math.max(top, speed(s)); };
  s.frame(300, (k) => { look(); P.x = o.x + 0.15 * Math.sin(k * 0.9); P.y = o.y + 0.12 * Math.sin(k * 1.3 + 1); P.z = o.z + 0.1 * Math.sin(k * 0.7); });
  s.frame(300, (k) => { look(); const a = Math.sin(k * 0.35) * 1.4; s.q[1] = { x: Math.sin(a), y: 0, z: 0, w: Math.cos(a) }; });
  Object.assign(P, o); s.q[1] = { x: 0, y: 0, z: 0, w: 1 }; s.frame(300, (k) => { look(); s.vel.x = 20 * Math.cos(k * 0.05); s.vel.z = 20 * Math.sin(k * 0.05); s.vel.y = 8 * Math.sin(k * 0.2); });
  s.vel.x = s.vel.y = s.vel.z = 0; s.frame(200); assert.ok(speed(s) < 0.5);
  s.vel.x = 200 / dt; s.frame(1); s.vel.x = 0; s.frame(1); look(); s.frame(1); assert.ok(speed(s) < 3, `teleport ${speed(s)}`); s.frame(200, look);
  assert.ok(worst < 0.002, `strain ${worst}`); assert.ok(top < 40, `${top}`);
});
test('the free stick hits, harder when it is faster; hanging, brushing and flying past do nothing', () => {
  const at = (hz, r) => { const s = ready(); s.combat.addNpc({ x: 0.3, z: -0.75, yaw: 0, h: 1.4 }); whirl(s, 160, hz, r); return s.log.filter((e) => e.type === 'hit'); }, slow = at(1.6, 0.06), fast = at(3, 0.12), most = (l) => Math.max(0, ...l.map((e) => e.dmg)); assert.ok(fast.length > 0); assert.ok(most(fast) > most(slow) + 3, `${most(slow)} ${most(fast)}`);
  let s = ready(); s.combat.addNpc({ x: 0.3, z: -0.45, yaw: 0, h: 1.4 }); s.frame(200, (k) => { s.h[1].gripPos.x = 0.3 + 0.08 * Math.sin(k * 0.05); }); assert.equal(s.count('hit'), 0, 'hanging');
  s = ready(); s.combat.addNpc({ x: 6, z: -0.4, yaw: 0, h: 1.4 }); s.frame(100); s.vel.x = 20; s.frame(60); assert.equal(s.count('hit'), 0, 'flying past');
});
test('a hit throws the stick back', () => { const s = ready(); s.combat.addNpc({ x: 0.3, z: -0.8, yaw: 0, h: 1.4 }); let hits = 0; whirl(s, 200, 2.6, 0.1); hits = s.count('hit'); assert.ok(hits > 0 && hits < 25, `${hits}`); });
test('children are never hurt', () => { const s = ready(), n = s.combat.addNpc({ name: 'kid_blue', x: 0.3, z: -0.75, h: 1 }); if (!n.child) n.child = true; whirl(s, 200, 3, 0.12); assert.equal(n.hp, 100); });
test('dropped, both sticks fall and lie flat, and then cost nothing', () => {
  const s = ready(); whirl(s, 60); s.frame(100); s.h[1].gripDown = false; s.frame(500); const i = s.combat.items[0], S = i.chuck; assert.equal(i.rest, true); assert.ok(Math.abs(S.u.y) < 0.15, `${S.u.y}`); assert.ok(S.c.y < 0.05 && S.c.y > 0.01, `${S.c.y}`); const a = { ...S.c }; s.frame(100); assert.deepEqual({ ...S.c }, a); assert.ok(S.calm > K.chuckCalm);
});
test('it can be taken from the floor by either stick', () => {
  for (const second of [false, true]) { const s = ready(); s.frame(60); s.h[1].gripDown = false; s.frame(500); const i = s.combat.items[0], p = second ? i.chuck.c : i.p, o = second ? i.p : i.chuck.c, u = second ? i.chuck.u : null, far = len(sub(p, o)); Object.assign(s.h[0].gripPos, { x: p.x, y: p.y + 0.05, z: p.z }); if (u) { s.h[0].gripPos.x -= u.x * 0.1; s.h[0].gripPos.z -= u.z * 0.1; } s.frame(2); s.h[0].gripDown = true; s.frame(1); assert.equal(s.c.hands[0].name, NAME); const S = s.c.hands[0].chuck; assert.ok(len(sub(S.c, o)) < 0.45, `the other one is the free one ${len(sub(S.c, o))} ${far}`); s.frame(300); assert.ok(strain(s, 0) < 0.002); }
});
test('the second hand takes the free stick; either hand can let go and the rest goes on', () => {
  const s = ready(); s.frame(200); const S = s.c.hands[1].chuck, P = s.h[0].gripPos; Object.assign(P, { x: S.c.x, y: S.c.y, z: S.c.z }); s.frame(2); s.h[0].gripDown = true; s.frame(3); assert.equal(s.c.slots[0].help, s.c.slots[1]); assert.equal(s.c.use[0], true);
  s.frame(20, () => { P.x -= 0.01; P.y += 0.01; }); assert.ok(len(sub(S.c, s.at[0])) < 0.16, `${len(sub(S.c, s.at[0]))}`); assert.ok(strain(s) < 0.002);
  s.h[1].gripDown = false; s.frame(2); assert.equal(s.c.hands[0].name, NAME); assert.equal(s.c.hands[1].name, null); s.frame(300); assert.ok(strain(s, 0) < 0.002); assert.ok(s.c.hands[0].chuck.u.y > 0.95);
});
test('hands pulled far apart: the second one slips off instead of stretching the chain', () => { const s = ready(); s.frame(200); const S = s.c.hands[1].chuck, P = s.h[0].gripPos; Object.assign(P, S.c); s.frame(1); s.h[0].gripDown = true; s.frame(3); s.frame(60, () => { P.x -= 0.02; assert.ok(strain(s) < 0.002); }); assert.equal(s.c.slots[0].help, null); });
test('the web brings it back into the hand', () => {
  const s = ready(); s.frame(60); s.h[1].gripDown = false; s.frame(300); const f = createFetch(s.combat, s.c, CONFIG.featureValues.webFetch), h = s.h[0], n = s.combat.items[0]; h.gripPos.z = 3; h.aimOrigin = { x: h.gripPos.x, y: h.gripPos.y, z: 3 }; const l = len(sub(n.p, h.aimOrigin)); h.aimDir = { x: (n.p.x - h.aimOrigin.x) / l, y: (n.p.y - h.aimOrigin.y) / l, z: (n.p.z - h.aimOrigin.z) / l };
  h.triggerPressed = h.triggerDown = true; const go = (k, each = () => {}) => { for (let j = 0; j < k; j++) { each(); f.input(0, h, !s.c.use[0]); h.triggerPressed = false; f.hold(0, h, dt, s.at[0], { x: 0, y: 0, z: 0, w: 1 }, s.vel); s.frame(1); } }; s.frame(1); go(10); go(20, () => { h.gripPos.z += 0.04; }); go(60); assert.equal(s.c.hands[0].name, NAME); s.frame(300); assert.ok(strain(s, 0) < 0.002);
});
test('the whirl is heard, faster = louder and more often', () => { const n = (hz) => { const s = ready(); whirl(s, 250, hz, 0.1); return s.log.filter((e) => e.type === 'whoosh'); }, a = n(2.5), b = n(3.5); assert.ok(a.length > 3 && b.length > a.length, `${a.length} ${b.length}`); const s = ready(); s.frame(200); assert.equal(s.count('whoosh'), 0); });
test('on the floor it does not fall through, and with the switch off it is the stiff weapon of v86', () => {
  const s = ready(); s.h[1].gripPos.y = 0.1; let low = 9; s.frame(200, () => { const S = s.c.hands[1].chuck; low = Math.min(low, S.c.y - Math.abs(S.u.y) * HALF); }); assert.ok(low > -0.02, `${low}`);
  const w = ready(1, { on: false }); w.frame(5); assert.equal(w.c.hands[1].chuck, null); assert.ok(Math.abs(w.c.hands[1].tip.y - w.c.hands[1].p.y - WEAPONS.nunchucks.to) < 1e-6); w.h[1].gripDown = false; w.frame(2); assert.equal(w.combat.items[0].chuck, undefined);
});
