// v83: dropped and thrown weapons land with their real shape (src/weapons/tumble.js): nothing sinks in, nothing trembles, flat ones lie flat.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CONFIG } from '../src/config.js';
import { createCombat, qAxis, qMul, qRot } from '../src/weapons/combat.js';
import { WEAPONS } from '../src/weapons/specs.js';
import { readGlb } from '../tools/grips.mjs';

const models = readGlb(new URL('../assets/weapons/weapons.glb', import.meta.url)), info = JSON.parse(fs.readFileSync(new URL('../assets/weapons/weapons.json', import.meta.url)));
const sizes = Object.fromEntries(info.map((i) => [i.name, { ...i, pos: models[i.name].pos }])), DT = 1 / 120;
let seed = 1; const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const box = (a, b, c, d, e, f) => ({ min: { x: a, y: b, z: c }, max: { x: d, y: e, z: f } });
/** How deep the drawn model is in the ground or in a building. */
function depth(i, boxes) {
  const P = sizes[i.name].pos; let worst = 0;
  for (let k = 0; k < P.length; k += 9) { const r = qRot(i.q, { x: P[k] - i.c.x, y: P[k + 1] - i.c.y, z: P[k + 2] - i.c.z }), x = i.p.x + r.x, y = i.p.y + r.y, z = i.p.z + r.z; worst = Math.max(worst, -y); for (const b of boxes) worst = Math.max(worst, Math.min(x - b.min.x, b.max.x - x, y - b.min.y, b.max.y - y, z - b.min.z, b.max.z - z)); }
  return worst;
}
export function drop(name, { boxes = [], p = { x: 0, y: 1, z: 0 }, q = null, vel = { x: 0, y: 0, z: 0 }, calm = true, time = 6 } = {}) {
  const log = [], c = createCombat({ boxes, sizes, random: rng, drop: CONFIG.weapons.drop, on: (e) => log.push(e) }), h = c.createHand(); h.take(name);
  h.update(DT, p, q || qMul(qAxis(0, 1, 0, rng() * 6), qAxis(1, 0, 0, rng() * 6)), false); const i = h.toss(vel); if (calm) { i.how = 'bounce'; i.dart = false; i.q = { ...h.q }; i.w = { x: 0, y: 0, z: 0 }; }
  i.life = 99; let still = null, deep = 0, moved = 0;
  for (let k = 0; k < time / DT; k++) { const a = { ...i.p }; c.step(DT); if (i.dead) break; if (still !== null) moved = Math.max(moved, Math.hypot(i.p.x - a.x, i.p.y - a.y, i.p.z - a.z)); if (i.rest || i.stuck) still ??= k * DT; if (k > 30 && !i.stuck && k % 4 === 0) deep = Math.max(deep, depth(i, boxes)); }
  return { i, c, log, still, deep, moved, end: depth(i, boxes), side: Math.abs(qRot(i.q, { x: 1, y: 0, z: 0 }).y) };
}

test('all 50 dropped from the hand: they come to rest, on the ground and not in it', () => {
  for (const name of Object.keys(WEAPONS)) for (let k = 0; k < 3; k++) {
    const r = drop(name), low = `${name} ${k}: still ${r.still} deep ${(r.deep * 1000).toFixed(0)} end ${(r.end * 1000).toFixed(0)} mm side ${r.side.toFixed(2)}`;
    if (process.env.SHOW) { console.log(low); continue; }
    assert.ok(r.still !== null && r.still < 5, low); assert.ok(r.end < 0.008, low); assert.ok(r.deep < 0.03, low); assert.equal(r.moved, 0, low);
  }
});

test('guns and blades lie flat on their side', () => {
  for (const name of ['ak47', 'glock', 'sniper', 'katana', 'cleaver', 'sword', 'scissors', 'p90', 'tommy_gun', 'keyboard']) for (let k = 0; k < 3; k++) { const r = drop(name); if (process.env.SHOW) console.log(name, r.side.toFixed(2), r.i.p.y.toFixed(3)); else assert.ok(name === 'keyboard' || r.side > 0.8, `${name} ${r.side}`); }
});

test('over a roof edge, into a corner, thrown at a wall, and let go through a wall', () => {
  const roof = [box(-5, 0, -5, 5, 20, 0)], corner = [box(-5, 0, -5, 5, 20, -0.4), box(0.4, 0, -5, 5, 20, 5)], wall = [box(-5, 0, -4, 5, 20, -2)];
  for (const name of ['ak47', 'katana', 'baseball_bat', 'grenade', 'keyboard', 'sniper']) for (let k = 0; k < 4; k++) {
    const list = [['roof', drop(name, { boxes: roof, p: { x: 0, y: 21, z: -0.1 + k * 0.05 }, time: 10 })], ['corner', drop(name, { boxes: corner })], ['thrown', drop(name, { boxes: wall, vel: { x: rng() * 2, y: 1, z: -11 }, calm: false })], ['through', drop(name, { boxes: wall, p: { x: 0, y: 1, z: -1.95 }, q: { x: 0, y: 0, z: 0, w: 1 } })]];
    for (const [w, r] of list) { const say = `${w} ${name} ${k}: still ${r.still} deep ${(r.deep * 1000).toFixed(0)} end ${(r.end * 1000).toFixed(0)}`; if (process.env.SHOW) { console.log(say); continue; } if (r.i.stuck) continue; assert.ok(r.still !== null, say); assert.ok(r.end < 0.008, say); if (w === 'through' || w === 'thrown') assert.ok(r.i.p.z > -2, say); }
  }
});

test('a lying weapon costs nothing and wakes up when a bomb goes off next to it', () => {
  const r = drop('ak47'); assert.ok(r.i.rest); r.c.boom({ x: r.i.p.x + 0.5, y: 0.1, z: r.i.p.z }, 3, 0, 8); assert.ok(!r.i.rest); r.c.step(DT); r.c.step(DT); assert.ok(r.i.p.y > 0.03);
  for (let k = 0; k < 900; k++) r.c.step(DT); assert.ok(r.i.rest);
});

test('without the switch everything falls as in v82', () => {
  const run = (o) => { seed = 5; const c = createCombat({ sizes, random: rng, ...o }), h = c.createHand(); h.take('axe'); h.update(DT, { x: 0, y: 1, z: 0 }, qAxis(1, 0, 0, 1), false); const i = h.toss({ x: 1, y: 1, z: -3 }); for (let k = 0; k < 200; k++) c.step(DT); return i; };
  assert.equal(run({}).shape, undefined); assert.deepEqual(run({}).p, run({ drop: null }).p);
});
