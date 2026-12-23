// v56 probe: flies like the user's video of our game (2026-12-21, 12:20–12:57) on the REAL map (arena street, 22 m wide):
// the head stays a little toward the web the whole hold, the ARMS MOVE (reach up to shoot, sink and draw back while swinging,
// sway), webs on both sides, held 0.8–3 s. v55's probe had frozen hands and mostly a narrower street.
import { start, chestOf } from './v50cases.mjs';
import { wallGap } from './v55cases.mjs';
import { releaseWeb, attachWeb, findWebTarget } from '../src/physics/web.js';
import { runFrame } from '../src/physics/step.js';
import { raycast } from '../src/physics/collision.js';
const F = 1 / 72, R = Math.PI / 180;
const rng = (n) => () => { n |= 0; n = n + 0x6D2B79F5 | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export function fly(cfg, seed, { T = 14, arms = 1, headKeep = [8, 22], hold = [0.8, 3], gap = [0, 0.7], drift = 3, skill = 0, sense = 0, log = null, opt4 = null, probe = null } = {}) {
  const r = rng(seed), s = start(cfg, { map: 'arena', x: (r() - 0.5) * 8, y: 12 + r() * 14, z: -8 - r() * 60, sp: 8 + r() * 10, vy: -4 + r() * 6 });
  s.rig.velocity.x = (r() - 0.5) * 2 * drift;
  const o = { t: 0, hits: 0, near: 0, slow: 0, street: 0, fwd: 0, sp: 0, y: 0, webs: 0, pulls: 0, side: 0, sideMax: 0, jolt: 0, dead: 0, held: 0, wait: 0, whip: 0, shake: 0, sideG: 0, bodyMax: 0 };
  let miss = 0, wt = 0, waiting = false, pa = null;   // what you feel: how long a fresh web gives nothing, how hard it presses, how suddenly
  let hand = r() < 0.5 ? 0 : 1, until = 0, next = 0.3, yaw = 0, side = hand ? 1 : -1, aim = null, headTo = 0, hitT = 9, low = false, pv = { ...s.rig.velocity }, pvO = { ...s.rig.velocity };
  const rest = [0, 1].map((i) => ({ x: i ? 0.25 : -0.25, y: cfg.playerEyeHeight - 0.55, z: -0.3 })), pos = s.hands.map((h) => ({ x: h.gripPos.x, y: h.gripPos.y, z: h.gripPos.z })), ph = [r() * 6, r() * 6], tShot = [-9, -9];
  const plan = () => { side = hand ? 1 : -1; if (r() < 0.12) side = -side; aim = { yaw: side * (10 + r() * 38), pitch: 18 + r() * 34 }; };
  plan();
  for (let t = 0; t < T && s.rig.position.z > -400; t += F) {
    if (skill) for (let i = 0; i < 2; i++) { const w = s.webs[i], v = s.rig.velocity; const dz = w.visualAnchor.z - s.rig.position.z, back = sense && dz > 0 && dz > sense * Math.hypot(w.visualAnchor.x - s.rig.position.x, w.visualAnchor.y - s.rig.position.y - 1, dz);   // sense: lets go when the web is that far behind (cos), as a person does before it pulls back
      if (w.active && t - tShot[i] > 0.4 && dz > 0 && (back || v.y > skill * Math.hypot(v.x, v.z))) { until = Math.min(until, t); next = Math.min(next, t + gap[0] + r() * (gap[1] - gap[0])); } }
    for (const w of s.webs) if (w.active && t > until) releaseWeb(w, s.rig.velocity, s.cfg, s.rig);
    if (t > next - 0.3) headTo = aim.yaw * 0.6;
    yaw += Math.max(-200 * F, Math.min(200 * F, headTo - yaw)); s.headFwd.x = Math.sin(yaw * R); s.headFwd.z = -Math.cos(yaw * R); s.headFwd.y = 0;
    if (arms) for (let i = 0; i < 2; i++) {       // where the arm wants to be
      const reach = i === hand && t > next - 0.35, on = s.webs[i].active, dt = t - tShot[i], a = aim.yaw * R, e = aim.pitch * R;
      let g = rest[i];
      if (reach) g = { x: rest[i].x * 0.6 + Math.sin(a) * Math.cos(e) * 0.55, y: cfg.playerEyeHeight - 0.25 + Math.sin(e) * 0.5, z: -Math.cos(a) * Math.cos(e) * 0.55 };
      else if (on) { const q = pos[i].dir, k = Math.min(1, dt / 1.2); g = { x: rest[i].x * 0.6 + q.x * (0.55 - 0.25 * k), y: cfg.playerEyeHeight - 0.25 + q.y * (0.55 - 0.3 * k), z: q.z * (0.55 - 0.25 * k) }; }
      const sw = 0.05 * arms; const gx = g.x + Math.sin(t * 5 + ph[i]) * sw, gy = g.y + Math.sin(t * 6.3 + ph[i]) * sw, gz = g.z + Math.cos(t * 4.4 + ph[i]) * sw;
      const kk = 1 - Math.exp(-F * 9); pos[i].x += (gx - pos[i].x) * kk; pos[i].y += (gy - pos[i].y) * kk; pos[i].z += (gz - pos[i].z) * kk;
      const p = s.hands[i].gripPos; p.x = pos[i].x; p.y = pos[i].y; p.z = pos[i].z;
    }
    if (t >= next) { const c = chestOf(s); let ok = false;
      for (const pi of [aim.pitch, aim.pitch * 0.6, 12]) { const a = aim.yaw * R, e = pi * R, d = { x: Math.sin(a) * Math.cos(e), y: Math.sin(e), z: -Math.cos(a) * Math.cos(e) };
        const h = findWebTarget((p, q, m, u) => raycast(s.world.grid, p, q, m, null, u), c, d, s.cfg.webMaxRange, s.cfg.aimAssistAngle, { point: { x: 0, y: 0, z: 0 }, normal: { x: 0, y: 0, z: 0 } }); if (!h) continue;
        attachWeb(s.webs[hand], h.point, c, s.cfg, 0, s.headLocal.y - s.cfg.chestOffset, h.normal, s.rig.velocity, s.rig.grounded, s.headFwd, s.world.grid); pos[hand].dir = d; ok = true; break; }
      if (ok) { miss = 0; o.webs++; tShot[hand] = t; until = t + hold[0] + r() * (hold[1] - hold[0]); next = until + gap[0] + r() * (gap[1] - gap[0]); headTo = side * (headKeep[0] + r() * (headKeep[1] - headKeep[0])); hand = 1 - hand; plan(); } else { next = t + 0.15; miss++; plan(); aim.pitch = miss > 1 ? r() * 20 - 5 * (miss % 3) : aim.pitch; } }
    runFrame(s, F); if (s.zipEvent >= 0) o.pulls++; if (tShot[0] === t || tShot[1] === t) { waiting = true; wt = 0; }
    const v = s.rig.velocity, q = s.rig.position, g = wallGap(s), a = Math.hypot(v.x - pv.x, v.y - pv.y, v.z - pv.z) / F / 9.8; pv = { ...v };
    const w = s.webs.find((q) => q.active), fx = (v.x - pvO.x) / F, fy = (v.y - pvO.y) / F - s.cfg.gravity, fz = (v.z - pvO.z) / F, f = Math.hypot(fx, fy, fz) / 9.8; pvO = { ...v };
    if (w && q.y > 0.5 && !s.wallTouch) { o.held += F; const ten = w.tension / 9.8; if (ten < 0.3) o.dead += F; if (f > 4) { o.whip += F; if (opt4) opt4.push({ ten, f, ground: s.rig.grounded, turn: w.turn, back: w.switchBack, held: w.held, L: w.length, sp: Math.hypot(v.x, v.y, v.z), grab: w.grabbing }); } if (Math.abs(fx) > 15) o.sideG += F; if (pa && Math.hypot(fx - pa.x, fy - pa.y, fz - pa.z) / 9.8 > 1.2) o.shake++; if (waiting) { if (ten < 0.5) wt += F; else { waiting = false; o.wait += wt; } } } else if (waiting && !w) { waiting = false; o.wait += wt; }
    pa = { x: fx, y: fy, z: fz };
    if (probe && w && t > 0.1 && q.y > 0.5 && !s.wallTouch) {   // v61: how much of what you feel does not come along a web you hold
      const c = chestOf(s); let best = f * 9.8; for (const k of s.webs) if (k.active) { const p = k.visualAnchor, dx = p.x - c.x, dy = p.y - c.y, dz = p.z - c.z, l = Math.hypot(dx, dy, dz) || 1, al = Math.max(0, (fx * dx + fy * dy + fz * dz) / l); best = Math.min(best, Math.sqrt(Math.max(0, fx * fx + fy * fy + fz * fz - al * al))); }
      const hs = Math.hypot(v.x, v.z), hh = Math.atan2(v.x, -v.z), dh = o.ph == null ? 0 : Math.abs(Math.atan2(Math.sin(hh - o.ph), Math.cos(hh - o.ph))) / F * 57.3; o.ph = hs > 3 ? hh : null; probe.push({ f: f * 9.8, off: best, turn: dh });
    }
    if (a > 6) o.jolt++; o.t += F; o.fwd += -v.z * F; o.sp += Math.hypot(v.x, v.y, v.z) * F; o.y += q.y * F; o.side += Math.abs(v.x) * F; if (Math.abs(v.x) > 6) o.sideMax += F;
    if (g < 1.2) o.near += F; if (s.wallTouch) { if (hitT > 0.7) { o.hits++; } hitT = 0; } else hitT += F; if (-v.z < 5) o.slow += F;
    if (q.y < 0.3) { if (!low) o.street++; low = true; } else if (q.y > 3) low = false;
    if (log) log.push(`${t.toFixed(2)} x${q.x.toFixed(1)} y${q.y.toFixed(1)} z${q.z.toFixed(0)} v${v.x.toFixed(1)},${v.y.toFixed(1)},${v.z.toFixed(1)} look${yaw.toFixed(0)} gap${g.toFixed(1)}${s.zipEvent >= 0 ? ' PULL' : ''}${s.wallTouch ? ' WALL' : ''} ` + s.webs.map((w) => w.active ? `${w.turn ? 'T' : ''}${w.switchBack ? 'B' : ''}${w.stray ? 'S' : ''}${w.zip ? 'Z' : ''}${w.spent ? 'x' : w.taut ? 't' : 'l'}L${w.length.toFixed(0)} a${w.anchor.x.toFixed(0)},${w.anchor.y.toFixed(0)},${w.anchor.z.toFixed(0)} r${w.visualAnchor.x.toFixed(0)},${w.visualAnchor.y.toFixed(0)},${w.visualAnchor.z.toFixed(0)}` : '-').join(' | '));
  }
  return o;
}
export function flyLike(cfg, N = 100, opt = {}) { const S = {}; for (let k = 0; k < N; k++) { const o = fly(cfg, k * 6007 + 3, opt); for (const q in o) S[q] = (S[q] || 0) + o[q]; }
  const T = S.t; return { secs: Math.round(T), webs: S.webs, pulls: S.pulls, hits: S.hits, nearPct: +(100 * S.near / T).toFixed(1), slowPct: +(100 * S.slow / T).toFixed(1), street: S.street, fwd: +(S.fwd / T).toFixed(1), side: +(S.side / T).toFixed(1), sidePct: +(100 * S.sideMax / T).toFixed(1), y: +(S.y / T).toFixed(1), jolt: S.jolt, waitMs: Math.round(1000 * S.wait / S.webs), deadPct: +(100 * S.dead / S.held).toFixed(0), whipPct: +(100 * S.whip / S.held).toFixed(1), sideGPct: +(100 * S.sideG / S.held).toFixed(1), kicks: S.shake }; }
if (process.argv[1]?.endsWith('v56cases.mjs')) { const { CONFIG } = await import(process.argv[3] ? '../' + process.argv[3] : '../src/config.js'); const A = process.argv[2] ? JSON.parse(process.argv[2]) : {};
  const c = { ...CONFIG, features: { ...CONFIG.features, ...A.f }, featureValues: { ...CONFIG.featureValues } }; for (const k in A.v || {}) c.featureValues[k] = { ...c.featureValues[k], ...A.v[k] };
  if (A.log != null) { const L = []; fly(c, A.log * 6007 + 3, { ...A.o, log: L }); console.log(L.filter((l, k) => k % 7 === 0 || /PULL/.test(l)).join('\n')); } else console.log(process.argv[2] || 'live', process.argv[3] || '', JSON.stringify(flyLike(c, A.n || 100, A.o || {}))); }
