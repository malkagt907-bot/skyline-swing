// v105: real shapes for the hands, hands in the shops, the nearer monkey gets the web, a builder's tools fall, a softer picture before fewer things.
import test from 'node:test'; import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js'; import { featureOn } from '../src/physics/features.js';
import { createGrid, sphereCast } from '../src/physics/collision.js';
import { createSkin, handCast, handOverlap } from '../src/physics/skin.js'; import { behind, SUNK } from '../src/city/touch.js';
import { shopHands } from '../src/city/lobby/shopHands.js'; import { LOBBY } from '../src/city/lobby/plan.js';
import { fallenRow, fallen } from '../src/island/fallenTools.js'; import { lessSharp, startFacing } from '../src/xrFrame.js'; import { makePace, PACE } from '../src/city/pace.js';
import { createCarry } from '../src/weapons/carry.js'; import { createFetch } from '../src/weapons/fetch.js'; import { createGrab } from '../src/weapons/grab.js'; import { room } from './v90cases.mjs'; import { rigs } from './folkRigs.mjs'; import { twoWebs } from '../src/physics/goTo.js';

const F = CONFIG.featureValues, v = (x, y, z) => ({ x, y, z }), box = (a, b, c, d, e, f, tag) => ({ min: v(a, b, c), max: v(d, e, f), tag }), out = () => ({ t: 0, normal: v(0, 0, 0), center: v(0, 0, 0) });
/** A round trunk (radius r, height h) as triangles, drawn from outside. */
function trunk(r, h, n = 24) { const pos = [], idx = []; for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2; pos.push(Math.cos(a) * r, 0, Math.sin(a) * r, Math.cos(a) * r, h, Math.sin(a) * r); } for (let k = 0; k < n; k++) { const a = k * 2, b = ((k + 1) % n) * 2; idx.push(a, a + 1, b, b, a + 1, b + 1); } return { pos: Float32Array.from(pos), idx: Uint32Array.from(idx) }; }
const plate = (x0, z0, x1, z1, y00, y10, y11, y01) => ({ pos: Float32Array.from([x0, y00, z0, x1, y10, z0, x1, y11, z1, x0, y01, z1]), idx: Uint32Array.from([0, 2, 1, 0, 3, 2]) });

test('hand on a tree: it stops at the round bark from every side, turned, moved and made bigger', () => {
  const B = [box(4, 0, 4, 6, 3, 6, 'tree')], world = { grid: createGrid(B, 8), groundY: null }; world.skin = createSkin({ models: new Map([['tree', [trunk(0.25, 3)]]]), placed: [{ name: 'tree', x: 5, y: 0, z: 5, ry: 0.7, s: 1.6 }] });
  for (let k = 0; k < 16; k++) { const a = k * 0.39, d = v(-Math.cos(a), 0, -Math.sin(a)), s = v(5 + Math.cos(a) * 1.5, 1.4, 5 + Math.sin(a) * 1.5), h = out(); assert.ok(handCast(world, s, d, 1.5, 0.05, h), 'side ' + k); assert.ok(Math.abs(h.t - (1.5 - 0.4 - 0.05)) < 0.006, `${k}: ${h.t}`); assert.ok(h.normal.x * d.x + h.normal.z * d.z < -0.98); }
  const h = out(); assert.equal(handCast(world, v(4.2, 1.4, 3), v(0, 0, 1), 4, 0.05, h), false, 'beside the trunk, inside its old box: air');
  assert.ok(sphereCast(world, v(4.2, 1.4, 3), v(0, 0, 1), 4, 0.05, h), 'your body and the webs still meet the box');
});
test('a slope is a slope, and a surface is solid only from the side you see', () => {
  const world = { grid: createGrid([], 8), groundY: null, skin: createSkin({ lists: [{ b: plate(0, 0, 4, 4, 0, 2, 2, 0), dy: 1 }] }) }, h = out();
  for (const x of [0.5, 1.7, 3.3]) { assert.ok(handCast(world, v(x, 5, 2), v(0, -1, 0), 6, 0.05, h)); assert.ok(Math.abs(h.center.y - (1 + x / 2 + 0.05 * Math.hypot(1, 0.5))) < 0.003, `${x}: ${h.center.y}`); assert.ok(h.normal.x < -0.4 && h.normal.y > 0.85); }
  assert.equal(handCast(world, v(2, 0, 2), v(0, 1, 0), 4, 0.05, h), false, 'from below'); const n = v(0, 0, 0), deep = handOverlap(world, v(2, 2.03, 2), 0.05, n); assert.ok(deep > 0.02 && deep < 0.025 && n.y > 0.85, String(deep));
});
test('a hand never falls through where nothing is drawn: the boxes lie behind', () => {
  const world = { grid: createGrid([box(0, 0, 0, 10, 10, 10, 'house')], 8), groundY: 0, skin: createSkin({}) }, h = out(); assert.ok(handCast(world, v(-1, 5, 5), v(1, 0, 0), 3, 0.05, h)); assert.ok(Math.abs(h.center.x - 0.25) < 0.01); assert.ok(handCast(world, v(-5, 1, 5), v(0, -1, 0), 3, 0.05, h)); assert.ok(Math.abs(h.center.y - 0.05) < 1e-6);
});
test('what counts behind the drawn city: the air walls and what drives as they are, water at its surface, ground a little lower', () => {
  const f = behind(10, 5), g = box(0, -3, 0, 1, 0, 1, 'ground'), w = box(0, -3, 0, 1, 0, 1, 'water'), a = box(0, 0, 0, 1, 1, 1, 'lobby_air'); assert.equal(f(0, a), a); assert.equal(f(1, box(0, 0, 0, 1, 1, 1, 'house')), undefined); assert.equal(f(7, g), g); assert.equal(f(12, w), w); assert.equal(f(12, g).max.y, -SUNK); assert.equal(f(12, g), f(12, g));
});
test('without real shapes (test city, v27) a hand meets the boxes exactly as before', () => {
  const world = { grid: createGrid([box(0, 0, 0, 2, 2, 2), box(3, 0, 0, 4, 5, 2)], 8), groundY: 0 }; let seed = 7; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let k = 0; k < 500; k++) { const s = v(R() * 6 - 1, R() * 4, R() * 4 - 1), a = R() * 6.28, d = v(Math.cos(a) * 0.8, -0.6, Math.sin(a) * 0.8), p = out(), q = out(); assert.equal(handCast(world, s, d, 2, 0.05, p), sphereCast(world, s, d, 2, 0.05, q)); assert.deepEqual(p, q); }
});

test('shop: point at a thing + Trigger = chosen, no web from that hand; a hand that holds something or a player in the city does nothing', () => {
  const log = [], closet = { target: null, words: '', touch: () => null, aim: (o, d) => (d.x > 0.9 ? 'hat' : null), choose: () => { log.push('chosen'); return 'yours'; } }, s = shopHands({ closet, pressed: () => log.push('button') }), hand = (x, t) => ({ connected: true, aimOrigin: v(0, 0, 0), aimDir: v(x, 0, 0), triggerPressed: t, trigger: t ? 1 : 0 }), at = [v(0, 0, 0), v(0, 0, 0)], y = LOBBY.below - 5;
  assert.deepEqual([...s.step([hand(1, false), hand(0, false)], at, [false, false], y)], [true, false]); assert.equal(closet.target, 'hat'); s.step([hand(1, true), hand(0, true)], at, [false, false], y); assert.deepEqual(log, ['chosen', 'button']);
  const still = hand(0, false); still.trigger = 1; assert.equal(s.step([still, hand(0, false)], at, [false, false], y)[0], true, 'still pulled after looking away: no web yet'); assert.deepEqual([...s.step([hand(1, true), hand(0, false)], at, [true, false], y)], [false, false]); assert.deepEqual([...s.step([hand(1, true), hand(0, false)], at, [false, false], LOBBY.below + 100)], [false, false]); assert.equal(log.length, 2);
});

test('the web takes the monkey in front, not the one behind it that you aim at a little better', () => {
  const pick = (cfg, x) => { const { c, n } = room(), two = twoWebs(cfg), { rig, w } = Object.values(rigs)[0], size = 0.9 * w.fit, far = c.addNpc({ x: n.p.x, z: n.p.z - 6, h: w.height * size, speed: 0, yaw: 0, rig, size }), o = (c.npcs.reverse(), v(n.p.x + x, n.p.y, n.p.z + 8)), f = createFetch(c, createCarry(c, CONFIG.weapons), F.webFetch, () => {}, F.pullFree, F.folkPull, createGrab(c, F.folkGrab, () => {}, null, true, two), two), l = Math.hypot(far.p.x - o.x, far.p.y - o.y, far.p.z - o.z), h = { connected: true, gripPos: o, gripDown: false, triggerDown: false, triggerPressed: false, aimOrigin: o, aimDir: v((far.p.x - o.x) / l, (far.p.y - o.y) / l, (far.p.z - o.z) / l) }; f.input(1, h, true, v(0, 0, 0)); const got = f.hands[1].aim; return got === n.bait ? 'front' : got === far.bait ? 'behind' : 'none'; };
  const off = { ...CONFIG, features: { ...CONFIG.features, webFront: false } }; assert.equal(pick(off, 0.5), 'behind', 'before'); assert.equal(pick(CONFIG, 0.5), 'front'); assert.equal(pick(CONFIG, 5), 'behind', 'the front one is far beside: the one you point at');
});

test('a builder who is hit: his tools lie on the ground, his bench stays, cracks and sparks are no tools', () => {
  const one = (x, y, z, s = 1) => [s, 0, 0, x, 0, s, 0, y, 0, 0, s, z], rows = 30, pose = new Float32Array(rows * 36); for (let r = 0; r < rows; r++) { pose.set(one(0, 0, 0), r * 36); pose.set(one(0.2, 0.4 + 0.1 * Math.sin(r), 0.3), r * 36 + 12); pose.set(one(0, 0, 0, r / rows), r * 36 + 24); }
  const pos = [], bone = [], wei = []; for (const b of [0, 1, 2]) for (const x of [-0.05, 0.05]) for (const y of [0, 0.4]) for (const z of [-0.03, 0.03]) { pos.push(x, y, z); bone.push(b, 0, 0, 0); wei.push(1, 0, 0, 0); }
  const { row, moves } = fallenRow(pose, rows, 3, { pos: Float32Array.from(pos), bone, wei }); assert.deepEqual(moves, [1]); assert.deepEqual([...row.slice(0, 12)], one(0, 0, 0));
  const y = []; for (let k = 24; k < 48; k += 3) y.push(row[16] * pos[k] + row[17] * pos[k + 1] + row[18] * pos[k + 2] + row[19]); assert.ok(Math.min(...y) > 0 && Math.min(...y) < 0.02, 'lies on the ground'); assert.ok(Math.max(...y) < 0.1, 'on its side'); assert.equal(fallen(0), 0); assert.equal(fallen(1), 1); assert.ok(fallen(0.5) < 0.5);
});

test('too slow: first fewer points in the picture, only then fewer things', () => {
  const p = makePace(); for (let k = 0; k < 45 * 9; k++) p.step(1 / 45); assert.ok(p.sharp < 1); assert.equal(p.scale, 1); for (let k = 0; k < 45 * 40; k++) p.step(1 / 45); assert.equal(p.sharp, PACE.sharp.at(-1)); assert.ok(p.scale < 1);
  const got = [], view = { requestViewportScale: (s) => got.push(s) }; assert.equal(lessSharp({ getViewerPose: () => ({ views: [view, view] }) }, {}, 0.8), true); assert.deepEqual(got, [0.8, 0.8]); assert.equal(lessSharp({ getViewerPose: () => ({ views: [{}] }) }, {}, 0.8), false);
});
test('?mode=v27: none of it', () => { for (const n of ['trueTouch', 'workTools', 'webFront']) { assert.equal(CONFIG.features[n], true); assert.equal(featureOn({ ...CONFIG, v27Mode: true }, n), false); } });
test('you start looking where you should (the mall): the tracking space is turned, once, and a headset that cannot is left alone', () => {
  const set = [], base = { getOffsetReferenceSpace: (t) => t }, T = class { constructor(p, o) { this.o = o; } }, xr = { getReferenceSpace: () => base, setReferenceSpace: (s) => set.push(s) };
  assert.equal(startFacing(xr, -Math.PI / 2, T), true); const q = set[0].o, a = -2 * Math.atan2(q.y, q.w), ahead = [-Math.sin(a), -Math.cos(a)]; assert.ok(Math.abs(ahead[0] - 1) < 1e-9 && Math.abs(ahead[1]) < 1e-9, 'ahead = +x'); assert.equal(startFacing(xr, 0, T), false); assert.equal(startFacing({ getReferenceSpace: () => ({}) }, 1, T), false); assert.equal(set.length, 1);
});
