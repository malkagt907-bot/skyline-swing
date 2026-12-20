// v43 probes (tests/v43.test.js): swing jump (A/X) vs a plain let-go, and Grip reel on a web hand.
const { v3, set } = await import('../src/physics/vec.js');
const { createRig, createHand } = await import('../src/rig.js');
const { createGrid, raycast } = await import('../src/physics/collision.js');
const { createWeb, attachWeb, releaseWeb, findWebTarget } = await import('../src/physics/web.js');
const { createSimState, runFrame } = await import('../src/physics/step.js');
const { arenaBoxes } = await import('../src/world/arenaLayout.js');
const F = 1 / 72, grid = createGrid(arenaBoxes(), 8);
function setup(cfg, pos, vel, grounded = false) {
  const rig = createRig(pos), s = createSimState(rig, [createHand('left', 3), createHand('right', 3)], [createWeb('left'), createWeb('right')], { grid, groundY: 0 }, cfg);
  s.headLocal.y = cfg.playerEyeHeight; set(s.headFwd, 0, 0, -1);
  s.hands.forEach((h, i) => { set(h.gripPos, i ? 0.25 : -0.25, 0.9, -0.4); h.connected = true; });
  set(rig.velocity, vel.x, vel.y, vel.z); rig.grounded = grounded; runFrame(s, F);
  return s;
}
function shoot(s, k, aim) {
  const r = s.rig, o = v3(r.position.x, r.position.y + s.headLocal.y, r.position.z), l = Math.hypot(...aim);
  const hit = findWebTarget((p, d, m, e) => raycast(grid, p, d, m, null, e), o, v3(aim[0] / l, aim[1] / l, aim[2] / l), s.cfg.webMaxRange, s.cfg.aimAssistAngle, { point: v3(), normal: v3() });
  if (!hit) return null;
  const ch = v3(r.position.x, r.position.y + s.headLocal.y - s.cfg.chestOffset, r.position.z);
  attachWeb(s.webs[k], hit.point, ch, s.cfg, 0, s.headLocal.y - s.cfg.chestOffset, hit.normal, r.velocity, r.grounded, s.headFwd, grid);
  return hit;
}
/** Swing down the street; at tLet s let go — by A (jump) or by the trigger. Then 1.2 s of flight. */
export function jump(cfg, { sp = 14, y0 = 14, x0 = 0, tLet = 0.9, useA = true, look = [0, 0, -1] } = {}) {
  const s = setup(cfg, { x: x0, y: y0, z: -130 }, { x: 0, y: 0, z: -sp });
  if (!shoot(s, 1, [0.6, 0.9, -1])) return null;
  for (let i = 0; i < tLet * 72; i++) runFrame(s, F);
  set(s.headFwd, ...look);
  const v0 = { ...s.rig.velocity }, y = s.rig.position.y;
  if (useA) { s.hands[1].primaryPressed = true; runFrame(s, F); s.hands[1].primaryPressed = false; }
  else { releaseWeb(s.webs[1], s.rig.velocity, s.cfg, s.rig); runFrame(s, F); }
  let maxY = -1e9, minY = 1e9;
  for (let i = 0; i < 1.2 * 72; i++) { runFrame(s, F); maxY = Math.max(maxY, s.rig.position.y); minY = Math.min(minY, s.rig.position.y); }
  const v = s.rig.velocity;
  return { webs: s.webs[0].active || s.webs[1].active, v0: Math.hypot(v0.x, v0.y, v0.z), rise: maxY - y, side: s.rig.position.x - x0, fwd: -s.rig.position.z, endSp: Math.hypot(v.x, v.y, v.z), minY };
}
/** Grip reel: hold Grip (grip = g) on the web hand for T s. Returns the distance to the web spot before / after. */
export function reel(cfg, { ground = true, g = 1, T = 2.5 } = {}) {
  const s = ground ? setup(cfg, { x: 0, y: 0, z: -20 }, { x: 0, y: 0, z: 0 }, true) : setup(cfg, { x: 0, y: 14, z: -130 }, { x: 0, y: 0, z: -12 });
  const hit = shoot(s, 1, ground ? [0.7, 1.2, -1] : [0.6, 0.9, -1]);
  if (!hit) return null;
  const p = { ...hit.point }, d = () => { const r = s.rig.position; return Math.hypot(p.x - r.x, p.y - (r.y + s.headLocal.y - s.cfg.chestOffset), p.z - r.z); };
  for (let i = 0; i < 18; i++) runFrame(s, F);
  const d0 = d(); let dMin = d0, maxG = 0, prev = { ...s.rig.velocity };
  for (let i = 0; i < T * 72; i++) {
    s.hands[1].grip = g; s.hands[1].gripDown = g > 0.5; runFrame(s, F);
    const v = s.rig.velocity, a = Math.hypot(v.x - prev.x, v.y - prev.y + s.cfg.gravity * F, v.z - prev.z) / F / 9.8; prev = { ...v };
    if (i > 2 && a > maxG) { maxG = a; s.maxAt = [i, s.rig.grounded, +s.rig.position.y.toFixed(2), JSON.stringify(s.rig.velocity)]; } dMin = Math.min(dMin, d());
  }
  return { d0, dMin, dEnd: d(), on: s.webs[1].active, maxG, at: s.maxAt };
}
