// v50 probes (Quest videos "bug fixx1/2" 2026-12-20: hold a web for long → the rope sags, takes you back, you drop to the
// street with the web still on; the pull only goes forward/back and is tiny). node tests/v50cases.mjs
const { v3, set } = await import('../src/physics/vec.js');
const { createRig, createHand } = await import('../src/rig.js');
const { createGrid, raycast } = await import('../src/physics/collision.js');
const { createWeb, attachWeb, findWebTarget } = await import('../src/physics/web.js');
const { createSimState, runFrame } = await import('../src/physics/step.js');
const { arenaBoxes } = await import('../src/world/arenaLayout.js');
const { boxes } = await import('./v48cases.mjs');
const F = 1 / 72, R = Math.PI / 180, GRID = { city: createGrid(boxes, 8), arena: createGrid(arenaBoxes(), 8) };
const med = (a) => a.length ? a.sort((x, y) => x - y)[a.length >> 1] : NaN;
export function start(cfg, { map, x = 0, y, z, sp, vy = 0, look = 0 }) {
  const rig = createRig({ x, y, z }), s = createSimState(rig, [createHand('left', 3), createHand('right', 3)], [createWeb('left'), createWeb('right')], { grid: GRID[map], groundY: 0 }, cfg);
  s.headLocal.y = cfg.playerEyeHeight; set(s.headFwd, Math.sin(look * R), 0, -Math.cos(look * R)); set(rig.velocity, 0, vy, -sp); rig.grounded = false;
  s.hands.forEach((h, i) => { const q = i ? 0.3 : -0.3; set(h.gripPos, q * Math.cos(look * R) + Math.sin(look * R) * 0.4, cfg.playerEyeHeight - 0.35, q * Math.sin(look * R) - Math.cos(look * R) * 0.4); h.connected = true; });
  runFrame(s, F); return s;
}
export const chestOf = (s) => v3(s.rig.position.x, s.rig.position.y + s.headLocal.y - s.cfg.chestOffset, s.rig.position.z);
export function shootWeb(s, i, yaw, pitch) {
  const c = chestOf(s), A = yaw * R, e = pitch * R;
  const hit = findWebTarget((a, b, d, o) => raycast(s.world.grid, a, b, d, null, o), c, v3(Math.sin(A) * Math.cos(e), Math.sin(e), -Math.cos(A) * Math.cos(e)), s.cfg.webMaxRange, s.cfg.aimAssistAngle, { point: v3(), normal: v3() });
  if (!hit) return null;
  attachWeb(s.webs[i], hit.point, c, s.cfg, 0, s.headLocal.y - s.cfg.chestOffset, hit.normal, s.rig.velocity, s.rig.grounded, s.headFwd, s.world.grid); return hit;
}
/** Hold one web for T s. dead = s the rope was attached but not holding you while you fall; street = did you end on it. */
export function hold(cfg, c, T = 5, log = null) {
  const s = start(cfg, c), hit = shootWeb(s, c.yaw >= 0 ? 1 : 0, c.yaw, c.pitch); if (!hit) return null;
  const w = s.webs[c.yaw >= 0 ? 1 : 0], z0 = s.rig.position.z; let fall = 0, worst = 0, street = 0, far = 0, back = 0, g = 0, pv = { ...s.rig.velocity }, wallK = 99, minY = 1e9, ropeMax = 0, jump = 0;
  for (let t = 0; t < T; t += F) {
    const p = { ...s.rig.position }; runFrame(s, F); const v = s.rig.velocity, q = s.rig.position;
    wallK = s.wallTouch || s.rig.grounded ? 0 : wallK + 1;
    const G = Math.hypot(v.x - pv.x, v.y - pv.y - cfg.gravity * F, v.z - pv.z) / F / 9.8; pv = { ...v }; if (wallK > 4) { g = Math.max(g, G); jump = Math.max(jump, Math.hypot(q.x - p.x - v.x * F, q.y - p.y - v.y * F, q.z - p.z - v.z * F)); }
    fall = !w.taut && v.y < -2 ? fall + F : 0; worst = Math.max(worst, fall); if (q.y < 0.3) street += F; minY = Math.min(minY, q.y);
    far = Math.max(far, z0 - q.z); back = Math.max(back, far - (z0 - q.z)); ropeMax = Math.max(ropeMax, w.length);
    if (log) log.push(`${t.toFixed(2)} p ${q.x.toFixed(1)},${q.y.toFixed(1)},${q.z.toFixed(1)} v ${v.x.toFixed(1)},${v.y.toFixed(1)},${v.z.toFixed(1)} ${w.spent ? 'DEAD' : w.taut ? 'tight' : 'loose'} len ${w.length.toFixed(1)} piv ${w.anchor.x.toFixed(0)},${w.anchor.y.toFixed(0)},${w.anchor.z.toFixed(0)} real ${w.visualAnchor.x.toFixed(0)},${w.visualAnchor.y.toFixed(0)},${w.visualAnchor.z.toFixed(0)} g${G.toFixed(1)}${w.nWraps ? ' wrap' : ''}`);
  }
  return { shot: Math.hypot(hit.point.x - 0, hit.point.y - c.y, hit.point.z - z0), street, worst, far, back, g, minY, ropeMax, jump };
}
export function holdCases() { const out = [];
  for (const [map, z] of [['arena', -20], ['arena', -60], ['city', 18], ['city', 6]]) for (const x of [-3, 3]) for (const yaw of [-75, -40, -20, -8, 8, 20, 40, 75]) for (const pitch of [18, 32, 50]) for (const sp of [6, 12, 18]) for (const vy of [-6, 3]) out.push({ map, x, y: 18, z, yaw, pitch, sp, vy, look: yaw * 0.4 });
  return out; }
export function holdStats(cfg) { const r = holdCases().map((c) => hold(cfg, c)).filter(Boolean), n = r.length, P = (f) => r.filter(f).length;
  return { n, street: P((q) => q.street > 0), fell: P((q) => q.worst > 0.6), back5: P((q) => q.back > 5), back: +med(r.map((q) => q.back)).toFixed(1), far: +med(r.map((q) => q.far)).toFixed(1), g: +med(r.map((q) => q.g)).toFixed(1), g8: P((q) => q.g > 8), jump: P((q) => q.jump > 0.3), rope: +med(r.map((q) => q.ropeMax)).toFixed(1) }; }
/** A pull at a web anywhere round you (lk = how far the head turns to it). err = degrees between where you then fly and the web. */
export function pull(cfg, { yaw, pitch, sp, vy = 0, lk = 0.6, wait = 0.15, loose = false, both = false }, log = null) {
  const s = start(cfg, { map: 'city', x: 0, y: 24, z: 0, sp, vy, look: yaw * lk }), i = yaw >= 0 ? 1 : 0, w = s.webs[i];
  // a web in the open crossing: put the spot 22 m away the way you aim (a wall facing you), so only the pull is measured
  const c0 = chestOf(s), A = yaw * R, e = pitch * R, d = v3(Math.sin(A) * Math.cos(e), Math.sin(e), -Math.cos(A) * Math.cos(e)), spot = v3(c0.x + d.x * 22, c0.y + d.y * 22, c0.z + d.z * 22), back = Math.abs(yaw) < 30 || Math.abs(yaw) > 150, n = back ? v3(0, 0, Math.cos(A)) : v3(-Math.sign(yaw), 0, 0);   // a wall ahead / behind, or a side wall of the street
  s.world = { grid: createGrid([], 8), groundY: -200 };
  for (const k of both ? [0, 1] : [i]) attachWeb(s.webs[k], spot, c0, s.cfg, null, 0.3, n, s.rig.velocity, false, s.headFwd, null);
  if (loose) { for (const k of both ? [0, 1] : [i]) { s.webs[k].spent = true; s.webs[k].taut = false; } }
  for (let t = 0; t < wait; t += F) runFrame(s, F);
  const v0 = { ...s.rig.velocity }; let fired = -1, g = 0, pv = { ...v0 };
  for (let k = 0; k < 40; k++) {
    if (k < 14) for (const q of both ? [0, 1] : [i]) { const h = s.hands[q].gripPos, m = Math.sin(Math.PI * (k + 1) / 15) * 3.2 * F; h.x -= d.x * m; h.y -= d.y * m; h.z -= d.z * m; }
    runFrame(s, F); if (s.zipEvent >= 0) fired = k; const v = s.rig.velocity; g = Math.max(g, Math.hypot(v.x - pv.x, v.y - pv.y - cfg.gravity * F, v.z - pv.z) / F / 9.8); pv = { ...v };
    if (log) log.push(`${k} ${v.x.toFixed(1)},${v.y.toFixed(1)},${v.z.toFixed(1)} ev${s.zipEvent}`);
  }
  const v = s.rig.velocity, c = chestOf(s), tx = spot.x - c0.x, ty = spot.y - c0.y, tz = spot.z - c0.z, q = Math.hypot(v.x, v.y, v.z), L = Math.hypot(tx, ty, tz);
  const gain = ((v.x - v0.x) * tx + (v.y - v0.y) * ty + (v.z - v0.z) * tz) / L;
  return { fired: fired >= 0, err: Math.acos(Math.max(-1, Math.min(1, (v.x * tx + v.y * ty + v.z * tz) / q / L))) / R, level: Math.abs(((Math.atan2(v.x, -v.z) - A) / R + 540) % 360 - 180), closer: L - Math.hypot(spot.x - c.x, spot.y - c.y, spot.z - c.z), sp: q, gain, g };
}
export function pullTable(cfg, o = {}) { const rows = [];
  for (const yaw of [0, 30, 60, 90, 120, 150, 180]) { const r = []; for (const sg of yaw % 180 ? [1, -1] : [1]) for (const pitch of [5, 30, 60]) for (const [sp, vy] of [[0.5, -14], [8, 0], [16, -6], [16, 5], [22, 0]]) r.push(pull(cfg, { yaw: yaw * sg, pitch, sp, vy, ...o }));
    rows.push({ yaw, fired: r.filter((q) => q.fired).length + '/' + r.length, err: Math.round(med(r.map((q) => q.err))), level: Math.round(med(r.map((q) => q.level))), closer: +med(r.map((q) => q.closer)).toFixed(1), gain: +med(r.map((q) => q.gain)).toFixed(1), minGain: +Math.min(...r.map((q) => q.gain)).toFixed(1), speed: +med(r.map((q) => q.sp)).toFixed(1), g: +Math.max(...r.map((q) => q.g)).toFixed(1) }); }
  return rows; }
if (process.argv[1]?.endsWith('v50cases.mjs')) { const { CONFIG } = await import('../src/config.js'); console.log('HOLD', JSON.stringify(holdStats(CONFIG))); console.log('PULL looking 60% at it'); console.table(pullTable(CONFIG)); console.log('PULL looking ahead'); console.table(pullTable(CONFIG, { lk: 0 })); }
