// How a monkey behaves in your hands, measured like in the user's video (docs/VIDEO_ANALYSIS_v90_copy_npc.md): node tests/v90cases.mjs [old]
// A knife is pushed in with slow and quick hands, stays in, comes out; a held body is moved about and has to come to rest. "old" = v89.
import { rigs } from './folkRigs.mjs'; import { createCombat } from '../src/weapons/combat.js'; import { CONFIG } from '../src/config.js'; import { copyOf } from '../src/weapons/copy.js';
const F = CONFIG.featureValues, DT = 1 / 72, name = process.env.WHO || Object.keys(rigs)[0], { rig, w } = rigs[name], len = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
/** More switches for copyOf (v96: { through: true, firm: true }). */
room.more = {};
export function room(old = false, on = () => {}) {
  const o = old ? { doll: F.folkDoll, blade: F.folkBlade } : copyOf(F, { stab: true, heavy: true, stay: true, blood: true, ...room.more }), c = createCombat({ boxes: [], sizes: {}, on, random: () => 0.5, drop: CONFIG.weapons.drop, floor: 0, doll: o.doll, blade: o.blade, hands: F.folkGrab }), size = 0.9 * w.fit, n = c.addNpc({ name, x: 0, z: 0, h: w.height * size, speed: 0, yaw: 0, rig, size }); let left = 0;
  const run = (s, f) => { for (let t = 0; t < s; t += DT) { f?.(DT, t); left += DT; while (left > 1 / 120) { left -= 1 / 120; c.step(1 / 120); } } }; run(0.3); return { c, n, run };
}
/** The knife goes at the belly with v m/s (blade first), rests, comes out with vo. */
export function stab(v, vo = v, old = false, held = false, weapon = 'combat_knife') {
  const log = [], { c, n, run } = room(old, (e) => log.push(e.type)), H = c.createHand(), q = { x: -Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 }, p = { x: 0.02, y: n.p.y - 0.03, z: 0.75 }; H.take(weapon); let h = null;
  if (held) { h = c.bodies.seize(n, { x: 0.1, y: n.p.y + 0.15, z: -0.15 }); run(0.8, () => { h.left = DT; }); p.y = n.p.y - 0.03; }
  const upd = () => { H.update(DT, p, q, false); if (h) h.left = DT; }; run(0.3, upd); const start = { ...n.p }, skin = () => { const s = c.bodies.place(n).spotAt(p.x, p.y, p.z); return s.d; };
  let t = 0; while (t < 4 && p.z > start.z + 0.02 && skin() > 0.06) { run(DT, () => { p.z -= v * DT; upd(); }); t += DT; }
  const inside = n.body.pins.length === 1, moved = len(n.p, start), hand = skin(); run(0.5, upd); const stays = n.body.pins.length === 1, at = { ...n.p }; let k = 0; run(0.45 / vo, () => { p.z += vo * DT; upd(); }); k = n.body.pins.length; return { inside, moved, hand, stays, out: stays && !k, dragged: len(n.p, at), log, n, c, H };
}
/** Held by a shoulder, the hand moves 0.5 m aside in 0.35 s and stops: how long until the limbs are calm, how far they swing on. */
export function calm(old = false) {
  const { c, n, run } = room(old), h = c.bodies.seize(n, { x: 0.12, y: n.p.y + 0.15, z: 0.05 }), b = n.body; run(1.2, () => { h.left = DT; h.to.y = Math.min(0.95, h.to.y + DT); }); const x0 = h.to.x; run(0.35, () => { h.left = DT; h.to.x += 0.5 / 0.35 * DT; }); let last = 0, T = 0, most = 0; run(4, () => { h.left = DT; T += DT; let s = 0; for (let i = 0; i < 9; i++) s = Math.max(s, Math.hypot(b.V[i * 3], b.V[i * 3 + 1], b.V[i * 3 + 2])); if (s > 0.25) last = T; if (T > 0.3) most = Math.max(most, s); }); return { calm: last, most };
}
if (process.argv[1].endsWith('v90cases.mjs')) for (const old of [true, false]) {
  console.log(old ? '--- v89' : '--- now'); for (const held of [false, true]) for (const v of [0.2, 0.5, 1, 2, 4]) { const r = stab(v, Math.max(0.5, v), old, held); console.log(held ? 'held' : 'free', v, 'm/s | goes in', r.inside, '| body pushed', r.moved.toFixed(2), 'm | hand to skin', r.hand.toFixed(2), '| stays in', r.stays, '| out', r.out, '| dragged', r.dragged.toFixed(2)); }
  console.log('held body calm after', calm(old));
}
