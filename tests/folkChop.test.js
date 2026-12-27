// v91: a chop with the cleaver or the axe goes in with its edge, stays in, and comes out when the hand pulls back. Real hand swings (createHand().update), real skeletons.
import test from 'node:test'; import assert from 'node:assert/strict';
import { rigs } from './folkRigs.mjs'; import { gap, low } from './dollProbe.mjs'; import { createCombat, qAxis, qMul, qRot } from '../src/weapons/combat.js'; import { WEAPONS } from '../src/weapons/specs.js'; import { CONFIG } from '../src/config.js'; import { copyOf } from '../src/weapons/copy.js'; import { createContact } from '../src/weapons/contact.js'; import { featureOn } from '../src/physics/features.js';
const F = CONFIG.featureValues, K = F.folkChop, DT = 1 / 72, NAMES = Object.keys(rigs), len = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
/** An arm that swings from above: the hand goes round the shoulder, edge first, v m/s at the edge. a = the angle, 0 = level. */
export function chop(name, weapon, v, { on = true, child = false, yaw = 0, aside = 0, solid = true, deep = 0.9, aim = 0.36 } = {}) {
  const log = [], { rig, w } = rigs[name], o = copyOf(F, { stab: true, heavy: true, stay: true, blood: true }), c = createCombat({ boxes: [], sizes: {}, on: (e) => log.push(e), random: () => 0.5, drop: CONFIG.weapons.drop, floor: 0, doll: o.doll, blade: o.blade, hands: F.folkGrab }), size = 0.9 * w.fit, n = c.addNpc({ name, x: 0, z: 0, h: w.height * size, speed: 0, yaw, rig, size });
  Object.assign(c.bodies.how, { collapse: F.folkCollapse, curl: F.folkCurl, rise: F.folkRise, flee: F.folkFlee, chop: on ? K : null }); if (child) { n.child = true; n.limps = false; }
  const H = c.createHand(), W = WEAPONS[weapon], touch = solid ? createContact(c, {}, F.folkSolid) : null, mid = (W.from + W.to) / 2, arm = 0.35, R = Math.hypot(arm + mid, K.chopEdge[weapon]); H.take(weapon); let left = 0, a = 1.1, t = 0;
  // shoulder: so that the middle of the edge comes down on aim x its height when the blade is level
  const S = { x: aside, y: aim * n.h + K.chopEdge[weapon], z: arm + mid }, pose = () => { const q = qMul(qAxis(1, 0, 0, a - Math.PI / 2), { x: 0, y: 0, z: 0, w: 1 }), u = qRot(q, { x: 0, y: arm, z: 0 }); return [{ x: S.x + u.x, y: S.y + u.y, z: S.z + u.z }, q]; };
  const frame = () => { const [p, q] = pose(); H.update(DT, p, q, false); left += DT; while (left > 1 / 120) { left -= 1 / 120; c.step(1 / 120); } if (n.body) c.bodies.place(n); touch?.update(DT, [H, H]); t += DT; }, go = (to, sp) => { while (Math.abs(to - a) > 1e-9) { a += Math.max(-sp / R * DT, Math.min(sp / R * DT, to - a)); frame(); } }, hold = (s) => { for (let k = 0; k < s / DT; k++) frame(); };
  return { c, n, H, S, log, go, hold, frame, pin: () => n.body?.pins[0], down: () => go(1.1 - deep - 0.2, v), angle: () => a };
}
test('a chop goes in with its edge and stays in; the hand pulls back and it is out', () => {
  for (const weapon of ['cleaver', 'axe']) for (const name of NAMES) for (const v of [1.5, 3, 5, 8]) {
    const r = chop(name, weapon, v), n = r.n; r.hold(0.2); const hp = n.hp; r.down(); const p = r.pin(), tag = `${weapon} ${name} ${v} m/s`; assert.ok(p, tag + ' is not in'); const d1 = p.hi - p.s; r.hold(0.8); const at = { ...n.p }, d2 = p.hi - p.s; assert.equal(r.pin(), p, tag + ' fell out'); assert.ok(n.hp < hp); r.hold(0.5); const drift = len(at, n.p), hits = r.log.filter((e) => e.type === 'hit' || e.type === 'hurt').length, g = gap(n.body), lo = low(n.body);
    r.go(r.angle() + 0.9, Math.max(1, v / 2)); const moved = len(at, n.p); console.log(tag, '| in', (d1 * 100).toFixed(1), 'cm, after 0.8 s', (d2 * 100).toFixed(1), '| hits', hits, '| drift', (drift * 100).toFixed(1), 'cm | out', !r.pin(), '| came along', (moved * 100).toFixed(0), 'cm | gap', g.toExponential(0), 'low', lo.toFixed(3), n.state);
    assert.ok(d2 > 0.02 && d2 < K.chopDeep[weapon] + 0.025, `${tag} ${d2}`); assert.ok(!r.pin(), tag + ' does not come out'); assert.ok(moved < 0.3, `${tag} came along ${moved}`); assert.ok(drift < 0.06 && g < 1e-6 && lo > -0.004, tag); assert.equal(hits, 1, tag);
  }
});

test('what must not go in: a slow touch, the flat side, a hammer, a child; and with the switch off it is as before', () => {
  for (const weapon of ['cleaver', 'axe']) for (const name of NAMES) {
    const slow = chop(name, weapon, 0.6); slow.hold(0.2); slow.down(); assert.ok(!slow.pin() && slow.n.hp === 100, weapon + ' slow');
    const child = chop(name, weapon, 4, { child: true }); child.hold(0.2); child.down(); assert.equal(child.n.hp, 100); assert.equal(child.n.state, 'stand'); assert.ok(!child.pin());
    const off = chop(name, weapon, 4, { on: false }); off.hold(0.2); off.down(); assert.ok(!off.pin()); assert.ok(off.n.hp < 100);
    const f = chop(name, weapon, 4), W = WEAPONS[weapon], q = { x: -Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 }; f.n.hp = 100; for (let t = 0; t < 0.35; t += DT) { f.H.update(DT, { x: -0.7 + t * 4, y: f.n.p.y, z: (W.from + W.to) / 2 }, q, false); f.c.step(DT); if (f.n.body) f.c.bodies.place(f.n); assert.ok(!f.pin(), 'flat side ' + weapon); } assert.ok(f.n.hp < 100);
  }
  assert.deepEqual(Object.keys(WEAPONS).filter((k) => WEAPONS[k].swing === 'chop' && WEAPONS[k].hit === 'cut').sort(), Object.keys(K.chopEdge).sort());
});
test('let go while it is in: the weapon stays in the body', () => {
  for (const weapon of ['cleaver', 'axe']) { const r = chop('dad_green', weapon, 4); r.hold(0.2); r.down(); r.hold(0.2); assert.ok(r.pin()); const at = { ...r.H.p }, i = r.H.toss({ x: 0, y: 0, z: 0 }); assert.ok(!r.pin() && i.stuck && i.npc === r.n, weapon); for (let t = 0; t < 1.5; t += DT) r.c.step(DT); assert.ok(i.stuck && !i.dead && Math.abs(i.p.y) < 0.8 && len(i.p, r.n.p) < 0.8, weapon + ' lies away from the body'); assert.ok(at); }
});
test('standing, held by the other hand: the edge goes in, it hangs on, and it comes out straight back', () => {
  for (const weapon of ['cleaver', 'axe']) for (const name of NAMES) { const r = chop(name, weapon, 2, { deep: 0.5 }), n = r.n, b = r.c.bodies.place(n), h = r.c.bodies.seize(n, { x: b.P[3], y: b.P[4], z: b.P[5] - 0.1 }); const f = (g) => { for (let t = 0; t < g; t += DT) { h.left = DT; r.frame(); } }; f(0.4); const x = { ...n.p }; for (let k = 0; k < 200 && !r.pin(); k++) { h.left = DT; r.go(r.angle() - 0.05, 2); } assert.ok(r.pin(), weapon + ' ' + name); f(0.3); assert.ok(r.pin()); for (let k = 0; k < 14; k++) { h.left = DT; r.go(r.angle() + 0.07, 1); } assert.ok(!r.pin(), weapon + ' ' + name + ' out'); f(0.5); assert.ok(len(n.p, x) < 0.35, String(len(n.p, x))); }
});
test('own switch, off in v27', () => { assert.ok(featureOn(CONFIG, 'folkChop')); assert.ok(!featureOn({ ...CONFIG, v27Mode: true }, 'folkChop')); });
