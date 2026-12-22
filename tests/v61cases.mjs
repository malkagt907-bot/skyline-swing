// v61 probes (user's video 2026-12-22 16:17, docs/VIDEO_ANALYSIS_v61.md): "circle motion", "it takes me in a direction for no reason",
// "too sensitive", "robotic". node tests/v61cases.mjs ['"circlePull":12' [config file]]
import { open } from './v57cases.mjs';
import { chestOf } from './v50cases.mjs';
import { fly } from './v56cases.mjs';
import { runFrame } from '../src/physics/step.js';
const F = 1 / 120, G = 9.81;   // (circle: the running gravity is taken from the sim)
/** Hold one web in open air. around = degrees gone round the web in all, one way (360 = a full circle); off = share of the
 *  push that does not point along the web you see; kick = biggest change of force in one step (g). */
export function circle(cfg, { yaw = 15, pitch = 40, dist = 22, sp = 20, vy = -4, T = 8, y = 80, look = 0, log = null } = {}) {
  const { s } = open(cfg, { yaw, pitch, dist, sp, vy, look, hands: [yaw >= 0 ? 1 : 0], y }), w = s.webs[yaw >= 0 ? 1 : 0], a = { ...w.visualAnchor };
  let pa = null, pv = { ...s.rig.velocity }, sum = 0, most = 0, off = 0, all = 0, kick = 0, g = 0, top = -1e9, slow = 1e9, fast = 0, u0 = null, ax = null;
  for (let k = 0; k < T / F; k++) {
    runFrame(s, F); const c = chestOf(s), v = s.rig.velocity, d = Math.hypot(c.x - a.x, c.y - a.y, c.z - a.z), u = { x: (c.x - a.x) / d, y: (c.y - a.y) / d, z: (c.z - a.z) / d };
    if (u0) { const q = { x: u0.y * u.z - u0.z * u.y, y: u0.z * u.x - u0.x * u.z, z: u0.x * u.y - u0.y * u.x }, l = Math.hypot(q.x, q.y, q.z); if (l > 1e-6) { if (!ax) ax = { x: q.x / l, y: q.y / l, z: q.z / l }; sum += Math.asin(Math.min(1, l)) * (q.x * ax.x + q.y * ax.y + q.z * ax.z) / l * 57.3; most = Math.max(most, Math.abs(sum)); } } u0 = u;
    const A = { x: (v.x - pv.x) / F, y: (v.y - pv.y) / F - s.cfg.gravity, z: (v.z - pv.z) / F }, f = Math.hypot(A.x, A.y, A.z), al = -(A.x * u.x + A.y * u.y + A.z * u.z); pv = { ...v };
    if (k > 1) { all += f; off += Math.hypot(A.x + u.x * al, A.y + u.y * al, A.z + u.z * al) + Math.max(0, -al); g = Math.max(g, f / G); if (pa) kick = Math.max(kick, Math.hypot(A.x - pa.x, A.y - pa.y, A.z - pa.z) / G); } pa = A;
    const n = Math.hypot(v.x, v.y, v.z); slow = Math.min(slow, n); fast = Math.max(fast, n); top = Math.max(top, c.y - a.y);
    if (log && k % 24 === 0) log.push(`${(k * F).toFixed(1)} round${sum.toFixed(0)} d${d.toFixed(1)} y${(c.y - a.y).toFixed(1)} v${n.toFixed(1)} vy${v.y.toFixed(1)} T${w.tension.toFixed(0)}`);
  }
  return { around: Math.round(most), top: +top.toFixed(1), off: Math.round(100 * off / all), kick: +kick.toFixed(2), g: +g.toFixed(1), slow: +slow.toFixed(0), fast: +fast.toFixed(0) };
}
/** Real flights on the map: how much of what you feel comes from nowhere (not along any web you hold), while in the air. */
export function why(cfg, N = 30, opt = {}) {
  let off = 0, all = 0, n = 0, sharp = 0, secs = 0;
  for (let k = 0; k < N; k++) { const P = []; fly(cfg, k * 6007 + 3, { hold: [1.5, 3], gap: [0.3, 1], ...opt, probe: P }); for (const q of P) { all += q.f; off += q.off; n++; if (q.turn > 200) sharp++; } secs += P.length / 72; }
  return { off: Math.round(100 * off / all), sharpPerMin: +(60 * sharp / secs).toFixed(1) };
}
if (process.argv[1]?.endsWith('v61cases.mjs')) {
  const { CONFIG } = await import(process.argv[3] ? '../' + process.argv[3] : '../src/config.js'), o = process.argv[2] ? JSON.parse('{' + process.argv[2] + '}') : {};
  const c = { ...CONFIG, featureValues: { ...CONFIG.featureValues, circleWeb: { ...CONFIG.featureValues.circleWeb, ...o } } };
  for (const [dist, pitch, sp, vy] of [[12, 40, 16, -4], [22, 40, 14, -4], [22, 40, 20, -8], [22, 60, 24, -6], [35, 35, 20, -4], [35, 35, 26, -10]]) for (const yaw of [15, 60]) console.log(`web ${dist} m, ${pitch} up, ${yaw} side, ${sp} m/s`.padEnd(38), JSON.stringify(circle(c, { yaw, pitch, dist, sp, vy })));
  if (process.argv[4]) { const L = []; circle(c, { ...JSON.parse(process.argv[4]), log: L }); console.log(L.join('\n')); }
}
