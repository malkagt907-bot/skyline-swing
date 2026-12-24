// v53 probe (user on v52: "the web glitch is still up, destroying the Spider-Man feeling, just getting you back").
// Plays like a person who looks where they fly and holds webs too long / too short (no perfect let-go), alternating hands, sometimes
// both. Measures what a web does to your FORWARD speed (the way you look), not only where you end up. node tests/v53cases.mjs
const { start, shootWeb, chestOf, holdCases } = await import('./v50cases.mjs');
const { releaseWeb } = await import('../src/physics/web.js');
const { runFrame } = await import('../src/physics/step.js');
const F = 1 / 72, R = Math.PI / 180;
const med = (a) => a.length ? a.sort((x, y) => x - y)[a.length >> 1] : NaN;
const rng = (n) => () => { n |= 0; n = n + 0x6D2B79F5 | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
/** One flight down a street. Returns events where a web took your forward speed. ang = angle of the rope past its swing point. */
export function fly(cfg, seed, { T = 12, hold = [0.5, 2.6], gap = [0, 0.35], overlap = 0.35, log = null } = {}) {
  const r = rng(seed), map = r() < 0.5 ? 'arena' : 'city';
  const s = start(cfg, { map, x: (r() - 0.5) * 6, y: 14 + r() * 12, z: map === 'arena' ? -10 - r() * 20 : 18, sp: 8 + r() * 12, vy: -4 + r() * 6 });
  const o = { t: 0, slow: 0, back: 0, drops: 0, stop: 0, webs: 0, sp: 0, n: 0, loss: {}, ex: [], dist: 0 };
  const z0 = s.rig.position.z; let hand = r() < 0.5 ? 0 : 1, until = [0, 0], next = 0, peak = 0, wall = 99, since = 0, dropped = false, low = false;
  o.street = 0; o.y = 0; o.yn = 0;
  // the flight ends 45 m before the last tall building (the test street is over: nothing left to web)
  const end = Math.min(...s.world.grid.boxes.filter((b) => b.max.y > 12 && Math.abs((b.min.x + b.max.x) / 2) < 40).map((b) => b.min.z)) + 45;
  for (let t = 0; t < T && s.rig.position.z > end; t += F) {
    for (const i of [0, 1]) if (s.webs[i].active && t > until[i]) { releaseWeb(s.webs[i], s.rig.velocity, s.cfg, s.rig); }
    if (t >= next) { const i = hand, drift = s.rig.position.x; if (!s.webs[i].active) {
      const side = i ? 1 : -1, yaw = side * (12 + r() * 45), pitch = 18 + r() * 35; let hit = null;
      for (const p of [pitch, pitch * 0.6, 12]) if ((hit = shootWeb(s, i, yaw, p))) break;
      if (hit) { o.webs++; const h = hold[0] + r() * (hold[1] - hold[0]); until[i] = t + h; next = t + h + (r() < overlap ? -Math.min(0.3, h * 0.4) : gap[0] + r() * (gap[1] - gap[0])); } else next = t + 0.15;
      hand = 1 - hand; } else next = t + 0.05; }
    const before = -s.rig.velocity.z; runFrame(s, F); const v = s.rig.velocity, q = s.rig.position, f = -v.z;
    o.y += q.y; o.yn++; if (q.y < 0.3) { if (!low) o.street++; low = true; } else if (q.y > 3) low = false;   // fell to the street
    if (s.rig.grounded || s.wallTouch || q.y < 0.3) { wall = 0; } else wall++;
    if (wall < 20) { peak = Math.max(0, f); since = 0; dropped = false; continue; }
    o.t += F; o.sp += Math.max(0, f); o.n++; if (f < -0.5) o.back += F;
    // the web's own share of the braking (rope tension along your look)
    for (const w of s.webs) if (w.active && w.tension > 0) { const c = chestOf(s), d = Math.hypot(w.anchor.x - c.x, w.anchor.y - c.y, w.anchor.z - c.z) || 1, a = -(w.anchor.z - c.z) / d * w.tension * F;
      if (a < 0) { const past = Math.atan2(w.anchor.z - c.z, Math.abs(w.anchor.y - c.y)) / R, k = `${w.held ? 'held' : 'first'} ${w.anchor.y < c.y ? 'above pivot' : past < 45 ? '<45' : past < 70 ? '45-70' : '70-90'}`; o.loss[k] = (o.loss[k] || 0) - a; } }
    if (f > peak) { peak = f; dropped = false; } else peak = Math.max(f, peak - 1.5 * F);
    if (peak > 7 && f < peak * 0.4) { o.slow += F; if (!dropped) { dropped = true; o.drops++; const w = s.webs.find((w) => w.active); if (o.ex.length < 4) o.ex.push(`t${t.toFixed(1)} ${peak.toFixed(0)}→${f.toFixed(0)} ${w ? (w.held ? 'held' : 'first') + (w.spent ? ' dead' : w.taut ? ' tight' : ' loose') + ' len ' + w.length.toFixed(0) : 'free'}`); } }
    if (log) log.push(`${t.toFixed(2)} y${q.y.toFixed(1)} z${q.z.toFixed(1)} f${f.toFixed(1)} vy${v.y.toFixed(1)} ` + s.webs.map((w) => !w.active ? '-' : `${w.held ? 'H' : 'F'}${w.spent ? 'x' : w.taut ? 't' : 'l'} L${w.length.toFixed(0)} piv ${(q.z - w.anchor.z).toFixed(0)},${(w.anchor.y - q.y).toFixed(0)}`).join(' | '));
  }
  o.dist = z0 - s.rig.position.z; return o;
}
export function flyStats(cfg, N = 120, opt = {}) { const r = []; for (let k = 0; k < N; k++) r.push(fly(cfg, k * 7919 + 13, opt));
  const S = (k) => r.reduce((a, q) => a + q[k], 0), loss = {}; for (const q of r) for (const k in q.loss) loss[k] = Math.round((loss[k] || 0) + q.loss[k]);
  return { street: S('street'), y: +(S('y') / S('yn')).toFixed(1), webs: S('webs'), air: Math.round(S('t')), dropsPer10: +(S('drops') / S('webs') * 10).toFixed(2), slowPct: +(100 * S('slow') / S('t')).toFixed(1), backPct: +(100 * S('back') / S('t')).toFixed(1), fwd: +(S('sp') / S('n')).toFixed(1), dist: +med(r.map((q) => q.dist)).toFixed(0), loss, ex: r.flatMap((q) => q.ex).slice(0, 12) }; }
if (process.argv[1]?.endsWith('v53cases.mjs')) { const { CONFIG } = await import('../src/config.js'); const A = process.argv[2] ? JSON.parse(process.argv[2]) : {};
  const c = { ...CONFIG, features: { ...CONFIG.features, ...A.f }, featureValues: { ...CONFIG.featureValues } }; for (const k in A.v || {}) c.featureValues[k] = { ...c.featureValues[k], ...A.v[k] };
  console.log(process.argv[2] || '', JSON.stringify(flyStats(c, 120, A.o || {}), null, A.o || A.f || A.v ? 0 : 1)); if (A.log != null) { const L = []; fly(c, A.log * 7919 + 13, { log: L }); console.log(L.filter((_, k) => k % 9 === 0).join('\n')); } }
