// v84: the web pulls a loose weapon into the hand (src/weapons/fetch.js), and a held weapon hits loose ones away.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CONFIG } from '../src/config.js';
import { WEAPONS } from '../src/weapons/specs.js';
import { createCombat } from '../src/weapons/combat.js';
import { createCarry } from '../src/weapons/carry.js';
import { createFetch } from '../src/weapons/fetch.js';

const sizes = Object.fromEntries(JSON.parse(fs.readFileSync(new URL('../assets/weapons/weapons.json', import.meta.url))).map((i) => [i.name, i]));
const Q = { x: 0, y: 0, z: 0, w: 1 }, dt = 1 / 72, box = (a, b, c, d, e, f) => ({ min: { x: a, y: b, z: c }, max: { x: d, y: e, z: f } });
const free = CONFIG.featureValues.pullFree;
let FREE = null;   // null = v86 (switch pullFree off)
function setup({ boxes = [], vel = { x: 0, y: 0, z: 0 } } = {}) {
  const log = [], origin = { x: 0, y: 0, z: 0 }, combat = createCombat({ boxes, sizes, drop: CONFIG.weapons.drop, on: (e) => log.push(e.type) }), carry = createCarry(combat, CONFIG.weapons), f = createFetch(combat, carry, CONFIG.featureValues.webFetch, (w) => log.push(w), FREE);
  const hand = (x) => ({ connected: true, gripDown: false, triggerDown: false, triggerPressed: false, contact: false, gripPos: { x, y: 0.5, z: -0.4 }, aimOrigin: { x: 0, y: 0, z: 0 }, aimDir: { x: 0, y: 0, z: -1 } }), h = [hand(-0.25), hand(0.25)], was = [false, false];
  const at = (i) => ({ x: origin.x + h[i].gripPos.x, y: origin.y + h[i].gripPos.y, z: origin.z + h[i].gripPos.z });
  const frame = (n = 1, each) => { for (let k = 0; k < n; k++) { if (each) each(k); origin.x += vel.x * dt; origin.y += vel.y * dt; origin.z += vel.z * dt; for (let i = 0; i < 2; i++) { h[i].triggerPressed = h[i].triggerDown && !was[i]; was[i] = h[i].triggerDown; Object.assign(h[i].aimOrigin, at(i)); carry.input(i, h[i], { busy: false, taken: false, origin, vel }); f.input(i, h[i], !carry.use[i]); }
    for (let i = 0; i < 2; i++) { f.hold(i, h[i], dt, at(i), Q, vel); carry.hold(i, h[i], dt, at(i), Q, h[i].triggerDown, { x: vel.x * dt, y: vel.y * dt, z: vel.z * dt }); } combat.step(dt / 2); combat.step(dt / 2); } };
  const lay = (name, p, v = { x: 0, y: 0, z: 0 }, wait = 150) => { const H = combat.createHand(); H.take(name); H.update(dt, p, Q, false); const i = H.toss(v); if (!v.x && !v.y && !v.z) { i.how = 'bounce'; i.dart = false; } for (let k = 0; k < wait; k++) combat.step(1 / 120); return i; };
  const point = (i, n) => { const a = at(i), l = Math.hypot(n.p.x - a.x, n.p.y - a.y, n.p.z - a.z); h[i].aimDir = { x: (n.p.x - a.x) / l, y: (n.p.y - a.y) / l, z: (n.p.z - a.z) / l }; };
  const yank = (i, v = 2, n = 14) => { for (let k = 0; k < n; k++) { h[i].gripPos.z += v * dt; frame(); } };
  return { log, combat, carry, f, h, at, frame, lay, point, yank, origin, count: (t) => log.filter((x) => x === t).length };
}

for (const mode of [null, free]) {
const both = (name, run) => test(`${name} (${mode ? 'v87' : 'v86'})`, () => { FREE = mode; run(); });
both('every weapon comes from the ground into the hand, from 2 and from 15 m, in under 1.2 s, with either hand', () => {
  for (const name of Object.keys(WEAPONS)) for (const [i, d] of [[0, 2], [1, 15]]) {
    const s = setup(), n = s.lay(name, { x: 0.3, y: 0.3, z: -d }); s.point(i, n); s.frame(); assert.equal(s.f.hands[i].aim, n, name); assert.equal(s.f.busy[i], true);
    s.h[i].triggerDown = true; s.frame(15); assert.ok(s.f.hands[i].web.active); assert.equal(s.carry.hands[i].name, null); s.yank(i); let k = 0; while (!s.carry.hands[i].name && k++ < 90) s.frame();
    assert.equal(s.carry.hands[i].name, name, `${name} ${d} m`); assert.equal(s.combat.items.length, 0); assert.equal(s.f.hands[i].web.active, false);
  }
});
both('it stays in the hand without Grip, does not shoot from the pull, and Grip once then lets go', () => {
  const s = setup(), n = s.lay('ak47', { x: 0, y: 0.3, z: -4 }); s.point(1, n); s.h[1].triggerDown = true; s.frame(15); s.yank(1); s.frame(90); assert.equal(s.carry.hands[1].name, 'ak47'); assert.equal(s.count('shoot'), 0);
  s.h[1].triggerDown = false; s.frame(30); assert.equal(s.carry.hands[1].name, 'ak47'); s.h[1].triggerDown = true; s.frame(10); assert.ok(s.count('shoot') > 0); s.h[1].triggerDown = false;
  s.h[1].gripDown = true; s.frame(5); s.h[1].gripDown = false; s.frame(); assert.equal(s.carry.hands[1].name, null); assert.equal(s.combat.items.length, 1);
});
both('without a pull nothing comes: standing still, a small move, or letting go of the Trigger', () => {
  const s = setup(), n = s.lay('bat' in WEAPONS ? 'bat' : 'baseball_bat', { x: 0, y: 0.3, z: -4 }); s.point(1, n); s.h[1].triggerDown = true; s.frame(60); s.yank(1, 0.4, 20); assert.equal(s.count('pull'), 0);
  s.h[1].triggerDown = false; s.frame(2); assert.equal(s.f.hands[1].item, null); assert.ok(!n.dead); s.frame(100); assert.equal(s.carry.hands[1].name, null);
});
both('a blade stuck in the ground needs a harder pull', () => {
  const s = setup(), n = s.lay('katana', { x: 0, y: 1.5, z: -4 }, { x: 0, y: -14, z: -2 }, 60); assert.ok(n.stuck); s.point(1, n); s.h[1].triggerDown = true; s.frame(15); s.yank(1, 1.8); assert.equal(s.count('pull'), 0); assert.ok(s.count('tug') > 0); assert.ok(n.stuck);
  s.yank(1, 3.4, 10); s.frame(80); assert.equal(s.carry.hands[1].name, 'katana');
});
both('a live grenade can be thrown, pulled back in flight and thrown again: its time goes on', () => {
  const s = setup(), H = s.combat.createHand(); H.take('grenade'); H.update(dt, s.at(1), Q, false); H.update(dt, s.at(1), Q, true); const n = H.toss({ x: 0, y: 3, z: -9 }), whole = WEAPONS.grenade.fuse; s.frame(24); assert.ok(n.fuse > 0 && n.fuse < whole);
  s.point(1, n); s.h[1].triggerDown = true; s.frame(8); s.yank(1, 3, 8); let k = 0; while (!s.carry.hands[1].name && k++ < 60) s.frame(); assert.equal(s.carry.hands[1].name, 'grenade'); assert.ok(s.carry.hands[1].armed > 0 && s.carry.hands[1].armed < whole - 0.4);
});
both('while you fly at 20 m/s it still reaches the hand', () => {
  const s = setup({ vel: { x: 8, y: 0, z: -18 } }), n = s.lay('glock', { x: 4, y: 0.4, z: -18 }); s.point(0, n); s.h[0].triggerDown = true; s.frame(6, () => s.point(0, n)); s.yank(0, 3, 10); s.frame(80); assert.equal(s.carry.hands[0].name, 'glock');
});
both('never through a wall, and a hand that is not free gets nothing', () => {
  const s = setup({ boxes: [box(-5, 0, -3.2, 5, 4, -3)] }), n = s.lay('glock', { x: 0, y: 0.3, z: -5 }); s.point(1, n); s.frame(); assert.equal(s.f.busy[1], false);
  const t = setup(), m = t.lay('glock', { x: 0, y: 0.3, z: -5 }); t.point(1, m); t.f.input(1, { ...t.h[1], triggerPressed: true }, false); assert.equal(t.f.hands[1].item, null);
  const u = setup(), w = u.lay('glock', { x: 0, y: 0.3, z: -5 }); u.h[1].aimDir = { x: 0, y: 0.5, z: -0.86 }; u.frame(); assert.equal(u.f.busy[1], false, 'pointing up at a building: an ordinary web'); assert.ok(w);
});
both('both hands at the same weapon: one gets it, the other web comes off', () => {
  const s = setup(), n = s.lay('sword', { x: 0, y: 0.3, z: -5 }); for (const i of [0, 1]) { s.point(i, n); s.h[i].triggerDown = true; } s.frame(15); s.yank(0); s.frame(60); assert.equal(s.carry.hands[0].name, 'sword'); assert.equal(s.carry.hands[1].name, null); assert.equal(s.f.hands[1].item, null);
});
both('a bat hits a loose weapon away, also a thrown one', () => {
  const s = setup(), n = s.lay('knife' in WEAPONS ? 'knife' : 'katana', { x: 0.25, y: 1.2, z: -0.5 }, undefined, 0), H = s.combat.createHand(); n.t = 1; H.take('baseball_bat'); const y = n.p.y - 0.4; n.vel = { x: 0, y: 0, z: 0 };
  for (let k = 0; k < 24; k++) H.update(dt, { x: 0.25, y, z: 0.4 - k * 9 * dt }, Q, false); assert.ok(n.vel.z < -6, `${n.vel.z}`);
});
both('dropped weapons stay a minute, never more than 14', () => {
  const s = setup(); for (let k = 0; k < 20; k++) s.lay('glock', { x: k * 0.4, y: 0.3, z: -3 }, undefined, 20); s.combat.step(1 / 120); assert.ok(s.combat.items.length <= 14); for (let k = 0; k < 120 * 40; k++) s.combat.step(1 / 120); assert.ok(s.combat.items.length > 10);
});
}

const v87 = (name, run) => test(name, () => { FREE = free; run(); });
v87('v87: the web on a weapon does not move it, however long you hold it', () => {
  for (const name of ['ak47', 'grenade', 'sword', 'glock']) { const s = setup(), n = s.lay(name, { x: 0, y: 0.3, z: -5 }, undefined, 400), a = { ...n.p }, q = { ...n.q }; s.point(1, n); s.h[1].triggerDown = true; s.frame(200); assert.equal(s.f.hands[1].item, n); assert.ok(s.f.hands[1].web.active);
    assert.ok(Math.hypot(n.p.x - a.x, n.p.y - a.y, n.p.z - a.z) < 0.005, name); assert.ok(Math.abs(n.q.x * q.x + n.q.y * q.y + n.q.z * q.z + n.q.w * q.w) > 0.9999, name); }
});
v87('v87: a thrown weapon with a web on it goes on flying as it was thrown', () => {
  const run = (web) => { const s = setup(), n = s.lay('ak47', { x: 0, y: 1.5, z: -2 }, { x: 0, y: 4, z: -8 }, 20); n.w = { x: 0, y: 0, z: 0 }; s.point(1, n); if (web) s.h[1].triggerDown = true; s.frame(30); if (web) assert.equal(s.f.hands[1].item, n); return n.p; };
  const a = run(false), b = run(true); assert.ok(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < 0.05);
});
v87('v87: let go on the way and it flies past you and lands behind you, never in the hand', () => {
  for (const name of ['ak47', 'grenade', 'sword', 'glock']) for (const d of [5, 10, 20]) for (const wait of [3, 12]) {
    const s = setup(), n = s.lay(name, { x: 0, y: 0.3, z: -d }); s.point(1, n); s.h[1].triggerDown = true; s.frame(15); let k = 0; while (!s.f.hands[1].pulled && k++ < 30) s.yank(1, 2.4, 1); assert.ok(n.fetch, name); s.frame(wait); if (s.carry.hands[1].name) continue;
    const l = Math.hypot(n.p.x - s.at(1).x, n.p.y - s.at(1).y, n.p.z - s.at(1).z); if (l < 0.5) continue;
    const v = { ...n.vel }; s.h[1].triggerDown = false; s.frame(); assert.equal(n.fetch, null); assert.equal(s.f.hands[1].item, null); assert.equal(s.count('free'), 1); assert.ok(Math.hypot(n.vel.x - v.x, n.vel.y - v.y, n.vel.z - v.z) < 0.5, 'no jump in its speed');
    let near = 9; s.frame(150, () => { near = Math.min(near, Math.hypot(n.p.x - s.at(1).x, n.p.y - s.at(1).y, n.p.z - s.at(1).z)); }); assert.equal(s.carry.hands[1].name, null); assert.ok(n.dead || n.p.z > 1, `${name} ${d} m ${wait}: ${n.p.z.toFixed(1)}`); assert.ok(near < 1.2, `${name} ${d} ${wait} near ${near.toFixed(2)}`);
  }
});
v87('v87: hold on and move the hand aside: it bends to the hand; a harder yank is quicker', () => {
  const s = setup(), n = s.lay('ak47', { x: 0, y: 0.3, z: -10 }); s.point(1, n); s.h[1].triggerDown = true; s.frame(15); s.yank(1, 2.4, 8); s.frame(20, () => { s.h[1].gripPos.x += 0.03; }); let k = 0; while (!s.carry.hands[1].name && k++ < 90) s.frame(); assert.equal(s.carry.hands[1].name, 'ak47');
  const t = [1.6, 4.5].map((v) => { const u = setup(), m = u.lay('ak47', { x: 0, y: 0.3, z: -10 }); u.point(1, m); u.h[1].triggerDown = true; u.frame(15); u.yank(1, v, 5); return m.fetch.top; }); assert.ok(t[1] > t[0] * 1.1, t.join(' '));
});
