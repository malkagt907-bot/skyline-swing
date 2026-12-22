// v48 probe (Quest 2026-12-20: "when I go 360, left, right, the rope was there but did not work, it just pulled me
// down"; "the rope is too long for a cut / drift, it gets me down"). City grid of v48cases. You fly along a street
// (level, falling, rising) and shoot a web anywhere round you (yaw −150…150° off your travel), looking at it, half
// way, or ahead, and hold it 1.6 s. Measured: is the rope DEAD (attached but loose for good: spent) while you hold
// it and why, how long it really held you, how far you dropped, and did you end up going the way you looked.
const { v3, set } = await import('../src/physics/vec.js');
const { createRig, createHand } = await import('../src/rig.js');
const { createGrid, raycast } = await import('../src/physics/collision.js');
const { createWeb, attachWeb, findWebTarget } = await import('../src/physics/web.js');
const { releaseWeb } = await import('../src/physics/web.js');
const { createSimState, runFrame } = await import('../src/physics/step.js');
const { boxes } = await import('./v48cases.mjs');
const F = 1 / 60, grid = createGrid(boxes, 8), R = Math.PI / 180;
const wrap = (a) => ((a + 540) % 360) - 180, deg = (x, z) => Math.atan2(x, -z) / R;
export const YAWS = [-150, -120, -90, -60, -30, 0, 30, 60, 90, 120, 150];
export function cases() { const out = [];
  for (const yaw of YAWS) for (const lk of [0, 0.5, 1]) for (const pitch of [30, 50]) for (const sp of [10, 16]) for (const vy of [-6, 0, 5]) for (const before of [2, 10, 18]) for (const offX of [-3, 3]) out.push({ yaw, lk, pitch, sp, vy, before, offX });
  return out; }
// letGo = degrees turned at which the player lets go (a cut), null = hold all the way
export function shoot(cfg, c, trace = null, letGo = null, T = 1.6) {
  const rig = createRig({ x: c.offX, y: 22, z: 7 + c.before }), world = { grid, groundY: 0 };
  const s = createSimState(rig, [createHand('left', 3), createHand('right', 3)], [createWeb('left'), createWeb('right')], world, cfg);
  s.headLocal.y = cfg.playerEyeHeight;
  set(rig.velocity, 0, c.vy, -c.sp); rig.grounded = false;
  const L = c.yaw * c.lk * R, A = c.yaw * R, side = c.yaw >= 0 ? 1 : 0;
  set(s.headFwd, Math.sin(L), 0, -Math.cos(L));
  s.hands.forEach((h, i) => { const sx = i ? 0.3 : -0.3; set(h.gripPos, sx * Math.cos(L) + Math.sin(L) * 0.4, cfg.playerEyeHeight - 0.4, sx * Math.sin(L) - Math.cos(L) * 0.4); h.connected = true; });
  runFrame(s, F);
  const e = c.pitch * R, dir = v3(Math.sin(A) * Math.cos(e), Math.sin(e), -Math.cos(A) * Math.cos(e));
  const ch = v3(rig.position.x, rig.position.y + s.headLocal.y - cfg.chestOffset, rig.position.z);
  const hit = findWebTarget((a, b, d, o) => raycast(grid, a, b, d, null, o), ch, dir, cfg.webMaxRange, cfg.aimAssistAngle, { point: v3(), normal: v3() });
  if (!hit) return null;
  const w = s.webs[side];
  attachWeb(w, hit.point, ch, s.cfg, 0, s.headLocal.y - cfg.chestOffset, hit.normal, rig.velocity, false, s.headFwd, grid, s);
  const shot = Math.hypot(hit.point.x - ch.x, hit.point.y - ch.y, hit.point.z - ch.z), rope = w.length;
  let t = 0, rel = 0, lag = 0, held = 0, dead = null, walls = 0, peakG = 0, minY = 1e9, prev = { ...rig.velocity }, wk = -99, k = 0, maxTurn = 0, street = 0;
  const y0 = rig.position.y;
  while (t < T && !(rel > 0 && t > rel + 0.6)) {
    const through = w.loaded; runFrame(s, F); t += F; k++;
    const v = rig.velocity;
    if (!lag && Math.abs(wrap(deg(v.x, v.z))) >= 15) lag = t;
    if (letGo && w.active && Math.abs(wrap(deg(v.x, v.z))) >= letGo) { releaseWeb(w, v, s.cfg, rig); if (T !== 1.6) rel = t; }
    if (w.taut) held += F;
    if (w.spent && dead === null) dead = { t: +t.toFixed(2), why: w.shotBehind && !through ? 'behind' : w.slackT ? 'below' : 'through', turned: Math.round(wrap(deg(v.x, v.z))) };
    if (s.wallTouch || rig.grounded) wk = k; if (s.wallTouch) walls++;
    const g = Math.hypot(v.x - prev.x, v.y - prev.y - cfg.gravity * F, v.z - prev.z) / F / 9.8; prev = { ...v };
    if (k - wk > 6) peakG = Math.max(peakG, g);
    minY = Math.min(minY, rig.position.y); if (rig.position.y < 1) street += F;
    if (trace) trace.push([+t.toFixed(2), +rig.position.x.toFixed(1), +rig.position.y.toFixed(1), +rig.position.z.toFixed(1), +v.x.toFixed(1), +v.y.toFixed(1), +v.z.toFixed(1), w.spent ? 'DEAD' : w.taut ? 'tight' : 'loose', +w.length.toFixed(1)]);
  }
  const v = rig.velocity, hs = Math.hypot(v.x, v.z);
  return { lag, shot, rope, held: held / T, dead, walls, street, peakG, drop: y0 - rig.position.y, vy: v.y, sp: Math.hypot(hs, v.y), turned: wrap(deg(v.x, v.z)) };
}
/** Cuts: web to the side (60° / 90°) near a corner, let go once turned 70°. ok = going 55–125° to that side, no wall, not dropped. */
export function cuts(cfg) {
  const o = { n: 0, ok: 0, left: 0, right: 0, wall: 0, dead: 0, drops: [], sp: [] };
  for (const c of cases()) { if (![60, 90].includes(Math.abs(c.yaw)) || c.lk === 0 || c.before === 18) continue;
    if (c.before === 10 && Math.abs(c.yaw) === 90) continue;          // mid block: no corner to cut round
    const r = shoot(cfg, c, null, 70); if (!r) continue; o.n++;
    const t = r.turned * Math.sign(c.yaw), ok = t >= 55 && t <= 125 && r.walls <= 2 && r.drop < 8;
    if (ok) { o.ok++; o[c.yaw < 0 ? 'left' : 'right']++; } if (r.walls > 2) o.wall++; if (r.dead) o.dead++; o.drops.push(r.drop); o.sp.push(r.sp); }
  o.drop = +med(o.drops).toFixed(1); o.speed = +med(o.sp).toFixed(1); delete o.drops; delete o.sp; return o;
}
const med = (a) => a.sort((x, y) => x - y)[a.length >> 1];
export function table(cfg, filter = () => true) {
  const rows = [];
  for (const yaw of YAWS) for (const lk of [0, 0.5, 1]) {
    const rs = cases().filter((c) => c.yaw === yaw && c.lk === lk && filter(c)).map((c) => shoot(cfg, c)).filter(Boolean); if (!rs.length) continue;
    const why = {}; for (const r of rs) if (r.dead) why[r.dead.why] = (why[r.dead.why] || 0) + 1;
    rows.push({ yaw, lookAt: yaw * lk, n: rs.length, dead: rs.filter((r) => r.dead).length, ...why, tight: Math.round(100 * rs.reduce((a, r) => a + r.held, 0) / rs.length) + '%', drop: +med(rs.map((r) => r.drop)).toFixed(1), turned: Math.round(med(rs.map((r) => r.turned))), rope: +med(rs.map((r) => r.rope)).toFixed(1), shot: +med(rs.map((r) => r.shot)).toFixed(1), wall: rs.filter((r) => r.walls > 3).length, g6: rs.filter((r) => r.peakG > 6).length });
  }
  return rows;
}
if (process.argv[1]?.endsWith('v48ropes.mjs')) { const { CONFIG } = await import('../src/config.js'); console.table(table(CONFIG)); }
