// v55 probe (user's own video 2026-12-21: BattleGlide 0:00–11:40, then our v54 12:14–13:15). In our game the web drags you
// sideways until your face is on the wall (12:27, 12:38, 12:46–12:57); in BattleGlide you stay out in the street.
// Plays like the video: alternating hands, webs on the side walls ahead, the HEAD TURNS TO THE WEB when shooting and back again.
import { start, shootWeb, chestOf } from './v50cases.mjs';
import { releaseWeb } from '../src/physics/web.js';
import { runFrame } from '../src/physics/step.js';
import { raycast } from '../src/physics/collision.js';
const F = 1 / 72, R = Math.PI / 180, hit = { t: 0, boxIndex: -2, normal: { x: 0, y: 0, z: 0 }, point: { x: 0, y: 0, z: 0 } };
const rng = (n) => () => { n |= 0; n = n + 0x6D2B79F5 | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
/** Distance to the nearest wall around you (8 level rays), up to 12 m. */
export function wallGap(s) { const c = chestOf(s); let g = 12; for (let k = 0; k < 8; k++) if (raycast(s.world.grid, c, { x: Math.cos(k * Math.PI / 4), y: 0, z: Math.sin(k * Math.PI / 4) }, g, null, hit)) g = hit.t; return g; }
export function flight(cfg, seed, { T = 12, hold = [0.6, 2.4], gap = [0, 0.6], turn = 0.7, log = null } = {}) {
  const r = rng(seed), map = r() < 0.5 ? 'arena' : 'city';
  const s = start(cfg, { map, x: (r() - 0.5) * 6, y: 14 + r() * 12, z: map === 'arena' ? -10 - r() * 20 : 18, sp: 8 + r() * 10, vy: -4 + r() * 6 });
  const end = Math.min(...s.world.grid.boxes.filter((b) => b.max.y > 12 && Math.abs((b.min.x + b.max.x) / 2) < 40).map((b) => b.min.z)) + 45;
  const o = { t: 0, touch: 0, near: 0, hits: 0, street: 0, fwd: 0, sp: 0, y: 0, free: 0, webs: 0, slow: 0, gmax: 0, jolt: 0 };
  let hand = r() < 0.5 ? 0 : 1, until = 0, next = 0.3, want = null, yawNow = 0, lowT = false, hitT = 9, z0 = s.rig.position.z, pv = { ...s.rig.velocity };
  for (let t = 0; t < T && s.rig.position.z > end; t += F) {
    // the head: toward the next web from 0.25 s before the shot, back to the street 0.5 s after it
    if (!want) { const side = hand ? 1 : -1; want = { yaw: side * (12 + r() * 40), pitch: 15 + r() * 35 }; }
    const near = t > next - 0.25, tgt = near ? want.yaw * turn : (s.lastShot != null && t - s.lastShot.t < 0.5 ? s.lastShot.yaw * turn : 0);
    yawNow += Math.max(-300 * F, Math.min(300 * F, tgt - yawNow)); s.headFwd.x = Math.sin(yawNow * R); s.headFwd.z = -Math.cos(yawNow * R); s.headFwd.y = 0;
    for (const w of s.webs) if (w.active && t > until) releaseWeb(w, s.rig.velocity, s.cfg, s.rig);
    if (t >= next) { let ok = null; for (const p of [want.pitch, want.pitch * 0.6, 12]) if ((ok = shootWeb(s, hand, want.yaw, p))) break;
      if (ok) { o.webs++; s.lastShot = { t, yaw: want.yaw }; until = t + hold[0] + r() * (hold[1] - hold[0]); next = until + gap[0] + r() * (gap[1] - gap[0]); hand = 1 - hand; want = null; } else { next = t + 0.12; want.yaw *= 0.8; } }
    runFrame(s, F); const v = s.rig.velocity, q = s.rig.position, g = wallGap(s);
    const a = Math.hypot(v.x - pv.x, v.y - pv.y, v.z - pv.z) / F / 9.8; pv = { ...v }; if (a > 6) o.jolt++; o.gmax = Math.max(o.gmax, a);
    o.t += F; o.fwd += -v.z * F; o.sp += Math.hypot(v.x, v.y, v.z) * F; o.y += q.y * F; if (g < 1.2) o.near += F; if (s.wallTouch) { o.touch += F; if (hitT > 0.7) o.hits++; hitT = 0; } else hitT += F;
    if (-v.z < 5) o.slow += F; if (!s.webs[0].active && !s.webs[1].active) o.free += F;
    if (q.y < 0.3) { if (!lowT) o.street++; lowT = true; } else if (q.y > 3) lowT = false;
    if (log) log.push(`${t.toFixed(2)} x${q.x.toFixed(1)} y${q.y.toFixed(1)} z${q.z.toFixed(0)} v${v.x.toFixed(1)},${v.y.toFixed(1)},${v.z.toFixed(1)} look${yawNow.toFixed(0)} gap${g.toFixed(1)} ` + s.webs.map((w) => w.active ? `${w.turn ? 'T' : ''}${w.switchBack ? 'B' : ''}${w.stray ? 'S' : ''}${w.spent ? 'x' : w.taut ? 't' : 'l'}L${w.length.toFixed(0)} a${w.anchor.x.toFixed(0)},${w.anchor.y.toFixed(0)},${w.anchor.z.toFixed(0)} r${w.visualAnchor.x.toFixed(0)},${w.visualAnchor.y.toFixed(0)},${w.visualAnchor.z.toFixed(0)}` : '-').join(' | '));
  }
  o.map = map; return o;
}
export function flightStats(cfg, N = 120, opt = {}) { const r = []; for (let k = 0; k < N; k++) r.push(flight(cfg, k * 7919 + 13, opt)); const S = (k) => r.reduce((a, q) => a + q[k], 0), T = S('t');
  return { webs: S('webs'), secs: Math.round(T), hits: S('hits'), touchPct: +(100 * S('touch') / T).toFixed(1), nearPct: +(100 * S('near') / T).toFixed(1), slowPct: +(100 * S('slow') / T).toFixed(1), street: S('street'), fwd: +(S('fwd') / T).toFixed(1), y: +(S('y') / T).toFixed(1), jolt: S('jolt') }; }
if (process.argv[1]?.endsWith('v55cases.mjs')) { const { CONFIG } = await import('../src/config.js'); const A = process.argv[2] ? JSON.parse(process.argv[2]) : {};
  const c = { ...CONFIG, features: { ...CONFIG.features, ...A.f }, featureValues: { ...CONFIG.featureValues } }; for (const k in A.v || {}) c.featureValues[k] = { ...c.featureValues[k], ...A.v[k] };
  if (A.log != null) { const L = []; flight(c, A.log * 7919 + 13, { ...A.o, log: L }); console.log(L.filter((_, k) => k % 7 === 0).join('\n')); } else console.log(process.argv[2] || 'live', JSON.stringify(flightStats(c, A.n || 120, A.o || {}))); }
