// v59 probes: the user's Quest video 2026-12-22 15:12 (docs/VIDEO_ANALYSIS_v59.md). node tests/v59cases.mjs [config file]
import { open } from './v57cases.mjs';
import { chestOf } from './v50cases.mjs';
import { runFrame } from '../src/physics/step.js';
const F = 1 / 120;   // one frame = one physics step, or the force seems to jump 2-2-1 between frames
/** A web held for T s in open air: how far it stretches, whether it brings you round, how smooth the force is. */
export function held(cfg, { yaw = 60, pitch = 15, dist = 25, sp = 16, T = 8, vy = 0, back = 0, log = null } = {}) {
  const { s } = open(cfg, { yaw, pitch, dist, sp, vy, hands: [yaw >= 0 ? 1 : 0], y: 60 }), a = { ...s.webs[yaw >= 0 ? 1 : 0].visualAnchor };
  let home = 0, top = -1e9, near = 1e9, far = 0, slow = 99, turn = 0, h0 = null, jerk = 0, gmax = 0, pa = null, pv = { ...s.rig.velocity }, sum = 0, n = 0;
  for (let k = 0; k < T / F; k++) { if (back && k * F > back) { const c = chestOf(s), l = Math.hypot(a.x - c.x, a.z - c.z) || 1; s.headFwd.x = (a.x - c.x) / l; s.headFwd.z = (a.z - c.z) / l; s.headFwd.y = 0; }   // back = from this moment on you look at your web
    runFrame(s, F); const c = chestOf(s), v = s.rig.velocity, d = Math.hypot(c.x - a.x, c.y - a.y, c.z - a.z), sv = Math.hypot(v.x, v.y, v.z), h = Math.atan2(v.x, -v.z);
    near = Math.min(near, d); far = Math.max(far, d / Math.max(near, 6)); slow = Math.min(slow, sv); sum += sv; n++; if (h0 !== null && Math.hypot(v.x, v.z) > 2) turn += Math.abs(Math.atan2(Math.sin(h - h0), Math.cos(h - h0))); h0 = h; top = Math.max(top, s.rig.position.y); if (back && !home && k * F > back && v.x * (a.x - c.x) + v.z * (a.z - c.z) > 0.7 * Math.hypot(v.x, v.z) * Math.hypot(a.x - c.x, a.z - c.z) && Math.hypot(v.x, v.z) > 5) home = k * F - back;
    const A = [(v.x - pv.x) / F, (v.y - pv.y) / F, (v.z - pv.z) / F]; pv = { ...v }; gmax = Math.max(gmax, Math.hypot(...A) / 9.81); if (pa) jerk = Math.max(jerk, Math.hypot(A[0] - pa[0], A[1] - pa[1], A[2] - pa[2]) / 9.81); pa = A;
    if (log && k % 30 === 0) log.push(`${(k * F).toFixed(2)} d${d.toFixed(0)} v${Math.hypot(v.x, v.z).toFixed(0)}@${Math.round(h * 57.3)}/${v.y.toFixed(0)} y${s.rig.position.y.toFixed(0)} T${s.webs[yaw >= 0 ? 1 : 0].tension.toFixed(0)}`); }
  return { ...(back ? { home: +home.toFixed(2), up: +(top - 60).toFixed(0) } : {}), far: +far.toFixed(1), end: +(Math.hypot(chestOf(s).x - a.x, chestOf(s).y - a.y, chestOf(s).z - a.z)).toFixed(0), turn: Math.round(turn * 57.3), slow: +slow.toFixed(0), avg: +(sum / n).toFixed(1), g: +gmax.toFixed(1), kick: +jerk.toFixed(2) };
}
if (process.argv[1] && process.argv[1].endsWith('v59cases.mjs')) {
  const { CONFIG } = await import(process.argv[2] ? '../' + process.argv[2] : '../src/config.js');
  for (const dist of [12, 25, 45]) for (const yaw of [15, 30, 45, 60, 75, 90, 120, 150]) console.log(`web ${dist} m at ${yaw}`.padEnd(20), JSON.stringify(held(CONFIG, { yaw, dist })));
  for (const dist of [12, 25, 45]) for (const yaw of [15, 45, 75]) for (const back of [1.5, 3]) console.log(`web ${dist} m at ${yaw}, look at it after ${back} s`, JSON.stringify(held(CONFIG, { yaw, dist, back })));
  const L = []; held(CONFIG, { yaw: 45, dist: 25, back: 2, log: L }); console.log(L.join('\n'));
}
