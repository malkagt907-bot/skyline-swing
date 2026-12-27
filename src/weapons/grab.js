// Holding a monkey with your hands (PURE, no three.js): Grip takes it by the very spot you touch, one or two hands, from hand to hand. Let go = it falls;
// a quick hand throws it, exactly as quick as the hand was (nothing on top, no aiming help). YOU are never pushed or slowed. Numbers: CONFIG.featureValues.folkGrab. The body: doll.js.

import { skinNear, toHand, palmLift, wrap, keepOut, rotBy } from './bodyGrip.js';
const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

const layOf = () => ({ on: false, n: { x: 0, y: 1, z: 0 }, ln: null, off: { x: 0, y: 0, z: 0 }, curls: new Float32Array(12), lift: 0, want: 0, job: 9, age: 0, was: null, ids: null, pts: null, q: { x: 0, y: 0, z: 0, w: 1 }, pad: { x: 0, y: 0, z: 0 }, k: 1, side: 1, set: false });
/** palm = CONFIG.featureValues.folkPalm + { fist: the 12 angles of a closed hand } (v91): the hand lies on the skin. hands[i].lay goes to the drawn hand (render/playerModel.js), which answers with q, pad, k, side.
 * on(what, hand, npc): 'grab', 'throw', 'drop', 'slip' (it got stuck behind something and slipped out of your hand). */
/** loose (v93, switch folkLoose): a monkey pulled in with the web hangs in your hand only while Trigger or Grip is held. Without it: glued until Grip was squeezed once. */
/** two (v94) = CONFIG.featureValues.folkTwoWebs or null: only a fresh Grip takes a monkey; a little early and a little further away also counts while it flies by. */
export function createGrab(combat, C, on = () => {}, palm = null, loose = false, two = null) {
  const hands = [0, 1].map(() => ({ hold: null, grip: false, glued: false, tied: false, at: { x: 0, y: 0, z: 0 }, known: false, trail: [], clock: 0, off: { x: 0, y: 0, z: 0 }, ease: 0, time: 0, near: { on: false, n: null, x: 0, y: 0, z: 0 }, first: null, lay: layOf(), goal: { x: 0, y: 0, z: 0 } })), found = { l: { x: 0, y: 0, z: 0 } };

  /** The monkey whose skin is nearest to p, at most `most` m away: found.n, found.d and the spot. */
  function touch(p, most) {
    found.n = null; let least = most; for (const n of combat.npcs) { if (!n.limps || n.state === 'gone' || far(n.p, p) > 1.1 + most) continue; const s = combat.bodies.place(n).spotAt(p.x, p.y, p.z); if (s.d < least) { least = s.d; found.n = n; found.d = s.d; found.x = s.x; found.y = s.y; found.z = s.z; } } return found.n;
  }
  function take(i, n, glued = false) {
    const k = hands[i], L = k.lay, h = combat.bodies.seize(n, palm && L.set ? L.pad : k.at); if (!h) return false; if (palm) lay(k, h); k.hold = h; k.glued = glued; k.tied = false; goal(k); k.off.x = h.to.x - k.goal.x; k.off.y = h.to.y - k.goal.y; k.off.z = h.to.z - k.goal.z; k.time = Math.max(C.grabEase, Math.hypot(k.off.x, k.off.y, k.off.z) / 4); k.ease = k.time; k.trail.length = 0; k.first = null; k.near.on = false; on('grab', i, n); return true;
  }
  // --- v91: the hand on the skin ---
  function lay(k, h) { const L = k.lay, b = h.n.body, s = b.spotAt(h.to.x, h.to.y, h.to.z, 0, found.s ||= { l: {} }); L.on = true; L.ln = b.local(h.part, h.to.x + s.nx, h.to.y + s.ny, h.to.z + s.nz, {}); L.n = { x: s.nx, y: s.ny, z: s.nz }; L.job = -1; L.age = 0; L.was = L.ids = null; L.lift = L.want = 0; L.off.x = L.off.y = L.off.z = 0; for (let j = 0; j < 12; j++) L.curls[j] = palm.fist[j] * 0.3; }
  /** Where the held spot has to be: at the hand, or (v91) under its palm. */
  function goal(k) { const g = k.goal, L = k.lay; if (!palm || !L.on || !L.set) return Object.assign(g, k.at); const l = L.lift * L.k; g.x = L.pad.x - L.n.x * l; g.y = L.pad.y - L.n.y * l; g.z = L.pad.z - L.n.z * l; return g; }
  /** Every picture while it holds: which way the skin faces, and palm and fingers fitted to it (one small piece of work per picture). */
  function fitted(k, dt) {
    const L = k.lay, e = k.hold, b = e.n.body, w = b.world(e.part, L.ln, {}), o = b.world(e.part, e.l, {}), l = Math.hypot(w.x - o.x, w.y - o.y, w.z - o.z) || 1; L.n.x = (w.x - o.x) / l; L.n.y = (w.y - o.y) / l; L.n.z = (w.z - o.z) / l; L.age += dt;
    const f = 1 - Math.exp(-palm.layIn * dt); if (b.holds[0] !== e) { L.off.x += (o.x - e.to.x - L.off.x) * f; L.off.y += (o.y - e.to.y - L.off.y) * f; L.off.z += (o.z - e.to.z - L.off.z) * f; const m = Math.hypot(L.off.x, L.off.y, L.off.z); if (m > palm.layFar) { L.off.x *= palm.layFar / m; L.off.y *= palm.layFar / m; L.off.z *= palm.layFar / m; } } else L.off.x = L.off.y = L.off.z = 0;
    if (L.set && e.n.skin) {
      const p = e.part * 4, q = L.q, r = b.Q, now = [r[p + 3] * q.x - r[p] * q.w - r[p + 1] * q.z + r[p + 2] * q.y, r[p + 3] * q.y - r[p + 1] * q.w - r[p + 2] * q.x + r[p] * q.z, r[p + 3] * q.z - r[p + 2] * q.w - r[p] * q.y + r[p + 1] * q.x, r[p + 3] * q.w + r[p] * q.x + r[p + 1] * q.y + r[p + 2] * q.z];   // the hand as seen from the held part
      if (L.job > 4 && L.age > palm.layAgain && (!L.was || Math.abs(now[0] * L.was[0] + now[1] * L.was[1] + now[2] * L.was[2] + now[3] * L.was[3]) < palm.layTurn)) L.job = -1;
      if (L.job < 0) { const s = skinNear(e.n.skin, b, o, palm.layNear, L.ids); L.ids ||= s.ids; L.pts = toHand(s.pts, o, q, L.side, L.k); L.want = palmLift(L.pts, palm); L.was = now; L.age = 0; if (!L.fit) { L.lift = L.want; L.fit = true; } } else if (L.job < 4) wrap(L.pts, L.want, palm.fist, palm, L.curls, L.job, L.job);
      if (L.job < 5) L.job++;
    }
    L.lift += (L.want - L.lift) * f;
  }
  function letGo(i, bodyV, what = null) {
    const k = hands[i], h = k.hold; if (!h) return; k.hold = null; k.lay.on = k.lay.fit = false; const a = k.trail[0], b = k.trail[k.trail.length - 1], t = a && b ? b.t - a.t : 0; let v = null;
    if (!what && t > 0.01) { const x = (b.x - a.x) / t, y = (b.y - a.y) / t, z = (b.z - a.z) / t; if (Math.hypot(x, y, z) >= C.grabThrow) v = { x: x + bodyV.x, y: y + bodyV.y, z: z + bodyV.z }; }
    combat.bodies.release(h, v); k.trail.length = 0; on(what || (v && !h.n.held ? 'throw' : 'drop'), i, h.n);
  }
  /** Before the webs are fired, after carry.input. free = this hand is empty: no weapon, no web, not on the menu. vel = your speed. true = it has just taken one. */
  function input(i, h, free, vel) {
    const k = hands[i], down = h.connected && h.gripDown, fresh = down && !k.grip; k.grip = down;
    if (k.hold) { if (k.hold.n.state === 'gone' || !k.hold.n.body.holds.includes(k.hold)) { k.hold = null; k.lay.on = k.lay.fit = false; return false; } if (down) k.glued = k.tied = false; else if (k.tied && h.connected && h.triggerDown) return false; else if (!k.glued) letGo(i, vel); return false; }
    k.press = fresh ? combat.time() : down ? k.press : -9;
    if (two && free && down && k.known && combat.time() - k.press < two.catchTime && touch(k.at, two.catchNear) && found.n.state === 'air') return take(i, found.n);
    return !!(free && fresh && k.known && touch(k.at, C.bodyNear) && take(i, found.n));
  }
  /** Pulled in with the web (fetch.js). loose: the finger that pulled it holds it; squeeze Grip to keep it, let go of both and it falls. */
  function give(i, n, at) { const k = hands[i]; if (k.hold) return false; Object.assign(k.at, at); const got = take(i, n, !loose && !k.grip); if (got && loose && !k.grip) k.tied = true; return got; }

  /** After the movement, before combat.step. at = the hand in the world as it is drawn, q = its turn (or null), free = as above (for the sign). */
  function hold(i, h, dt, at, q, free) {
    const k = hands[i], jx = at.x - k.at.x, jy = at.y - k.at.y, jz = at.z - k.at.z, jump = k.known && Math.hypot(jx, jy, jz) > 2; Object.assign(k.at, at); k.known = true; k.near.on = false; if (dt <= 0) return;
    if (!k.hold) { if (free && touch(k.at, C.grabSign)) { k.near.on = true; k.near.n = found.n; k.near.x = found.x; k.near.y = found.y; k.near.z = found.z; } return; }
    const e = k.hold, b = e.n.body; if (jump && b.holds[0] === e) b.shift(jx, jy, jz);   // you were set somewhere else: it comes along
    if (palm) fitted(k, dt); const g = goal(k); k.ease = Math.max(0, k.ease - dt); const s = k.ease / k.time; e.to.x = g.x + k.off.x * s; e.to.y = g.y + k.off.y * s; e.to.z = g.z + k.off.z * s; if (jump) Object.assign(e.at, e.to); e.left = dt;
    if (q && b.holds.length === 1) { if (!k.first) k.first = { x: -q.x, y: -q.y, z: -q.z, w: q.w }; const a = q, c = k.first, x = a.w * c.x + a.x * c.w + a.y * c.z - a.z * c.y, y = a.w * c.y - a.x * c.z + a.y * c.w + a.z * c.x, z = a.w * c.z + a.x * c.y - a.y * c.x + a.z * c.w, w = a.w * c.w - a.x * c.x - a.y * c.y - a.z * c.z, p = e.q0, o = (e.q ||= [0, 0, 0, 1]);
      o[0] = w * p[0] + x * p[3] + y * p[2] - z * p[1]; o[1] = w * p[1] - x * p[2] + y * p[3] + z * p[0]; o[2] = w * p[2] + x * p[1] - y * p[0] + z * p[3]; o[3] = w * p[3] - x * p[0] - y * p[1] - z * p[2]; e.turn = C.grabTurn; } else e.q = null;
    k.clock += dt; k.trail.push({ x: h.gripPos.x, y: h.gripPos.y, z: h.gripPos.z, t: k.clock }); while (k.trail.length > 2 && k.clock - k.trail[0].t > C.grabOver) k.trail.shift();
    k.stuck = e.off > C.grabLose && !k.ease ? (k.stuck || 0) + dt : 0; if (k.stuck > 0.15) { k.stuck = 0; letGo(i, NONE, 'slip'); }
  }
  /** Before the hand is drawn: an open hand (free) that touches a monkey is drawn on its skin, not in it. */
  function rest(i, at, free) { const L = hands[i].lay; if (L.on) return; L.off.x = L.off.y = L.off.z = 0; if (!palm || !free || !L.set) return; keepOut(combat.bodies, combat.npcs, at, TIPS.map((t) => { const r = rotBy(L.q, t[0] * L.side * L.k, t[1] * L.k, t[2] * L.k); return { x: r[0], y: r[1], z: r[2] }; }), palm.layTip * L.k, palm.layFar, L.off); }
  const TIPS = [[0, 0, 0], [0, -0.055, 0.03], [0, -0.055, -0.02], [0, -0.115, 0], [0, 0.05, 0]];   // from the middle of the palm: knuckles, fingertips, wrist
  const NONE = { x: 0, y: 0, z: 0 };
  return { loose, rest, hands, input, hold, give, letGo, touch, holds: (i) => !!hands[i].hold };
}
