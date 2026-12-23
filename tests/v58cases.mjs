// v58 probes: what v57 still missed from the narrated video (2026-12-21 19:43). node tests/v58cases.mjs [config file]
import { start, shootWeb, chestOf } from './v50cases.mjs';
import { open, haul } from './v57cases.mjs';
import { attachWeb } from '../src/physics/web.js';
import { runFrame } from '../src/physics/step.js';
import { createGrid } from '../src/physics/collision.js';
const F = 1 / 72, R = Math.PI / 180;
/** Webs ahead, a little to one side (15:15 "closer to the building", 14:27 switching sides): m moved to the web's side after t s, open air. */
export function lean(cfg, { yaw = 25, t = 1.2, dist = 30, pitch = 25, sp = 15 } = {}) { const { s } = open(cfg, { yaw, dist, pitch, sp, hands: [yaw >= 0 ? 1 : 0] }); for (let k = 0; k < t / F; k++) runFrame(s, F); return +(s.rig.position.x * Math.sign(yaw)).toFixed(2); }
/** Two webs ahead left / right, one nearer (15:35, 19:18 "this one's straight first, so it pulls me first"): m moved to the right. */
export function nearer(cfg, dl, dr, t = 1.2) { const s = start(cfg, { map: 'city', x: 0, y: 24, z: 0, sp: 10 }); s.world = { grid: createGrid([], 8), groundY: -200 }; const c = chestOf(s);
  for (const [i, yaw, q] of [[0, -35, dl], [1, 35, dr]]) attachWeb(s.webs[i], { x: c.x + Math.sin(yaw * R) * q * 0.9, y: c.y + q * 0.43, z: c.z - Math.cos(yaw * R) * q * 0.9 }, c, s.cfg, null, 0.3, { x: -Math.sign(yaw), y: 0, z: 0 }, s.rig.velocity, false, s.headFwd, null);
  for (let k = 0; k < t / F; k++) runFrame(s, F); return +s.rig.position.x.toFixed(2); }
/** Crossing the park (12:34–12:50, 8:44): web the ground ahead with both hands, pull, again and again. How far before you touch down for good? */
export function skim(cfg, { y = 8, sp = 12, vy = 0, hands = [0, 1], T = 6, every = 0.75, ahead = 14, log = null } = {}) {
  const s = start(cfg, { map: 'city', x: 0, y, z: 0, sp, vy }); s.world = { grid: createGrid([], 8), groundY: 0 }; const n = Math.round(every / F), rest = s.hands.map((h) => ({ ...h.gripPos })); let ground = 0, pulls = 0, top = 0, slow = 99, d = null;
  for (let k = 0; k < T / F; k++) { const q = k % n;
    if (q === 0) { const c = chestOf(s), l = Math.hypot(ahead, c.y); d = { x: 0, y: -c.y / l, z: -ahead / l }; for (const i of hands) { Object.assign(s.hands[i].gripPos, rest[i]); attachWeb(s.webs[i], { x: c.x + (i ? 1 : -1), y: 0, z: c.z - ahead }, c, s.cfg, 0, s.headLocal.y - s.cfg.chestOffset, { x: 0, y: 1, z: 0 }, s.rig.velocity, s.rig.grounded, s.headFwd, s.world.grid); } }
    if (q >= 4) haul(s, hands, d, q - 4); if (q === n - 6) for (const i of hands) s.webs[i].active = false;
    runFrame(s, F); if (s.zipEvent >= 0) pulls++; if (s.rig.position.y < 0.1) ground += F; top = Math.max(top, s.rig.position.y); slow = Math.min(slow, -s.rig.velocity.z);
    if (log && k % 6 === 0) log.push(`${(k * F).toFixed(2)} y${s.rig.position.y.toFixed(1)} z${s.rig.position.z.toFixed(0)} v${s.rig.velocity.y.toFixed(1)},${s.rig.velocity.z.toFixed(1)} ${s.webs[1].active ? 'T' + s.webs[1].tension.toFixed(0) : '-'}${s.handPull ? ' pull' : ''}`); }
  return { dist: +(-s.rig.position.z).toFixed(0), groundPct: Math.round(100 * ground / T), pulls, top: +top.toFixed(1), slowest: +slow.toFixed(1) }; }
/** Standing with a web on, draw the hand back slowly by 0.35 m (13:38 "if I'm gonna pull, it's getting me closer"): m moved toward the web. */
export function draw(cfg, sec = 0.7) { const { s, d } = open(cfg, { y: 0, floor: 0, sp: 0, pitch: 20, dist: 12, hands: [1] }), z = s.rig.position.z, h = s.hands[1].gripPos, buzz = s.webs[1].tension; for (let k = 0; k < 20; k++) runFrame(s, F); const idle = s.webs[1].tension; for (let k = 0; k < sec / F; k++) { h.x -= d.x * 0.35 / sec * F; h.y -= d.y * 0.35 / sec * F; h.z -= d.z * 0.35 / sec * F; runFrame(s, F); } for (let k = 0; k < 20; k++) runFrame(s, F); return { moved: +(z - s.rig.position.z).toFixed(2), idle, y: +s.rig.position.y.toFixed(2) }; }
/** Pull hard, web after web, with no rest between hauls (12:58 "the road just disappeared"): hauls made / pulls felt. */
export function fastHauls(cfg, every = 0.3, T = 3) { const { s, d } = open(cfg, { pitch: 20, dist: 70, sp: 10, y: 60 }), rest = { ...s.hands[1].gripPos }, n = Math.round(every / F); let pulls = 0, made = 0; for (let k = 0; k < T / F; k++) { const q = k % n; if (q === 0) made++; const N = Math.round(n * 0.5); if (q < N) haul(s, [1], d, q, N, 3); else { const h = s.hands[1].gripPos, a = 1 / (n - q); h.x += (rest.x - h.x) * a; h.y += (rest.y - h.y) * a; h.z += (rest.z - h.z) * a; } runFrame(s, F); if (s.zipEvent >= 0) pulls++; } return { made, pulls, on: s.webs[1].active }; }
/** Drifting in the 22 m street with webs left, right, left…: how far from the middle, on average? */
export function middle(cfg, { x = 6, vx = 1.5 } = {}) { const s = start(cfg, { map: 'arena', x, y: 20, z: -10, sp: 14 }); s.rig.velocity.x = vx; let sum = 0, n = 0, i = 0, t0 = -9, end = 0; for (let t = 0; t < 6; t += F) { const w = s.webs[i]; if (w.active && (t - t0 > 1.3)) { w.active = false; i = 1 - i; t0 = t + 0.2 - 1.3 - 9; end = t; } if (!s.webs[0].active && !s.webs[1].active && t - end > 0.2) { if (shootWeb(s, i, i ? 22 : -22, 30)) t0 = t; } runFrame(s, F); sum += Math.abs(s.rig.position.x); n++; } return +(sum / n).toFixed(1); }
if (process.argv[1] && process.argv[1].endsWith('v58cases.mjs')) {
  const { CONFIG } = await import(process.argv[2] ? '../' + process.argv[2] : '../src/config.js'), P = (n, x) => console.log(n.padEnd(28), JSON.stringify(x));
  P('lean 10/20/30/40/50/60 deg', [10, 20, 30, 40, 50, 60].map((yaw) => lean(CONFIG, { yaw }))); P('lean left = right', [lean(CONFIG, { yaw: -30 }), lean(CONFIG, { yaw: 30 })]);
  P('two: even, left near, right', [nearer(CONFIG, 25, 25), nearer(CONFIG, 12, 35), nearer(CONFIG, 35, 12)]);
  for (const y of [3, 8, 14]) for (const hands of [[0, 1], [1]]) P(`skim from ${y} m, ${hands.length} hand`, skim(CONFIG, { y, hands }));
  P('draw slow / very slow', [draw(CONFIG), draw(CONFIG, 1.5)]); P('fast hauls .3 .4 .5', [0.3, 0.4, 0.5].map((e) => fastHauls(CONFIG, e)));
  P('off the middle', [middle(CONFIG), middle(CONFIG, { x: -6, vx: -1.5 }), middle(CONFIG, { x: 0, vx: 3 })]);
}
/** Onto a roof with pull after pull (20:31 "I'm just gonna go on the roof with pulling"): pulls needed from `below` m under the edge, 0 = never. */
export function roofSteps(cfg, { below = 14, dist = 12, vy = 0, hands = [1], max = 5, log = null } = {}) {
  const s = start(cfg, { map: 'arena', x: 11 - dist, y: 45 - below - 1, z: -25, sp: 0, look: 90 }); s.rig.velocity.y = vy; const rest = s.hands.map((h) => ({ ...h.gripPos }));
  for (let j = 1; j <= max; j++) { const c = chestOf(s); for (const i of hands) { Object.assign(s.hands[i].gripPos, rest[i]); s.webs[i].active = false; const pit = Math.atan2(43.5 - c.y, Math.max(0.3, 11 - c.x)) / R; shootWeb(s, i, 90, pit); }
    for (let k = 0; k < 50; k++) { const a = s.webs[hands[0]].visualAnchor, p = chestOf(s), l = Math.hypot(a.x - p.x, a.y - p.y, a.z - p.z) || 1; if (k >= 14) haul(s, hands, { x: (a.x - p.x) / l, y: (a.y - p.y) / l, z: (a.z - p.z) / l }, k - 14); runFrame(s, F); const q = s.rig.position; if (log && k % 10 === 0) log.push(`${j}/${k} x${q.x.toFixed(1)} y${q.y.toFixed(1)} vy${s.rig.velocity.y.toFixed(1)} ${s.roofPull ? 'ROOF' : s.handPull ? 'pull' : ''}`); if (q.x > 11.1 && q.y > 44.7) return j; } }
  return 0; }
