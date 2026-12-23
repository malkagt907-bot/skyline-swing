// v71 probes: delay of a pull in every direction, how smoothly a turn swells and fades, and how speed builds up from standing still.
// node tests/v71cases.mjs [config file]
import { lag } from './v68cases.mjs';
import { start, shootWeb } from './v50cases.mjs';
import { open } from './v57cases.mjs';
import { runFrame } from '../src/physics/step.js';
import { releaseWeb } from '../src/physics/web.js';
const F = 1 / 72, R = Math.PI / 180;
/** Ways the hand can haul, as your body feels them: [right, up, back]. */
export const WAYS = { back: [0, 0, 1], 'back down': [0, -0.7, 1], down: [0, -1, 0.1], up: [0, 1, 0.1], left: [-1, 0, 0.1], right: [1, 0, 0.1], 'left down': [-0.7, -0.7, 0.2], 'right down': [0.7, -0.7, 0.2], 'left up': [-0.7, 0.7, 0.2], 'right up': [0.7, 0.7, 0.2] };
export const lags = (cfg, o = {}) => Object.fromEntries(Object.entries(WAYS).map(([k, dir]) => [k, lag(cfg, { hands: [1], dir, ...o })]));
/** A web beside you, looking round that way: how fast your way turns (°/s) and how suddenly the turn changes (g per 0.1 s, the hardest). */
export function turning(cfg, { yaw = 75, pitch = 25, dist = 18, sp = 16, look = 60, T = 1.6, y = 60 } = {}) {
  const { s } = open(cfg, { yaw, pitch, dist, sp, y, look: 0, hands: [1] }), a = [], h = []; let pv = { ...s.rig.velocity };
  for (let k = 0; k < T / F; k++) { const e = Math.min(1, k * F / 0.3), L = look * e * R; s.headFwd.x = Math.sin(L); s.headFwd.z = -Math.cos(L); runFrame(s, F); const v = s.rig.velocity; a.push([(v.x - pv.x) / F, (v.y - pv.y) / F, (v.z - pv.z) / F]); pv = { ...v }; h.push(Math.atan2(v.x, -v.z) / R); }
  let jerk = 0, at = 0; const w = 3; for (let k = w; k < a.length; k++) { const j = Math.hypot(...a[k].map((q, i) => q - a[k - w][i])) / 9.81 / (w * F) * 0.1; if (j > jerk) { jerk = j; at = k * F; } }
  return { turned: Math.round(h.at(-1)), at02: Math.round(h[14]), at05: Math.round(h[36]), g: +Math.max(...a.map((q) => Math.hypot(...q) / 9.81)).toFixed(1), jerk: +jerk.toFixed(1), at: +at.toFixed(2), sp: +Math.hypot(pv.x, pv.y, pv.z).toFixed(1) };
}
/** From a stand on a roof edge: step off and swing, web after web, each let go on the way up. Speed along the street when each web is let go. */
export function build(cfg, { n = 8, y = 34, sp = 0, yaw = 25, pitch = 32, gap = 0.25, most = 2.4 } = {}) {
  const s = start(cfg, { map: 'arena', x: 0, y, z: -5, sp, vy: 0, look: 0 }), top = [], out = [];
  for (let k = 0; k < n; k++) {
    const i = k & 1; if (!shootWeb(s, i, i ? yaw : -yaw, pitch)) break; let held = 0, down = false, m = 0;
    while (held < most) { runFrame(s, F); held += F; const v = s.rig.velocity; m = Math.max(m, Math.hypot(v.x, v.y, v.z)); if (v.y < -2) down = true; if (held > 0.5 && down && v.y > 2.5) break; }
    releaseWeb(s.webs[i], s.rig.velocity, s.cfg, s.rig); top.push(+m.toFixed(1)); out.push(+Math.hypot(s.rig.velocity.x, s.rig.velocity.z).toFixed(1));
    for (let q = 0; q < gap / F; q++) runFrame(s, F);
    s.rig.position.z = -5; if (s.rig.position.y > 26) s.rig.position.y = 26;
  }
  return { top, out };
}
if (process.argv[1]?.endsWith('v71cases.mjs')) {
  const { CONFIG } = await import(process.argv[2] ? '../' + process.argv[2] : '../src/config.js');
  for (const [k, r] of Object.entries(lags(CONFIG))) console.log(k.padEnd(12), JSON.stringify(r));
  for (const yaw of [50, 75, 90]) for (const sp of [10, 16, 21]) console.log('turn', yaw, sp, JSON.stringify(turning(CONFIG, { yaw, sp })));
  for (const [sp, y] of [[0, 34], [0, 20], [5, 22], [12, 22]]) console.log('from', sp, 'm/s, height', y, JSON.stringify(build(CONFIG, { sp, y })));
}
