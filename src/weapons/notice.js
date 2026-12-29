// v99: how a standing monkey notices you (PURE, no three.js). User: "when I'm landing, they can just look at me ... some interaction, a tiny one"; touched, they only ran away.
// You come flying at it: it lifts a hand in front of its face and leans back; you stand there: the hand comes down and it looks you in the eyes, sometimes it scratches its head or nods.
// You land near it: a small start, then a look. You touch it gently: it looks at your hand, then at you, and leans a little; it does not run. One hand always stays on the floor: they have no legs.
// It sets only n.act (what rig.bones adds to the recorded pose), n.gaze, n.attend, n.bendV: it never moves you. Numbers: CONFIG.featureValues.folkNotice.
const clamp = (a, lo, hi) => Math.max(lo, Math.min(hi, a));
const GUARD = [0.09, 0.8, 0.27], SCRATCH = [0.17, 0.93, 0.06], HOLD = [0.2, 0.6, 0.3];   // places of the wrist, shares of its height: side, up, front

const SHOW = { ward: [0.13, 0.62, 0.3], rub: [0.05, 0.6, 0.17], shake: null, look: null };   // v100: what it does when you poke it: a hand between you, it rubs the place, shakes its head, looks at your hand
export function createNotice(C, { calm = () => true, soothe = () => {} } = {}, random = Math.random, V = null) {
  const rr = ([a, b]) => a + random() * (b - a), was = { x: 0, y: 0, z: 0, on: false, fall: 0, fast: 0 };
  const of = (n) => (n.notice ||= { guard: false, left: 0, t: 0, lift: 0, liftV: 0, want: 0, place: [...HOLD], to: HOLD, arm: 1, look: 0, wait: 0, touch: 0, warm: 0, later: 0, what: '', nod: 0, tilt: 0, tiltTo: 0, beat: 0, hand: null, busy: 0 });
  /** v100: a poke or a small push: every time another small answer, never the same one twice in a row. V = CONFIG.featureValues.folkVary. */
  function poke(n) {
    if (!V || n.state !== 'stand' || !calm(n, true)) return; const m = of(n); if (m.poked > 0 || m.guard) return; m.poked = V.varyGap;
    const can = Object.keys(SHOW).filter((k) => k !== m.shown), w = can[Math.floor(random() * can.length)]; m.shown = w; m.what = w; m.beat = 0; m.busy = w === 'shake' ? 0.75 : w === 'rub' ? 1.2 : 0.8; m.later = 0; m.look = Math.max(m.look, 2); m.tiltTo = 0;
    if (SHOW[w]) { m.to = SHOW[w]; m.want = 1; m.arm = random() < 0.5 ? 0 : 1; } else m.want = 0;
  }
  /** all = the monkeys, eye = your eyes, vel = your speed, hands = your hands in the world (or null). After mind.js. */
  function update(dt, all, eye, vel, hands) {
    if (dt <= 0) return; const speed = Math.hypot(vel.x, vel.y, vel.z);
    was.fast = Math.max(speed, was.fast - dt * 40); const landed = was.on && speed < C.stillAt && was.fast > C.landFrom; if (landed) was.fast = 0; was.on = true;
    for (const n of all) {
      const m = of(n), ok = n.state === 'stand' && calm(n, true); if (!ok) { Object.assign(m, { guard: false, want: 0, lift: 0, liftV: 0, look: 0, wait: 0, touch: 0, later: 0, nod: 0, tilt: 0, tiltTo: 0 }); n.act = null; continue; }
      const x = n.p.x - eye.x, z = n.p.z - eye.z, d = Math.hypot(x, z) || 1e-6, dy = n.p.y - eye.y, near = Math.abs(dy) < 3, to = (vel.x * x + vel.z * z) / d, beside = Math.abs(vel.x * z - vel.z * x) / d;
      // you come flying at it
      if (!m.guard && near && to > C.comeFast && d / to < C.comeTime && beside < to * 0.25) { m.guard = true; m.t = 0; m.busy = 0; m.arm = random() < 0.5 ? 0 : 1; m.to = GUARD; m.want = 1; m.what = ''; m.later = 0; n.wave = false; n.bendV.x += x / d * C.flinch; n.bendV.z += z / d * C.flinch; m.left = rr(C.guardMore); }
      if (m.guard) { m.t += dt; if (to < 2 || m.t > 2) { m.left -= dt; if (m.left <= 0) { m.guard = false; m.want = 0; m.look = rr(C.stare); n.attend = Math.max(n.attend || 0, m.look); if (random() < C.gesture) m.later = rr(C.gestureWait); } } n.gaze = eye; }
      // you land near it
      else if (landed && near && d < C.landNear && !(m.look > 0) && !(m.wait > 0)) m.wait = rr(C.landWait);
      if (m.wait > 0 && (m.wait -= dt) <= 0) { m.look = rr(C.glance); if (d < 3.5) { n.bendV.x += x / d * C.flinch * 0.4; n.bendV.z += z / d * C.flinch * 0.4; } if (!(n.hold > 0)) n.attend = Math.max(n.attend || 0, m.look); }
      // a gentle hand on it
      const on = n.meet && (n.meet.hand[0] ? 0 : n.meet.hand[1] ? 1 : -1); m.hand = on >= 0 && hands ? hands[on] : null;
      if (m.hand) { m.touch += dt; m.warm = Math.min(3, m.warm + dt); if (m.touch - dt <= 0) { m.tiltTo = (random() < 0.5 ? -1 : 1) * C.tilt; if (!m.guard && !(m.busy > 0)) { m.want = 0; m.later = 0; } } m.look = Math.max(m.look, 1.5); if (!(n.hold > 0)) n.attend = Math.max(n.attend || 0, 1.5); if (m.warm > C.soothe) soothe(n); }
      else { if (m.touch > 0.3 && random() < C.gesture) m.later = rr([0.3, 0.8]); m.touch = 0; m.warm = Math.max(0, m.warm - dt * 0.1); if (!(m.look > 0)) m.tiltTo = 0; }
      if (m.poked > 0) m.poked -= dt;
      // a small thing it does while it looks at you
      if (m.later > 0 && (m.later -= dt) <= 0 && !m.guard && n.mouth === undefined) { m.what = random() < 0.5 ? 'scratch' : 'nod'; m.beat = 0; m.busy = m.what === 'nod' ? 0.9 : rr([1.1, 1.7]); if (m.what === 'scratch') { m.to = SCRATCH; m.want = 1; m.arm = random() < 0.5 ? 0 : 1; } }
      if (m.busy > 0) { m.beat += dt; if ((m.busy -= dt) <= 0) { m.what = ''; if (!m.guard) m.want = 0; } }
      if (n.moving > 0 && !m.guard) { m.want = 0; m.what = ''; }   // it walks on both hands
      if (m.look > 0) { m.look -= dt; if (!n.watching) n.gaze = m.hand && m.touch < C.handFirst ? m.hand : eye; }
      // how far the arm is up: a spring that goes a little past and settles
      const f = m.guard ? C.armFast : C.armSlow; m.liftV += (f * f * (m.want - m.lift) - 2 * C.armCalm * f * m.liftV) * Math.min(dt, 0.03); m.lift = clamp(m.lift + m.liftV * Math.min(dt, 0.03), 0, 1.06); const k = Math.min(1, dt * 14); for (let i = 0; i < 3; i++) m.place[i] += (m.to[i] - m.place[i]) * (m.lift < 0.05 ? 1 : k);
      const g = n.gaze, flat = g ? Math.max(0.35, Math.hypot(g.x - n.p.x, g.z - n.p.z)) : 1, down = g ? clamp(Math.atan2(n.p.y + n.h * C.eyesUp - g.y, flat), -C.nodMost, C.nodMost) : 0, yes = m.what === 'nod' ? Math.sin(m.beat / 0.9 * Math.PI * 4) * 0.16 * Math.sin(Math.min(1, m.beat / 0.9) * Math.PI) : 0;
      const e = 1 - Math.exp(-7 * dt); m.nod += (down * (1 - m.lift * (m.guard ? 0.7 : 0)) + (m.guard ? 0.22 : 0) - m.nod) * e; m.tilt += (m.tiltTo * (m.look > 0 || m.hand ? 1 : 0) + (m.what === 'scratch' ? (m.arm ? -0.12 : 0.12) : 0) - m.tilt) * e;
      const small = m.what === 'scratch' ? Math.sin(m.beat * 22) * 0.018 : m.what === 'rub' ? Math.sin(m.beat * 13) * 0.03 : 0, no = m.what === 'shake' ? Math.sin(m.beat / 0.75 * Math.PI * 5) * 0.2 * Math.sin(Math.min(1, m.beat / 0.75) * Math.PI) : 0, act = n.act ||= { arm: 0, lift: 0, place: [0, 0, 0], nod: 0, tilt: 0 }; act.arm = m.arm; act.lift = m.lift; act.place[0] = m.place[0]; act.place[1] = m.place[1] + small; act.place[2] = m.place[2] + small; act.nod = m.nod + yes; act.tilt = m.tilt + no;
      if (act.lift < 0.004 && Math.abs(act.nod) < 0.01 && Math.abs(act.tilt) < 0.01) n.act = null;
    }
  }
  return { update, of, poke };
}
