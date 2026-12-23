// v69 probe: switching back. You fly ahead, turn round, shoot a web behind you and pull (or only hold it). Times in ms. node tests/v69cases.mjs [config file]
import { start, chestOf } from './v50cases.mjs';
import { attachWeb } from '../src/physics/web.js';
import { runFrame } from '../src/physics/step.js';
import { createGrid } from '../src/physics/collision.js';
const F = 1 / 72, R = Math.PI / 180, ease = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
/** turn = how far the body turns (deg) in turnT s; the web is shot when shotAt of the turn is done; the haul begins wait s after the shot (null = only hold).
 *  dir = the haul as your body feels it: [right, up, back]. Back = your speed the way you came from. */
export function switchBack(cfg, { turn = 180, turnT = 0.5, shotAt = 0.8, wait = 0.1, len = 0.45, dur = 0.28, dir = [0, -0.4, 1], hands = [1], sp = 18, vy = -3, pitch = 10, dist = 30, T = 3 } = {}) {
  const s = start(cfg, { map: 'city', x: 0, y: 60, z: 0, sp, vy, look: 0 }); s.world = { grid: createGrid([], 8), groundY: -200 };
  const rest = s.hands.map((h, i) => ({ x: i ? 0.22 : -0.22, y: h.gripPos.y, z: -0.45 })), l = Math.hypot(...dir), v = []; let shot = null, zip = null, g = 0, pv = null;
  for (let k = 0; k < T / F; k++) {
    const t = k * F, a = turn * R * ease(t / turnT), c = Math.cos(a), n = Math.sin(a);
    if (shot === null && ease(t / turnT) >= shotAt) {
      shot = t; const q = chestOf(s), A = turn * R, e = pitch * R, spot = { x: q.x + Math.sin(A) * Math.cos(e) * dist, y: q.y + Math.sin(e) * dist, z: q.z - Math.cos(A) * Math.cos(e) * dist };
      for (const i of hands) attachWeb(s.webs[i], spot, q, s.cfg, -200, s.headLocal.y - s.cfg.chestOffset, { x: -Math.sin(A), y: 0, z: Math.cos(A) }, s.rig.velocity, false, s.headFwd, s.world.grid);
    }
    const u = shot === null || wait === null ? 0 : Math.max(0, Math.min(1, (t - shot - wait) / dur)), m = len * (1 - Math.cos(Math.PI * u)) / 2 / l;
    s.hands.forEach((h, i) => { const on = hands.includes(i) ? m : 0, x = rest[i].x + dir[0] * on, z = rest[i].z + dir[2] * on; h.gripPos.x = x * c - z * n; h.gripPos.z = x * n + z * c; h.gripPos.y = rest[i].y + dir[1] * on; });
    s.headFwd.x = n; s.headFwd.y = 0; s.headFwd.z = -c;
    runFrame(s, F); const q = s.rig.velocity; if (s.zipEvent >= 0 && zip === null) zip = t + F;
    if (pv && shot !== null) g = Math.max(g, Math.hypot(q.x - pv.x, q.y - pv.y, q.z - pv.z) / F / 9.81); pv = { ...q }; v.push({ t: t + F, ...q, py: s.rig.position.y, pz: s.rig.position.z });
  }
  const A = turn * R, bx = Math.sin(A), bz = -Math.cos(A), at = (q) => q.x * bx + q.z * bz, from = shot + (wait || 0), ms = (t) => (t === undefined || t === null ? null : Math.round((t - from) * 1000)), when = (lim) => v.find((q) => q.t > shot && at(q) > lim)?.t, i1 = v.findIndex((q) => q.t >= from + 0.7);
  return { zip: ms(zip), stop: ms(when(0)), back8: ms(when(8)), sp07: +at(v[i1]).toFixed(1), up07: +v[i1].y.toFixed(1), far: +Math.max(...v.filter((q) => q.t > shot).map((q) => -(q.pz - v.find((r) => r.t > shot).pz))).toFixed(1), drop: +(v[i1].py - v.find((q) => q.t > shot).py).toFixed(1), g: +g.toFixed(1) };
}
export const CASES = { 'one hand': {}, 'two hands': { hands: [0, 1] }, 'pull while still turning': { shotAt: 0.6, wait: 0.02 }, 'fast turn 0.35 s': { turnT: 0.35 }, 'pull 0.3 s later': { wait: 0.3 }, 'pull 0.5 s later': { wait: 0.5 }, 'down, 0.5 s later': { wait: 0.5, dir: [0, -1, 0.3] }, 'web up high': { pitch: 40 }, 'web low': { pitch: -20 }, 'small haul': { len: 0.25, dur: 0.22 }, 'haul down': { dir: [0, -1, 0.3] }, 'turned 120': { turn: 120 }, 'turned 90': { turn: 90 }, 'only hold': { wait: null }, 'only hold, high': { wait: null, pitch: 40 } };
if (process.argv[1]?.endsWith('v69cases.mjs')) { const { CONFIG } = await import(process.argv[2] ? '../' + process.argv[2] : '../src/config.js'); for (const [k, o] of Object.entries(CASES)) console.log(k.padEnd(26), JSON.stringify(switchBack(CONFIG, o))); }
/** One hand hauls, the other gap s later (each its own web): how long after ITS arm starts is the second haul felt (ms), and what does it give? */
export function otherHand(cfg, gap, { dir1 = [0, -0.7, 1], dir2 = [-1, 0, 0.2], len = 0.45, dur = 0.28, wait = 0.3 } = {}) {
  const fly = (second) => {
    const s = start(cfg, { map: 'city', x: 0, y: 60, z: 0, sp: 18, look: 0 }); s.world = { grid: createGrid([], 8), groundY: -200 }; const q = chestOf(s), v = [], ev = [];
    for (const i of [0, 1]) attachWeb(s.webs[i], { x: q.x + (i ? 12 : -12), y: q.y - 8, z: q.z - 40 }, q, s.cfg, -200, s.headLocal.y - s.cfg.chestOffset, { x: i ? -1 : 1, y: 0, z: 0 }, s.rig.velocity, false, s.headFwd, s.world.grid);
    for (let k = 0; k < 1.6 / F; k++) {
      const t = k * F; [[0, wait, dir1], [1, wait + gap, dir2]].forEach(([i, w, d]) => { if ((i && !second) || t < w - 1e-9 || t >= w + dur) return; const m = len * (Math.PI / 2) * Math.sin(Math.PI * (t - w + F / 2) / dur) / dur * F / Math.hypot(...d), h = s.hands[i].gripPos; h.x += d[0] * m; h.y += d[1] * m; h.z += d[2] * m; });
      runFrame(s, F); v.push({ ...s.rig.velocity }); if (s.zipEvent >= 0) ev.push(Math.round((t + F - wait) * 1000));
    }
    return { v, ev };
  };
  const a = fly(true), b = fly(false), d = a.v.map((q, k) => Math.hypot(q.x - b.v[k].x, q.y - b.v[k].y, q.z - b.v[k].z)), k0 = Math.round((wait + gap) / F), i = d.findIndex((q, k) => k >= k0 && q > 2), e = a.v[Math.min(a.v.length - 1, k0 + 50)];
  return { felt: i < 0 ? null : Math.round((i + 1 - k0) * F * 1000), side: +e.x.toFixed(1), up: +e.y.toFixed(1), ev: a.ev };
}
