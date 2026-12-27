// v91: a weapon in your hand does not go through a monkey (PURE, no three.js). A row of balls along the weapon meets the drawn skin: a limp or held body is
// pushed out of the way, a standing one gives way. A blade that is pushed along its own length still goes in (combat.js stabStep), and one that is in a body stays in it.
// Never touches YOUR movement and does no harm; hits are counted in combat.js as before. Numbers: CONFIG.featureValues.folkSolid.
import { qRot } from './combat.js';
/** Balls along the weapon in its own frame: [x, y, z, r] each. s = { min, max } of its model. */
export function ballsOf(W, s, C) {
  const out = [], n = C.solidBalls, row = (a, b, r) => { for (let k = 0; k < n; k++) { const f = k / (n - 1); out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f, r]); } };
  if (W.to !== undefined && W.use !== 'gun') { const z = W.swing === 'chop' ? -W.r * 0.8 : 0, r = Math.min(W.r, C.solidThick); row([0, W.from, z], [0, W.to, z], r); return out; }
  if (!s) return out;
  const l = [0, 1, 2].map((k) => s.max[k] - s.min[k]), m = [0, 1, 2].map((k) => (s.max[k] + s.min[k]) / 2), i = l.indexOf(Math.max(...l)), o = [0, 1, 2].filter((k) => k !== i), r = Math.min(C.solidThick, Math.max(0.012, Math.min(l[o[0]], l[o[1]]) / 2)), a = m.slice(), b = m.slice();
  if (W.use === 'gun') a[1] = b[1] = Math.max(m[1], s.max[1] - l[1] * 0.25);   // the barrel, not the handle
  a[i] = s.min[i] + r; b[i] = s.max[i] - r; row(a, b, r); return out;
}
export function createContact(combat, sizes, C) {
  const known = {}, at = { x: 0, y: 0, z: 0 }, tips = [null, null];
  /** After the monkeys (they forget the last push first). hands = the weapons in the two hands (combat.js), off[i] = that hand is on something else. */
  function update(dt, hands, off = null) {
    for (let i = 0; i < 2; i++) {
      const H = hands[i], W = H.W; if (!W || !(dt > 0) || off && off[i] || H.chuck) { tips[i] = null; continue; }
      const balls = known[H.name] ||= ballsOf(W, sizes[H.name], C); if (!balls.length) continue;
      const u = qRot(H.q, { x: 0, y: 1, z: 0 }), e = balls[balls.length - 1], t = qRot(H.q, { x: e[0], y: e[1], z: e[2] }), old = tips[i]; t.x += H.p.x; t.y += H.p.y; t.z += H.p.z; tips[i] = t;
      const chop = W.swing === 'chop' && W.hit === 'cut', w = chop ? qRot(H.q, { x: 0, y: 0, z: -1 }) : u;   // the way it cuts: its point, or the edge of cleaver and axe
      let along = false; if (W.stab || chop) { if (!old) continue; const x = t.x - old.x, y = t.y - old.y, z = t.z - old.z, l = Math.hypot(x, y, z); along = l < C.solidStill * dt || Math.abs(x * w.x + y * w.y + z * w.z) > C.solidAlong * l; }
      if (along) continue;   // pushed or pulled along the blade, or held still: it goes in and out
      for (const n of combat.npcs) {
        if (n.state === 'gone' || !n.body || Math.hypot(n.p.x - H.p.x, n.p.y - H.p.y, n.p.z - H.p.z) > 2.4 || combat.bodies.pinOf(n, H) || n.inside === H && W.hit === 'cut') continue;
        let deep = 0, bx = 0, bz = 0;
        for (const b of balls) { const r = qRot(H.q, { x: b[0], y: b[1], z: b[2] }); at.x = H.p.x + r.x; at.y = H.p.y + r.y; at.z = H.p.z + r.z; const s = combat.bodies.touch(n, at, b[3]); if (s && b[3] - s.d > deep) { deep = b[3] - s.d; bx = s.x; bz = s.z; } }
        const l = Math.hypot(bx, bz); if (n.limps && n.state !== 'stand' || deep <= 0 || l < 0.2) continue;   // a limp body: its push is on the list now
        combat.nudge(n, { x: bx / l, z: bz / l }, 0, Math.min(deep, C.solidFast * dt) * l);
      }
    }
  }
  return { update };
}
