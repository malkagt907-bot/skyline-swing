// v84: meeting the monkeys (PURE, no three.js): they say hello when you come near, they give way when you walk into them or push
// them with a hand, and fall over when you fly into them. Only the monkey moves: nothing here ever touches YOUR movement.
// Numbers: CONFIG.featureValues.folkTalk. What a push does to a body: combat.js (nudge).
import { qRot } from './combat.js';

/** mind (v88, mind.js) = it decides who greets you and what is said about a bump; without it the simple way of v84. speak(npc, 'hi' | 'bump', metres) → false = it stayed quiet (try again later). touched(hand, speed) = your hand hit fur. */
export function createMeet(combat, C, { speak = () => true, touched = () => {}, mind = null, reach = null, notice = null, vary = null } = {}) {   // vary = { ...CONFIG.featureValues.folkVary, random } or null (v100): no two pushes look the same
  const was = [null, null]; let time = 0, nextHi = 0;
  const of = (n) => (n.meet ||= { hi: 0, bump: 0, in: false, hand: [false, false] });

  const sorry = (n, d, falls = false) => { const m = of(n); if (time < m.bump) return; m.bump = time + C.bumpGap; m.hi = Math.max(m.hi, time + 3); if (mind) return mind.bump(n, d, falls); n.attend = C.attend; speak(n, 'bump', d); };

  /** x, y, z = from your hand into the monkey, deep = m it is in it. */
  function push(n, m, i, h, o, dt, d, x, y, z, deep) {
    const flat = Math.hypot(x, z), ux = flat > 0.02 ? x / flat : 0, uz = flat > 0.02 ? z / flat : 0, vx = (h.x - o.x) / dt, vy = (h.y - o.y) / dt, vz = (h.z - o.z) / dt, sp = Math.hypot(vx, vy, vz), s = Math.max(0, vx * ux + vz * uz); if (sp >= 30) return;
    if (vary && !m.hand[i]) { const c = (vary.random() * 2 - 1) * vary.varyTurn; m.way = { x: Math.cos(c), z: Math.sin(c), k: vary.varyPush[0] + vary.random() * (vary.varyPush[1] - vary.varyPush[0]) }; if (sp > vary.varyFrom) notice?.poke(n); }
    if (!m.hand[i]) { touched(i, sp); if (sp > C.slapFrom) sorry(n, d, s > C.knockFrom); else if (!(n.scared > 0)) n.attend = C.attend; }
    if (reach && n.limps && n.state === 'stand' && sp < reach.reachSoft) { if (deep > reach.reachDeep) combat.nudge(n, { x: ux, z: uz }, 0, (deep - reach.reachDeep) * flat); return; }   // v90: you reach for it: it stands still
    const w = vary && n.state === 'stand' && m.way; if (w) { combat.nudge(n, { x: ux, z: uz }, 0, deep * flat); combat.nudge(n, { x: ux * w.x - uz * w.z, z: uz * w.x + ux * w.z }, s * C.handPush * w.k, 0, s > C.knockFrom); return; }
    combat.nudge(n, { x: ux, z: uz }, s * C.handPush, n.state === 'stand' ? deep * flat : 0, s > C.knockFrom);
  }
  /** Every picture. eye = your eyes in the world, vel = your speed, hands = [{ x, y, z } | null, …] in the world (null: this hand holds a weapon). */
  function update(dt, eye, vel, hands) {
    time += dt; if (dt <= 0) return;
    for (const n of combat.npcs) {
      if (n.limps) n.body.touch.length = 0;
      const m = of(n); n.attend = Math.max(0, (n.attend || 0) - dt); if (n.state === 'gone') { m.in = false; m.hand[0] = m.hand[1] = false; continue; }
      const dx = n.p.x - eye.x, dz = n.p.z - eye.z, d = Math.hypot(dx, dz), foot = n.p.y - n.h / 2, up = eye.y + C.above > foot && eye.y - C.below < foot + n.h;
      // your body
      const R = n.r + C.body, into = up && d < R && (n.state === 'stand' || n.state === 'rise');
      if (into) {
        const k = d > 0.02 ? 1 / d : 0, x = k ? dx * k : 1, z = k ? dz * k : 0, s = Math.max(0, vel.x * x + vel.z * z);
        if (!m.in && s > C.softFrom) { sorry(n, d, s > C.fallFrom); if (vary && s <= C.fallFrom) notice?.poke(n); }
        combat.nudge(n, { x, z }, s, R - d, s > C.fallFrom);
      }
      m.in = into;
      // your hands: a push moves it, a quick slap makes it stagger
      for (let i = 0; i < 2; i++) {
        const h = hands[i], o = was[i]; if (!h || !o) { m.hand[i] = false; continue; }
        if (n.limps && combat.time() - (n.looseT ?? -9) < 0.4) { m.hand[i] = true; continue; }   // just thrown: the hand that let go gives nothing on top
        if (n.body && (n.limps || n.state === 'stand')) {   // a real body: your hand meets the skin where it is drawn
          const b = combat.bodies.touch(n, h, C.hand), on = !!b && b.d < C.hand; if (on) push(n, m, i, h, o, dt, d, b.x, b.y, b.z, C.hand - b.d); m.hand[i] = on; continue;
        }
        const a = qRot(n.q, { x: 0, y: 1, z: 0 }), e = n.h / 2 - n.r, rx = h.x - n.p.x, ry = h.y - n.p.y, rz = h.z - n.p.z, t = Math.max(-e, Math.min(e, rx * a.x + ry * a.y + rz * a.z));
        const qx = rx - a.x * t, qy = ry - a.y * t, qz = rz - a.z * t, q = Math.hypot(qx, qy, qz), r = n.r * C.thick + C.hand, on = q < r;
        if (on) {
          const flat = Math.hypot(qx, qz), x = flat > 0.02 ? -qx / flat : 0, z = flat > 0.02 ? -qz / flat : 0, vx = (h.x - o.x) / dt, vy = (h.y - o.y) / dt, vz = (h.z - o.z) / dt, sp = Math.hypot(vx, vy, vz), s = Math.max(0, vx * x + vz * z);
          if (sp < 30) {   // faster = the tracking jumped
            if (vary && !m.hand[i] && sp > vary.varyFrom) notice?.poke(n);
            if (!m.hand[i]) { touched(i, sp); if (sp > C.slapFrom) sorry(n, d, s > C.knockFrom); else if (!(n.scared > 0)) n.attend = C.attend; }
            if (n.state === 'stand' || sp > C.slapFrom) combat.nudge(n, { x, z }, s * C.handPush, n.state === 'stand' ? (r - q) * (flat / Math.max(q, 0.01)) : 0, s > C.knockFrom);
          }
        }
        m.hand[i] = on;
      }
      // hello: once when you come near, again only after a while
      if (!mind && n.state === 'stand' && !(n.scared > 0) && up && d < C.hello && time > m.hi && time > nextHi) {
        n.attend = C.attend; const ok = speak(n, 'hi', d) !== false; m.hi = time + (ok ? C.hiGap : 0.5); if (ok) { nextHi = time + C.between; n.wave = true; }
      }
    }
    for (let i = 0; i < 2; i++) was[i] = hands[i] ? { x: hands[i].x, y: hands[i].y, z: hands[i].z } : null;
    if (mind) mind.update(dt, eye, vel); if (notice) notice.update(dt, combat.npcs, eye, vel, hands);
  }
  return { update };
}
