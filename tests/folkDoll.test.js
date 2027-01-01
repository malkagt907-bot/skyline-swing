// v89: monkeys like dolls: true hitboxes, limp bodies, holding, throwing, pulling, blades, getting up. Real skeletons (assets/npcs).
import test from 'node:test'; import assert from 'node:assert/strict'; import { performance } from 'node:perf_hooks';
import { rigs } from './folkRigs.mjs'; import { gap, real, low } from './dollProbe.mjs'; import { createDoll } from '../src/weapons/doll.js'; import { createCombat } from '../src/weapons/combat.js'; import { createGrab } from '../src/weapons/grab.js'; import { createFetch } from '../src/weapons/fetch.js'; import { createCarry } from '../src/weapons/carry.js'; import { createMeet } from '../src/weapons/meet.js'; import { createMind } from '../src/weapons/mind.js'; import { CONFIG } from '../src/config.js'; import { featureOn } from '../src/physics/features.js';
const F = CONFIG.featureValues, dt = 1 / 120, NAMES = Object.keys(rigs), len = (a) => Math.hypot(a.x, a.y, a.z), Q0 = { x: 0, y: 0, z: 0, w: 1 }, NO = { x: 0, y: 0, z: 0 };
function city({ boxes = [], names = ['dad_green'], blade = true } = {}) {
  const log = [], c = createCombat({ boxes, sizes: {}, on: (e) => log.push(e), random: () => 0.5, drop: CONFIG.weapons.drop, floor: 0, doll: F.folkDoll, blade: blade ? F.folkBlade : null, hands: F.folkGrab });
  const ns = names.map((name, i) => { const { rig, w } = rigs[name] || rigs.dad_green, size = 0.9 * w.fit; return c.addNpc({ name, x: i * 1.5, z: 0, h: w.height * size, yaw: 0, rig, size }); });
  const hand = () => ({ connected: true, side: 'left', gripPos: { x: 0, y: 1, z: 1 }, gripDown: false, triggerDown: false, triggerPressed: false, aimOrigin: { x: 0, y: 1, z: 1 }, aimDir: { x: 0, y: 0, z: -1 } }), h = [hand(), hand()], g = createGrab(c, F.folkGrab), carry = createCarry(c, CONFIG.weapons), f = createFetch(c, carry, F.webFetch, () => {}, F.pullFree, F.folkPull, g);
  const run = (sec, each = () => {}) => { for (let t = 0; t < sec; t += 1 / 60) { each(t); for (let i = 0; i < 2; i++) { const e = g.holds(i); g.input(i, h[i], !f.hands[i].item, NO); f.input(i, h[i], !g.holds(i)); h[i].triggerPressed = false; f.hold(i, h[i], 1 / 60, { ...h[i].gripPos }, Q0, NO); g.hold(i, h[i], 1 / 60, { ...h[i].gripPos }, Q0, !e); } c.step(dt); c.step(dt); } };
  return { c, ns, n: ns[0], h, g, f, carry, run, log };
}
const put = (h, p) => Object.assign(h.gripPos, p);
/** What the shader read of every point before the hips got their own bone. */
const raw = (name) => rigs[name].seen;
const inside = (n, o = 0.004) => low(n.body) > -o;

test('hitboxes sit on the skin in every recorded movement: middle distance about 1 cm, 95 % within 3.5 cm', () => {
  for (const name of NAMES) {
    const { rig, w, skin } = rigs[name], size = 0.9 * w.fit, b = createDoll(rig, size, F.folkDoll); const all = [];
    for (const c of Object.values(w.clips)) for (const k of [0, 0.35, 0.7]) { const row = c.start + k * (c.n - 1), S = skin(rig.bones({ row }).slice()); b.stand({ x: 0, y: 0, z: 0, yaw: 0 }, { row }); for (let i = 0; i < S.length; i += 3 * 11) all.push(Math.abs(b.spotAt(S[i] * size, S[i + 1] * size, S[i + 2] * size).d)); }
    all.sort((x, y) => x - y); const mid = all.reduce((s, x) => s + x, 0) / all.length, p95 = all[Math.floor(all.length * 0.95)]; console.log(name, 'skin to hitbox: middle', (mid * 1000).toFixed(1), 'mm, 95 %', (p95 * 1000).toFixed(1), 'mm, worst', (all.at(-1) * 1000).toFixed(0), 'mm'); assert.ok(mid < 0.013, `${name} ${mid}`); assert.ok(p95 < 0.035, `${name} ${p95}`);
  }
});
test('a shot between arm and body goes through, one at the head is a head hit', () => {
  const { c, n } = city(), b = c.bodies.place(n), P = b.P, y = 0.2; let gapAt = null; for (let x = 0.05; x < 0.4 && gapAt === null; x += 0.01) if (!c.bodies.hit(n, x, y, 2, 0, 0, -4, 0.005)) { let arm = false; for (let u = x; u < 0.5; u += 0.01) arm ||= c.bodies.hit(n, u, y, 2, 0, 0, -4, 0.005); if (arm) gapAt = x; }
  assert.ok(gapAt !== null, 'there is air between body and arm'); assert.ok(gapAt < 0.35);
  assert.ok(c.bodies.hit(n, P[6], P[7], 2, 0, 0, -4, 0.01)); assert.ok(n.body.H.head);
});
test('going limp does not jump: the drawn bones are the same before and after', () => {
  for (const name of NAMES) { const { rig, w } = rigs[name], size = 0.9 * w.fit, b = createDoll(rig, size, F.folkDoll), row = w.clips.walk.start + 3.4, M = rig.bones({ row }).slice(); b.stand({ x: 0, y: 0, z: 0, yaw: 0 }, { row }); b.goLimp(NO); b.see(); const out = new Float32Array(b.bones * 24); b.draw(out, 0, 0, 0); let e = 0; for (let i = 0; i < M.length; i++) e = Math.max(e, Math.abs(out[i] - M[i])); assert.ok(e < 0.012, `${name} ${e}`); }
});
test('hit hard: limp, joints never stretch, never under the floor, lies still, gets up at the same place without a jump', () => {
  for (const name of NAMES) {
    const { c, n } = city({ names: [name] }); c.hurt(n, { dmg: 30, push: { x: 4, y: 2, z: 1 }, at: { x: 0, y: 0.7, z: 0 } }); assert.equal(n.state, 'air'); const states = new Set(); let last = null, jump = 0, st = 0;
    for (let t = 0; t < 14 && !(n.state === 'stand'); t += dt) { c.step(dt); states.add(n.state); if (n.state === 'stand') c.bodies.place(n); st = Math.max(st, gap(n.body)); if (n.state === 'down') { for (const x of n.body.V) assert.ok(Math.abs(x) < 0.4); } assert.ok(inside(n), `${name} ${n.state} ${low(n.body)}`); const now = Array.from(n.body.P); if (last && (n.state === 'rise' || n.state === 'stand')) for (let i = 0; i < 27; i++) jump = Math.max(jump, Math.abs(now[i] - last[i])); last = now; }
    assert.deepEqual([...states], ['air', 'down', 'rise', 'stand']); assert.ok(st < 1e-6); assert.ok(jump < 0.03, `${name} ${jump}`); assert.ok(n.p.x > 0.4); assert.ok(Math.abs(n.p.y - n.h / 2) < 1e-6);
  }
});
test('a wall stops a thrown body, a roof carries it and it gets up there', () => {
  const wall = { min: { x: 2, y: 0, z: -5 }, max: { x: 3, y: 9, z: 5 } }, a = city({ boxes: [wall] }); c1(a); function c1({ c, n }) { c.bodies.flop(n, { x: 14, y: 3, z: 0 }, { x: 0, y: 0.6, z: 0 }); for (let t = 0; t < 5; t += dt) { c.step(dt); assert.ok(n.body.com.x < 2.02, String(n.body.com.x)); } }
  const roof = { min: { x: -4, y: 0, z: -4 }, max: { x: 4, y: 3, z: 4 } }, b = city({ boxes: [roof] }), n = b.n; b.c.bodies.limp(n); n.body.shift(0, 4, 0); for (let t = 0; t < 12 && n.state !== 'stand'; t += dt) b.c.step(dt); assert.equal(n.state, 'stand'); assert.ok(Math.abs(n.p.y - 3 - n.h / 2) < 0.02, String(n.p.y));
});
test('Grip holds it by the touched spot, with one hand, two hands and from hand to hand; a calm hand drops it', () => {
  const { n, h, g, run, c } = city(), b = c.bodies.place(n), H = { x: b.P[15], y: b.P[16], z: b.P[17] + 0.06 }; put(h[0], H); put(h[1], { x: 3, y: 1, z: 3 }); run(0.1); assert.ok(g.hands[0].near.on, 'GRAB sign'); h[0].gripDown = true; run(0.1); assert.ok(g.holds(0)); assert.equal(n.held, 1); assert.equal(g.hands[0].hold.part, 5);
  let worst = 0; run(3, (t) => { put(h[0], { x: H.x + Math.sin(t * 3) * 0.4, y: 1.3 + Math.sin(t * 2) * 0.2, z: H.z }); if (t > 0.5) { n.body.see(true); const s = n.body.world(5, g.hands[0].hold.l, {}); worst = Math.max(worst, Math.hypot(s.x - h[0].gripPos.x, s.y - h[0].gripPos.y, s.z - h[0].gripPos.z)); } }); assert.ok(worst < 0.03, String(worst)); assert.equal(n.state, 'air');
  put(h[1], { x: n.body.P[24], y: n.body.P[25], z: n.body.P[26] }); run(0.05); h[1].gripDown = true; run(0.3); assert.equal(n.held, 2); h[0].gripDown = false; run(0.2); assert.equal(n.held, 1); run(1); const x = h[1].gripPos.x; h[1].gripDown = false; run(0.05); assert.equal(n.held, 0); run(4); assert.ok(Math.abs(n.body.com.x - x) < 1.4);
});
test('thrown with the speed of the hand, nothing on top; a limp body is no reason to let go', () => {
  for (const v of [3, 6, 9]) { const { n, h, g, run, c } = city(), b = c.bodies.place(n); put(h[0], { x: b.P[3], y: b.P[4], z: b.P[5] + 0.2 }); put(h[1], { x: 9, y: 1, z: 9 }); run(0.05); h[0].gripDown = true; run(1, () => { h[0].gripPos.y = Math.min(1.5, h[0].gripPos.y + 0.02); }); assert.ok(g.holds(0)); run(0.15, () => { h[0].gripPos.x += v / 60; }); h[0].gripDown = false; g.input(0, h[0], true, NO); const s = Math.hypot(n.body.vel.x, n.body.vel.z); assert.ok(Math.abs(s - v) < v * 0.05, `${v} → ${s}`); }
});
test('never gets up, never goes away, never greets while it is held or on a web', () => {
  const { n, h, run, c } = city(), mind = createMind(() => c.npcs, F.folkHuman), b = c.bodies.place(n); put(h[0], { x: b.P[3], y: b.P[4], z: b.P[5] + 0.2 }); run(0.05); h[0].gripDown = true; run(0.1); n.hp = -5; run(20, () => assert.ok(!mind.calm(n))); assert.equal(n.state, 'air');
  h[0].gripDown = false; c.bodies.eye.on = true; Object.assign(c.bodies.eye, { x: 0, y: 1, z: 1 }); run(20); assert.equal(n.state, 'down'); c.bodies.eye.x = 50; run(1); assert.equal(n.state, 'gone'); run(2); assert.equal(n.state, 'stand'); assert.ok(!n.body.limp);
});
test('web pull: nothing until you pull, it comes to the hand and stays; let go on the way: it flies on; harder = quicker', () => {
  const go = (arm, letGo = 0) => { const w = city(), { n, h, f, run } = w; for (const k of h) { put(k, { x: 0.2, y: 1.1, z: 8 }); Object.assign(k.aimOrigin, k.gripPos); const d = { x: n.p.x - 0.2, y: n.p.y + 0.1 - 1.1, z: -8 }, l = len(d); Object.assign(k.aimDir, { x: d.x / l, y: d.y / l, z: d.z / l }); } h[1].connected = false; run(0.05); assert.ok(f.hands[0].aim?.body, 'marked'); h[0].triggerDown = h[0].triggerPressed = true; run(0.6); assert.equal(n.state, 'stand'); assert.ok(n.web); assert.ok(Math.abs(n.p.z) < 0.05, 'stays where it is'); let top = 0; run(0.1, () => { h[0].gripPos.z += arm / 60; }); run(letGo || 2, () => { top = Math.max(top, len(n.body.vel)); }); if (letGo) { h[0].triggerDown = false; run(0.02); } return { ...w, top }; };
  const a = go(3); assert.ok(a.g.holds(0), 'in the hand'); a.h[0].triggerDown = false; a.run(1); assert.ok(a.g.holds(0), 'stays without Grip'); a.h[0].gripDown = true; a.run(0.1); a.h[0].gripDown = false; a.run(0.1); assert.ok(!a.g.holds(0));
  const hard = go(6); assert.ok(hard.top > go(1.5).top + 1); const free = go(3, 0.35); assert.ok(!free.g.holds(0)); const z = free.n.body.com.z; free.run(1.5); assert.ok(free.n.body.com.z > z + 1.5, 'flies on'); assert.equal(free.n.held, 0);
});
test('two webs bring it into both hands', () => {
  const { n, h, g, run } = city(); h.forEach((k, i) => { put(k, { x: i ? 0.25 : -0.25, y: 1.1, z: 6 }); Object.assign(k.aimOrigin, k.gripPos); const d = { x: n.p.x - k.gripPos.x, y: n.p.y + 0.1 - 1.1, z: -6 }, l = len(d); Object.assign(k.aimDir, { x: d.x / l, y: d.y / l, z: d.z / l }); }); run(0.05); for (const k of h) k.triggerDown = k.triggerPressed = true; run(0.5); run(0.1, () => { for (const k of h) k.gripPos.z += 0.06; }); run(2); assert.ok(g.holds(0) && g.holds(1)); assert.equal(n.held, 2);
});
test('v116: the children are grabbed and pulled like everybody, but nothing wounds them', () => {
  for (const name of ['girl_bow', 'kid_cap']) {
    const { c, n, h, g, run, log } = city({ names: [name] }); assert.ok(n.child && n.limps); const b = c.bodies.place(n); put(h[0], { x: b.P[3], y: b.P[4], z: b.P[5] + 0.15 }); run(0.05); h[0].gripDown = true; run(0.2); assert.ok(g.holds(0), name + ' in the hand'); h[0].gripDown = false; run(0.1); assert.ok(!g.holds(0));
    for (let k = 0; k < 5; k++) { c.hurt(n, { dmg: 99, push: { x: 9, y: 2, z: 0 }, at: n.p, blood: 1, cut: true, stab: true }); run(0.4); } assert.equal(n.hp, 100); assert.ok(!(n.stains || []).length && !c.bodies.marks.length && !n.body.pins.length); assert.ok(log.every((e) => e.type !== 'hit')); run(12); assert.equal(n.state, 'stand', name + ' gets up again');
  }
});
test('a blade goes in and stays in, the body hangs on it, slides off slowly and gets a plaster, no blood', () => {
  const { c, n, log } = city(), H = c.createHand(); H.take('sword'); H.cool = 0; const q = { x: -Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 }, y = c.bodies.place(n).P[4]; let z = 1.2; const step = (v, up = 0) => { z += v / 60; H.update(1 / 60, { x: 0, y: y + up, z }, q, false); c.step(dt); c.step(dt); };
  for (let i = 0; i < 9; i++) step(-5); assert.equal(n.body.pins.length, 1, 'in'); const at = n.body.pins[0].s; for (let i = 0; i < 40; i++) step(0, i * 0.02); assert.equal(n.body.pins.length, 1, 'still in'); assert.ok(n.body.com.y > 0.7, 'lifted ' + n.body.com.y); assert.ok(Math.abs(n.body.pins[0].s - at) < 0.35); for (let i = 0; i < 60 && n.body.pins.length; i++) step(4, 0.8); assert.equal(n.body.pins.length, 0, 'out'); assert.ok(c.bodies.marks.length >= 1, 'plaster'); assert.ok(log.filter((e) => e.type === 'hit').every((e) => !e.blood)); for (let i = 0; i < 600; i++) c.step(dt); assert.ok(inside(n));
});
test('a thrown knife stays in the part it hit and moves with it', () => {
  const { c, n } = city(), H = c.createHand(); H.take('kunai'); H.update(1 / 60, { x: 0, y: 0.55, z: 2 }, Q0, false); const i = H.toss({ x: 0, y: 0.6, z: -16 }); H.take(null); for (let t = 0; t < 0.5; t += dt) c.step(dt); assert.ok(i.stuck && i.npc === n && i.part !== undefined); for (let t = 0; t < 1; t += dt) c.step(dt); assert.ok(Math.abs(n.body.spotAt(i.p.x, i.p.y, i.p.z).d) < 0.2);
});
test('a hand that lets go gives no second push; walking into a held one does nothing', () => {
  const { c, n, h, run, g } = city(), meet = createMeet(c, F.folkTalk), b = c.bodies.place(n); put(h[0], { x: b.P[3], y: b.P[4], z: b.P[5] + 0.2 }); put(h[1], { x: 9, y: 1, z: 9 }); run(0.05); h[0].gripDown = true; run(1); run(0.12, () => { h[0].gripPos.x += 0.1; meet.update(1 / 60, { x: 9, y: 1, z: 9 }, NO, [null, null]); }); h[0].gripDown = false; g.input(0, h[0], true, NO); const v = n.body.vel.x; for (let k = 0; k < 10; k++) { h[0].gripPos.x += 0.12; meet.update(1 / 60, { x: 9, y: 1, z: 9 }, NO, [{ ...h[0].gripPos }, null]); c.step(dt); c.step(dt); } assert.ok(n.body.vel.x <= v + 0.1, `${v} → ${n.body.vel.x}`);
});
test('time: a limp body costs little', () => {
  const { c, ns } = city({ names: NAMES }); for (const n of ns) c.bodies.flop(n, { x: 3, y: 6, z: 1 }, { ...n.p }); for (let i = 0; i < 60; i++) c.step(dt); const t = performance.now(); for (let i = 0; i < 120; i++) { if (i % 40 === 0) for (const n of ns) n.body.push(0, 3, 0); c.step(dt); } const ms = (performance.now() - t) / 120 / ns.length; console.log('one limp body, one step of 1/120 s:', ms.toFixed(3), 'ms here'); assert.ok(ms < 0.6);
});
test('every new thing has its own switch, all off in v27, and no movement number is touched', async () => {
  for (const k of ['folkHitbox', 'folkDoll', 'folkGrab', 'folkPull', 'folkBlade']) assert.equal(featureOn(CONFIG, k), true, k);
  const mine = ['folkDoll', 'folkGrab', 'folkPull', 'folkBlade', 'folkStab', 'folkBlood', 'folkHeavy', 'folkStay', 'folkReach', 'folkSoak', 'folkLift', 'bladeSmooth', 'throwDeep', 'webAround', 'folkAlive', 'folkSwing'], other = new Set([...Object.keys(CONFIG), ...Object.entries(F).filter(([k]) => !mine.includes(k)).flatMap(([, v]) => Object.keys(v))]); for (const m of mine) for (const k of Object.keys(F[m])) assert.ok(!other.has(k), `${m}.${k}`);
});
test('the hip bone changes nothing while it stands: the shader draws every point where the old model had it (no spikes)', () => {
  for (const name of NAMES) { const { rig, w, wei, bone } = rigs[name], S = rigs[name].skin(rig.bones({ row: w.clips.idle.start })); for (let v = 0; v < wei.length; v += 4) { let used = 0; for (let i = 0; i < 4 && wei[v + i] >= 2; i++) used += wei[v + i]; assert.ok(used >= 250 || used >= raw(name)[v / 4] - 2, `${name} point ${v / 4}: the shader sees ${used}/255`); } assert.ok(bone.includes(rig.B)); for (const x of S) assert.ok(Number.isFinite(x)); }
});
test('you are set somewhere else with a body on the blade: it comes along and is not flung', () => {
  const { c, n } = city(), H = c.createHand(); H.take('sword'); H.cool = 0; const q = { x: -Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 }, y = c.bodies.place(n).P[4]; let z = 1.2;
  for (let i = 0; i < 14; i++) { if (i < 9) z -= 5 / 60; H.update(1 / 60, { x: 0, y, z }, q, false); c.step(dt); c.step(dt); } assert.equal(n.body.pins.length, 1);
  for (let i = 0; i < 20; i++) { H.update(1 / 60, { x: 6, y, z: z + 3 }, q, false); c.step(dt); c.step(dt); assert.ok(len(n.body.vel) < 4, String(len(n.body.vel))); } assert.ok(Math.abs(n.p.x - 6) < 1);
});
test('the hand turns by 80 degrees in one frame (lost tracking) with a body on the blade: it is not shot away', () => {
  const { c, n } = city(), H = c.createHand(); H.take('katana'); H.cool = 0; const q = (a) => ({ x: Math.sin(a / 2), y: 0, z: 0, w: Math.cos(a / 2) }), y = c.bodies.place(n).P[4]; let z = 1.2;
  for (let i = 0; i < 14; i++) { if (i < 9) z -= 5 / 60; H.update(1 / 60, { x: 0, y, z }, q(-Math.PI / 2), false); c.step(dt); c.step(dt); } assert.equal(n.body.pins.length, 1);
  for (let i = 0; i < 120; i++) { H.update(1 / 60, { x: 0, y: 1.2, z }, q(-Math.PI * 0.95), false); c.step(dt); c.step(dt); } assert.ok(Math.hypot(n.p.x, n.p.z) < 4, String(Math.hypot(n.p.x, n.p.z)));
});
