// How a monkey that is hit falls, lies and gets up (PURE, no three.js), as in the user's video (docs/VIDEO_ANALYSIS_v91_npc_hits.md). On top of the limp body of doll.js; without it everything is v90.
// Falling: it slumps on the spot (arms up to its face), tips over and lies curled up. A bullet only jerks the part it meets. Numbers: CONFIG.featureValues.folkCollapse / folkCurl / folkRise.
import { CHEST, HEAD, HIPS } from './dollRig.js';

const clamp = (a, lo, hi) => Math.max(lo, Math.min(hi, a)), ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const inv = (q) => [-q[0], -q[1], -q[2], q[3]], about = (x, y, z, a) => { const s = Math.sin(a / 2); return [x * s, y * s, z * s, Math.cos(a / 2)]; };
const turn = (q, v) => { const u = 2 * (q[1] * v[2] - q[2] * v[1]), w = 2 * (q[2] * v[0] - q[0] * v[2]), t = 2 * (q[0] * v[1] - q[1] * v[0]); return [v[0] + q[3] * u + q[1] * t - q[2] * w, v[1] + q[3] * w + q[2] * u - q[0] * t, v[2] + q[3] * t + q[0] * w - q[1] * u]; };
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], size3 = (a) => Math.hypot(a[0], a[1], a[2]), unit = (a) => { const l = size3(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const swing = (a, b) => { const c = cross(a, b), w = 1 + dot(a, b); if (w < 1e-6) { const s = unit(Math.abs(a[0]) < 0.9 ? cross(a, [1, 0, 0]) : cross(a, [0, 1, 0])); return [...s, 0]; } const l = Math.hypot(...c, w); return [c[0] / l, c[1] / l, c[2] / l, w / l]; };
const slerp = (a, b, t, keep = false) => { let d = clamp(a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], -0.998, 1), s = 1; if (d < 0 && !keep) { d = -d; s = -1; } let x = 1 - t, y = t; if (d < 0.9995) { const o = Math.acos(d), z = Math.sin(o); x = Math.sin((1 - t) * o) / z; y = Math.sin(t * o) / z; } const q = a.map((v, i) => v * x + b[i] * y * s), l = Math.hypot(...q); return q.map((v) => v / l); };
const deg = Math.PI / 180, X = [1, 0, 0], ARMS = [[3, 4, 5, 2, 1], [6, 7, 8, 5, -1]];   // upper arm, forearm, hand, its first link, side (+1 = its right arm lies at +x)

/** What the poses are made of: the standing skeleton. g = the inside of a doll (doll.js guts). */
export function createFall(me, g) {
  const { P, Q, V, W, X: S, iq, ip, JA0, JB0, LINKS, size, mass, all, untwist, spinPart } = g, q0 = Array.from({ length: 9 }, (_, i) => Array.from(iq.subarray(i * 4, i * 4 + 4))), p0 = Array.from({ length: 9 }, (_, i) => [ip[i * 3] * size, ip[i * 3 + 1] * size, ip[i * 3 + 2] * size]);
  const link = (b) => LINKS.findIndex((x) => x[1] === b), J = (A, l) => [A[l * 3], A[l * 3 + 1], A[l * 3 + 2]];
  // each arm as it hangs when it stands, in the monkey's own directions (x side, y up, z front): shoulder, elbow, wrist, the axis of the elbow
  const arms = ARMS.map(([u, f, h, , side], e) => {
    const shoulder = add(p0[CHEST], turn(q0[CHEST], J(JA0, link(u)))), at = (b, l) => turn(q0[b], J(JA0, l)), elbow = add(shoulder, add(at(u, link(f)), turn(q0[u], J(JB0, link(u))), -1)), wrist = add(elbow, add(at(f, link(h)), turn(q0[f], J(JB0, link(f))), -1)), axis = turn(q0[u], g.elbow[e].a), up = add(elbow, shoulder, -1), low = add(wrist, elbow, -1);
    const long = (a) => size3(add(up, turn(about(...axis, a), low))), U = turn(q0[u], g.elbow[e].u), Fo = turn(q0[f], g.elbow[e].f), bent = Math.atan2(dot(cross(U, Fo), axis), dot(U, Fo)); return { u, f, h, side, shoulder, elbow, wrist, axis, up, low, long, lo: 8 * deg - bent, hi: 140 * deg - bent };   // lo..hi = how far the elbow can still turn from how it stands
  });
  /** The arm reaches for a wrist place t (from the shoulder, chest straight): turns of upper arm and forearm on top of how they stand; the elbow stays on the side it is on when it stands. */
  function reach(A, t) {
    const far = size3(t); let lo = A.lo, hi = A.hi; for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; if (A.long(m) > far) lo = m; else hi = m; } const b = (lo + hi) / 2, fold = about(...A.axis, b), w = add(A.up, turn(fold, A.low)), d = unit(t); let s = swing(unit(w), d);
    const e = turn(s, A.up), flat = (v) => add(v, d, -dot(v, d)), a = flat(e), c = flat(A.up), n = size3(a) * size3(c); if (n > 1e-5) { const k = Math.min(1, n / (0.02 * size * size)); s = mul(about(...d, Math.atan2(dot(cross(a, c), d), dot(a, c)) * k), s); } return [s, mul(s, fold)];
  }

  // --- poses for falling and lying: what every joint wants (turn of the child seen from its parent) ---
  const want = LINKS.map(() => [0, 0, 0, 1]);
  /** o = { bend, twist (deg, hips against chest), nod, tilt, look (deg, head), hands: [right, left] = wrist places in shares of its height (side, up, front) } */
  function aim(o) {
    const T = q0.map((q) => q), H = me.rig.height * size, set = (b, r) => { T[b] = mul(r, q0[b]); }; set(HIPS, mul(about(0, 1, 0, o.twist * deg), about(1, 0, 0, -o.bend * deg))); set(HEAD, mul(about(0, 1, 0, o.look * deg), mul(about(0, 0, 1, o.tilt * deg), about(1, 0, 0, o.nod * deg))));
    arms.forEach((A, i) => { const h = o.hands[i], [u, f] = reach(A, add([A.side * h[0] * H, h[1] * H, h[2] * H], A.shoulder, -1)); set(A.u, u); set(A.f, f); set(A.h, f); });
    LINKS.forEach(([a, b], l) => { want[l] = mul(inv(T[a]), T[b]); });
  }
  const GUARD = [[0.10, 0.76, 0.33], [0.16, 0.66, 0.34]], FOLD = [[0.03, 0.44, 0.27], [0.12, 0.70, 0.30]], OUT = [[0.10, 0.64, 0.33], [0.42, 0.50, 0.26]];
  /** The joints turn towards what they want: rate 1/s. */
  function muscles(h, rate, held = null) {   // held = the hands on it: an arm that you hold hangs loose, and held by the head everything does, else it would push into your hand
    const k = 1 - Math.exp(-rate * h), most = 14 * h; for (let l = 0; l < LINKS.length; l++) {
      if (held) { let mine = false; for (const e of held) if (e.part === HEAD || e.part > 2 && LINKS[l][1] > 2 && (e.part > 5) === (LINKS[l][1] > 5)) mine = true; if (mine) continue; }   // e = B * inverse(A * want), written out: no arrays, it runs 480 times a second
      const a = LINKS[l][0], b = LINKS[l][1], o = a * 4, p = b * 4, w = want[l], ax = Q[o], ay = Q[o + 1], az = Q[o + 2], aw = Q[o + 3], gx = aw * w[0] + ax * w[3] + ay * w[2] - az * w[1], gy = aw * w[1] - ax * w[2] + ay * w[3] + az * w[0], gz = aw * w[2] + ax * w[1] - ay * w[0] + az * w[3], gw = aw * w[3] - ax * w[0] - ay * w[1] - az * w[2], bx = Q[p], by = Q[p + 1], bz = Q[p + 2], bw = Q[p + 3];
      const f = (bw * gw + bx * gx + by * gy + bz * gz < 0 ? -2 : 2) * k; untwist(a, b, (bx * gw - bw * gx - by * gz + bz * gy) * f, (by * gw - bw * gy - bz * gx + bx * gz) * f, (bz * gw - bw * gz - bx * gy + by * gx) * f, most);
    }
  }

  /** It lies: from now on every joint stays as it is (else it would creep about, or its arms would fall flat again). */
  function settle(h) { const was = F.lies; F.lies += h; if (was < F.C2 && F.lies >= F.C2) for (let l = 0; l < LINKS.length; l++) { const [a, b] = LINKS[l]; want[l] = mul(inv([Q[a * 4], Q[a * 4 + 1], Q[a * 4 + 2], Q[a * 4 + 3]]), [Q[b * 4], Q[b * 4 + 1], Q[b * 4 + 2], Q[b * 4 + 3]]); } }
  const F = { C2: 0.7, on: false, t: 0, lies: 0, dir: [0, 0, 1], C: null, U: null, sink: 0.35, pose: 0, mirror: false, air: false };
  /** It is hit and gives way. dir = the way of the shot (world x, z), C / U = folkCollapse / folkCurl (or null), dice() 0..1. */
  function start(dir, C, U, dice) {
    F.C = C; F.U = U; F.on = true; F.t = F.lies = 0; const r = dice(), away = Math.atan2(dir.x, dir.z), a = away + (r < 0.45 ? (dice() - 0.5) * 0.9 : (r < 0.725 ? 1 : -1) * (1.2 + dice() * 0.8)); F.dir = [Math.sin(a), 0, Math.cos(a)]; F.sink = C.fallSlump * (0.85 + dice() * 0.3); F.pose = dice(); F.mirror = dice() < 0.5; F.turned = 0;
    pose(true); for (let i = 0; i < 27; i++) { V[i] *= 0.3; W[i] *= 0.3; }
  }
  /** Something else moves it now (a hand, a web, a blade, a bang). */
  function stop() { F.on = false; if (F.air) { F.curls = false; F.lies = 0; } }
  /** It comes to lie after a flight: arms and hips curl up too. */
  function curl(U, dice) { if (!U || F.U === U && F.lies >= 0 && !F.on && F.curls) return; F.U = U; F.curls = true; F.lies = 0; F.pose = dice(); F.mirror = dice() < 0.5; pose(false); }
  function pose(falling) {
    const m = F.mirror ? 1 : 0, two = (a) => (m ? [a[1], a[0]] : a), s = m ? -1 : 1; if (falling) aim({ bend: 16, twist: 8 * s, nod: 26, tilt: 6 * s, look: 0, hands: two(GUARD) });
    else aim({ bend: 30, twist: 24 * s, nod: 14, tilt: 8 * s, look: 14 * s, hands: two(F.pose < 0.5 ? FOLD : OUT) });
  }
  // v94: it keeps itself upright, hands up in front of the chest, although a hand, a web or a blade holds it: from `on` 1 (strong) to 0 (limp)
  const B = { on: 0, to: 0, fade: 1, rate: 9, hold: 10, set: false };
  /** to = how strong, C = folkTwoWebs. Fades out in C.braceFade seconds when to = 0. */
  function brace(to, C, quick = false) { if (to > 0) B.live = null; B.to = to; B.fade = quick ? 0.12 : C.braceFade; B.rate = C.braceRate; B.hold = C.braceHold; if (to > 0) { B.on = Math.max(B.on, to); F.on = F.curls = false; if (!B.set) { aim({ bend: 6, twist: 0, nod: 4, tilt: 0, look: 0, hands: UPHELD }); B.set = true; } } B.C = C; if (to > 0 && !(B.on > 0.99 && JIG.was)) JIG.was = null; }
  /** v98: it is thrown through the air by two webs: it leans back from the yank and swings (a pendulum that feels its own speeding up and slowing down), turns a little and throws its arms about. C = folkAlive in folkTwoWebs. */
  function fling(C, dice, stands) {
    const s = () => (dice() < 0.5 ? -1 : 1), turn = s() * C.swayTurn * (0.4 + dice() * 0.6); if (!stands) return turn; B.live = { C, t: 0, x: 0, z: 0, vx: 0, vz: 0, was: null, a: dice() * 6.28, b: dice() * 6.28, beat: 0.85 + dice() * 0.3, next: 0, side: (dice() * 2 - 1) * 0.5 }; return turn;   // rad/s it turns
  }
  function alive(h) {
    const L = B.live, C = L.C; L.t += h; let vx = 0, vz = 0; for (let i = 0; i < 9; i++) { const m = mass[i] / all; vx += V[i * 3] * m; vz += V[i * 3 + 2] * m; }
    const f = C.swayFast, k = 2 * C.swayCalm * f, got = L.was ? [clamp(vx - L.was[0], -0.6, 0.6), clamp(vz - L.was[1], -0.6, 0.6)] : [0, 0]; L.was = [vx, vz];
    L.vx += (-f * f * L.x - k * L.vx) * h - (got[0] - got[1] * L.side * 0.4) * C.swayGain * f; L.vz += (-f * f * L.z - k * L.vz) * h - (got[1] + got[0] * L.side * 0.4) * C.swayGain * f; L.x += L.vx * h; L.z += L.vz * h; const l = Math.hypot(L.x, L.z); if (l > C.swayMost) { L.x *= C.swayMost / l; L.z *= C.swayMost / l; }
    if (L.t < L.next) return; L.next = L.t + 0.008; const w = C.armBeat * 6.28 * L.beat, wild = C.armWild * (L.t < C.armUntil ? 1 : Math.max(0.35, 1 - (L.t - C.armUntil) * 1.6)), hand = (p, o) => [0.24 + Math.sin(w * L.t + p) * wild, 0.68 + Math.sin(w * 0.8 * L.t + p + 1.9) * wild, 0.2 + Math.cos(w * L.t + p + o) * wild * 0.7];
    loose({ bend: 10 + 12 * Math.sin(w * 0.5 * L.t + L.a), twist: 10 * Math.sin(w * 0.4 * L.t + L.b), nod: 6 + 10 * Math.sin(w * 0.45 * L.t + L.b), tilt: 8 * Math.sin(w * 0.35 * L.t + L.a), look: 16 * Math.sin(w * 0.3 * L.t + L.b), hands: [hand(L.a, 0.4), hand(L.b, -0.5)] });
  }
  // v99: arms, head and hips are a loose weight on a spring: they lag behind every start and stop, swing past two or three times and come to rest. No joint gets weak, so nothing trembles.
  const JIG = { x: [0, 0, 0], v: [0, 0, 0], was: null, eye: 0, C: null, off: false };
  function jig(h, C) {
    JIG.C = C; let x = 0, y = 0, z = 0; for (let i = 0; i < 9; i++) { const m = mass[i] / all; x += V[i * 3] * m; y += V[i * 3 + 1] * m; z += V[i * 3 + 2] * m; } const c = CHEST * 4, q = turn([Q[c], Q[c + 1], Q[c + 2], Q[c + 3]], turn(inv(q0[CHEST]), [0, 0, 1])), l = Math.hypot(q[0], q[2]) || 1, fx = q[0] / l, fz = q[2] / l, W0 = JIG.was || [x, y, z], a = [x - W0[0], y - W0[1], z - W0[2]].map((e) => clamp(e, -0.4, 0.4)); JIG.was = [x, y, z];
    const got = [a[0] * fz - a[2] * fx, a[1], a[0] * fx + a[2] * fz], f = C.jigFast, k = 2 * C.jigCalm * f; for (let i = 0; i < 3; i++) { JIG.v[i] += (-f * f * JIG.x[i] - k * JIG.v[i]) * h - got[i] * C.jigGain * f; JIG.x[i] = clamp(JIG.x[i] + JIG.v[i] * h, -C.jigMost, C.jigMost); }   // side, up, front, as it sees them
    const e = JIG.look, sp = Math.hypot(x, y, z); JIG.eye += ((e && sp < 5 ? 1 : 0) - JIG.eye) * Math.min(1, h * 5); if (e) { const dx = e.x - P[CHEST * 3], dy = e.y - P[CHEST * 3 + 1], dz = e.z - P[CHEST * 3 + 2]; JIG.yaw = clamp(Math.atan2(dx * fz - dz * fx, dx * fx + dz * fz) / deg, -C.jigLook, C.jigLook); JIG.up = clamp(-Math.atan2(dy - 0.2 * size, Math.hypot(dx, dz)) / deg, -30, 25); }
  }
  /** aim() with the swinging on top, and its head turned to you once it is slow. */
  function loose(o) {
    if (!JIG.C) return aim(o); const [s, u, f] = JIG.x, e = JIG.eye, H = (p, side) => [p[0] + s * side * 0.45, p[1] + u * 0.5, p[2] + f * 0.6]; aim({ bend: o.bend + f * 45, twist: o.twist + s * 40, nod: (o.nod + f * 65) * (1 - e * 0.5) + (JIG.up || 0) * e, tilt: o.tilt + s * 45, look: o.look * (1 - e) + (JIG.yaw || 0) * e, hands: [H(o.hands[0], 1), H(o.hands[1], -1)] });
  }
  const UPHELD = [[0.13, 0.62, 0.26], [0.17, 0.58, 0.27]], HELD = { bend: 6, twist: 0, nod: 4, tilt: 0, look: 0, hands: UPHELD };
  function upright(h) {
    if (B.on > B.to) B.on = Math.max(B.to, B.on - h / B.fade); if (B.on <= 0) { B.set = false; B.live = null; return; } const L = B.live, K = B.C?.jigFast && !JIG.off ? B.C : null; if (K) jig(h, K); else if (JIG.C) { JIG.C = null; if (!L) aim(HELD); } if (L) alive(h); else if (K && (JIG.next = (JIG.next || 0) - h) < 0) { JIG.next = 0.008; loose(HELD); } muscles(h, (L || K ? (L ? L.C : K).armRate : B.rate) * B.on, me.holds);
    const c = CHEST * 4, up = turn([Q[c], Q[c + 1], Q[c + 2], Q[c + 3]], turn(inv(q0[CHEST]), [0, 1, 0])), e = cross(up, L ? unit([L.x, 1, L.z]) : [0, 1, 0]), a = 1 - Math.exp(-(K && !L ? K.jigHold : B.hold) * B.on * h); if (up[1] < -0.95) e[0] += 0.3; for (const i of [CHEST, HIPS, HEAD]) { let mine = false; for (const g of me.holds) if (g.part === i && i === HEAD) mine = true; if (!mine) spinPart(i, e[0] * a, e[1] * a, e[2] * a); }
  }
  /** v102: bullets that still go in: before the step moves anything (later, the speed would be worked out again without them). */
  function hitsIn(h) {
    for (let i = hits.length - 1; i >= 0; i--) { const o = hits[i], k = Math.min(1, h / o.left); o.left -= h; jolt(o.i, o.r, o.d, o.j * k, o.body * k); o.j -= o.j * k; o.body -= o.body * k; if (o.left <= 1e-6) hits.splice(i, 1); }
  }
  /** One tiny step, before the joints are closed. free = nothing holds it. */
  function tiny(h, free) {
    if (B.on > 0) upright(h);
    if (!free) { F.on = false; F.curls = false; return; }
    if (!F.on) { if (F.curls && F.U && me.onFloor) { settle(h); muscles(h, F.U.curlRate * (F.lies > F.C2 ? 3 : 1)); } return; }
    const C = F.C, c = CHEST * 4, up = turn([Q[c], Q[c + 1], Q[c + 2], Q[c + 3]], turn(inv(q0[CHEST]), [0, 1, 0])), D = F.dir, was = F.t; F.t += h;
    if (F.U) muscles(h, F.t < F.sink + 0.25 ? F.U.guardRate : F.U.curlRate * (F.lies > F.C2 ? 3 : 1)); if (was < F.sink + 0.25 && F.t >= F.sink + 0.25) pose(false);
    // first it is still half held up (its strength goes), it slowly leans; then it tips over by its own weight
    const over = (F.t - F.sink) / C.fallOver, k = over < 1.25 ? 1 : 0, to = (F.t < F.sink ? C.fallLean * ease(F.t / F.sink) : C.fallLean + (88 - C.fallLean) * Math.min(1, over) ** 1.6) * deg;
    if (k) { const e = cross(up, [D[0] * Math.sin(to), Math.cos(to), D[2] * Math.sin(to)]), a = 1 - Math.exp(-C.fallHold * h); for (const i of [CHEST, HIPS]) spinPart(i, e[0] * a, e[1] * a, e[2] * a); }
    if (me.onFloor && over > 1) settle(h);
  }
  /** After a tiny step: it stays where it is. */
  function calm(h) {
    if (B.live) { const k = Math.exp(-B.live.C.swayStill * h); for (const i of [CHEST, HIPS, HEAD]) { W[i * 3] *= k; W[i * 3 + 2] *= k; } }   // v98: it swings, it does not shake
    if (!F.on) { if (F.curls && F.lies > F.C2 && (me.onFloor || !F.air)) rest3(h, 5); return; } let x = 0, z = 0; for (let i = 0; i < 9; i++) { x += V[i * 3] * mass[i] / all; z += V[i * 3 + 2] * mass[i] / all; } const k = 1 - Math.exp(-F.C.fallStay * h); x *= k; z *= k; for (let i = 0; i < 9; i++) { V[i * 3] -= x; V[i * 3 + 2] -= z; }   // v97 (air): only while it lies: this also braked a lying one that was pulled through the air
    if (F.lies > 0.15) rest3(h, F.C.fallCalm);
  }
  function rest3(h, k) { const r = Math.exp(-k * h); for (let i = 0; i < 27; i++) { W[i] *= r; if (i % 3 !== 1) V[i] *= r; } }
  /** A bullet meets part i at `at`: only that part jumps, j = m/s; the body as a whole gets `body` (m/s). */
  const hits = [];
  function jerk(i, at, d, j, body, spread = 0) {   // spread = s it goes in over (v102)
    me.wake(); F.lies = Math.min(F.lies, F.C2 - 0.25); const r = [at.x - P[i * 3], at.y - P[i * 3 + 1], at.z - P[i * 3 + 2]]; if (spread) hits.push({ i, r, d: { ...d }, j, body, left: spread }); else jolt(i, r, d, j, body);
  }
  function jolt(i, r, d, j, body) {
    const m = mass[i] / all, k = 0.3 / Math.max(0.12, m) * j, x = d.x * k, y = d.y * k, z = d.z * k; for (let n = 0; n < 9; n++) { V[n * 3] += d.x * body - x * m; V[n * 3 + 1] -= y * m; V[n * 3 + 2] += d.z * body - z * m; } V[i * 3] += x; V[i * 3 + 1] += y; V[i * 3 + 2] += z;
    const w = cross(r, [x, y, z]), s = 9 / size; for (let n = 0; n < 3; n++) W[i * 3 + n] = clamp(W[i * 3 + n] + clamp(w[n] * s, -5, 5), -12, 12);
  }

  // --- getting up: front: it pushes itself up on both hands; back: it sits up on its hands. Then bent, one hand on its head, then straight ---
  const R = { q: null, at: null, hip: null, end: null, sign: 1, side: 0, stand: null }, key = (t, L) => { let i = 1; while (i < L.length - 1 && t > L[i][0]) i++; const [a, x] = L[i - 1], [b, y] = L[i]; return x + (y - x) * ease((t - a) / (b - a)); };
  function startRise(at, dice) {
    R.q = Array.from({ length: 9 }, (_, i) => Array.from(Q.subarray(i * 4, i * 4 + 4))); R.at = at; R.last = []; R.hip = [S[0], S[1], S[2]]; R.from = [S[3], S[4], S[5]]; R.yaw = [0, Math.sin(at.yaw / 2), 0, Math.cos(at.yaw / 2)]; R.side = dice() < 0.5 ? 0 : 1; const f = turn([Q[4], Q[5], Q[6], Q[7]], turn(inv(q0[CHEST]), [0, 0, 1])); R.sign = f[1] > 0 ? -1 : 1; F.on = F.curls = false;
  }
  /** t 0..1 → fills Q and the place of the chest. lift = how high it stands. */
  function rise(t, lift) {
    const sg = R.sign, s0 = ease(t / 0.2), pitch = key(t, sg > 0 ? [[0, 78], [0.17, 78], [0.46, 40], [0.62, 30], [0.8, 20], [1, 0]] : [[0, -78], [0.14, -72], [0.42, -20], [0.62, 26], [0.8, 20], [1, 0]]) * deg, put = (i, q) => { for (let k = 0; k < 4; k++) Q[i * 4 + k] = q[k]; }, first = (a, b, now) => { const old = mul(inv(R.q[a]), R.q[b]), l = R.last[b] || old; if (now[0] * l[0] + now[1] * l[1] + now[2] * l[2] + now[3] * l[3] < 0) now = now.map((v) => -v); R.last[b] = now; return slerp(old, now, s0, true); };   // always the same way round: no arm flips over half way
    const tip = mul(R.yaw, about(...X, pitch)), long = size3(add(p0[CHEST], p0[HIPS], -1)), h = ease(t / 0.5), base = [R.hip[0] + (R.at.x - R.hip[0]) * h, R.at.y, R.hip[2] + (R.at.z - R.hip[2]) * h], ch = add(base, turn(R.yaw, [p0[CHEST][0], p0[HIPS][1] + (p0[CHEST][1] - p0[HIPS][1]) * Math.cos(pitch) + lift, p0[CHEST][2] + long * Math.sin(pitch)])), at = R.from.map((v, i) => v + (ch[i] - v) * s0);
    // first the whole pose as it should be at this moment (T), then from how it lay into that pose, joint by joint
    const T = []; T[CHEST] = mul(tip, q0[CHEST]); const bend = pitch * 0.45, nod = key(t, [[0, 0], [0.2, -18], [0.5, -8], [0.66, 26], [0.8, 22], [1, 0]]) * deg; T[HIPS] = mul(mul(tip, about(...X, -bend)), q0[HIPS]); const hq = mul(tip, about(...X, nod)); T[HEAD] = mul(hq, q0[HEAD]); const neck = add(ch, turn(tip, add(p0[HEAD], p0[CHEST], -1)));
    arms.forEach((A, i) => {
      const flat = (z) => add(base, turn(R.yaw, [A.wrist[0], A.wrist[1] + lift, A.wrist[2] + z])), H = me.rig.height * size, plant = flat(sg > 0 ? 0.2 * H : -0.16 * H), end = flat(0), hold = i === R.side; let to;
      if (hold) { const hd = add(neck, turn(hq, [A.side * 0.13 * H, 0.05 * H, 0.17 * H])), a = ease((t - 0.44) / 0.2), b = ease((t - 0.78) / 0.21); to = plant.map((v, k) => v + (hd[k] - v) * a); to = to.map((v, k) => v + (end[k] - v) * b); } else { const a = clamp((t - 0.46) / 0.16, 0, 1); to = plant.map((v, k) => v + (end[k] - v) * ease(a)); to[1] += Math.sin(a * Math.PI) * 0.06 * H; }
      const sh = add(ch, turn(tip, add(A.shoulder, p0[CHEST], -1))), [u, f] = reach(A, turn(inv(tip), add(to, sh, -1))); T[A.u] = mul(mul(tip, u), q0[A.u]); T[A.f] = mul(mul(tip, f), q0[A.f]);
      const w = hold ? 1 - ease((t - 0.44) / 0.1) + ease((t - 0.88) / 0.1) : 1; T[A.h] = slerp(mul(mul(tip, f), q0[A.h]), mul(R.yaw, q0[A.h]), clamp(w, 0, 1));   // on the floor the hand lies flat
    });
    put(CHEST, slerp(R.q[CHEST], T[CHEST], s0)); for (let i = 0; i < 3; i++) S[3 + i] = at[i];
    for (const b of [HIPS, HEAD, 3, 4, 5, 6, 7, 8]) { const a = b < 3 || b === 3 || b === 6 ? CHEST : b - 1; put(b, mul([Q[a * 4], Q[a * 4 + 1], Q[a * 4 + 2], Q[a * 4 + 3]], first(a, b, mul(inv(T[a]), T[b])))); }
  }
  return { F, B, JIG, brace, fling, start, stop, curl, tiny, hitsIn, calm, jerk, startRise, rise };
}
