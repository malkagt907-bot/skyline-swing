// v91: the hand on the skin, weapons that do not go through a monkey, nobody complains, wrist armour without cracks.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { rigs } from './folkRigs.mjs'; import { room } from './v90cases.mjs'; import { CONFIG } from '../src/config.js'; import { featureOn } from '../src/physics/features.js';
import { createGrab } from '../src/weapons/grab.js'; import { createContact, ballsOf } from '../src/weapons/contact.js'; import { inside, skinNear, toHand } from '../src/weapons/bodyGrip.js'; import { createMind } from '../src/weapons/mind.js'; import { WEAPONS } from '../src/weapons/specs.js'; import { closeHoles } from '../src/render/closeHoles.js';
const F = CONFIG.featureValues, DT = 1 / 72, fist = ['index', 'middle', 'pinky', 'thumb'].flatMap((k) => CONFIG.handClosed[k]), PALM = { ...F.folkPalm, fist }, S = Math.SQRT1_2, AHEAD = { x: -S, y: 0, z: 0, w: S }, SIDE = { x: 0, y: 0, z: S, w: S };
const GUN = { min: [-0.02, -0.1, -0.35], max: [0.02, 0.08, 0.1] };
const quat = (X, Y, Z) => { const m = [X, Y, Z], t = X[0] + Y[1] + Z[2]; if (t > 0) { const s = Math.sqrt(t + 1) * 2; return { w: s / 4, x: (Y[2] - Z[1]) / s, y: (Z[0] - X[2]) / s, z: (X[1] - Y[0]) / s }; } const i = X[0] > Y[1] && X[0] > Z[2] ? 0 : Y[1] > Z[2] ? 1 : 2, j = (i + 1) % 3, k = (i + 2) % 3, s = Math.sqrt(1 + m[i][i] - m[j][j] - m[k][k]) * 2, q = { w: (m[j][k] - m[k][j]) / s }; q['xyz'[i]] = s / 4; q['xyz'[j]] = (m[j][i] + m[i][j]) / s; q['xyz'[k]] = (m[k][i] + m[i][k]) / s; return q; };
/** The drawn hand as render/playerModel.js answers: palm to the skin, fingers up. */
function draw(L, at, side) { const n = [L.n.x, L.n.y, L.n.z], f = [0, 1, 0].map((v, i) => v - n[1] * n[i]); let l = Math.hypot(...f); if (l < 0.3) { f[0] = -n[0] * n[2]; f[1] = -n[1] * n[2]; f[2] = 1 - n[2] * n[2]; l = Math.hypot(...f); } const X = n.map((v) => v * side), Y = f.map((v) => -v / l), Z = [X[1] * Y[2] - X[2] * Y[1], X[2] * Y[0] - X[0] * Y[2], X[0] * Y[1] - X[1] * Y[0]]; Object.assign(L.q, quat(X, Y, Z)); Object.assign(L.pad, at); L.k = 1; L.side = side; L.set = true; }

test('a hand that holds a monkey lies on its skin: palm and fingers no deeper than a press into the fur', () => {
  for (const [where, x, y, z] of [['chest', 0, 0.05, 0.3], ['side', 0.3, 0.1, 0], ['face', 0.05, 0.3, 0.4]]) for (const side of [1, -1]) {
    const { c, n, run } = room(), r = rigs[n.name], g = createGrab(c, F.folkGrab, () => {}, PALM), i = side > 0 ? 1 : 0, s = c.bodies.place(n).spotAt(n.p.x + x, n.p.y + y, n.p.z + z), at = { x: s.x + s.nx * 0.03, y: s.y + s.ny * 0.03, z: s.z + s.nz * 0.03 }; n.skin = { pos: r.pos, bone: r.bone, wei: r.wei };
    draw(g.hands[i].lay, at, side); assert.ok(g.give(i, n) ?? g.hands[i].hold, where); const L = g.hands[i].lay; assert.ok(L.on); run(1.2, (dt) => { draw(L, at, side); g.hold(i, { trigger: 0, grip: 1, gripDown: true, connected: true, gripPos: at }, dt, at, null, false); });
    assert.ok(g.holds(i), where + ' held'); draw(L, at, side); const e = g.hands[i].hold, o = n.body.world(e.part, e.l, {}), P = toHand(skinNear(n.skin, n.body, o, 0.24).pts, { x: at.x, y: at.y, z: at.z }, L.q, side, 1), d = inside(P, 0, L.curls, 1);
    assert.ok(d.palm < 0.02, `${where} ${side} palm ${(d.palm * 1000).toFixed(0)} mm`); assert.ok(d.finger < 0.012, `${where} ${side} fingers ${(d.finger * 1000).toFixed(0)} mm`);
  }
});
/** The weapon goes at the monkey with v m/s; how deep it ends in the skin (m). */
function press(name, q, v, held, solid = true, chop = null) {
  const { c, n, run } = room(), sizes = { pistol: GUN, ak47: GUN }, H = (c.bodies.how.chop = chop, c.createHand()), con = createContact(c, sizes, F.folkSolid), p = { x: q === SIDE ? 0.3 : 0.02, y: n.p.y + 0.05, z: 0.8 }; H.take(name); let h = null; if (held) { h = c.bodies.seize(n, { x: 0, y: n.p.y + 0.2, z: -0.15 }); run(0.8, () => { h.left = DT; }); }
  const u = () => { if (h) h.left = DT; n.body.touch.length = 0; H.update(DT, p, q, false); if (solid) con.update(DT, [H, { W: null }]); }; run(0.2, u); let deep = 0; const balls = ballsOf(H.W, sizes[name], F.folkSolid), rot = (b) => { const t = c.bodies; return t && [q.w, q.x, q.y, q.z] && b; };
  run(0.75 / v, () => { p.z -= v * DT; u(); }); run(0.2, u); const b = c.bodies.place(n); for (const [x, y, z] of balls) { const tx = 2 * (q.y * z - q.z * y), ty = 2 * (q.z * x - q.x * z), tz = 2 * (q.x * y - q.y * x), s = b.spotAt(p.x + x + q.w * tx + q.y * tz - q.z * ty, p.y + y + q.w * ty + q.z * tx - q.x * tz, p.z + z + q.w * tz + q.x * ty - q.y * tx); deep = Math.max(deep, -s.d); } return { deep, n, c };
}
test('a gun, a bat and a blade moved sideways push the monkey instead of going through it', () => {
  for (const [name, q] of [['ak47', { x: 0, y: 0, z: 0, w: 1 }], ['baseball_bat', SIDE], ['crowbar', SIDE], ['katana', SIDE]]) for (const held of [false, true]) { const W0 = WEAPONS[name]; const now = press(name, q, 0.8, held), old = press(name, q, 0.8, held, false); assert.ok(now.deep < 0.03, `${name} ${held} ${now.deep.toFixed(3)} m, without ${old.deep.toFixed(3)}`); assert.ok(old.deep >= now.deep, name); if (W0.use === 'gun') assert.ok(old.deep > 0.05, name + ' was in it'); }
});
test('every weapon with a point still goes in and sticks', () => {
  const l = Object.keys(WEAPONS).filter((k) => WEAPONS[k].stab); assert.ok(l.length >= 5, l.join()); for (const name of l) for (const held of [false, true]) { const r = press(name, AHEAD, 0.8, held); assert.equal(r.n.body.pins.length, 1, `${name} ${held}`); }
});
test('hitQuiet: nobody speaks because of a hit, hello stays', () => {
  for (const quiet of [false, true]) { const said = [], { c, n, run } = room(), m = createMind(() => c.npcs, { ...F.folkHuman, hitQuiet: quiet }, { speak: (k, l) => { said.push(l); return true; }, hush() {} }, () => 0.5), eye = { x: 0, y: 1, z: 1.2 }; const live = (s) => run(s, (dt) => m.update(dt, eye, { x: 0, y: 0, z: 0 })); live(3); assert.ok(said.length, 'hello'); said.length = 0; for (let k = 0; k < 5; k++) { c.hurt(n, { dmg: 8, push: { x: 0, y: 0, z: -2 }, at: { ...n.p } }); live(1); } live(20); assert.equal(said.some((l) => /ouch|up|back|friend/.test(l)), !quiet, said.join()); }
});
test('the cracks in the wrist armour are closed, both sides', () => {
  const b = fs.readFileSync(new URL('../assets/monkey.glb', import.meta.url)), jl = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + jl)), at = 28 + jl, T = { 5126: Float32Array, 5123: Uint16Array, 5125: Uint32Array };
  const read = (i) => { const a = j.accessors[i], v = j.bufferViews[a.bufferView], n = a.type === 'VEC3' ? 3 : 1, A = T[a.componentType], z = A.BYTES_PER_ELEMENT, st = v.byteStride || n * z, out = []; for (let k = 0; k < a.count * n; k++) { const o = b.byteOffset + at + (v.byteOffset || 0) + (a.byteOffset || 0) + Math.floor(k / n) * st + (k % n) * z; out.push(new A(b.buffer.slice(o, o + z))[0]); } return out; };
  for (const s of ['L', 'R']) { const P = j.meshes[j.nodes.find((n) => n.name === 'Gauntlet_' + s).mesh].primitives[0], pos = read(P.attributes.POSITION), idx = read(P.indices), r = closeHoles(pos, idx); assert.ok(r.loops > 10); assert.equal(closeHoles(pos, [...idx, ...r.tris.flat()]).loops, 0); }
});
test('cleaver and axe go in with the edge and stay, also with contact.js', () => {
  for (const name of ['cleaver', 'axe']) for (const held of [false, true]) { const r = press(name, { x: 0, y: 0, z: 0, w: 1 }, 2, held, true, F.folkChop); assert.equal(r.n.body.pins.length, 1, `${name} ${held}`); }
});
test('own switches, off in v27', () => { for (const k of ['folkPalm', 'folkQuiet', 'folkSolid']) { assert.equal(featureOn(CONFIG, k), true, k); assert.equal(featureOn({ ...CONFIG, v27Mode: true }, k), false, k); } });
test('an open hand that reaches into a monkey is drawn on its skin, a hand away from it is not moved', () => {
  const { c, n } = room(), g = createGrab(c, F.folkGrab, () => {}, PALM), L = g.hands[1].lay, s = { ...c.bodies.place(n).spotAt(n.p.x, n.p.y + 0.05, n.p.z + 0.4) }, at = (d) => ({ x: s.x + s.nx * d, y: s.y + s.ny * d, z: s.z + s.nz * d }), deep = (p) => n.body.spotAt(p.x + L.off.x, p.y + L.off.y, p.z + L.off.z).d;
  draw({ ...L, n: { x: s.nx, y: s.ny, z: s.nz }, q: L.q, pad: L.pad }, at(0), 1); L.set = true; const p = at(-0.06); assert.ok(n.body.spotAt(p.x, p.y, p.z).d < -0.05); g.rest(1, p, true); assert.ok(deep(p) > -0.008, `${deep(p)}`); g.rest(1, at(0.4), true); assert.equal(Math.hypot(L.off.x, L.off.y, L.off.z), 0); g.rest(1, p, false); assert.equal(L.off.x, 0);
});
