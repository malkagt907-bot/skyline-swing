// Monkeys feel each other (PURE; switch folkBump, v117, the user's wish): the one in your hand, a thrown or a falling one pushes the others, hard = it knocks them over, lying ones do not lie in each other,
// and one you push into another pushes that one too. Only monkeys move: nothing here ever touches YOUR movement. Called once per picture, after meet.js.
//   const bump = createBump(combat, CONFIG.featureValues.folkBump);   bump.update(dt)
const PARTS = [1, 0, 2];      // chest, hips, head: what the others feel of a body (weapons/dollRig.js)
export function createBump(combat, C) {
  const at = { d: 0, x: 0, y: 0, z: 0 }, last = new Map(), stats = { pushes: 0, knocks: 0 };
  const limp = (n) => n.limps && n.state !== 'stand' && n.state !== 'gone', there = (n) => n.state !== 'gone' && n.body && (n.limps || n.state === 'stand');
  /** The deepest place where the limp body A is in the standing monkey B: { d, x, z = away from A, part }. */
  function deepest(A, B) {
    const P = A.body.P, n = A.body.P.length / 3; let best = null, bd = C.bumpThick;
    for (let k = 0; k < Math.min(n, 9); k++) { const x = P[k * 3], y = P[k * 3 + 1], z = P[k * 3 + 2]; if (Math.hypot(x - B.p.x, y - B.p.y, z - B.p.z) > 1) continue; const s = combat.bodies.place(B).spotAt(x, y, z, 0, at.near ||= { l: { x: 0, y: 0, z: 0 } }); if (s.d < bd) { bd = s.d; best = k; } }
    return best === null ? null : { d: bd, part: best };
  }
  function strike(A, B, dt) {
    const h = deepest(A, B); if (!h) return; const V = A.body.V, c = A.body.vel, k = h.part * 3, vx = V[k] * 0.3 + c.x * 0.7 - B.vel.x, vz = V[k + 2] * 0.3 + c.z * 0.7 - B.vel.z;      // a dangling arm is not the whole body
    let x = B.p.x - A.body.P[k], z = B.p.z - A.body.P[k + 2]; const sp = Math.hypot(vx, vz), l = Math.hypot(x, z);
    if (sp > 0.8) { x = x / (l || 1) + vx / sp; z = z / (l || 1) + vz / sp; } const m = Math.hypot(x, z) || 1; x /= m; z /= m;      // away from it, and the way it flies
    const into = Math.max(0, vx * x + vz * z), key = B, now = combat.time(), fresh = now - (last.get(key) ?? -9) > C.bumpAgain, hard = into > C.bumpKnock && fresh; if (hard) { last.set(key, now); stats.knocks++; } stats.pushes++;
    combat.nudge(B, { x, z }, into * C.bumpShare, Math.min(C.bumpOut * dt, Math.max(0, C.bumpThick - h.d)), hard);
  }
  return { stats,
    update(dt) {
      const N = combat.npcs, L = N.length; if (!(dt > 0)) return;
      for (let i = 0; i < L; i++) for (let j = i + 1; j < L; j++) {
        const A = N[i], B = N[j]; if (!there(A) || !there(B) || Math.abs(A.p.x - B.p.x) > 1.5 || Math.abs(A.p.z - B.p.z) > 1.5 || Math.abs(A.p.y - B.p.y) > 1.7) continue; const a = limp(A), b = limp(B);
        if (!a && !b) {      // both stand: nobody stands in the other; one that is pushed pushes on. (Two that the crowd leads keep their own distance.)
          if (A.led && B.led) continue; const x = B.p.x - A.p.x, z = B.p.z - A.p.z, d = Math.hypot(x, z) || 0.01, deep = C.bumpStand - d; if (deep <= 0) continue; const ux = x / d, uz = z / d, v = (A.vel.x - B.vel.x) * ux + (A.vel.z - B.vel.z) * uz, out = Math.min(C.bumpOut * dt, deep) / 2;
          const s = Math.max(0, v) * C.bumpShare, va = -(A.vel.x * ux + A.vel.z * uz), toB = s > va; if (toB) combat.nudge(B, { x: ux, z: uz }, s + 0.35, out, false); else combat.nudge(A, { x: -ux, z: -uz }, s + 0.35, out, false); stats.pushes++; continue;
        }
        if (a && !b) strike(A, B, dt); else if (b && !a) strike(B, A, dt);
        // and a limp one feels the other: it does not go through (a few soft balls, as your open hand)
        for (const [n, o] of [[A, B], [B, A]]) { if (!limp(n) || n.body.touch.length > 9 || !n.body.awake && !(limp(o) ? o.body.awake : Math.hypot(o.vel.x, o.vel.z) > 0.3)) continue; const P = o.body.P; if (!limp(o)) combat.bodies.place(o); for (const k of PARTS) { const x = P[k * 3], y = P[k * 3 + 1], z = P[k * 3 + 2]; if (PARTS.some((q) => Math.hypot(n.body.P[q * 3] - x, n.body.P[q * 3 + 1] - y, n.body.P[q * 3 + 2] - z) < 0.5)) n.body.touch.push({ x, y, z, r: k === 2 ? C.bumpHead : C.bumpBall }); } }
      }
    } };
}
