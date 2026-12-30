// The big bug hunt over all 50 weapons (after v102): what was found stays fixed.
import test from 'node:test'; import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js'; import { WEAPONS } from '../src/weapons/specs.js'; import { createCombat } from '../src/weapons/combat.js'; import { setup, sizes, dt } from './twoHands.mjs';
const box = (a, b) => ({ min: { x: a[0], y: a[1], z: a[2] }, max: { x: b[0], y: b[1], z: b[2] } }), Q = { x: 0, y: 0, z: 0, w: 1 };

test('a weapon wedged on stairs comes to rest and is never shot away', (t) => {
  const boxes = Array.from({ length: 12 }, (_, k) => box([-3, -2, -0.6 - k * 0.3 - 0.3], [3, 0.18 * (k + 1), -0.6 - k * 0.3])), names = ['uzi', 'glock', 'p90', 'mp5', 'desert_eagle', 'hammer', 'grenade', 'cleaver'], bad = []; let sd = 11; t.mock.method(Math, 'random', () => (sd = (sd * 16807) % 2147483647) / 2147483647);
  for (let r = 0; r < 1300; r++) {
    const s = setup({ boxes, y: 1.6 }), i = r & 1, name = names[r % 8], vx = Math.sin(r) * 2, vz = -3 + Math.cos(r * 1.7) * 1.5; s.give(i, name);
    for (let k = 0; k < 10; k++) { s.h[i].gripPos.x += vx * dt; s.h[i].gripPos.z += vz * dt; s.frame(1); } s.h[i].gripDown = false; s.frame(1); const it = s.combat.items[0]; let fast = 0; for (let t = 0; t < 8 && !it.rest && !it.stuck; t += dt) { s.frame(1); fast = Math.max(fast, Math.hypot(it.vel.x, it.vel.z)); } if (fast > 14) bad.push(`${name} shot away ${fast.toFixed(0)} m/s`);
    if (!it.rest && !it.stuck) bad.push(`${name} ${Math.hypot(it.vel.x, it.vel.y, it.vel.z).toFixed(0)} m/s`);
  }
  assert.deepEqual(bad, []);
});

/** Hand held still, gap m in front of a 10 cm wall (or of a monkey), one Trigger. */
function press(name, gap, wall) {
  const ev = [], c = createCombat({ boxes: wall ? [box([-5, 0, -gap - 0.1], [5, 4, -gap])] : [], sizes, drop: CONFIG.weapons.drop, on: (e) => ev.push(e) }), at = { x: 0, y: 0.75, z: 0 }, H = c.createHand(); c.addNpc({ x: 0, z: wall ? -gap - 2 : -gap - 0.2 }); H.take(name);
  for (let k = 0; k < 40; k++) H.update(dt, at, Q, false); for (let k = 0; k < (WEAPONS[name].spinUp ? 80 : 1); k++) { H.update(dt, at, Q, true); c.step(dt); } for (let k = 0; k < 30; k++) c.step(1 / 120); return ev;
}
const GUNS = Object.values(WEAPONS).filter((W) => W.use === 'gun').map((W) => W.name);
test('no gun shoots through a wall because its barrel is longer than the way to the wall', () => {
  const bad = []; for (const g of GUNS) for (const gap of [0.05, 0.15, 0.3, 0.5]) if (press(g, gap, true).some((e) => e.type === 'hit' && !e.npc.soot)) bad.push(`${g} ${gap}`); assert.deepEqual(bad, []);
});
test('no gun misses a monkey that stands right against you', () => {
  const bad = []; for (const g of GUNS) for (const gap of [0.05, 0.15, 0.3, 0.5]) if (!press(g, gap, false).some((e) => e.type === 'hit')) bad.push(`${g} ${gap}`); assert.deepEqual(bad, []);
});

const car = () => ({ min: { x: -1, y: 0, z: -4 }, max: { x: 1, y: 1.4, z: 0.4 }, tag: 'car' }), go = (b, z) => { b.min.z += z; b.max.z += z; };
test('things on a car ride along, and fall down when the car turns away under them', () => {
  for (const [name, stick] of [['glock', false], ['combat_knife', true]]) {
    const b = car(), c = createCombat({ boxes: [b], sizes, drop: CONFIG.weapons.drop }), H = c.createHand(); H.take(name); H.p = { x: 0, y: 2, z: -1.8 }; const i = H.toss({ x: 0, y: stick ? -14 : 0, z: 0 }); if (!stick) { i.how = 'bounce'; i.dart = false; }
    for (let k = 0; k < 400; k++) c.step(1 / 120); assert.ok(stick ? i.stuck : i.rest, name); const off = i.p.z - b.min.z;
    for (let k = 0; k < 240; k++) { go(b, 0.05); c.step(1 / 120); c.step(1 / 120); } assert.ok(Math.abs(i.p.z - b.min.z - off) < 0.06, `${name} stays on the car: ${i.p.z - b.min.z} ${off}`);
    b.min.x = 20; b.max.x = 24.4; b.min.z = 0; b.max.z = 2; for (let k = 0; k < 400; k++) c.step(1 / 120); assert.ok(i.p.y < 0.2 && i.rest, `${name} hangs in the air at ${i.p.y}`);
  }
});

// --- the pictures (fx.js) without a screen: real three.js, boxes instead of the models ---
const THREE = await import('../vendor/three-0.170.0.module.min.js'); const { createFx } = await import('../src/weapons/fx.js');
function stage(under = null, opts = {}) {
  const pen = new Proxy({}, { get: (_, k) => (k === 'measureText' ? () => ({ width: 200 }) : () => {}), set: () => true }); globalThis.document ??= { createElement: () => ({ width: 1, height: 1, getContext: () => pen }) };
  const scene = new THREE.Scene(), models = {}; for (const [n, s] of Object.entries(sizes)) { const g = new THREE.BoxGeometry(...s.max.map((m, a) => m - s.min[a]), 3, 3, 3); g.translate(...s.max.map((m, a) => (m + s.min[a]) / 2)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)); g.computeBoundingBox(); models[n] = g; }
  const fx = createFx(THREE, scene, { models, mat: new THREE.MeshLambertMaterial(), eye: () => ({ x: 0, y: 1.6, z: 0 }), under, ...opts }), by = (n) => scene.children.find((c) => c.name === 'fx ' + n);
  return { scene, fx, by, bits: () => { const g = by('bits').geometry.attributes, o = []; for (let i = 0; i < g.aP.count; i++) if (g.aV.getW(i) >= 0) o.push({ kind: g.aK.getX(i), y: g.aP.getY(i), floor: g.aP.getW(i), falls: g.aK.getW(i) }); return o; } };
}
test('sparks and drops of things that fly are never lifted up to the roof you shot from', () => {
  for (const name of ['rocket_launcher', 'banana_blaster', 'dynamite']) {
    const ground = (p) => (p.z > -3 ? 40 : 0), s = stage(ground), c = createCombat({ sizes, ray: () => null, drop: CONFIG.weapons.drop, on: s.fx.on }), H = c.createHand(); H.take(name); const at = { x: 0, y: 41.2, z: 0 }, down = { x: 0, y: -0.6, z: -0.8 };
    if (name === 'dynamite') { H.p = at; H.armed = 3; H.toss({ x: 0, y: -10, z: -10 }); } else for (let k = 0; k < 90; k++) { H.update(dt, at, Q, k > 20 && (name !== 'rocket_launcher' || k < 23), down); }
    for (let k = 0; k < 90; k++) { c.step(dt); s.fx.update(dt, c, [H]); } const bad = s.bits().filter((b) => b.falls > 0.1 && b.floor > b.y + 0.1); assert.equal(bad.length, 0, `${name}: ${bad.length} bits jump up, e.g. ${JSON.stringify(bad[0])}`);
  }
});
test('dizzy stars turn round the head of a monkey that stands on a hill or a roof', () => {
  const s = stage(() => 20), c = createCombat({ boxes: [box([-3, 0, -3], [3, 20, 3])], sizes }), n = c.addNpc({ x: 0, y: 20, z: 0 }); n.dizzy = 2; c.step(1 / 120); s.fx.update(dt, c, []); const m = new THREE.Matrix4(); s.by('stars').getMatrixAt(0, m); assert.ok(Math.abs(m.elements[13] - 21.5) < 0.3, `stars at ${m.elements[13]}`);
});
test('an effect that starts while no weapon is out ends too', () => {
  const s = stage(), c = createCombat({ sizes }); assert.equal(s.fx.busy(), false); s.fx.on({ type: 'thud', at: { x: 0, y: 0, z: 0 }, speed: 5 }); assert.equal(s.fx.busy(), true); let t = 0; while (s.fx.busy() && t < 30) { s.fx.update(dt, c, []); t += dt; } assert.ok(t > 9 && t < 14, `${t}`);
});
test('every banana in the air is drawn, also with a banana blaster in each hand', () => {
  const s = stage(), c = createCombat({ sizes, ray: () => null }), H = [c.createHand(), c.createHand()]; for (const h of H) h.take('banana_blaster'); let bad = 0; for (let k = 0; k < 420; k++) { for (const h of H) h.update(dt, { x: 0, y: 1, z: 0 }, Q, k > 3, { x: 0, y: 1, z: 0 }); c.step(dt); s.fx.update(dt, c, H); if (s.by('bananas').count !== c.shots.length) bad++; } assert.equal(bad, 0);
});
test('a banana that hits something on a roof leaves its peel on that roof, not inside the house', () => {
  const b = box([-3, 0, -9], [3, 10, 3]), ray = (o, d, max) => { const c = createCombat({ boxes: [b] }); return c.cast(o, d, max); }, c = createCombat({ boxes: [b], ray, sizes, random: () => 0.3 }), H = c.createHand(); H.take('banana_blaster');
  for (let k = 0; k < 60; k++) { H.update(dt, { x: 0, y: 11.2, z: 0 }, Q, k > 12, { x: 0, y: -0.5, z: -0.86 }); c.step(dt); } assert.ok(c.peels.length); assert.ok(c.peels.every((p) => Math.abs(p.y - 10) < 0.05), `peel at ${c.peels[0].y}`);
});
test('no trail of a swing while a blade only turns round in the hand', () => {
  const c = createCombat({ sizes }), H = c.createHand(); H.take('katana'); for (let k = 0; k < 12; k++) H.update(dt, { x: k * 0.08, y: 1, z: 0 }, Q, false); assert.ok(H.speed > 4); H.prev = null; H.update(dt, { x: 1, y: 1, z: 0 }, Q, false); assert.equal(H.speed, 0);
});
