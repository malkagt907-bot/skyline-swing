// Carrying weapons (PURE, no three.js): a weapon from the menu floats next to the board, a hand takes it with Grip,
// uses it with Trigger and lets it go: a calm hand drops it, a quick hand throws it. Things on the ground can be picked up again.
// The other hand keeps its webs. Nothing here changes how you move. Numbers: CONFIG.weapons. Shots and hits: combat.js.
import { WEAPONS } from './specs.js';
import { qRot, qMul, qFromTo } from './combat.js';
import { createBand, stepBand, shotOf, facing, loose, POUCH, FORK } from './slingshot.js';
import { shift, swap, near as nearChuck } from './nunchucks.js';

const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

const inv = (q) => ({ x: -q.x, y: -q.y, z: -q.z, w: q.w }), dot3 = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z, UP = { x: 0, y: 1, z: 0 }, within = (a, lo, hi) => Math.max(lo, Math.min(hi, a));

/** ways = CONFIG.featureValues.weaponHold (v86) or null: always the one usual grip. Per hand: slide = m along the handle from its middle, flip = the other
 *  way round (turn 0 … 1 = on its way), help = the other hand's slot when this is the second hand on its weapon, spot = where on the weapon it holds.
 *  sling = CONFIG.featureValues.slingPull or null: the slingshot is pulled by the other hand. Per hand: band = the band of its own slingshot, pull = the hand whose band it pulls (-1 = none). */
export function createCarry(combat, C, ways = null, sling = null) {
  const slots = [0, 1].map(() => ({ H: combat.createHand(), grip: false, glued: false, mute: false, trail: [], clock: 0, again: null, againFor: 0, slide: 0, flip: false, turn: 0, help: null, spot: null, trig: false, band: createBand(), pull: -1, trigWas: false }));
  const use = [false, false], S = { float: null, other: false };

  /** A weapon appears, p = its place next to you (rig-local: it comes along when you fly), yaw = which way it points. It takes the place of the one before. */
  const spawn = (name, p, yaw = 0) => { if (!WEAPONS[name]) return false; S.float = { name, p: { ...p }, yaw, t: 0 }; return true; };

  /** Can this hand take the floating weapon now? By touching it, or by pointing at it. */
  function atFloat(h, origin) {
    const f = S.float; if (!f) return false; if (far(h.gripPos, f.p) < C.reach) return true;
    const x = f.p.x + origin.x - h.aimOrigin.x, y = f.p.y + origin.y - h.aimOrigin.y, z = f.p.z + origin.z - h.aimOrigin.z, d = h.aimDir, t = x * d.x + y * d.y + z * d.z;
    return t > 0 && t < C.pointFar && Math.hypot(x - d.x * t, y - d.y * t, z - d.z * t) < C.pointNear;
  }
  /** The nearest thing lying around that this hand touches (long ones anywhere along the middle). */
  function lying(p) {
    let best = null, near = Infinity;
    for (const i of combat.items) {
      if (i.dead || !WEAPONS[i.name] || i.t < 0.15) continue;
      const gun = i.W.use === 'gun', a = qRot(i.q, gun ? { x: 0, y: 0, z: -1 } : { x: 0, y: 1, z: 0 }), l = (gun ? C.gunHalf : i.half) * 0.8, dx = p.x - i.p.x, dy = p.y - i.p.y, dz = p.z - i.p.z;
      const t = Math.max(-l, Math.min(l, dx * a.x + dy * a.y + dz * a.z)), d = Math.hypot(dx - a.x * t, dy - a.y * t, dz - a.z * t); if (d < C.pickUp && d < near) { near = d; best = i; S.other = false; }
      if (i.chuck) { const e = nearChuck(i.chuck, p); if (e < C.pickUp && e < near) { near = e; best = i; S.other = true; } }
    }
    return best;
  }
  const WIND = { x: 0, y: 0, z: 0 }, CHAIN = { x: 0, y: 0, z: 0, chain: true };
  const flips = (W) => !!W && W.use === 'melee' && W.name !== 'brass_knuckles' && W.name !== 'nunchucks';
  /** From … to on the handle (weapon's own y) where a hand can be. */
  function handle(name) { const W = WEAPONS[name], s = combat.sizeOf(name), lo = s.min[1] + ways.holdEnd; return [Math.min(0, lo), Math.max(0, Math.min(s.max[1] - ways.holdEnd, W.hit === 'cut' ? W.from - 0.03 : W.from))]; }
  /** You take it where your hand is and the way round your fist is. p = its middle point (0, 0, 0), q = how it lies. */
  function asYouGrab(k, name, p, q) {
    if (!ways || !flips(WEAPONS[name])) return; const a = qRot(q, UP), f = qRot(k.H.q, UP), [lo, hi] = handle(name), P = k.H.p;
    k.flip = dot3(a, f) < -0.25; k.turn = k.flip ? 1 : 0; k.slide = within((P.x - p.x) * a.x + (P.y - p.y) * a.y + (P.z - p.z) * a.z, lo, hi);
  }
  /** The spot on the other hand's weapon that this free hand touches, in the weapon's own frame, or null. */
  function second(i) {
    if (!ways) return null; const k = slots[i], o = slots[1 - i], H = o.H, W = H.W; if (!W || o.help || W.use === 'throw' || W.name === 'brass_knuckles') return null;
    if (H.chuck) return nearChuck(H.chuck, k.H.p) < ways.holdNear ? CHAIN : null;   // the free stick
    const l = qRot(inv(H.q), { x: k.H.p.x - H.p.x, y: k.H.p.y - H.p.y, z: k.H.p.z - H.p.z }), s = combat.sizeOf(H.name); let t;
    if (W.use === 'gun') t = { x: 0, y: within(l.y, 0, W.muzzle ? W.muzzle[1] * 0.6 : 0.05), z: within(l.z, s.min[2] + 0.06, Math.max(0, s.max[2] - 0.04)) };
    else { const [lo, hi] = handle(H.name); t = { x: 0, y: within(l.y, lo, hi), z: 0 }; const d = t.y - o.slide; if (Math.abs(d) < ways.holdApart + 0.01) { const w = ways.holdApart + 0.02, a = o.slide + (d < 0 ? -w : w), b = o.slide + (d < 0 ? w : -w); if (a >= lo && a <= hi) t.y = a; else if (b >= lo && b <= hi) t.y = b; } }
    return far(l, t) < ways.holdNear ? t : null;
  }
  /** The first hand lets go while the second still holds: the weapon stays in the second hand, as that hand holds it. */
  function pass(k, o) {
    const H = k.H, N = o.H, a = qRot(H.q, UP), f = qRot(N.q, UP), s = { gore: H.gore, ammo: H.ammo, armed: H.armed, load: H.load, spin: H.spin }, spot = o.spot, two = H.chuck; N.take(H.name); if (two) { swap(two); N.chuck = two; } Object.assign(N, s); o.help = null; o.spot = null; o.glued = false; o.mute = true; o.trig = true; o.again = null;
    o.slide = 0; o.flip = false; if (flips(N.W)) { o.flip = dot3(a, f) < -0.25; o.slide = spot.y; } o.turn = o.flip ? 1 : 0; H.take(null); H.tip = null; k.trail.length = 0;
  }
  function take(k, name, fuse) { k.slide = 0; k.flip = false; k.turn = 0; k.help = null; k.spot = null; k.trig = true; k.H.take(name); k.glued = k.mute = false; if (fuse !== undefined) k.H.armed = fuse; k.trail.length = 0; k.again = null; }

  // --- the slingshot: the other hand on the pouch ---
  const holdsSling = (k) => !!sling && k.H.name === 'slingshot';
  /** Where the pouch of hand i's slingshot lies when nobody pulls (world). */
  function pouchRest(i) { const H = slots[i].H, r = qRot(H.q, POUCH); return { x: H.p.x + r.x, y: H.p.y + r.y, z: H.p.z + r.z }; }
  /** This empty hand is on the pouch of the other hand's slingshot. */
  function onPouch(i) {
    const o = slots[1 - i]; if (!holdsSling(o) || o.band.by >= 0 || slots[i].H.W || slots[i].help) return false; const P = slots[i].H.p, l = far(P, pouchRest(1 - i)); if (l > sling.slingNear) return false;
    const h = qRot(inv(o.H.q), { x: P.x - o.H.p.x, y: P.y - o.H.p.y, z: P.z - o.H.p.z }); return l <= Math.hypot(h.x, h.y, h.z);   // nearer to the handle: it takes the handle
  }
  function endPull(k, shot) { const o = slots[k.pull], B = o.band; k.pull = -1; if (B.by < 0) return; if (holdsSling(o)) { if (shot) combat.fling(o.H, B.p, B.d, shot, k.bodyV); else combat.say('slack', { hand: o.H }); } loose(B, o.H.p, o.H.q); }
  /** Before anything else this picture: takes the pouch, or lets it go. true = this hand has just taken it. */
  function pouch(i, h, o, grip, trig) {
    const k = slots[i]; k.bodyV = o.vel;
    if (k.pull >= 0) {
      const b = slots[k.pull], B = b.band; if (!holdsSling(b) || !h.connected || B.by !== i) endPull(k, null); else if (!h[B.key]) endPull(k, shotOf(B, b.H.W, sling));
      return false;
    }
    if (o.busy || !(grip && !o.taken || trig && !o.board) || !onPouch(i)) return false;
    const B = slots[1 - i].band; B.by = i; B.key = grip ? 'gripDown' : 'triggerDown'; B.start = -1; B.said = 0; B.wait = 0; k.pull = 1 - i; k.trail.length = 0; k.again = null; return true;
  }
  /** After both hands (hold): the bands. at = the real hands in the world. */
  function draw(dt, at) {
    if (!sling) return;
    for (let i = 0; i < 2; i++) {
      const k = slots[i], B = k.band; if (!holdsSling(k)) { if (B.by >= 0) endPull(slots[B.by], null); B.lead = null; continue; }
      const creak = stepBand(B, k.H.p, k.H.q, B.by >= 0 ? at[B.by] : null, dt, sling); if (creak) combat.say('stretch', { hand: k.H, at: B.p, draw: creak });
      const L = B.lead ||= { x: 0, y: 0, z: 0 }; L.x = B.f.x - at[i].x; L.y = B.f.y - at[i].y; L.z = B.f.z - at[i].z;
    }
  }
  /** Moves the pulling hand i onto the pouch for drawing (your real hand may be further back than the band goes). */
  function pullAt(i, at) {
    const o = slots[i].pull, B = slots[o].band, L = B.lead, a = at[i], h = at[o]; if (!L) return; const fx = h.x + L.x, fy = h.y + L.y, fz = h.z + L.z, x = a.x - fx, y = a.y - fy, z = a.z - fz, l = Math.hypot(x, y, z), most = Math.hypot(POUCH.y - FORK.y, POUCH.z - FORK.z) + sling.slingMax + sling.slingHand;
    if (l > most) { a.x = fx + x / l * most; a.y = fy + y / l * most; a.z = fz + z / l * most; }
  }

  /** v84: a weapon pulled in with the web lands in the hand. It stays there without Grip until you squeeze Grip once and let go; Trigger works after you let go of it. */
  function give(i, item) { const k = slots[i]; if (k.H.W) return false; take(k, item.name, item.fuse); k.H.gore = item.gore || 0; if (item.chuck) { k.H.chuck = item.chuck; item.chuck.follow = true; } k.glued = !k.grip; k.mute = true; use[i] = true; return true; }

  function letGo(k, bodyV) {
    const H = k.H, name = H.name, W = H.W, a = k.trail[0], b = k.trail[k.trail.length - 1], dt = a && b ? b.t - a.t : 0, v = { x: 0, y: 0, z: 0 };
    if (dt > 0.01) { v.x = (b.x - a.x) / dt; v.y = (b.y - a.y) / dt; v.z = (b.z - a.z) / dt; }
    const s = Math.hypot(v.x, v.y, v.z), thrown = s >= C.throwFrom, g = thrown ? Math.min(W.throw.speed, s * (W.throw.how === 'bounce' ? C.throwGain : C.dartGain)) / s : 1;
    const i = H.toss({ x: v.x * g + bodyV.x, y: v.y * g + bodyV.y, z: v.z * g + bodyV.z });
    if (!thrown) { i.how = 'bounce'; i.dart = false; i.q = { ...H.q }; i.w = { x: 0, y: 0, z: 0 }; }   // only dropped: no spinning, no coming back
    H.take(null); H.tip = null; k.trail.length = 0;
    if (thrown && W.use === 'throw') { k.again = name; k.againFor = C.again; }   // ninja stars: Grip again = the next one
  }

  /** Before the webs are fired. o = { busy: a web is on this hand, taken: this Grip holds the menu, origin, vel: your body }. use[i] = the hand has a weapon: no web. */
  function input(i, h, o) {
    const k = slots[i], down = h.connected && h.gripDown, fresh = down && !k.grip; k.grip = down; let got = false; const trig = h.connected && h.triggerDown, press = trig && !k.trigWas; k.trigWas = trig;
    if (sling) { const mine = k.pull >= 0; if (pouch(i, h, o, fresh, press)) { use[i] = true; return true; } if (k.pull >= 0) { use[i] = true; return false; } if (mine) { use[i] = false; return false; } }
    if (k.mute && !h.triggerDown) k.mute = false;
    const other = slots[1 - i]; if (k.help && (!down || !other.H.W || k.help !== other)) { k.help = null; k.spot = null; }
    if (k.H.W) { if (down) k.glued = false; else if (!k.glued) { if (other.help === k) pass(k, other); else letGo(k, o.vel); } }
    else if (fresh && !o.busy && !o.taken) {
      const two = second(i); if (two) { k.help = other; k.spot = two; k.trail.length = 0; if (two.chain) { const c = other.H.chuck; Object.assign(c.want, k.H.p); Object.assign(c.wantQ, c.q); } use[i] = true; return true; }
      const l = lying(k.H.p);   // the hand as it is drawn: on the ground it stops at the floor, your real hand is lower
      if (atFloat(h, o.origin)) { take(k, S.float.name); S.float = null; got = true; }
      else if (l) { const o = qRot(l.q, l.c); l.dead = true; take(k, l.name, l.fuse); k.H.gore = l.gore || 0; if (l.chuck) { if (S.other) swap(l.chuck); l.chuck.follow = true; k.H.chuck = l.chuck; } asYouGrab(k, l.name, { x: l.p.x - o.x, y: l.p.y - o.y, z: l.p.z - o.z }, l.q); got = true; }
      else if (k.again && !h.contact) { take(k, k.again); got = true; }
    }
    use[i] = !!k.H.W || !!k.help; return got;
  }

  /** After the movement. p, q = hand and weapon turn (world), move = how far your body went since the last picture (your own speed is no swing). */
  function hold(i, h, dt, p, q, trigger, move) {
    const k = slots[i], H = k.H;
    if (H.prev) { if (Math.hypot(move.x, move.y, move.z) > 2) H.prev = null; else for (const a of H.prev) { a.x += move.x; a.y += move.y; a.z += move.z; } }
    const two = H.chuck; if (two) { if (Math.hypot(move.x, move.y, move.z) > 2) two.fresh = true; else shift(two, move); const o = slots[1 - i], was = two.second; two.second = o.help === k; if (was !== two.second) { H.prev = null; two.used.x = two.used.y = two.used.z = two.off.x = two.off.y = two.off.z = 0; } if (dt > 0) { WIND.x = move.x / dt; WIND.y = move.y / dt; WIND.z = move.z / dt; } }
    H.ride = Math.hypot(move.x, move.y, move.z) > 2 ? null : move;
    H.update(dt, p, q, trigger && !k.mute && !holdsSling(k), undefined, two ? WIND : null);
    const oc = k.help && k.help.H.chuck; if (oc) { const w = oc.want, u = oc.used; w.x = p.x - u.x; w.y = p.y - u.y; w.z = p.z - u.z; oc.wantQ.x = q.x; oc.wantQ.y = q.y; oc.wantQ.z = q.z; oc.wantQ.w = q.w; u.x = u.y = u.z = 0; if (oc.second && Math.hypot(oc.off.x, oc.off.y, oc.off.z) > ways.holdLose) lose(i); }
    if (k.againFor > 0 && (k.againFor -= dt) <= 0) k.again = null;
    if (!H.W && !k.help) return;
    if (H.W && ways) {   // Trigger turns a blade or a club round in the hand
      if (!trigger) k.trig = false; else if (!k.trig && !k.mute && flips(H.W) && slots[1 - i].help !== k) { k.trig = true; k.flip = !k.flip; k.flipped = true; }
      const to = k.flip ? 1 : 0; if (k.turn !== to) { k.turn += within(to - k.turn, -dt / ways.holdFlip, dt / ways.holdFlip); H.prev = null; }   // while it turns it hurts nobody
    }
    k.clock += dt; k.trail.push({ x: h.gripPos.x, y: h.gripPos.y, z: h.gripPos.z, t: k.clock }); while (k.trail.length > 2 && k.clock - k.trail[0].t > C.throwOver) k.trail.shift();
  }

  /** The banana came back: straight into an empty hand that is closed, else Grip takes it. */
  function caught(at) {
    let best = null; for (const k of slots) if (!k.H.W && (!best || far(k.H.p, at) < far(best.H.p, at))) best = k;
    if (best) { if (best.grip && !best.web) take(best, 'banana'); else { best.again = 'banana'; best.againFor = C.again; } }
  }
  /** true = its time is over, it goes away by itself. */
  function floatFor(dt) { const f = S.float; if (!f || (f.t += dt) < C.floatTime) return null; S.float = null; return f; }
  const idle = () => !S.float && !slots[0].H.W && !slots[1].H.W && !combat.items.length && !combat.shots.length && !combat.peels.length;
  /** How hand i's weapon stands: q = the usual way (changed in place), at = both real hands in the world. Turned round, and lined up with two hands. */
  function stand(i, q, at) {
    const k = slots[i]; if (at && holdsSling(k) && k.band.by >= 0) { const t = facing(q, at[i], at[1 - i], sling); return t === q ? q : set4(q, t.x, t.y, t.z, t.w); } if (!ways) return q; if (k.turn) { const a = k.turn * Math.PI / 2, s = Math.sin(a), c = Math.cos(a); set4(q, q.x * c + q.w * s, q.y * c + q.z * s, q.z * c - q.y * s, q.w * c - q.x * s); }
    const o = slots[1 - i]; if (o.help !== k || !at) return q; const lx = o.spot.x, ly = o.spot.y - k.slide, lz = o.spot.z, l = Math.hypot(lx, ly, lz), A = at[i], B = at[1 - i], x = B.x - A.x, y = B.y - A.y, z = B.z - A.z, d = Math.hypot(x, y, z); if (l < ways.holdApart || d < ways.holdApart) return q;
    const w = qMul(qFromTo(qRot(q, { x: lx / l, y: ly / l, z: lz / l }), { x: x / d, y: y / d, z: z / d }), q); return set4(q, w.x, w.y, w.z, w.w);
  }
  const set4 = (q, x, y, z, w) => { if (q.set) return q.set(x, y, z, w); q.x = x; q.y = y; q.z = z; q.w = w; return q; };
  /** Where the second hand sits on the weapon that hand 1 - i holds (world), as a step from that first hand. */
  function secondAt(i, q, first, out, mine = first) { const k = slots[i], s = k.spot; if (s.chain) { const c = k.help.H.chuck; out.x = mine.x + c.off.x; out.y = mine.y + c.off.y; out.z = mine.z + c.off.z; Object.assign(c.used, c.off); return out; }
    const r = qRot(q, { x: s.x, y: s.y - k.help.slide, z: s.z }); out.x = first.x + r.x; out.y = first.y + r.y; out.z = first.z + r.z; return out; }
  const lose = (i) => { slots[i].help = null; slots[i].spot = null; };
  return { draw, pullAt, pouchRest, stand, secondAt, lose, slots, use, spawn, give, input, hold, caught, floatFor, atFloat, idle, get float() { return S.float; }, hands: slots.map((k) => k.H) };
}
