// v84 (user, BattleGlide video: "throw it, then the web, pull it, and it comes to my hand"): an empty hand shoots its web at a loose weapon,
// a pull of the arm brings it flying into that hand. Lying, flying, a live grenade, a blade stuck in the ground (needs a harder pull): all the same.
// PURE (no three.js). Your own movement is never touched: this web only moves the weapon. Numbers: CONFIG.featureValues.webFetch.
import { WEAPONS } from './specs.js';

const len = (a) => Math.hypot(a.x, a.y, a.z);

/** on(what, hand, item): 'stick' (the web is on it), 'tug' (pulled, but it is stuck too hard), 'pull' (it comes), 'lost'. */
export function createFetch(combat, carry, C, on = () => {}) {
  const hands = [0, 1].map(() => ({ aim: null, item: null, age: 0, reach: 0, rope: 0, tug: 0, trail: [], clock: 0, web: { active: false, visualAnchor: { x: 0, y: 0, z: 0 }, normal: { x: 0, y: 1, z: 0 }, nWraps: 0, wraps: [], net: 0.35, taut: true, length: 0, tension: 20 } }));
  const busy = [false, false];

  /** The loose weapon this hand points at: the one nearest to the line, never through a wall. */
  function target(h) {
    const o = h.aimOrigin, d = h.aimDir; let best = null, least = 1;
    for (const i of combat.items) {
      if (i.dead || !WEAPONS[i.name] || i.fetch || i.t < 0.12) continue;
      const x = i.p.x - o.x, y = i.p.y - o.y, z = i.p.z - o.z, l = Math.hypot(x, y, z); if (l < C.near || l > C.far) continue;
      const off = Math.acos(Math.max(-1, Math.min(1, (x * d.x + y * d.y + z * d.z) / l))) / Math.min(C.coneMost, Math.max(C.cone, Math.atan(C.wide / l))); if (off >= least) continue;
      const w = combat.cast(o, { x: x / l, y: y / l, z: z / l }, l); if (w && w.t < l - 0.4) continue;
      least = off; best = i;
    }
    return best;
  }
  function drop(k) { k.item = null; k.web.active = false; }

  /** Before the building webs. free[i] = nothing else is on this hand (no weapon, no web, not on the menu). busy[i] afterwards: this Trigger is taken. */
  function input(i, h, free) {
    const k = hands[i]; k.aim = null;
    if (k.item && (!h.connected || k.item.dead || !free)) { if (k.item.fetch?.k === k) k.item.fetch = null; drop(k); }
    if (!k.item && free && h.connected) {
      k.aim = target(h);
      if (k.aim && h.triggerPressed) { k.item = k.aim; k.aim = null; k.age = 0; k.trail.length = 0; k.clock = 0; k.reach = -1; k.pulled = false; on('stick', i, k.item); }
    } else if (k.item && !h.triggerDown && !k.pulled) drop(k);   // let go before you pulled: the web comes off
    busy[i] = !!(k.item || k.aim); return busy[i];
  }

  /** After the movement. at = the hand in the world, q = how the weapon should lie in it, vel = your speed. Before combat.step. */
  function hold(i, h, dt, at, q, vel) {
    const k = hands[i], n = k.item; if (!n || dt <= 0) return; k.age += dt; k.clock += dt;
    const x = n.p.x - at.x, y = n.p.y - at.y, z = n.p.z - at.z, l = Math.hypot(x, y, z) || 1e-6; if (k.reach < 0) { k.reach = l; k.rope = l; }
    k.web.active = h.triggerDown || k.age < 0.15; Object.assign(k.web.visualAnchor, n.p); k.web.length = l;
    if (k.pulled) {
      if (!n.fetch) { on('lost', i, n); drop(k); return; }   // something was in the way: it falls
      Object.assign(n.fetch.to, at); Object.assign(n.fetch.move, vel); n.fetch.q = q;
      if (n.fetch.here) { const g = n; drop(k); g.dead = true; carry.give(i, g); }
      return;
    }
    // your arm, measured against your own body
    k.trail.push({ x: h.gripPos.x, y: h.gripPos.y, z: h.gripPos.z, t: k.clock }); while (k.trail.length > 2 && k.clock - k.trail[0].t > C.over) k.trail.shift();
    const a = k.trail[0], T = k.clock - a.t; k.tug -= dt; if (k.age < k.reach / C.fly) return;   // the web is still on its way
    const mx = h.gripPos.x - a.x, my = h.gripPos.y - a.y, mz = h.gripPos.z - a.z, back = -(mx * x + my * y + mz * z) / l + Math.max(0, my) * C.upToo, s = T > 0.02 ? back / T : 0;
    if (back > C.way && s > C.from) {
      if (n.stuck && s < C.fromStuck) { if (k.tug <= 0) { k.tug = 0.35; on('tug', i, n); } }
      else { Object.assign(n, { stuck: false, npc: null, rest: false, calm: 0, dart: false, how: 'bounce', hits: [], t: 0 }); n.fetch = { k, to: { ...at }, move: { ...vel }, q, v: C.start + s, top: Math.max(C.top, l * C.topPerM), t: 0, here: false }; k.pulled = true; on('pull', i, n); return; }
    }
    // you go away with it on the web: it comes along behind you
    if (l > k.rope + 0.6 && !n.stuck) { const v = Math.min(25, (l - k.rope) * 6); Object.assign(n, { rest: false, calm: 0, how: 'bounce', dart: false }); n.vel.x = -x / l * v; n.vel.y = -y / l * v; n.vel.z = -z / l * v; } else k.rope = Math.max(k.rope, n.stuck ? l : 0);
  }
  return { hands, busy, input, hold, target };
}
