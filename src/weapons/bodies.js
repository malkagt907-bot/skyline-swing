// What happens to a monkey with a real body (PURE, no three.js): it is hit where it is drawn, goes limp, is held, flies, lies still, gets up. For ANY monkey with a skeleton (dollRig.js).
// combat.js calls this for every monkey that has n.body; the body itself: doll.js. The player is never touched: hands and webs only move the monkey.
// States as before: stand → air (limp and moving) → down (limp, lies) → rise → stand, or gone. n.held = hands on it, n.web = a web is on it.
import { createDoll, C } from './doll.js';
import { CHEST, HIPS } from './dollRig.js';
import { skinSpot } from './copy.js';
import { tossSpeed, softSpeed } from '../physics/goTo.js';

const clamp = (a, lo, hi) => Math.max(lo, Math.min(hi, a));

/** env = { world: { floor, near }, cast, say, time(), G, npcs }, D = CONFIG.featureValues.folkDoll or null (only true hitboxes), blade = folkBlade or null, hands = folkGrab or null. */
export function createBodies(env, D, blade = null, hands = null) {
  const { world, cast, say, time, G, npcs } = env, marks = [], eye = { x: 0, y: 0, z: 0, on: false }, _d = { x: 0, y: -1, z: 0 }, near = { l: { x: 0, y: 0, z: 0 } }; let busy = 0;

  /** v91: { collapse, curl, rise, flee } = the numbers of folkCollapse, folkCurl, folkRise, folkFlee, or null where the switch is off (folk.js sets it). */
  const how = { two: null, collapse: null, curl: null, rise: null, flee: null }, dice = env.random || Math.random;
  function give(n, rig, size) { n.body = createDoll(rig, size, D || SOFT); n.pose = { row: rig.idle, row2: 0, blend: 1, head: 0, bend: { x: 0, z: 0 }, squash: 0 }; n.lift = n.lift0 = (rig.w.floor?.[rig.idle] || 0) / 1000 * size; n.limps = !!D && !n.child; n.home0 = { ...n.home }; n.held = 0; n.web = false; n.stamp = -1; n.bait = { npc: n, body: true, name: 'folk', p: { ...n.p }, vel: { x: 0, y: 0, z: 0 }, w: { x: 0, y: 0, z: 0 }, q: n.q, t: 9, rest: true, stuck: false, dead: false, fetch: null, tow: null, spot: { part: CHEST, l: { x: 0, y: 0, z: 0 } } }; }
  const SOFT = { bendBack: 50, bendNeck: 50 };
  function fresh(n) { n.flee = 0; n.send = null; n.body.up = false; if (n.body.fall) { n.body.fall.stop(); n.body.fall.B.on = n.body.fall.B.to = 0; n.body.fall.B.set = false; n.body.fall.F.curls = false; } n.body.limp = n.body.awake = false; n.body.holds.length = n.body.pins.length = n.body.touch.length = 0; n.bait.fetch = n.bait.tow = null; n.held = 0; n.web = false; n.stains = []; n.home = { ...n.home0 }; n.stamp = -1; for (const m of marks) if (m.n === n) m.t = 1e9; }

  /** The shapes stand where the monkey is drawn (only worked out when something is near it). */
  function place(n) {
    const b = n.body; if (b.limp) return b; if (n.stamp === time() && n.atX === n.p.x && n.atZ === n.p.z) return b; n.stamp = time(); n.atX = n.p.x; n.atZ = n.p.z;
    const p = n.pose, c = Math.cos(n.yaw), s = Math.sin(n.yaw); p.bend.x = c * n.bend.x - s * n.bend.z; p.bend.z = s * n.bend.x + c * n.bend.z; p.squash = Math.max(n.squash, n.duck ? Math.min(0.5, n.duck) : 0); b.stand({ x: n.p.x, y: n.p.y - n.h / 2 + n.lift, z: n.p.z, yaw: n.yaw }, p); return b;
  }
  /** Something of radius r goes p → p + d: does it meet this monkey? Then C.s = how far (0..1), C.part, C.head. */
  function hit(n, x, y, z, dx, dy, dz, r) {
    const l = dx * dx + dy * dy + dz * dz, t = l > 1e-9 ? clamp(((n.p.x - x) * dx + (n.p.y - y) * dy + (n.p.z - z) * dz) / l, 0, 1) : 0; if (Math.hypot(x + dx * t - n.p.x, y + dy * t - n.p.y, z + dz * t - n.p.z) > 1.25 + r) return false;
    const b = place(n); if (!b.hit(x, y, z, dx, dy, dz, r)) return false; C.s = b.H.s; C.part = b.H.part; C.head = b.H.head; return true;
  }

  // --- limp ---
  function limp(n) {
    const b = n.body; if (n.state === 'rise') { b.V.fill(0); b.W.fill(0); b.wake(); } else if (!b.limp) { place(n); b.goLimp({ x: n.vel.x + Math.sin(n.yaw) * (n.moving || 0), y: Math.max(0, n.vel.y), z: n.vel.z + Math.cos(n.yaw) * (n.moving || 0) }); }
    if (n.state !== 'air' && n.state !== 'down') { n.state = 'air'; n.t = 0; } n.freeze = 0; n.later = n.drag = null; n.spin = n.squash = n.moving = 0; n.duck = 0; n.bend.x = n.bend.z = n.bendV.x = n.bendV.z = 0;
  }
  /** Hit so hard that it goes down: push = the speed it gets, at = where, part = which part or undefined. */
  function flop(n, push, at, part) {
    if (n.child) { n.duck = 1.2; return; }
    limp(n); const b = n.body; if (b.fall) b.fall.stop(); n.state = 'air'; n.t = 0; b.middle(); let x = b.vel.x + push.x, z = b.vel.z + push.z, y = push.y; const m = Math.hypot(x, z); if (m > 18) { x *= 18 / m; z *= 18 / m; } y = Math.min(b.vel.y + y, 12) - b.vel.y; const k = n.held ? 0.35 : 1;
    if (part === undefined || part < 0) part = b.spotAt(at.x, at.y, at.z, 0, near).part; b.push((x - b.vel.x) * k, y * k, (z - b.vel.z) * k, part, at, 1); say('flop', { npc: n, at });
  }
  /** v91: it gives way on the spot. o = { dir: the way of the shot, at, part, jerk: m/s of the hit part, body: m/s of all of it } */
  function collapse(n, o) {
    if (n.child) { n.duck = 1.2; return; }
    const down = n.state === 'air' || n.state === 'down'; if (!down) { limp(n); n.body.see(); n.state = 'air'; n.t = 0; say('flop', { npc: n, at: o.at }); } const b = n.body, f = b.lively(); let part = o.part; if (part === undefined || part < 0) part = b.spotAt(o.at.x, o.at.y, o.at.z, 0, near).part;
    if (!down && free(n)) f.start(o.dir, how.collapse, how.curl, dice); if (n.state === 'down') n.t = 0; f.jerk(part, o.at, o.dir, o.jerk * (n.held ? 0.4 : 1), n.held ? 0 : o.body * (down ? 0.25 : 1), how.collapse.hitSpread);
  }
  /** v94: it was standing when you took it: it stays upright in your hand as long as it can (hands up), and sinks down when it is hurt too much or you let go. */
  const brace = (n, was) => { if (how.two && was === 'stand') n.body.lively().brace(1, how.two); };
  /** v94: thrown to you by two webs: v = its speed now. Nothing steers it afterwards. */
  function toss(n, v) { if (n.child) return; const was = n.state; limp(n); const b = n.body; if (b.fall) b.fall.stop(); brace(n, was); n.tossed = was === 'stand'; b.see(); b.fly(v.x, v.y, v.z, 0.25); n.state = 'air'; n.t = 0; n.scared = 4; }
  /** v95: the same throw with a soft start: it speeds up within sendRamp, then nothing steers it. While fetch.js keeps S.stop fresh (both webs still on) it is stopped softly there, hangs for a moment and sinks down. aim = where it flies to, T = s, vel = your speed. */
  function send(n, aim, hard, vel) {
    if (n.child) return;
    const was = n.state, old = how.two.liftKeep && n.send, v0 = how.two.liftKeep ? { ...n.vel } : null; let T = tossSpeed(n.p, aim, hard, G, how.two, _v).T; const wild = how.two.swayGain; if (wild) T *= 1 + (dice() * 2 - 1) * how.two.tossVary; if (old && old.T - old.t > 0.2) T = Math.min(T, old.T - old.t); limp(n); const b = n.body; if (v0) b.lively().F.air = true; if (b.fall) b.fall.stop(); brace(n, was); n.tossed = was === 'stand'; b.see(); n.state = 'air'; n.t = 0; n.scared = 4; if (wild) { const r = b.lively().fling(how.two, dice, was === 'stand'); if (!old) b.spin(0, r, 0); } n.send = { t: 0, T, aim: { ...aim }, vel: { ...vel }, v0, stop: null, seen: -9, brake: 0, hang: 0 };   // v97: another tug on the way: it stays as quick as it is and still comes in time
  }
  const _v = {}, O = { x: 0, y: 0, z: 0 };
  function guide(n, dt) {
    const S = n.send, K = how.two, b = n.body, v = b.vel; S.t += dt; if (n.held || b.pins.length || S.t > S.T + K.sendMost + K.sendHang && !(K.holdOn && S.brake) && !(S.wait > 0)) { n.send = null; return; }
    if (S.eye && K.holdOn && time() - S.seen < 0.04 && S.t > K.sendRamp) face(n, S, K, dt);
    if (S.t < K.sendRamp) { tossSpeed(n.p, S.aim, 1, G, K, _v, S.T - S.t); const u = S.t / K.sendRamp, k = u * u * (3 - 2 * u), o = S.v0 || O, r = 1 - k, px = (_v.x + S.vel.x) * k + o.x * r - v.x, py = (_v.y + Math.max(0, S.vel.y)) * k + o.y * r - v.y + G * dt, pz = (_v.z + S.vel.z) * k + o.z * r - v.z; if (K.swayGain) b.yank(px, py, pz, K.armLag * (1 - S.t / K.sendRamp), n.bait.spot.part, bait(n).p, K.hookMore); else b.push(px, py, pz); return; }
    if (!S.stop || time() - S.seen > 0.04) { if (S.wait > 0) S.wait -= dt; else if (S.brake || S.wait !== undefined) { n.send = null; if (K.holdOn && S.brake > 0.05) setDown(n, S, K); } return; }   // a web is off: it flies on by itself
    const x = S.stop.x - n.p.x, z = S.stop.z - n.p.z, d = Math.hypot(x, z) || 1e-6, s = softSpeed(d, K.sendBrake, K.sendEase), m = S.move, now = ((v.x - m.x) * x + (v.z - m.z) * z) / d; if (S.wait > 0) { S.wait -= dt; return; } if (!S.brake && s > now && d > 0.35 && S.wait === undefined) { if (K.holdOn && now > 2) { const T = Math.max(0.1, d / now), want = clamp((S.stop.y + 0.2 - n.p.y) / T + G * T / 2, -14, K.tossHigh); b.push(0, (want - v.y) * (1 - Math.exp(-K.holdFollow * dt)), 0); } return; }   /* you fall or climb while it comes (v101): its height follows you as long as both webs are on */ if (K.holdOn && !S.up && n.hp > 0) { n.tossed = true; if (!b.lively().B.live || S.brake > 1.2) { S.up = true; b.fall.brace(1, K); } } S.brake += dt; if (d < 0.12) S.hang += dt; if (!K.holdOn && (S.hang > K.sendHang || S.brake > K.sendMost)) { n.send = null; return; }
    const w = 1 - Math.exp(-K.sendTurn * Math.min(1, S.brake * 6) * dt), to = Math.min(s, Math.max(now, 1.5)), e = K.holdOn ? 1 : 1 - Math.max(0, S.hang / K.sendHang - 0.5) * 2, r = K.sendRise; const y1 = K.holdOn ? Math.max(S.stop.y, floorUnder(n.p.x, n.p.y, n.p.z) + n.h / 2 + K.holdOver) : S.stop.y; b.push((x / d * to + m.x - v.x) * w, (((y1 - n.p.y) * r * r - 2 * r * (v.y - m.y)) * Math.min(1, S.brake * 6) + G) * e * dt, (z / d * to + m.z - v.z) * w);
  }
  /** v101: it turns to you on the webs, and the webs sit on the side you see (hooked in the back they would go right through it). */
  const _f = {}; function face(n, S, K, dt) {
    const b = n.body, X = b.P, c = CHEST * 3, f = b.world(CHEST, { x: 0, y: 0, z: 1 }, _f), fx = f.x - X[c], fz = f.z - X[c + 2], ex = S.eye.x - X[c], ez = S.eye.z - X[c + 2], l = Math.hypot(ex, S.eye.y - X[c + 1], ez) || 1;
    const p = bait(n).p; if (((p.x - X[c]) * ex + (p.z - X[c + 2]) * ez) / l < 0.02) { const s = b.spotAt(X[c] + ex / l * 0.45, X[c + 1] + (S.eye.y - X[c + 1]) / l * 0.45, X[c + 2] + ez / l * 0.45, 0, near); if (s.part === CHEST) { n.bait.spot.part = s.part; Object.assign(n.bait.spot.l, s.l); } }
    if (Math.hypot(fx, fz) < 0.3) { S.off = undefined; return; } const off = Math.atan2(fz * ex - fx * ez, fx * ex + fz * ez), now = S.off === undefined ? 0 : -Math.atan2(Math.sin(off - S.off), Math.cos(off - S.off)) / dt; S.off = off;
    b.spin(0, (clamp(off * K.holdFace, -K.holdSpin, K.holdSpin) - now) * (1 - Math.exp(-12 * dt)), 0);
  }
  /** v101: you let go of one that hangs in front of you: it is put down on its feet (hurt or too high: it drops as before). */
  function setDown(n, S, K) {
    if (n.hp < K.setHurt || n.state !== 'air' || n.held || n.body.pins.length || !S.eye) return; const b = n.body, X = b.P, h = HIPS * 3, y = floorUnder(X[h], X[h + 1] + 0.15, X[h + 2]); if (n.p.y - n.h / 2 - y > K.setHigh || Math.hypot(n.vel.x, n.vel.z) > 3) return;
    if (b.fall) { b.fall.stop(); b.fall.B.on = b.fall.B.to = 0; b.fall.B.set = false; b.fall.B.live = null; } const yaw = Math.atan2(S.eye.x - n.p.x, S.eye.z - n.p.z); n.rise = { x: n.p.x, y, z: n.p.z, yaw, long: K.setDown }; b.startRise(n.rise, n.lift0); b.up = false; n.state = 'rise'; n.t = 0; n.yaw = yaw; n.tossed = false;
  }
  /** v95: how far a moving body is drawn ahead of its last small step (so that it does not shake), late = s since that step. */
  const _m = { x: 0, y: 0, z: 0 }; function drift(n, late) { const b = n.body; if (blade?.steadyDraw && b.limp && (b.holds.length || b.pins.length)) return withHand(n, late); const on = late && b.limp && b.awake && n.state === 'air' && !b.holds.length && !b.pins.length; _m.x = on ? n.vel.x * late : 0; _m.y = on && !b.onFloor ? n.vel.y * late : 0; _m.z = on ? n.vel.z * late : 0; return _m; }
  /** v97: held or on a blade: the hand is drawn where it is now, the body was one small step behind it, each picture a different part of one (it shook by 5-8 mm). Along the blade it goes at its own speed. */
  const _r = { x: 0, y: 0, z: 0 }; function withHand(n, late) {
    const b = n.body, e = b.holds[0], p = b.pins[0]; if (e) { _m.x = e.to.x - e.at.x; _m.y = e.to.y - e.at.y; _m.z = e.to.z - e.at.z; }
    else { root(p.H, p.chop, _r); const u = along(p.H, 1, p.chop), x = _r.x - p.at.x, y = _r.y - p.at.y, z = _r.z - p.at.z, a = (n.vel.x * u.x + n.vel.y * u.y + n.vel.z * u.z) * late - x * u.x - y * u.y - z * u.z; _m.x = x + u.x * a; _m.y = y + u.y * a; _m.z = z + u.z * a; }
    const l = Math.hypot(_m.x, _m.y, _m.z); if (l > blade.steadyMost) _m.x = _m.y = _m.z = 0; return _m;
  }
  const free = (n) => !n.held && !n.web && !n.body.pins.length;
  function put(n) { const b = n.body, p = n.p, o = CHEST * 4; p.x = b.com.x; p.y = b.com.y; p.z = b.com.z; Object.assign(n.vel, b.vel); n.q = { x: b.Q[o], y: b.Q[o + 1], z: b.Q[o + 2], w: b.Q[o + 3] }; }
  function floorUnder(x, y, z) { const w = cast({ x, y, z }, _d, 60); return w ? y - w.t : world.floor ?? 0; }

  /** One fixed step of a monkey that is limp or gets up. */
  function step(n, dt) {
    const b = n.body, B = n.bait; if (how.two?.jigFast) { b.loose = b.pins.length ? null : how.two; if (b.fall) { b.fall.JIG.look = eye.on ? eye : null; b.fall.JIG.off = b.pins.length > 0; } } if (how.two && b.fall && b.fall.B.to > 0 && !(n.send && (n.send.up || how.two.holdOn && n.send.brake) && n.hp > 0) && (n.hp <= 0 || !n.held && !b.pins.length && (!n.tossed || n.t > 0.15 && b.onFloor))) { n.tossed = false; b.fall.brace(0, how.two, n.hp > 0); } if (b.fall && (B.fetch || B.tow)) b.fall.stop(); else if (how.curl && !(n.send && how.two?.liftKeep) && n.state !== 'rise' && b.onFloor && free(n) && !(b.fall && b.fall.F.on)) b.lively().curl(how.curl, dice);
    if (n.state === 'rise') { const g = n.rise, k = Math.min(1, n.t / (g.long || (b.up ? how.rise.riseLong : D.riseFor))), r = g.long ? 14 : 6; b.rise(k); n.p.x += (g.x - n.p.x) * Math.min(1, dt * r); n.p.z += (g.z - n.p.z) * Math.min(1, dt * r); n.p.y += (g.y + n.h / 2 - n.p.y) * Math.min(1, dt * r); n.vel.x = n.vel.y = n.vel.z = 0; if (k >= 1) stand(n); return; }
    if (n.send) guide(n, dt); if (B.fetch) fly(n, dt); else if (B.tow) { const v = b.vel, k = B.tow.all ? 1 : Math.min(1, dt * 12); b.push((B.tow.x - v.x) * k, (B.tow.y - v.y) * k, (B.tow.z - v.z) * k); } B.tow = null;
    if (b.awake) busy++; b.step(dt, G, world, busy > D.limpMost && !n.held); put(n); Object.assign(B.vel, n.vel);
    if (b.bump > D.thudFrom && time() - (n.thudT ?? -9) > 0.16) { n.thudT = time(); say('thud', { npc: n, at: { x: b.bumpAt.x, y: b.bumpAt.y + 0.03, z: b.bumpAt.z }, speed: b.bump }); if (b.bump > 3) env.smash(b.bumpAt, b.bump * 14, n.vel); }
    for (let k = b.pins.length - 1; k >= 0; k--) if (b.pins[k].off || b.pins[k].H.name !== b.pins[k].name) unpin(n, b.pins[k]);
    if (!(n.p.y > (world.floor ?? -1e3) - 3) || !Number.isFinite(n.p.x)) { n.state = 'gone'; n.t = 0; return; }   // never lost under the city
    if (b.awake) n.t0 = time();
    if (!b.awake && n.state === 'air') { n.state = 'down'; n.t = 0; if (n.hp <= 0) say('stars', { npc: n }); }
    if (n.state !== 'down') return; if (b.awake || !free(n)) { n.t = 0; return; }
    if (n.hp <= 0) { if (n.t > D.koLie && !(eye.on && Math.hypot(eye.x - n.p.x, eye.y - n.p.y, eye.z - n.p.z) < D.koWatch)) { say('poof', { npc: n, at: { ...n.p } }); n.state = 'gone'; n.t = 0; env.gone(n); } }
    else if (n.t > D.lieFor && !(D.lieNear && eye.on && Math.hypot(eye.x - n.p.x, eye.z - n.p.z) < D.lieNear)) rise(n);
  }
  /** From the pose it lies in back onto its hands: on its back it sits up, on its belly it pushes itself up. */
  function rise(n) {
    const b = n.body, u = b.world(CHEST, { x: 0, y: 1, z: 0 }, {}), f = b.world(CHEST, { x: 0, y: 0, z: 1 }, {}), X = b.P, c = CHEST * 3, h = HIPS * 3, ux = u.x - X[c], uz = u.z - X[c + 2], fy = f.y - X[c + 1], flat = Math.hypot(ux, uz); let yaw = flat > 0.35 ? Math.atan2(-ux * (fy >= 0 ? 1 : -1), -uz * (fy >= 0 ? 1 : -1)) : Math.atan2(f.x - X[c], f.z - X[c + 2]);
    const y = floorUnder(X[c], X[c + 1] + 0.15, X[c + 2]); n.rise = { x: (X[c] + X[h]) / 2, y, z: (X[c + 2] + X[h + 2]) / 2, yaw }; b.startRise(n.rise, n.lift0); b.up = !!how.rise; if (b.up) b.lively().startRise(n.rise, dice); n.state = 'rise'; n.t = 0; n.yaw = yaw;
  }
  function stand(n) {
    const g = n.rise; n.state = 'stand'; n.t = 0; n.body.limp = false; n.ground = g.y; n.p.x = g.x; n.p.y = g.y + n.h / 2; n.p.z = g.z; n.vel.x = n.vel.y = n.vel.z = 0; n.bend = { x: 0, y: 0, z: 0 }; n.bendV = { x: 0, y: 0, z: 0 }; n.spin = 0; n.stamp = -1; n.up = true; n.lift = n.lift0; n.goal = null; n.body.up = false; if (how.flee) n.flee = how.flee.fleeFor;
    Object.assign(n.pose, { row: n.body.rig.idle, row2: 0, blend: 1, head: 0 }); if (Math.hypot(g.x - n.home.x, g.z - n.home.z) > D.newPlace || g.y > (world.floor ?? 0) + 0.2) n.home = { x: g.x, y: g.y, z: g.z };
  }

  // --- hands ---
  /** A hand takes it at the spot of its skin nearest to p. Gives the hold, or null. */
  function seize(n, p) {
    if (!n.limps || n.state === 'gone' || !hands) return null; const was = place(n).spotAt(p.x, p.y, p.z, hands.grabIn, { l: { x: 0, y: 0, z: 0 } }), stood = n.state; limp(n); brace(n, stood); const b = n.body, o = was.part * 4, h = { part: was.part, l: was.l, at: { x: was.x, y: was.y, z: was.z }, to: { x: was.x, y: was.y, z: was.z }, left: 0, off: 0, q: null, n };
    h.q0 = [b.Q[o], b.Q[o + 1], b.Q[o + 2], b.Q[o + 3]]; b.holds.push(h); n.held = b.holds.length; n.scared = 4; b.wake(); return h;
  }
  /** vel = speed of the hand (world) when it is thrown, null = it only drops. */
  function release(h, vel = null) { const n = h.n, b = n.body, k = b.holds.indexOf(h); if (k < 0) return; n.looseT = time(); b.see(true); b.holds.splice(k, 1); n.held = b.holds.length; if (vel && !n.held) { b.fly(vel.x, vel.y, vel.z, 0.6); n.state = 'air'; } n.t = 0; }

  // --- the web (fetch.js) ---
  function hook(n, o, d, far) { const b = place(n), t = clamp((n.p.x - o.x) * d.x + (n.p.y - o.y) * d.y + (n.p.z - o.z) * d.z, 0, far), s = b.spotAt(o.x + d.x * t, o.y + d.y * t, o.z + d.z * t, 0, near); n.bait.spot.part = s.part; Object.assign(n.bait.spot.l, s.l); hook.last.d = s.d; return bait(n); }
  hook.last = { d: 0 };
  function bait(n) { const b = place(n); b.world(n.bait.spot.part, n.bait.spot.l, n.bait.p); return n.bait; }
  /** On its way to your hand: like a pulled weapon (combat.js stepItem), its limbs trail behind. */
  function fly(n, dt) {
    const B = n.bait, f = B.fetch, F = f.free, b = n.body; if (!f.on) { f.on = true; b.fly(B.vel.x, B.vel.y, B.vel.z, 0.4); b.spin(B.w.x * 0.35, B.w.y * 0.35, B.w.z * 0.35); if (n.state === 'down') n.state = 'air'; }
    bait(n); if (f.here) return; const s = b.spotAt(f.to.x, f.to.y, f.to.z, 0, near), x = f.to.x - (B.p.x + s.x) / 2, y = f.to.y - (B.p.y + s.y) / 2, z = f.to.z - (B.p.z + s.z) / 2, l = Math.hypot(x, y, z) || 1e-6; f.t += dt; f.v = Math.min(f.top, f.v + F.faster * dt); if (s.d < F.grab) { f.here = true; return; }
    const v = b.vel, up = Math.min(F.loft, G * l / f.v / 2), k = 1 - Math.exp(-(F.turn + F.turnNear / Math.max(l, 0.3)) * dt), dx = (x / l * f.v + f.move.x - v.x) * k, dy = (y / l * f.v + up + f.move.y - v.y) * k, dz = (z / l * f.v + f.move.z - v.z) * k; b.push(dx, dy, dz); const o = B.spot.part * 3; b.V[o] += dx * 0.3; b.V[o + 1] += dy * 0.3; b.V[o + 2] += dz * 0.3;
    const sp = Math.hypot(v.x, v.y, v.z) || 1e-6, w = f.t > 0.12 && cast(n.p, { x: v.x / sp, y: v.y / sp, z: v.z / sp }, sp * dt + 0.12); if (w && w.t < l - 0.5 && v.x * w.n.x + v.y * w.n.y + v.z * w.n.z < -3 && w.n.y < 0.5 || f.t > 3.5) B.fetch = null;
  }

  // --- blades ---
  /** The point of a blade goes in: from now on the spot sits on the blade (doll.js blades). u = along the blade. */
  function pin(n, H, W, at, u, part, vel, chop = null) {   // chop = { up: m along the handle, edge, deep }: it goes in with its edge, u = the way the edge looks
    const stood = n.state; limp(n); brace(n, stood); const b = n.body, o = root(H, chop, {}), hi = chop ? chop.edge : W.to, t = Math.min(hi - 0.01, (at.x - o.x) * u.x + (at.y - o.y) * u.y + (at.z - o.z) * u.z), x = o.x + u.x * t, y = o.y + u.y * t, z = o.z + u.z * t;   // exactly on the blade's line: nothing jumps
    b.pins.push({ H, name: H.name, part, l: b.local(part, x, y, z, {}), l2: b.local(part, x + u.x * 0.12, y + u.y * 0.12, z + u.z * 0.12, {}), deep: 0.12, s: t, lo: chop ? Math.min(t, hi - chop.deep) : Math.min(W.from + 0.01, W.to - 0.05), hi, chop, gain: !chop && blade.throughLong && W.to - W.from > blade.throughLong ? Math.max(1, (hi - W.from) / blade.throughReach) : 1, out: false, from: { x: H.p.x - vel.x / 72, y: H.p.y - vel.y / 72, z: H.p.z - vel.z / 72 }, go: 1, at: o, v: { x: 0, y: 0, z: 0 }, rv: { x: 0, y: 0, z: 0 }, left: 0, way: 0, ride: { x: 0, y: 0, z: 0 }, time: 1 / 72, off: false, entry: 0.16 }); for (let k = 0; k < 27; k++) b.V[k] *= 0.25; b.wake();
  }
  /** v96: the point comes out on the other side: the skin is wet there too, once each time. */
  const _b = { x: 0, y: 0, z: 0 }, _s = { l: { x: 0, y: 0, z: 0 } };
  function behind(n, p, H) { const u = along(H, 1), k = p.hi; _b.x = H.p.x + u.x * k; _b.y = H.p.y + u.y * k; _b.z = H.p.z + u.z * k; if (p.s > p.hi - 0.08) { p.out = false; return; } const s = n.body.spotAt(_b.x, _b.y, _b.z, 0, _s); if (s.d < 0.012) { if (s.d < -0.02) p.out = false; return; } if (p.out) return; p.out = true; if (wet(H.W)) { mark(n, s.part, s.l, 0.8); say('bleed', { npc: n, at: { x: s.x, y: s.y, z: s.z }, dir: u }); } }
  /** Where a blade's line starts: the hand, or for a chop the place on the handle behind the edge. */
  function root(H, chop, out) { const k = chop ? chop.up : 0, q = H.q; out.x = H.p.x + k * 2 * (q.x * q.y - q.w * q.z); out.y = H.p.y + k * (1 - 2 * (q.x ** 2 + q.z ** 2)); out.z = H.p.z + k * 2 * (q.y * q.z + q.w * q.x); return out; }
  function unpin(n, p) { const b = n.body, k = b.pins.indexOf(p); if (k < 0) return; b.pins.splice(k, 1); n.cd = Math.max(n.cd, 0.3); n.outAt = time() + (blade.stabAgain || 0); if (!real) mark(n, p.part, p.l); say('pull', { npc: n, at: b.world(p.part, p.l, {}), dir: along(p.H, -1, p.chop), W: p.H.W, soft: true, real: wet(p.H.W) }); b.wake(); }
  const real = !!blade?.stainMost, wet = (W) => real && W.hit === 'cut' && !W.mess, along = (H, k, chop) => chop ? { x: -k * 2 * (H.q.x * H.q.z + H.q.w * H.q.y), y: -k * 2 * (H.q.y * H.q.z - H.q.w * H.q.x), z: -k * (1 - 2 * (H.q.x ** 2 + H.q.y ** 2)) } : ({ x: k * 2 * (H.q.x * H.q.y - H.q.w * H.q.z), y: k * (1 - 2 * (H.q.x ** 2 + H.q.z ** 2)), z: k * 2 * (H.q.y * H.q.z + H.q.w * H.q.x) });
  /** You let go of the weapon while it is in: it stays in the body. i = the loose weapon. */
  function leave(H, i) { for (const n of npcs) { const p = n.body && pinOf(n, H); if (!p) continue; n.body.pins.splice(n.body.pins.indexOf(p), 1); i.stuck = true; i.npc = n; stick(i, n, n.body.world(p.part, p.l, {})); i.wound.l = p.l; i.wound.part = p.part; return; } }
  /** A thing that stuck in it is out again. */
  function healed(i) { const w = i.wound; i.wound = null; if (w.n.state === 'gone') return; mark(w.n, w.part, w.l); say('pull', { npc: w.n, at: w.n.body.world(w.part, w.l, {}), W: i.W, soft: true, real: wet(i.W) }); }
  const pinOf = (n, H) => n.body.pins.find((p) => p.H === H);
  /** Every picture, before the steps: the blade has moved from → H.p. */
  function carry(H, from, dt) { for (const n of npcs) if (n.body) for (const p of n.body.pins) if (p.H === H) { const x = H.p.x - from.x, y = H.p.y - from.y, z = H.p.z - from.z; Object.assign(p.from, from); if (Math.hypot(x, y, z) > 0.7) { Object.assign(p.from, H.p); root(H, p.chop, p.at); if (n.body.pins[0] === p && !n.body.holds.length) n.body.shift(x, y, z); } p.go = 0; p.time = p.left = dt; const r = H.ride; if (r) { p.ride.x += r.x; p.ride.y += r.y; p.ride.z += r.z; } else p.ride.x = p.ride.y = p.ride.z = 0; if (blade.throughLong && !p.chop) behind(n, p, H); if (p.way > blade.stainWay && wet(H.W)) { p.way = 0; mark(n, p.part, p.l, 0.3); say('bleed', { npc: n, at: n.body.world(p.part, p.l, {}), dir: along(H, -1, p.chop) }); } } }   // you were set somewhere else: the body comes along, it is not flung
  /** A thing stays in the body: it moves with that part. */
  function stick(i, n, at) { const b = place(n), s = b.spotAt(at.x, at.y, at.z, 0, { l: { x: 0, y: 0, z: 0 } }), o = s.part * 4; i.part = s.part; i.lp = b.local(s.part, i.p.x, i.p.y, i.p.z, {}); const Q = b.Q, x = -Q[o], y = -Q[o + 1], z = -Q[o + 2], w = Q[o + 3], q = i.q; i.lq = { x: w * q.x + x * q.w + y * q.z - z * q.y, y: w * q.y - x * q.z + y * q.w + z * q.x, z: w * q.z + x * q.y - y * q.x + z * q.w, w: w * q.w - x * q.x - y * q.y - z * q.z }; i.wound = { n, part: s.part, l: s.l }; }
  function stuck(i) { const b = place(i.npc), Q = b.Q, o = i.part * 4, x = Q[o], y = Q[o + 1], z = Q[o + 2], w = Q[o + 3], q = i.lq; b.world(i.part, i.lp, i.p); i.q = { x: w * q.x + x * q.w + y * q.z - z * q.y, y: w * q.y - x * q.z + y * q.w + z * q.x, z: w * q.z + x * q.y - y * q.x + z * q.w, w: w * q.w - x * q.x - y * q.y - z * q.z }; }
  /** A cut or a shot at this point: a plaster on the skin there. */
  function patch(n, at) { const s = place(n).spotAt(at.x, at.y, at.z); mark(n, s.part, s.l); }
  /** A plaster where the blade was (no blood, no wound). */
  function mark(n, part, l, more = 1) { if (!blade || !n.limps) return; if (real) { fresh1.push({ n, part, l: { ...l }, more }); return; } const b = n.body, p = b.world(part, l, {}), s = b.spotAt(p.x, p.y, p.z); part = s.part; l = s.l; for (const m of marks) if (m.n === n && m.part === part && Math.hypot(m.l.x - l.x, m.l.y - l.y, m.l.z - l.z) < 0.07) { m.t = 0; return; } if (marks.length >= blade.markMost) marks.shift(); marks.push({ n, part, l: { ...l }, l2: b.local(part, s.x + s.nx * 0.05, s.y + s.ny * 0.05, s.z + s.nz * 0.05, {}), t: 0, turn: (marks.length * 2.4) % 3 }); }

  /** Blood soaks into fur and cloth round this spot: a new stain, or the one next to it grows. Model units, on the skin before the bones move it (folk.js paints it). */
  const fresh1 = [];   // painted at the next step: then the body is limp and lies as it is drawn
  function stain(n, part, l, more) {
    const b = n.body, p = b.world(part, l, {}), k = 1 / b.size, L = n.stains ||= []; let c; if (n.skin && b.limp) { p.x *= k; p.y *= k; p.z *= k; c = skinSpot(n.skin, b.draw(n.skin.bones ||= new Float32Array(b.bones * 24), 0, 0, 0), p); } else { const s = b.spotAt(p.x, p.y, p.z); c = b.bindOf(s.part, s.l); }
     let best = null, d = 9; for (const o of L) { const e = Math.hypot(o.x - c.x, o.y - c.y, o.z - c.z); if (e < d) { d = e; best = o; } }
    if (best && (d < blade.stainNear * k || L.length >= blade.stainMost)) best.to = Math.min(blade.stainMax * k, best.to + blade.stainMore * k * more); else L.push({ x: c.x, y: c.y, z: c.z, r: 0, to: blade.stainStart * k });
  }

  /** An open hand on it: gives { d = m from its skin (below 0 = in it), x, y, z = from the hand into the body } or null when it is far away. */
  const _t = { d: 0, x: 0, y: 0, z: 0 };
  function touch(n, h, r) { if (Math.hypot(n.p.x - h.x, n.p.y - h.y, n.p.z - h.z) > 1.2) return null; const b = place(n), s = b.spotAt(h.x, h.y, h.z, 0, near), k = 1 / (s.d || 1e-6); _t.d = s.d; _t.x = (s.x - h.x) * k; _t.y = (s.y - h.y) * k; _t.z = (s.z - h.z) * k; if (b.limp && n.state !== 'rise' && s.d < r) b.touch.push({ x: h.x, y: h.y, z: h.z, r }); return _t; }
  function begin(dt) { busy = 0; if (fresh1.length) { for (const f of fresh1) if (f.n.state !== 'gone') { place(f.n); stain(f.n, f.part, f.l, f.more); } fresh1.length = 0; } for (const m of marks) m.t += dt; for (let k = marks.length - 1; k >= 0; k--) if (marks[k].t > blade.markLife || marks[k].n.state === 'gone') marks.splice(k, 1); for (const n of npcs) if (n.stains) for (const o of n.stains) o.r += Math.min(o.to - o.r, dt * blade.stainStart / n.body.size / blade.stainTime * 1.5); for (const n of npcs) if (n.body) n.web = time() - (n.webT ?? -9) < 0.1; }
  return { how, toss, send, drift, collapse, give, fresh, place, hit, limp, flop, step, seize, release, hook, bait, pin, pinOf, unpin, carry, stick, stuck, leave, healed, patch, mark, marks, touch, begin, floorUnder, eye };
}
