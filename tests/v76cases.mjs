// v76 probes (user 2026-12-25 on v75: "more of the circle motion and the movement build … get the 360 smoother and better"). Open air, one web held on.
// node tests/v76cases.mjs [config file]
import { open } from './v57cases.mjs';
import { chestOf } from './v50cases.mjs';
import { runFrame } from '../src/physics/step.js';
const D = 180 / Math.PI, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/** round: degrees gone round the point the web pulls to. near: nearest you came to it on the first round (45–330°), slack: s without any pull there, jerk: biggest change of the pull within 0.1 s (g), slow / fast: speed on the way. */
export function loop(cfg, { yaw = 0, pitch = 45, dist = 22, sp = 16, vy = -3, T = 6 } = {}) {
  const F = 1 / 120, i = yaw >= 0 ? 1 : 0, { s } = open(cfg, { yaw, pitch, dist, sp, vy, look: 0, hands: [i], y: 80 }), w = s.webs[i], win = [];
  let was = null, ax = null, sum = 0, round = 0, near = 99, slack = 0, jerk = 0, slow = 99, fast = 0;
  for (let k = 0; k < T / F; k++) {
    runFrame(s, F); const c = chestOf(s), a = w.anchor, v = s.rig.velocity, d = Math.hypot(c.x - a.x, c.y - a.y, c.z - a.z), u = { x: (c.x - a.x) / d, y: (c.y - a.y) / d, z: (c.z - a.z) / d };
    if (was) { const q = { x: was.y * u.z - was.z * u.y, y: was.z * u.x - was.x * u.z, z: was.x * u.y - was.y * u.x }, l = Math.hypot(q.x, q.y, q.z); if (l > 1e-6) { ax ??= { x: q.x / l, y: q.y / l, z: q.z / l }; sum += Math.asin(Math.min(1, l)) * (q.x * ax.x + q.y * ax.y + q.z * ax.z) / l * D; round = Math.max(round, sum); } } was = u;
    win.push(w.tension); if (win.length > 12) { jerk = Math.max(jerk, Math.abs(w.tension - win.shift()) / 9.81); }
    const n = Math.hypot(v.x, v.y, v.z); if (sum > 45 && sum < 330) { near = Math.min(near, d); if (w.tension < 1) slack += F; slow = Math.min(slow, n); fast = Math.max(fast, n); }
  }
  return { round: Math.round(round), near: +near.toFixed(1), slack: +slack.toFixed(2), jerk: +jerk.toFixed(1), slow: +slow.toFixed(1), fast: +fast.toFixed(1) };
}
/** Many ordinary circles: middle values. */
export function loops(cfg) {
  const r = []; for (const [dist, pitch] of [[15, 45], [22, 45], [32, 40]]) for (const yaw of [0, 25, -25]) for (const sp of [10, 14, 18]) r.push(loop(cfg, { yaw, pitch, dist, sp }));
  const mid = (k) => r.map((q) => q[k]).sort((a, b) => a - b)[r.length >> 1]; return { n: r.length, full: r.filter((q) => q.round >= 360).length, near: mid('near'), slack: mid('slack'), jerk: mid('jerk'), slow: mid('slow') };
}
/** Round a web beside / behind you, your eyes `lead` degrees further round than you fly. Degrees round it seen from above in 6 s, and the nearest you came. */
export function sideRound(cfg, { yaw = 80, pitch = 35, dist = 20, sp = 14, lead = 30, T = 6 } = {}) {
  const F = 1 / 72, i = yaw >= 0 ? 1 : 0, g = Math.sign(yaw), { s } = open(cfg, { yaw, pitch, dist, sp, vy: -2, look: 0, hands: [i], y: 80 }), w = s.webs[i]; let round = 0, was = null, head = 0, near = 99, press = 0;
  for (let k = 0; k < T / F; k++) {
    const v = s.rig.velocity; if (Math.hypot(v.x, v.z) > 2) head += Math.max(-4 * F, Math.min(4 * F, wrap(Math.atan2(v.x, -v.z) + lead / D * g * Math.min(1, k * F / 0.3) - head)));   // (a head turns at most ~230°/s)
    s.headFwd.x = Math.sin(head); s.headFwd.z = -Math.cos(head); runFrame(s, F);
    const c = chestOf(s), a = w.anchor, now = Math.atan2(c.x - a.x, -(c.z - a.z)); if (was !== null && Math.hypot(c.x - a.x, c.z - a.z) > 1) round += wrap(now - was) * D * g; was = now;
    near = Math.min(near, Math.hypot(c.x - a.x, c.y - a.y, c.z - a.z)); press = Math.max(press, w.tension / 9.81);
  }
  return { round: Math.round(round), near: +near.toFixed(1), press: +press.toFixed(1) };
}
if (process.argv[1]?.endsWith('v76cases.mjs')) { const { CONFIG } = await import(process.argv[2] ? '../' + process.argv[2] : '../src/config.js'); console.log(JSON.stringify(loops(CONFIG)), JSON.stringify(loop(CONFIG))); for (const yaw of [50, 80, -80, 120, 150]) console.log(yaw, [0, 30, 50].map((lead) => JSON.stringify(sideRound(CONFIG, { yaw, lead }))).join(' ')); }
