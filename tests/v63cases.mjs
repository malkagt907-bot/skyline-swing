// v63 probes (user 2026-12-22 on v62: "circle motion … I looked where the web needs to be and it pulled me into the wall, a bug";
// "the cut is still lagging, make it sharper"). In real streets, with the head turning to the web, as a person does it.
import { start, shootWeb, chestOf } from './v50cases.mjs';
import { runFrame } from '../src/physics/step.js';
import { releaseWeb } from '../src/physics/web.js';
const F = 1 / 72, R = Math.PI / 180;
/** Fly along a street, web a side wall ahead, then turn the head to the web (at `when` s) and hold on. */
export function lookCircle(cfg, { map = 'arena', x = 0, y = 18, z = -20, sp = 16, vy = -2, yaw = 25, pitch = 45, look = 1, when = 0.3, T = 4, log = null } = {}) {
  const s = start(cfg, { map, x, y, z, sp, vy, look: 0 }), i = yaw >= 0 ? 1 : 0; if (!shootWeb(s, i, yaw, pitch)) return null;
  const w = s.webs[i], a = { ...w.visualAnchor }; let hit = 0, into = 0, round = 0, pu = null, ax = null, at = null, head = 0, street = 0, side = 0;
  for (let k = 0; k < T / F; k++) {
    const t = k * F, c = chestOf(s); if (t > when) { const to = Math.atan2(a.x - c.x, -(a.z - c.z)) / R * look, d = ((to - head + 540) % 360) - 180; head += Math.max(-3, Math.min(3, d)); }   // (a head turns at most ~215°/s)
    s.headFwd.x = Math.sin(head * R); s.headFwd.y = 0; s.headFwd.z = -Math.cos(head * R);
    const v0 = Math.hypot(s.rig.velocity.x, s.rig.velocity.z); runFrame(s, F); const v = s.rig.velocity, p = chestOf(s), v1 = Math.hypot(v.x, v.z);
    if (s.wallTouch || s.rig.wallHit) { hit++; into = Math.max(into, v0 - v1); at ??= +t.toFixed(2); } if (s.rig.grounded) street++;
    side = Math.max(side, Math.abs(p.x - x));
    const u = { y: p.y - w.anchor.y, z: p.z - w.anchor.z }, l = Math.hypot(u.y, u.z) || 1; u.y /= l; u.z /= l; if (pu) round += Math.asin(Math.max(-1, Math.min(1, pu.y * u.z - pu.z * u.y))) / R; pu = u;
    if (log && k % 12 === 0) log.push(`${t.toFixed(2)} x${p.x.toFixed(1)} y${p.y.toFixed(1)} z${p.z.toFixed(1)} v${v.x.toFixed(0)},${v.y.toFixed(0)},${v.z.toFixed(0)} head${head.toFixed(0)} ease${w.ease?.toFixed(2)} L${w.length.toFixed(0)}${s.wallTouch || s.rig.wallHit ? ' WALL' : ''}`);
  }
  return { hit: hit > 2, into: +into.toFixed(1), at, round: Math.round(Math.abs(round)), side: +side.toFixed(1), street: street > 2 };
}
export function lookCircles(cfg, look = 1) {
  const o = { n: 0, wall: 0, hard: 0, street: 0, full: 0 }, r = [];
  for (const map of ['arena', 'city']) for (const x of [-2.5, 0, 2.5]) for (const yaw of [-35, -20, 20, 35]) for (const pitch of [30, 45, 60]) for (const sp of [12, 18]) for (const when of [0.2, 0.7]) {
    const q = lookCircle(cfg, { map, x, z: map === 'city' ? 3 : -20, y: 18, yaw, pitch, sp, when, look }); if (!q) continue; o.n++; if (q.hit) o.wall++; if (q.into > 4) o.hard++; if (q.street) o.street++; if (q.round > 300) o.full++; r.push(q.round);
  }
  o.round = r.sort((a, b) => a - b)[r.length >> 1]; return o;
}
/** Cuts at a real corner of the game's own street (22 m wide), web shot `before` m ahead of it; let go at 75° round. ok = 60–110° round, no wall. */
export function streetCuts(cfg, late = 0) {   // late: s you let go too late
  const o = { n: 0, ok: 0, wall: 0, bad: [] }, lag = [];
  for (const before of [3, 5, 7, 9, 11, 13]) for (const yaw of [-85, -70, -55, 55, 70, 85]) for (const sp of [10, 14, 18]) for (const x of [-2, 0, 2]) {
    const s = start(cfg, { map: 'arena', x, y: 20, z: -65 + before, sp, vy: -2, look: 0 }), i = yaw > 0 ? 1 : 0; if (!shootWeb(s, i, yaw, 28)) continue; const w = s.webs[i]; if (Math.abs(w.visualAnchor.x) < 5 || w.visualAnchor.z < -66) continue;
    let hit = 0, t15 = 0, off = 0, a = 0, at = 0; for (let k = 0; k < 216 && !(off && k > off + 40); k++) { runFrame(s, F); const v = s.rig.velocity; a = Math.atan2(v.x, -v.z) / R * Math.sign(yaw); if (!t15 && a > 15) t15 = k * F; if (!at && a > 75) at = k; if (w.active && at && k >= at + late / F) { releaseWeb(w, v, s.cfg, s.rig); off = k; } if (s.wallTouch) hit++; }
    o.n++; if (Math.abs(a) > 120) o.back = (o.back || 0) + 1; const ok = a > 60 && a < 110 && hit <= 2; if (ok) { o.ok++; lag.push(t15); } else { if (hit > 2) o.wall++; o.bad.push(`${before}/${yaw}/${sp}/${x}:${Math.round(a)}`); }
  }
  o.lag = +lag.sort((a, b) => a - b)[lag.length >> 1]?.toFixed(2); return o;
}
if (process.argv[1]?.endsWith('v63cases.mjs')) { const { CONFIG } = await import('../src/config.js'), o = JSON.parse('{' + (process.argv[2] || '') + '}'), c = { ...CONFIG, featureValues: { ...CONFIG.featureValues, circleWeb: { ...CONFIG.featureValues.circleWeb, ...o } } }; for (const l of [0, 0.5, 1]) console.log(process.argv[2] || 'now', 'look at web', l, JSON.stringify(lookCircles(c, l))); }
