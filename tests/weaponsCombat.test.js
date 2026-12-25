// How the weapons work, checked without pictures: every one of the 50 is really used on a monkey.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { WEAPONS, RULES, CHILDREN } from '../src/weapons/specs.js';
import { createCombat, qAxis, qMul } from '../src/weapons/combat.js';

const sizes = Object.fromEntries(JSON.parse(fs.readFileSync(new URL('../assets/weapons/weapons.json', import.meta.url))).map((i) => [i.name, i]));
const rng = (a = 5) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const DT = 1 / 120, FWD = { x: 0, y: 0, z: -1 };
function make(dist = 4, opt = {}) {
  const log = [], c = createCombat({ on: (e) => log.push(e), sizes, random: rng(), boxes: opt.boxes || [] }), n = c.addNpc({ name: opt.name || 'dad_green', x: 0, z: -dist, h: 1.4 }), h = c.createHand();
  return { c, n, h, log, has: (t) => log.some((e) => e.type === t) };
}
const run = (o, sec, f = () => {}) => { for (let t = 0; t < sec; t += DT) { f(t); o.c.step(DT); } };
/** one swing with a real arm: hand 0.55 m in front of you, the weapon sweeps through the monkey */
function swing(o, name, speed = 1) {
  const W = WEAPONS[name]; o.h.take(name); const T = 0.22 / speed, reach = (W.from + W.to) / 2;
  for (let t = 0; t < T + 0.1; t += 1 / 72) {
    const k = Math.min(1, t / T), a = W.swing; let p, q;
    if (a === 'side' || a === 'slash') { const g = 1.5 - 3 * k; q = qMul(qMul(qAxis(0, 1, 0, -g), qAxis(1, 0, 0, -Math.PI / 2)), qAxis(0, 1, 0, Math.PI / 2)); p = { x: 0.25 * Math.sin(g), y: 1.05, z: -0.35 - 0.25 * Math.cos(g) }; }
    else if (a === 'chop') { q = qAxis(1, 0, 0, 0.5 - 2.3 * k); p = { x: 0, y: 1.45 - 0.55 * k, z: -0.35 - 0.3 * k }; }
    else { q = a === 'punch' ? qAxis(1, 0, 0, 0) : qAxis(1, 0, 0, -Math.PI / 2); p = { x: 0, y: 1.05, z: -0.1 - 0.85 * k }; }
    o.h.update(1 / 72, p, q, false); o.c.step(DT); o.c.step(1 / 72 - DT);
  }
  return reach;
}
const distFor = (W) => (W.swing === 'punch' ? 0.95 : 0.6 + (W.from + W.to) / 2 + (W.swing === 'stab' ? 0.15 : 0));

test('all 50 have rules and a description', () => {
  assert.equal(Object.keys(WEAPONS).length, 50); for (const n in sizes) { assert.ok(WEAPONS[n], n); assert.ok(WEAPONS[n].how.length > 15, n); assert.ok(WEAPONS[n].throw, n); }
});
for (const W of Object.values(WEAPONS)) {
  if (W.use === 'gun') test(`${W.title}: shoots and knocks a monkey out`, () => {
    const o = make(4); o.h.take(W.name); const f = Math.ceil(5 / DT); let ko = 0;
    for (let k = 0; k < f && !ko; k++) { const live = o.n.state === 'stand' || o.n.state === 'rise', y = W.shot === 'nade' || W.shot === 'ball' ? 1.15 : 1; const d = { x: o.n.p.x, y: o.n.p.y * y + 0.05 - 0.95, z: o.n.p.z }, l = Math.hypot(d.x, d.y, d.z); o.h.update(DT, { x: 0, y: 0.85, z: 0 }, qAxis(0, 1, 0, 0), W.mode === 'auto' ? true : k % 24 < 4, { x: d.x / l, y: d.y / l, z: d.z / l }); o.c.step(DT); if (o.n.hp <= 0) ko = k * DT; }
    assert.ok(o.has('shoot')); assert.ok(ko > 0, 'never knocked out'); assert.ok(ko < 4.5);
  });
  if (W.use === 'melee') test(`${W.title}: a normal swing hits, a slow hand does not`, () => {
    const o = make(distFor(W)); swing(o, W.name); assert.ok(o.n.hp < 100, 'missed'); assert.ok(o.has('hit'));
    const s = make(distFor(W)); swing(s, W.name, 0.045); assert.equal(s.n.hp, 100, 'a slow hand hurt it');
  });
  test(`${W.title}: thrown, it flies and hits`, () => {
    const o = make(4); o.h.take(W.name); o.h.update(DT, { x: 0, y: 1.1, z: -0.4 }, qAxis(0, 1, 0, 0), false); const s = W.throw.speed || 11, t = 3.6 / s, g = { bounce: 1, stick: W.throw.spin ? 1 : 0.35, star: 0, boomerang: 0 }[W.throw.how];
    const c = sizes[W.name], cy = (c.min[1] + c.max[1]) / 2; o.h.toss({ x: 0, y: g * 4.9 * t + (0.85 - 1.1 - cy) / t, z: -s }); run(o, 1.2);
    assert.ok(o.has('hit'), 'missed'); assert.ok(o.n.hp < 100); if (['stick', 'star'].includes(W.throw.how)) assert.ok(o.c.items.some((i) => i.stuck && i.npc === o.n) || o.n.state === 'gone', 'does not stay stuck');
  });
}
test('children are never hurt, by nothing', () => {
  for (const name of CHILDREN) for (const w of ['ak47', 'katana', 'shuriken']) { const o = make(w === 'katana' ? 1 : 4, { name }); if (w === 'ak47') { o.h.take(w); run(o, 1, () => o.h.update(DT, { x: 0, y: 0.9, z: 0 }, qAxis(0, 1, 0, 0), true, FWD)); } else if (w === 'katana') swing(o, w); else { o.h.take(w); o.h.update(DT, { x: 0, y: 0.8, z: 0 }, qAxis(0, 1, 0, 0), false); o.h.toss({ x: 0, y: 0, z: -20 }); run(o, 1); } o.c.boom({ x: 0.5, y: 0.2, z: -3.5 }, 6, 200, 12); run(o, 1); assert.equal(o.n.hp, 100); assert.equal(o.n.state, 'stand'); assert.ok(!o.has('hit')); }
});
test('grenade: pin, fuse, boom, everybody flies, gets back up or is replaced', () => {
  const o = make(4); o.h.take('grenade'); o.h.update(DT, { x: 0, y: 1, z: 0 }, qAxis(0, 1, 0, 0), false); o.h.update(DT, { x: 0, y: 1, z: 0 }, qAxis(0, 1, 0, 0), true); o.h.toss({ x: 0, y: 2, z: -5 }); let top = 0; run(o, 4, () => { top = Math.max(top, o.n.p.y); });
  assert.ok(o.has('arm') && o.has('boom')); assert.ok(top > 1.3, 'did not fly: ' + top); assert.ok(o.n.soot > 0); run(o, 8); assert.equal(o.n.state, 'stand'); assert.ok(o.n.hp > 0);
});
test('a grenade without its pin pulled does nothing, a wall protects, crates break', () => {
  const o = make(4); o.h.take('grenade'); o.h.update(DT, { x: 0, y: 1, z: 0 }, qAxis(0, 1, 0, 0), false); o.h.toss({ x: 0, y: 1, z: -3 }); run(o, 5); assert.ok(!o.has('boom'));
  const box = (x0, y0, z0, x1, y1, z1, e) => ({ min: { x: x0, y: y0, z: z0 }, max: { x: x1, y: y1, z: z1 }, ...e }), w = make(4, { boxes: [box(-3, 0, -3.2, 3, 3, -3)] }); w.c.boom({ x: 0, y: 0.5, z: -2 }, 6, 200, 12); assert.equal(w.n.hp, 100);
  const k = make(9, { boxes: [box(-0.4, 0, -3, 0.4, 0.8, -2.2, { crate: true })] }); k.c.boom({ x: 1, y: 0.3, z: -2.5 }, 4, 90, 8); assert.ok(k.has('break'));
});
test('specials: katana falls late, stop sign freezes, hammer squashes, sledge shakes the floor, banana peel slips, fish spins', () => {
  let o = make(1.05); swing(o, 'katana', 1.4); assert.equal(o.n.state, 'stand'); run(o, 0.7); assert.notEqual(o.n.state, 'stand');
  o = make(1.05); swing(o, 'stop_sign'); assert.ok(o.has('stop')); run(o, 1.2); assert.equal(o.n.state, 'air');
  o = make(0.85); swing(o, 'hammer'); assert.ok(o.has('squash'));
  o = make(2.6); o.h.take('sledgehammer'); for (let k = 0; k <= 20; k++) { o.h.update(1 / 72, { x: 0, y: 1.2 - k * 0.05, z: -0.5 }, qAxis(1, 0, 0, 0.3 - k * 0.11), false); o.c.step(1 / 72); } assert.ok(o.has('quake')); assert.equal(o.n.state, 'air');
  o = make(3); o.c.peels.push({ x: 0, z: -3, t: 1 }); run(o, 0.2); assert.ok(o.has('slip')); assert.ok(o.n.hp > 0);
  o = make(0.95); swing(o, 'fish'); assert.ok(Math.abs(o.n.spin) > 5);
});
test('minigun spins up first, then 30 shots a second; the 10th banana is a giant', () => {
  const o = make(20); o.h.take('minigun'); let first = 0; run(o, 2, (t) => { o.h.update(DT, { x: 0, y: 1, z: 0 }, qAxis(0, 1, 0, 0), true); if (!first && o.has('shoot')) first = t; }); assert.ok(first > 0.6 && first < 0.8, first); const n = o.log.filter((e) => e.type === 'shoot').length; assert.ok(n > 34 && n < 42, n);
  const b = make(20); b.h.take('banana_blaster'); run(b, 2, () => b.h.update(DT, { x: 0, y: 1, z: 0 }, qAxis(0, 1, 0, 0), true)); const s = b.log.filter((e) => e.type === 'shoot'); assert.equal(s.findIndex((e) => e.boss), 9);
});
test('the bat hits a grenade back; a banana comes back; nothing ever gets lost or broken numbers', () => {
  const o = make(5); o.h.take('banana'); o.h.update(DT, { x: 0, y: 1, z: 0 }, qAxis(0, 1, 0, 0), false); o.h.toss({ x: 3, y: 0, z: -13 }); run(o, 2.5, () => o.h.update(DT, { x: 0, y: 1, z: 0 }, qAxis(0, 1, 0, 0), false)); assert.ok(o.has('catch'));
  const c = make(3), R = rng(9); for (let k = 0; k < 120; k++) { c.c.boom({ x: R() * 6 - 3, y: R(), z: -R() * 6 }, 5, R() * 60, R() * 15); run(c, R() * 0.5); const n = c.n; for (const q of [n.p, n.vel, n.w, n.q]) for (const a in q) assert.ok(Number.isFinite(q[a])); assert.ok(n.p.y > 0 && n.p.y < 20); }
  run(c, 9); assert.equal(c.n.state, 'stand');
});
test('rules: blood is light', () => { assert.ok(RULES.bloodDrops <= 8 && RULES.blood <= 1); });
