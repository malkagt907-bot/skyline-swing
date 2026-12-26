// v84 (user, BattleGlide video: "throw it, then the web, pull it, and it comes to my hand"): an empty hand shoots its web at a loose weapon,
// a pull of the arm brings it flying into that hand. Lying, flying, a live grenade, a blade stuck in the ground (needs a harder pull): all the same.
// PURE (no three.js). Your own movement is never touched: this web only moves the weapon. Numbers: CONFIG.featureValues.webFetch.
import { WEAPONS, RULES } from './specs.js';

const len = (a) => Math.hypot(a.x, a.y, a.z);

/** on(what, hand, item): 'stick' (the web is on it), 'tug' (pulled, but it is stuck too hard), 'pull' (it comes), 'lost'. */
/** free (v87, CONFIG.featureValues.pullFree) or null: it lies still until you pull, and flies on past you when you let go of the web on the way. */
export function createFetch(combat, carry, C, on = () => {}, free = null) {
  const hands = [0, 1].map(() => ({ aim: null, item: null, age: 0, reach: 0, rope: 0, tug: 0, trail: [], clock: 0, web: { active: false, visualAnchor: { x: 0, y: 0, z: 0 }, onWeapon: true, normal: { x: 0, y: 1, z: 0 }, nWraps: 0, wraps: [], net: 0.35, taut: true, length: 0, tension: 20 } }));
  const busy = [false, false];

  /** The loose weapon this hand points at: the one nearest to the line, never through a wall. v86: once marked it stays marked (stay = the one
   *  before: a wider cone); while you fly fast you must point better, so that your swing webs still go to the buildings. */
  function target(h, stay = null, speed = 0) {
    const tight = speed > C.flying ? 0.5 : 1;
    const o = h.aimOrigin, d = h.aimDir; let best = null, least = 1;
    for (const i of combat.items) {
      if (i.dead || !WEAPONS[i.name] || i.fetch || i.t < 0.12) continue;
      const x = i.p.x - o.x, y = i.p.y - o.y, z = i.p.z - o.z, l = Math.hypot(x, y, z); if (l < C.near || l > C.far) continue;
      const off = Math.acos(Math.max(-1, Math.min(1, (x * d.x + y * d.y + z * d.z) / l))) / Math.min(C.coneMost, Math.max(C.cone, Math.atan(C.wide / l))) / tight / (i === stay ? C.stay : 1); if (off >= least) continue;
      const w = combat.cast(o, { x: x / l, y: y / l, z: z / l }, l); if (w && w.t < l - 0.4) continue;
      least = off; best = i;
    }
    return best;
  }
  function drop(k) { if (k.item && k.item.hover?.k === k) k.item.hover = null; k.item = null; k.web.active = false; }

  /** Before the building webs. free[i] = nothing else is on this hand (no weapon, no web, not on the menu). busy[i] afterwards: this Trigger is taken. */
  function input(i, h, free, speed = 0) {
    const k = hands[i], was = k.aim; k.aim = null;
    if (k.item && (!h.connected || k.item.dead || !free)) { if (k.item.fetch?.k === k) k.item.fetch = null; drop(k); }
    if (!k.item && free && h.connected) {
      k.aim = target(h, was, speed);
      if (k.aim && h.triggerPressed) { k.item = k.aim; k.aim = null; k.age = 0; k.trail.length = 0; k.clock = 0; k.reach = -1; k.pulled = false; on('stick', i, k.item); }
    } else if (free && k.pulled && k.item.fetch?.k === k && !h.triggerDown) {   // let go on the way: no hand gets it, it flies on with the speed it has
      const n = k.item, f = n.fetch; if (Math.hypot(f.to.x - n.p.x, f.to.y - n.p.y, f.to.z - n.p.z) < free.late) f.here = true; else { n.fetch = null; n.t = 0; on('free', i, n); drop(k); }
    } else if (k.item && !h.triggerDown && !k.pulled) drop(k);   // let go before you pulled: the web comes off
    busy[i] = !!(k.item || k.aim); return busy[i];
  }

  /** After the movement. at = the hand in the world, q = how the weapon should lie in it, vel = your speed. Before combat.step. */
  function hold(i, h, dt, at, q, vel) {
    const k = hands[i], n = k.item; if (!n || dt <= 0) return; k.age += dt; k.clock += dt;
    const x = n.p.x - at.x, y = n.p.y - at.y, z = n.p.z - at.z, l = Math.hypot(x, y, z) || 1e-6; if (k.reach < 0) { k.reach = l; k.rope = l; }
    k.web.active = h.triggerDown || k.age < 0.15; stick(k, at);
    if (k.pulled) {
      if (!n.fetch) { on('lost', i, n); drop(k); return; }   // something was in the way: it falls
      if (free && n.fetch.t < free.read) {   // your arm is still getting quicker: a hard yank is a hard throw
        k.trail.push({ x: h.gripPos.x, y: h.gripPos.y, z: h.gripPos.z, t: k.clock }); while (k.trail.length > 2 && k.clock - k.trail[0].t > C.over) k.trail.shift();
        const a = k.trail[0], T = k.clock - a.t; if (T > 0.02) n.fetch.top = Math.max(n.fetch.top, Math.min(free.most, n.fetch.base * hardness(Math.hypot(h.gripPos.x - a.x, h.gripPos.y - a.y, h.gripPos.z - a.z) / T)));
      }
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
      else { Object.assign(n, { stuck: false, npc: null, inPan: null, rest: false, calm: 0, dart: false, how: 'bounce', hits: [], t: 0 }); n.hover = null; n.fetch = { k, to: { ...at }, move: { ...vel }, q, v: C.start + s, top: Math.max(C.top, l * C.topPerM), t: 0, here: false }; if (free) launch(n, n.fetch, x / l, y / l, z / l, l, s, vel); k.pulled = true; on('pull', i, n); return; }
    }
    if (free) {   // v87: it lies where it lies (or flies on as it was thrown); a flying one takes the web along, only you going away drags it
      const o = n.rest || n.stuck ? 0 : (n.vel.x * x + n.vel.y * y + n.vel.z * z) / l; if (o > 0) k.rope += o * dt;
    } else
    // v86: the web has it: it lifts off the floor and hangs there (a stuck blade stays where it is)
    if (!n.stuck && !n.hover) { Object.assign(n, { rest: false, calm: 0, dart: false, how: 'bounce', npc: null }); n.hover = { k, y: n.p.y + C.hover }; }
    // you go away with it on the web: it comes along behind you
    if (l > k.rope + 0.6 && !n.stuck) { const v = Math.min(25, (l - k.rope) * 6); Object.assign(n, { rest: false, calm: 0, how: 'bounce', dart: false }); n.vel.x = -x / l * v; n.vel.y = -y / l * v; n.vel.z = -z / l * v; } else k.rope = Math.max(k.rope, n.stuck ? l : 0);
  }
  const hardness = (arm) => Math.max(free.soft, Math.min(free.hard, 0.6 + arm * 0.15));
  /** The yank: one push towards your hand, harder when your arm is quicker, and it starts to tumble. ux, uy, uz = from the hand to the weapon. */
  function launch(n, f, ux, uy, uz, l, arm, vel) {
    const hard = hardness(arm); f.free = free; f.base = Math.max(free.top, l * free.topPerM); f.top = Math.min(free.most, f.base * hard); f.v = Math.max(free.start, f.top * free.startToo);
    const up = Math.min(free.loft, RULES.gravity * l / f.v / 2), side = Math.hypot(ux, uz) || 1, a = free.spin * hard; n.vel.x = vel.x - ux * f.v; n.vel.y = vel.y - uy * f.v + up; n.vel.z = vel.z - uz * f.v;
    n.w.x = -uz / side * a; n.w.y = a * 0.25; n.w.z = ux / side * a;
  }
  /** The web's end sits on the weapon as it is drawn, whatever it does. at = the hand in the world. */
  function stick(k, at) {
    const n = k.item, w = k.web; if (!n) return; Object.assign(w.visualAnchor, n.p); const x = at.x - n.p.x, y = at.y - n.p.y, z = at.z - n.p.z, l = Math.hypot(x, y, z) || 1; w.length = l; w.normal.x = x / l; w.normal.y = y / l; w.normal.z = z / l;
  }
  /** After combat.step: the weapons have moved. */
  function follow(at) { for (let i = 0; i < 2; i++) stick(hands[i], at[i]); }
  /** What the crosshair of this hand sits on: the weapon it points at or has on its web. */
  const marked = (i) => { const k = hands[i], n = k.aim || (k.pulled ? null : k.item); return n && !n.dead ? n : null; };
  return { hands, busy, input, hold, target, follow, marked };
}
