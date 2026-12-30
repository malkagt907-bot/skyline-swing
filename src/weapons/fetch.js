// v84 (user, BattleGlide video: "throw it, then the web, pull it, and it comes to my hand"): an empty hand shoots its web at a loose weapon,
// a pull of the arm brings it flying into that hand. Lying, flying, a live grenade, a blade stuck in the ground (needs a harder pull): all the same.
// PURE (no three.js). Your own movement is never touched: this web only moves the weapon. Numbers: CONFIG.featureValues.webFetch.
import { WEAPONS, RULES } from './specs.js';
import { tossSpeed } from '../physics/goTo.js';

const len = (a) => Math.hypot(a.x, a.y, a.z);

/** on(what, hand, item): 'stick' (the web is on it), 'tug' (pulled, but it is stuck too hard), 'pull' (it comes), 'lost'. */
/** free (v87, CONFIG.featureValues.pullFree) or null: it lies still until you pull, and flies on past you when you let go of the web on the way. */
/** body (CONFIG.featureValues.folkPull) or null: monkeys can be pulled too, by the same rules, into grab (grab.js). What hangs on the web is then their `bait` (bodies.js): a point on the skin. */
/** two (v94, CONFIG.featureValues.folkTwoWebs) or null: one web on a monkey + haul = on('go'): YOU fly to it; both webs + haul = it is thrown to you and flies on past; it never sticks to a hand. The webs stay on while the Triggers are held. */
/** v100 (CONFIG.featureValues.pullTrue): the end of the throw hangs on your BODY (in front of your chest), not on your hands: hands held up kept the monkey over your head. */
export function createFetch(combat, carry, C, on = () => {}, free = null, body = null, grab = null, two = null) {
  if (body && two) body = { ...body, bodyFar: two.webFar };
  const F = body && free && grab ? { ...free, start: body.bodyStart, top: body.bodyTop, topPerM: body.bodyPerM, most: body.bodyMost, loft: body.bodyLoft, grab: body.bodyCatch } : null, B = combat.bodies;
  const hands = [0, 1].map(() => ({ aim: null, item: null, age: 0, reach: 0, rope: 0, tug: 0, trail: [], clock: 0, web: { active: false, visualAnchor: { x: 0, y: 0, z: 0 }, onWeapon: true, normal: { x: 0, y: 1, z: 0 }, nWraps: 0, wraps: [], net: 0.35, taut: true, length: 0, tension: 20 } }));
  const busy = [false, false]; let look = null;   // v98: look = { head, fwd } (rig-local head, where you look)
  /** v98: how far (rad) your hand may point beside this monkey. u = the way to it. Without looking nobody points exactly. */
  function coneTo(ux, uy, uz, d, speed) {
    const base = C.cone * (speed > C.flying ? 0.5 : 1); if (!two?.blindCone || !look || d.y - uy > two.aroundOver) return base;
    const f = look.fwd, a = Math.acos(Math.max(-1, Math.min(1, (ux * f.x + uy * f.y + uz * f.z) / (Math.hypot(f.x, f.y, f.z) || 1)))), b = Math.max(0, Math.min(1, (a - two.seenTo) / (two.blindFrom - two.seenTo))), fast = speed > C.flying; return Math.max(base, ((fast ? base : two.seenCone) * (1 - b) + two.blindCone * b) * (fast ? 0.6 : 1));
  }
  /** v98: m your arm went to the side of the web (any side, also up). What your own turning does to the hand does not count. */
  function sideways(a, h, ux, uy, uz) {
    const of = (x, y, z) => { const l = x * ux + y * uy + z * uz; return { s: Math.hypot(x - l * ux, y - l * uy, z - l * uz), l }; }, g = h.gripPos, m = of(g.x - a.x, g.y - a.y, g.z - a.z); if (m.l > two.sideBack * m.s) return 0; let s = m.s;
    if (look && a.hx !== undefined) { const t = yawNow() - a.yaw, c = Math.cos(t), n = Math.sin(t), rx = a.x - a.hx, rz = a.z - a.hz; s = Math.min(s, of(g.x - look.head.x - (rx * c + rz * n), g.y - a.y, g.z - look.head.z - (rz * c - rx * n)).s); }
    return s * two.sideHaul;
  }
  const yawNow = () => Math.atan2(look.fwd.x, look.fwd.z);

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
    if (F) for (const n of combat.npcs) {   // a monkey: the spot of its skin nearest to where you point
      if (!n.limps || n.state === 'gone' || n.held || Math.hypot(n.p.x - o.x, n.p.y - o.y, n.p.z - o.z) > body.bodyFar) continue; const x = n.p.x - o.x, y = n.p.y - o.y, z = n.p.z - o.z, l = Math.hypot(x, y, z), i = n.bait, on = hands.some((k) => k.item === i); if (l < C.near + 0.35 || (x * d.x + y * d.y + z * d.z) / l < 0.8) continue;
      const s = on ? B.bait(n) && { d: Math.hypot(d.y * (i.p.z - o.z) - d.z * (i.p.y - o.y), d.z * (i.p.x - o.x) - d.x * (i.p.z - o.z), d.x * (i.p.y - o.y) - d.y * (i.p.x - o.x)) - 0.25 } : B.hook(n, o, d, body.bodyFar) && B.hook.last, off = Math.max(0, Math.atan(Math.max(0, s.d) / l)) / (coneTo(x / l, y / l, z / l, d, speed) * (i === stay ? C.stay : 1)) + 0.02, all = off + (two?.front || 0) * l / body.bodyFar; if (off >= 1 || (best && all >= least)) continue;
      const w = combat.cast(o, { x: x / l, y: y / l, z: z / l }, l); if (w && w.t < l - 0.4) continue; least = all; best = i;
    }
    return best;
  }
  const hidden = (n, h) => { const x = n.p.x - h.aimOrigin.x, y = n.p.y - h.aimOrigin.y, z = n.p.z - h.aimOrigin.z, f = look.fwd; return (x * f.x + y * f.y + z * f.z) / ((Math.hypot(x, y, z) || 1) * (Math.hypot(f.x, f.y, f.z) || 1)) < Math.cos(two.seenTo); };
  function drop(k) { if (k.item && k.item.hover?.k === k) k.item.hover = null; k.item = null; k.web.active = false; }

  /** Before the building webs. idle = nothing else is on this hand (no weapon, no web, not on the menu). busy[i] afterwards: this Trigger is taken. */
  function input(i, h, idle, speed = 0) {
    const k = hands[i], was = k.aim; k.aim = null; if (k.item?.body && (k.item.npc.state === 'gone' || k.item.npc.held)) { k.item.fetch = null; drop(k); }
    if (k.item && (!h.connected || k.item.dead || !idle)) { if (k.item.fetch?.k === k) k.item.fetch = null; drop(k); }
    if (!k.item && idle && h.connected) {
      k.aim = target(h, was, speed);
      if (two?.blindCone && look && k.aim?.body && k.aim !== was && hidden(k.aim, h)) on('feel', i, k.aim);   // one you do not see: your hand feels it
      if (k.aim && h.triggerPressed) { k.item = k.aim; k.aim = null; k.age = 0; k.trail.length = 0; k.clock = 0; k.reach = -1; k.pulled = k.went = k.flew = false; k.since = 9; on('stick', i, k.item); }
    } else if (free && k.pulled && k.item?.fetch?.k === k && !h.triggerDown) {   // let go on the way: no hand gets it, it flies on with the speed it has
      const n = k.item, f = n.fetch, o = hands[1 - i]; if (f.two && o.item === n && o.pulled) { f.k = o; f.two = false; f.hand[i] = null; drop(k); }   // the other web pulls on
      else if (Math.hypot(f.to.x - n.p.x, f.to.y - n.p.y, f.to.z - n.p.z) < free.late && !(n.body && grab.loose && !h.gripDown)) f.here = true;   // (a monkey only if Grip catches it: folkLoose)
      else { n.fetch = null; n.t = 0; on('free', i, n); drop(k); }
    } else if (k.item && !h.triggerDown && (!k.pulled || k.item.body && k.item.fetch?.k !== k)) { if (k.item.fetch?.two) { k.item.fetch.two = false; k.item.fetch.hand[i] = null; } drop(k); }   // let go before you pulled: the web comes off
    busy[i] = !!(k.item || k.aim); return busy[i];
  }

  /** v94: a monkey on the web of hand i. at = the hand, l = how far it is, s = m/s your arm came back (0 = no haul). */
  const mid = { x: 0, y: 0, z: 0 }, v = {}, me = { x: 0, y: 0, z: 0 };
  /** Your eyes in the world (at = this hand there, h = the same hand against your body). */
  const eyes = (h, at) => { me.x = look.head.x + at.x - h.gripPos.x; me.y = look.head.y + at.y - h.gripPos.y; me.z = look.head.z + at.z - h.gripPos.z; return me; };
  /** v100: it is close already: it goes the way your hands go, like a weight on two ropes; it never comes into your face. */
  function swing(k, N, h, at, vel) {
    const a = k.trail[0], T = Math.max(0.02, k.clock - a.t), g = h.gripPos; let x = (g.x - a.x) / T * two.swingGain, y = (g.y - a.y) / T * two.swingGain, z = (g.z - a.z) / T * two.swingGain; const s = Math.hypot(x, y, z), m = s > two.swingMost ? two.swingMost / s : 1; x *= m; z *= m; y = Math.min(two.swingUp, y * m);
    const e = look ? eyes(h, at) : at, dx = N.p.x - e.x, dz = N.p.z - e.z, d = Math.hypot(dx, dz) || 1e-6, into = -(x * dx + z * dz) / d, may = Math.max(0, d - two.swingIn) * 2.5; if (into > may) { x += dx / d * (into - may); z += dz / d * (into - may); }
    v.x = x + vel.x; v.y = y + Math.max(0, vel.y); v.z = z + vel.z; N.send = null; const T0 = N.tossed; B.toss(N, v); if (two.holdOn) { N.tossed = T0; N.send = { t: 9, T: 9, aim: { ...N.p }, vel: { ...vel }, v0: null, stop: null, seen: -9, brake: 0, hang: 0.001, wait: two.holdBack }; }   // v101: the webs bring it back in front of you
  }
  function onWeb(i, k, n, at, l, x, y, z, hauled, s, vel, dt, h) {
    const N = n.npc, o = hands[1 - i], both = o.item === n; k.since = (k.since ?? 9) + dt; k.at = at; if (k.went && k.since > 1.5) k.went = false;
    const S0 = N.send; if (two.swingNear && both && S0 && !(S0.hang > 0) && (l < two.swingNear || S0.brake || S0.T - S0.t < two.lateYank)) hauled = false;   // v100: it is just arriving: let it come
    if (hauled && k.since > two.again) {
      if (!both) { if (!k.went) { k.went = true; k.since = 0; if (l > two.goStop + 0.6) { N.attend = two.goLook; if (two.tugLean && N.state === 'stand') { N.bendV.x -= x / l * two.tugLean * 3; N.bendV.z -= z / l * two.tugLean * 3; } N.yank = hardness(s); on('go', i, n); } else on('tug', i, n); } return; }
      if (two.swingNear && l < two.swingNear) { k.since = o.since = 0; swing(k, N, h, at, vel); k.trail.length = o.trail.length = 0; k.flew = o.flew = true; k.rope = o.rope = Math.max(l, two.leash); on('pull', i, n); return; }
      k.since = o.since = 0; k.went = o.went = false; k.trail.length = o.trail.length = 0; k.flew = o.flew = true; k.rope = o.rope = l;
      const b = o.at || at, a = Math.hypot(x, z) || 1, sx = -z / a, sz = x / a, side = (b.x - at.x) * sx + (b.z - at.z) * sz > 0 ? 1 : -1; mid.x = (at.x + b.x) / 2 + sx * side * two.tossBeside * -1; mid.z = (at.z + b.z) / 2 + sz * side * two.tossBeside * -1; mid.y = Math.max(at.y, b.y) + two.tossOver; if (two.frontStop && look) mid.y = Math.min(mid.y, eyes(h, at).y - two.frontLow + 0.25);   // it passes beside your head, never through it
      if (two.passBeside && look) { const e = eyes(h, at), ex = N.p.x - e.x, ez = N.p.z - e.z, q = Math.hypot(ex, ez) || 1, s1 = (at.x - e.x) * -ez + (at.z - e.z) * ex > 0 ? 1 : -1; mid.x = e.x - ez / q * s1 * two.passBeside; mid.z = e.z + ex / q * s1 * two.passBeside; mid.y = Math.min(mid.y, e.y - two.passLow); }   // v101: measured from your head, not from your hands
      if (two.sendRamp) { B.send(N, mid, hardness(s), vel); on('pull', i, n, hardness(s)); return; }
      tossSpeed(N.p, mid, hardness(s), RULES.gravity, two, v); v.x += vel.x; v.y += Math.max(0, vel.y); v.z += vel.z; B.toss(N, v); on('pull', i, n); return;
    }
    k.rope = Math.max(two.leash, Math.min(k.rope, l)); if (k.went && l < two.goStop + 0.6) { drop(k); return; }   // you are there: the web comes off
    if (N.send && both && o.web.active && k.web.active) {   // v95: both webs still on: this is where it stops (bodies.js guide)
      const S = N.send, b = o.at || at, mx = (at.x + b.x) / 2, mz = (at.z + b.z) / 2, dx = N.p.x - mx, dz = N.p.z - mz, d = Math.hypot(dx, dz) || 1; if (!S.stop || !S.brake) { S.ux = dx / d; S.uz = dz / d; } S.stop ||= {}; S.stop.x = mx + S.ux * two.sendStop; S.stop.y = (at.y + b.y) / 2 - two.sendLow; S.stop.z = mz + S.uz * two.sendStop; if (two.frontStop && look) { const e = eyes(h, at); if (!S.brake) { const f = look.fwd, q = Math.hypot(f.x, f.z) || 1, px = N.p.x - e.x, pz = N.p.z - e.z, r = Math.hypot(px, pz) || 1, ahead = (px * f.x + pz * f.z) / r / q > 0.2; S.ux = ahead ? px / r : f.x / q; S.uz = ahead ? pz / r : f.z / q; } S.stop.x = e.x + S.ux * two.frontStop; S.stop.y = e.y - two.frontLow; S.stop.z = e.z + S.uz * two.frontStop; (S.eye ||= {}).x = e.x; S.eye.y = e.y; S.eye.z = e.z; } S.move = vel; S.seen = combat.time(); return;
    }
    if (!two.sendRamp && k.flew && both && o.web.active && k.web.active && N.state === 'air' && l < two.arrive) {   // both webs still on: it comes to a stop in front of you and sinks down
      const f = Math.min(1, two.arriveBrake * dt), V = N.vel; n.tow = { x: vel.x + (V.x - vel.x) * (1 - f), y: V.y, z: vel.z + (V.z - vel.z) * (1 - f), all: true }; return;
    }
    if (l > k.rope + 0.6 && !k.went) { const w = Math.min(18, two.leashEase ? (l - k.rope - 0.6) * two.leashEase : (l - k.rope) * 6); B.limp(N); n.tow = { x: -x / l * w, y: -y / l * w, z: -z / l * w }; }
  }
  /** After the movement. at = the hand in the world, q = how the weapon should lie in it, vel = your speed. Before combat.step. */
  function hold(i, h, dt, at, q, vel) {
    const k = hands[i], n = k.item; if (!n || dt <= 0) return; k.age += dt; k.clock += dt; if (n.body) { B.bait(n.npc); n.npc.webT = combat.time(); }
    const x = n.p.x - at.x, y = n.p.y - at.y, z = n.p.z - at.z, l = Math.hypot(x, y, z) || 1e-6; if (k.reach < 0) { k.reach = l; k.rope = l; }
    k.web.active = h.triggerDown || k.age < 0.15; stick(k, at);
    if (k.pulled) {
      if (!n.fetch) { on('lost', i, n); drop(k); return; }   // something was in the way: it falls
      if (free && n.fetch.t < free.read) {   // your arm is still getting quicker: a hard yank is a hard throw
        k.trail.push({ x: h.gripPos.x, y: h.gripPos.y, z: h.gripPos.z, t: k.clock }); while (k.trail.length > 2 && k.clock - k.trail[0].t > C.over) k.trail.shift();
        const a = k.trail[0], T = k.clock - a.t; if (T > 0.02) n.fetch.top = Math.max(n.fetch.top, Math.min(n.fetch.free.most, n.fetch.base * hardness(Math.hypot(h.gripPos.x - a.x, h.gripPos.y - a.y, h.gripPos.z - a.z) / T)));
      }
      Object.assign(n.fetch.move, vel); n.fetch.q = q;
      if (n.body) {   // one hand, or the middle between two
        const f = n.fetch, a = (f.hand[i] ||= { x: 0, y: 0, z: 0 }), b = f.hand[1 - i]; Object.assign(a, at); f.to.x = b ? (a.x + b.x) / 2 : a.x; f.to.y = b ? (a.y + b.y) / 2 : a.y; f.to.z = b ? (a.z + b.z) / 2 : a.z;
        if (f.here) { n.fetch = null; for (const j of [i, 1 - i]) { const o = hands[j]; if (j !== i && !(o.item === n && o.pulled && f.hand[j])) continue; drop(o); grab.give(j, n.npc, f.hand[j]); } }
        return;
      }
      Object.assign(n.fetch.to, at);
      if (n.fetch.here) { const g = n; drop(k); g.dead = true; carry.give(i, g); }
      return;
    }
    // your arm, measured against your own body
    k.trail.push({ x: h.gripPos.x, y: h.gripPos.y, z: h.gripPos.z, t: k.clock, ...(look && two?.sideHaul ? { hx: look.head.x, hz: look.head.z, yaw: yawNow() } : null) }); while (k.trail.length > 2 && k.clock - k.trail[0].t > C.over) k.trail.shift();
    const a = k.trail[0], T = k.clock - a.t; k.tug -= dt; if (k.age < k.reach / C.fly) return;   // the web is still on its way
    const mx = h.gripPos.x - a.x, my = h.gripPos.y - a.y, mz = h.gripPos.z - a.z, straight = -(mx * x + my * y + mz * z) / l + Math.max(0, my) * C.upToo, back = n.body && two?.sideHaul ? Math.max(straight, sideways(a, h, x / l, y / l, z / l)) : straight, s = T > 0.02 ? back / T : 0;
    if (n.body && two) { onWeb(i, k, n, at, l, x, y, z, back > C.way && s > C.from, s, vel, dt, h); return; }
    if (back > C.way && s > C.from) {
      if (n.stuck && s < C.fromStuck) { if (k.tug <= 0) { k.tug = 0.35; on('tug', i, n); } }
      else if (n.body) {
        k.pulled = true; on('pull', i, n); if (n.fetch) { const f = n.fetch; f.two = true; f.top = Math.min(F.most, f.top * body.bodyTwo); f.v *= body.bodyTwo; f.hand[i] = { ...at }; return; }
        n.fetch = { k, to: { ...at }, move: { ...vel }, q, v: 0, top: 0, t: 0, here: false, hand: [null, null], two: false }; n.fetch.hand[i] = { ...at }; launch(n, n.fetch, x / l, y / l, z / l, l, s, vel, F); B.limp(n.npc); return;
      }
      else { Object.assign(n, { stuck: false, npc: null, inPan: null, rest: false, calm: 0, dart: false, how: 'bounce', hits: [], t: 0 }); n.hover = null; n.fetch = { k, to: { ...at }, move: { ...vel }, q, v: C.start + s, top: Math.max(C.top, l * C.topPerM), t: 0, here: false }; if (free) launch(n, n.fetch, x / l, y / l, z / l, l, s, vel); k.pulled = true; on('pull', i, n); return; }
    }
    if (free) {   // v87: it lies where it lies (or flies on as it was thrown); a flying one takes the web along, only you going away drags it
      const o = n.rest || n.stuck ? 0 : (n.vel.x * x + n.vel.y * y + n.vel.z * z) / l; if (o > 0) k.rope += o * dt;
    } else
    // v86: the web has it: it lifts off the floor and hangs there (a stuck blade stays where it is)
    if (!n.stuck && !n.hover) { Object.assign(n, { rest: false, calm: 0, dart: false, how: 'bounce', npc: null }); n.hover = { k, y: n.p.y + C.hover }; }
    if (n.body) { if (l > k.rope + 0.6) { const v = Math.min(18, (l - k.rope) * 6); B.limp(n.npc); n.tow = { x: -x / l * v, y: -y / l * v, z: -z / l * v }; } return; }
    // you go away with it on the web: it comes along behind you
    if (l > k.rope + 0.6 && !n.stuck) { const v = Math.min(25, (l - k.rope) * 6); Object.assign(n, { rest: false, calm: 0, how: 'bounce', dart: false }); n.vel.x = -x / l * v; n.vel.y = -y / l * v; n.vel.z = -z / l * v; } else k.rope = Math.max(k.rope, n.stuck ? l : 0);
  }
  const own = free, hardness = (arm) => Math.max(free.soft, Math.min(free.hard, 0.6 + arm * 0.15));
  /** The yank: one push towards your hand, harder when your arm is quicker, and it starts to tumble. ux, uy, uz = from the hand to the weapon. */
  function launch(n, f, ux, uy, uz, l, arm, vel, free = own) {
    const hard = hardness(arm); f.free = free; f.base = Math.max(free.top, l * free.topPerM); f.top = Math.min(free.most, f.base * hard); f.v = Math.max(free.start, f.top * free.startToo);
    const up = Math.min(free.loft, RULES.gravity * l / f.v / 2), side = Math.hypot(ux, uz) || 1, a = free.spin * hard; n.vel.x = vel.x - ux * f.v; n.vel.y = vel.y - uy * f.v + up; n.vel.z = vel.z - uz * f.v;
    n.w.x = -uz / side * a; n.w.y = a * 0.25; n.w.z = ux / side * a;
  }
  /** The web's end sits on the weapon as it is drawn, whatever it does. at = the hand in the world. */
  function stick(k, at, late = 0) {
    const n = k.item, w = k.web; if (!n) return; if (n.body) B.bait(n.npc); const a = w.visualAnchor; Object.assign(a, n.p); if (late) { const m = n.body ? B.drift(n.npc, late) : !n.rest && !n.stuck && !n.inPan ? { x: n.vel.x * late, y: n.vel.y * late, z: n.vel.z * late } : null; if (m) { a.x += m.x; a.y += m.y; a.z += m.z; } } const x = at.x - a.x, y = at.y - a.y, z = at.z - a.z, l = Math.hypot(x, y, z) || 1; w.length = l; w.normal.x = x / l; w.normal.y = y / l; w.normal.z = z / l;
  }
  /** After combat.step: the weapons have moved. */
  function follow(at, late = 0) { for (let i = 0; i < 2; i++) stick(hands[i], at[i], late); }   // late = s since the last small step: the web ends where the thing is DRAWN
  /** What the crosshair of this hand sits on: the weapon it points at or has on its web. */
  const marked = (i) => { const k = hands[i], n = k.aim || (k.pulled ? null : k.item); return n && !n.dead ? n : null; };
  return { hands, busy, see(l) { look = l; }, input, hold, target, follow, marked };
}
