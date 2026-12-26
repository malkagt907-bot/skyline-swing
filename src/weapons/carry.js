// Carrying weapons (PURE, no three.js): a weapon from the menu floats next to the board, a hand takes it with Grip,
// uses it with Trigger and lets it go: a calm hand drops it, a quick hand throws it. Things on the ground can be picked up again.
// The other hand keeps its webs. Nothing here changes how you move. Numbers: CONFIG.weapons. Shots and hits: combat.js.
import { WEAPONS } from './specs.js';
import { qRot } from './combat.js';

const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

export function createCarry(combat, C) {
  const slots = [0, 1].map(() => ({ H: combat.createHand(), grip: false, glued: false, mute: false, trail: [], clock: 0, again: null, againFor: 0 }));
  const use = [false, false], S = { float: null };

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
      const t = Math.max(-l, Math.min(l, dx * a.x + dy * a.y + dz * a.z)), d = Math.hypot(dx - a.x * t, dy - a.y * t, dz - a.z * t); if (d < C.pickUp && d < near) { near = d; best = i; }
    }
    return best;
  }
  function take(k, name, fuse) { k.H.take(name); k.glued = k.mute = false; if (fuse !== undefined) k.H.armed = fuse; k.trail.length = 0; k.again = null; }

  /** v84: a weapon pulled in with the web lands in the hand. It stays there without Grip until you squeeze Grip once and let go; Trigger works after you let go of it. */
  function give(i, item) { const k = slots[i]; if (k.H.W) return false; take(k, item.name, item.fuse); k.glued = !k.grip; k.mute = true; use[i] = true; return true; }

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
    const k = slots[i], down = h.connected && h.gripDown, fresh = down && !k.grip; k.grip = down; let got = false;
    if (k.mute && !h.triggerDown) k.mute = false;
    if (k.H.W) { if (down) k.glued = false; else if (!k.glued) letGo(k, o.vel); }
    else if (fresh && !o.busy && !o.taken) {
      const l = lying(k.H.p);   // the hand as it is drawn: on the ground it stops at the floor, your real hand is lower
      if (atFloat(h, o.origin)) { take(k, S.float.name); S.float = null; got = true; }
      else if (l) { l.dead = true; take(k, l.name, l.fuse); got = true; }
      else if (k.again && !h.contact) { take(k, k.again); got = true; }
    }
    use[i] = !!k.H.W; return got;
  }

  /** After the movement. p, q = hand and weapon turn (world), move = how far your body went since the last picture (your own speed is no swing). */
  function hold(i, h, dt, p, q, trigger, move) {
    const k = slots[i], H = k.H;
    if (H.prev) { if (Math.hypot(move.x, move.y, move.z) > 2) H.prev = null; else for (const a of H.prev) { a.x += move.x; a.y += move.y; a.z += move.z; } }
    H.update(dt, p, q, trigger && !k.mute);
    if (k.againFor > 0 && (k.againFor -= dt) <= 0) k.again = null;
    if (!H.W) return;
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
  return { slots, use, spawn, give, input, hold, caught, floatFor, atFloat, idle, get float() { return S.float; }, hands: slots.map((k) => k.H) };
}
