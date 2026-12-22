// v57 probes, from what the user says in the video of 2026-12-21 19:43 (docs/VIDEO_ANALYSIS_v57_narrated.md).
// node tests/v57cases.mjs [config file]
import { start, shootWeb, chestOf } from './v50cases.mjs';
import { attachWeb } from '../src/physics/web.js';
import { runFrame } from '../src/physics/step.js';
import { createGrid } from '../src/physics/collision.js';
const F = 1 / 72, R = Math.PI / 180;
/** Put a web on spot (made-up wall), open air: only the web and the pull are measured. */
export function open(cfg, { yaw = 0, pitch = 30, dist = 22, sp = 14, vy = 0, look = 0, hands = [1], y = 24, floor = -200 }) {
  const s = start(cfg, { map: 'city', x: 0, y, z: 0, sp, vy, look }); s.world = { grid: createGrid([], 8), groundY: floor };
  if (y <= floor + 0.01) for (let k = 0; k < 20; k++) runFrame(s, F);
  const c = chestOf(s), A = yaw * R, e = pitch * R, d = { x: Math.sin(A) * Math.cos(e), y: Math.sin(e), z: -Math.cos(A) * Math.cos(e) }, spot = { x: c.x + d.x * dist, y: c.y + d.y * dist, z: c.z + d.z * dist };
  const n = Math.abs(yaw) < 30 || Math.abs(yaw) > 150 ? { x: 0, y: 0, z: Math.cos(A) } : { x: -Math.sign(yaw), y: 0, z: 0 };
  for (const i of hands) attachWeb(s.webs[i], spot, c, s.cfg, floor, s.headLocal.y - s.cfg.chestOffset, n, s.rig.velocity, s.rig.grounded, s.headFwd, s.world.grid);
  return { s, d, spot };
}
export function haul(s, hands, d, k, N = 14, sp = 3.2) { if (k < N) for (const i of hands) { const h = s.hands[i].gripPos, m = Math.sin(Math.PI * (k + 0.5) / N) * sp * F; h.x -= d.x * m; h.y -= d.y * m; h.z -= d.z * m; } }
/** The user's test 23:07: hold webs high on a wall ahead and pull, pull, pull. How fast / high does it throw you? */
export function spam(cfg, { hands = [0, 1], T = 8, every = 0.5, reshoot = true, pitch = 45, map = null } = {}) {
  const s = start(cfg, { map: 'arena', x: 0, y: 14, z: -20, sp: 12 }); let up = 0, top = 0, fast = 0, pulls = 0, made = 0; const n = Math.round(every / F), rest = s.hands.map((h) => ({ ...h.gripPos }));
  for (let k = 0; k < T / F; k++) {
    const q = k % n, dir = { x: 0, y: Math.sin(pitch * R), z: -Math.cos(pitch * R) };
    if (q === 0) for (const i of hands) { Object.assign(s.hands[i].gripPos, rest[i]); if (reshoot || !s.webs[i].active) shootWeb(s, i, i ? 14 : -14, pitch); }
    if (q >= 4) haul(s, hands, dir, q - 4);
    runFrame(s, F); if (s.zipEvent >= 0) pulls++; if (s.nextEvent >= 0) made++; const v = s.rig.velocity; up = Math.max(up, v.y); fast = Math.max(fast, Math.hypot(v.x, v.y, v.z)); top = Math.max(top, s.rig.position.y);
  }
  return { hands: hands.length, pulls, made, up: +up.toFixed(1), top: +top.toFixed(0), fast: +fast.toFixed(1) };
}
/** One pull: speed gained toward the web, straight up, hardest g, and the angle between the change and the web (against no pull at all). */
export function onePull(cfg, o) {
  const hands = o.hands || [1], run = (pull) => { const { s, d } = open(cfg, { ...o, hands }); let g = 0, pv = { ...s.rig.velocity }, n = 0; for (let k = 0; k < 11; k++) runFrame(s, F); const v0 = { ...s.rig.velocity }; pv = { ...v0 };
    for (let k = 0; k < 34; k++) { if (pull) haul(s, hands, d, k, o.N || 14, o.haul || 3.2); runFrame(s, F); if (s.zipEvent >= 0) n++; const v = s.rig.velocity; g = Math.max(g, Math.hypot(v.x - pv.x, v.y - pv.y - cfg.gravity * F, v.z - pv.z) / F / 9.8); pv = { ...v }; }
    return { v: { ...s.rig.velocity }, v0, g, d, n, on: hands.every((i) => s.webs[i].active) }; };
  const a = run(true), b = run(false), x = a.v.x - b.v.x, y = a.v.y - b.v.y, z = a.v.z - b.v.z, l = Math.hypot(x, y, z);
  return { pulls: a.n, dv: +l.toFixed(1), to: +(x * a.d.x + y * a.d.y + z * a.d.z).toFixed(1), up: +y.toFixed(1), off: l > 0.3 ? Math.round(Math.acos(Math.max(-1, Math.min(1, (x * a.d.x + y * a.d.y + z * a.d.z) / l))) / R) : null, vy: +a.v.y.toFixed(1), g: +a.g.toFixed(1), on: a.on };
}
/** A web beside / behind you, eyes straight ahead: how far (degrees, + = to the web's side) your flight has turned after t s. */
export function turn(cfg, { yaw, look = 0, dist = 16, pitch = 25, sp = 14, t = 1.2 }) { const hand = yaw >= 0 ? 1 : 0, { s } = open(cfg, { yaw, pitch, dist, sp, look, hands: [hand] }); for (let k = 0; k < t / F; k++) runFrame(s, F); const v = s.rig.velocity; return { deg: Math.round(Math.atan2(v.x * Math.sign(yaw || 1), -v.z) / R), sp: +Math.hypot(v.x, v.z).toFixed(1), tight: s.webs[hand].taut, on: s.webs[hand].active }; }
/** Standing with a web on something ahead: can you be pushed away from it? does it drag you by itself? */
export function tether(cfg, push = 4) { const { s } = open(cfg, { y: 0, floor: 0, sp: 0, pitch: 25, dist: 14, hands: [1] }), z0 = s.rig.position.z; for (let k = 0; k < 72; k++) runFrame(s, F); const self = s.rig.position.z - z0; s.rig.velocity.z = push; let far = 0; for (let k = 0; k < 72; k++) { runFrame(s, F); far = Math.max(far, s.rig.position.z - z0); } return { self: +self.toFixed(2), away: +far.toFixed(2), grounded: s.rig.grounded }; }
/** Leave the ground with a web on: does it take you? (speed toward it after 0.8 s) */
export function jumpOn(cfg) { const { s, d } = open(cfg, { y: 0, floor: 0, sp: 0, pitch: 40, dist: 25, hands: [1] }); s.rig.velocity.y = 6; s.rig.grounded = false; for (let k = 0; k < 58; k++) runFrame(s, F); const v = s.rig.velocity; return { v: [v.x, v.y, v.z].map((q) => +q.toFixed(1)), y: +s.rig.position.y.toFixed(1) }; }
/** Two webs, left and right ahead: you go to the middle; a nearer one wins. */
export function two(cfg, dl = 20, dr = 20) { const s = start(cfg, { map: 'city', x: 0, y: 24, z: 0, sp: 8 }); s.world = { grid: createGrid([], 8), groundY: -200 }; const c = chestOf(s); [[0, -40, dl], [1, 40, dr]].forEach(([i, y, q]) => attachWeb(s.webs[i], { x: c.x + Math.sin(y * R) * q * 0.9, y: c.y + q * 0.43, z: c.z - Math.cos(y * R) * q * 0.9 }, c, s.cfg, null, 0.3, { x: -Math.sign(y), y: 0, z: 0 }, s.rig.velocity, false, s.headFwd, null)); for (let k = 0; k < 50; k++) runFrame(s, F); const v = s.rig.velocity; return [v.x, v.y, v.z].map((q) => +q.toFixed(1)); }
if (process.argv[1] && process.argv[1].endsWith('v57cases.mjs')) {
  const { CONFIG } = await import(process.argv[2] ? '../' + process.argv[2] : '../src/config.js'), P = (n, x) => console.log(n.padEnd(26), JSON.stringify(x));
  for (const hands of [[1], [0, 1]]) for (const pitch of [30, 60]) P(`spam ${hands.length} hand ${pitch} up`, spam(CONFIG, { hands, pitch }));
  P('spam same web', spam(CONFIG, { reshoot: false }));
  for (const [n, o] of Object.entries({ 'ahead up 30': {}, 'ahead up 60': { pitch: 60 }, 'ahead level': { pitch: 0 }, 'ahead down 30': { pitch: -30 }, 'right 90': { yaw: 90, pitch: 15 }, 'left 90 (looking ahead)': { yaw: -90, pitch: 15, hands: [0] }, 'behind': { yaw: 175, pitch: 15 }, 'two hands ahead': { hands: [0, 1] }, 'falling 12': { vy: -12 }, 'from the ground': { y: 0, floor: 0, sp: 0 }, 'gentle draw-back': { haul: 1.3, N: 30 }, 'hard': { haul: 5 }, 'far 60 m': { dist: 60 } })) P('pull ' + n, onePull(CONFIG, o));
  for (const yaw of [30, 60, 75, 90, -90, 120, -120, 150, 180]) P(`web at ${yaw}`, turn(CONFIG, { yaw }));
  P('cut near 9 m', turn(CONFIG, { yaw: 85, dist: 9 })); P('cut far 30 m', turn(CONFIG, { yaw: 85, dist: 30 })); P('look right, web left', turn(CONFIG, { yaw: -80, look: 40 })); P('web left, look ahead', turn(CONFIG, { yaw: -80 }));
  P('tether', tether(CONFIG)); P('jump with web', jumpOn(CONFIG)); P('two even', two(CONFIG)); P('two, left nearer', two(CONFIG, 10, 30));
}
