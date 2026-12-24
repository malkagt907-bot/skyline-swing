// v39 probe (tests/v39.test.js) — "Swing doesn't go through, pulls you back": swing down the street, HOLD the web 5 s, never let go.
// Count cases where the web drags you back the way you came (forward speed reverses).
const { v3, set, len } = await import('../src/physics/vec.js');
const { createRig, createHand } = await import('../src/rig.js');
const { createGrid, raycast } = await import('../src/physics/collision.js');
const { createWeb, attachWeb, findWebTarget } = await import('../src/physics/web.js');
const { createSimState, runFrame } = await import('../src/physics/step.js');
const { arenaBoxes } = await import('../src/world/arenaLayout.js');
const FRAME = 1 / 72;
export function hold(cfg, { x0 = 0, y0 = 15, z0 = -20, sp = 10, vy = 0, aim = [0.6, 0.9, -1], t = 5 } = {}) {
  const rig = createRig({ x: x0, y: y0, z: z0 });
  const world = { grid: createGrid(arenaBoxes(), 8), groundY: 0 };
  const s = createSimState(rig, [createHand('left', 3), createHand('right', 3)], [createWeb('left'), createWeb('right')], world, cfg);
  s.headLocal.y = cfg.playerEyeHeight; set(s.headFwd, 0, 0, -1);
  s.hands.forEach((h, i) => { set(h.gripPos, i ? 0.25 : -0.25, 0.9, -0.4); h.connected = true; });
  set(rig.velocity, 0, vy, -sp); rig.grounded = y0 < 0.01;
  runFrame(s, FRAME);
  const o = v3(rig.position.x, rig.position.y + s.headLocal.y, rig.position.z);
  const l = Math.hypot(...aim), d = v3(aim[0] / l, aim[1] / l, aim[2] / l);
  const hit = findWebTarget((a, b, c, e) => raycast(world.grid, a, b, c, null, e), o, d, s.cfg.webMaxRange, s.cfg.aimAssistAngle, { point: v3(), normal: v3() });
  if (!hit) return null;
  const ch = v3(rig.position.x, rig.position.y + s.headLocal.y - s.cfg.chestOffset, rig.position.z);
  attachWeb(s.webs[1], hit.point, ch, s.cfg, 0, s.headLocal.y - s.cfg.chestOffset, hit.normal, rig.velocity, rig.grounded, s.headFwd, world.grid);
  let back = 0, maxBack = 0, minZ = 1e9, minY = 1e9, wall = 0;
  for (let k = 0; k < t * 72; k++) {
    runFrame(s, FRAME);
    const z = rig.position.z; if (z < minZ) minZ = z; maxBack = Math.max(maxBack, z - minZ);
    if (rig.velocity.z > 1) back++;
    minY = Math.min(minY, rig.position.y); if (s.wallTouch) wall++;
  }
  return { hitZ: +hit.point.z.toFixed(0), fwd: +(z0 - minZ).toFixed(0), backM: +maxBack.toFixed(1), backS: +(back / 72).toFixed(2), on: s.webs[1].active, minY: +minY.toFixed(1), endY: +rig.position.y.toFixed(1), wall };
}
export function cases() { const out = [];
  for (const sp of [4, 8, 12, 18]) for (const y0 of [3, 12, 25]) for (const x0 of [-7, 0, 7]) for (const aim of [[0.6, 0.9, -1], [-0.6, 0.9, -1], [0.8, 1.6, -0.6], [0.4, 0.5, -1]]) out.push({ sp, y0, x0, aim });
  return out; }

// v39 pull probe (side wall) and swing smoothness probe
// v39 pull probe: swinging down the arena street on the RIGHT side (x0 > 0) moving -z, web on the right (east)
// wall, pull back the right hand. Where does the push send you? x after 0.8 s (0 = street middle, 11 = east wall).
export function sidePull(cfg, { x0 = 6, sp = 14, side = 1, armSp = 3, dist = 0.5 } = {}) {
  const rig = createRig({ x: x0 * side, y: 14, z: -20 });
  const world = { grid: createGrid(arenaBoxes(), 8), groundY: 0 };
  const s = createSimState(rig, [createHand('left', 3), createHand('right', 3)], [createWeb('left'), createWeb('right')], world, cfg);
  s.headLocal.y = cfg.playerEyeHeight; set(s.headFwd, 0, 0, -1);
  s.hands.forEach((h, i) => { set(h.gripPos, i ? 0.25 : -0.25, 0.9, -0.5); h.connected = true; });
  set(rig.velocity, 0, 0, -sp); rig.grounded = false;
  runFrame(s, FRAME);
  const hi = side > 0 ? 1 : 0;
  const ch = v3(rig.position.x, rig.position.y + s.headLocal.y - s.cfg.chestOffset, rig.position.z);
  attachWeb(s.webs[hi], v3(11 * side, 30, -42), ch, s.cfg, 0, s.headLocal.y - s.cfg.chestOffset, v3(-side, 0, 0), rig.velocity, false, s.headFwd, world.grid);
  for (let k = 0; k < 18; k++) runFrame(s, FRAME);
  const x1 = rig.position.x, z1 = rig.position.z, v1 = { ...rig.velocity };
  const n = Math.round(dist / armSp / FRAME); let pulled = false, peak = 0, prev = { ...rig.velocity };
  for (let k = 0; k < 58; k++) {
    if (k < n) s.hands[hi].gripPos.z += armSp * FRAME;
    runFrame(s, FRAME); if (s.handPull) pulled = true;
    const v = rig.velocity; peak = Math.max(peak, Math.hypot(v.x - prev.x, v.y - prev.y + 13.5 * FRAME, v.z - prev.z) / FRAME / 9.81); prev = { ...v };
  }
  const v = rig.velocity;
  return { pulled, xStart: +(x1 * side).toFixed(1), xEnd: +(rig.position.x * side).toFixed(1), fwd: +(z1 - rig.position.z).toFixed(1), dvFwd: +(-(v.z - v1.z)).toFixed(1), vOut: +(-v.x * side).toFixed(1), vUp: +v.y.toFixed(1), peakG: +peak.toFixed(1), wall: s.wallTouch };
}

export function swingJolt(cfg, { x0, y0, sp, aim }) {
  const rig = createRig({ x: x0, y: y0, z: -20 });
  const world = { grid: createGrid(arenaBoxes(), 8), groundY: 0 };
  const s = createSimState(rig, [createHand('left', 3), createHand('right', 3)], [createWeb('left'), createWeb('right')], world, cfg);
  s.headLocal.y = cfg.playerEyeHeight; set(s.headFwd, 0, 0, -1);
  s.hands.forEach((h, i) => { set(h.gripPos, i ? 0.25 : -0.25, 0.9, -0.4); h.connected = true; });
  set(rig.velocity, 0, 0, -sp); rig.grounded = false; runFrame(s, FRAME);
  const o = v3(rig.position.x, rig.position.y + s.headLocal.y, rig.position.z);
  const l = Math.hypot(...aim), d = v3(aim[0] / l, aim[1] / l, aim[2] / l);
  const hit = findWebTarget((a, b, c, e) => raycast(world.grid, a, b, c, null, e), o, d, s.cfg.webMaxRange, s.cfg.aimAssistAngle, { point: v3(), normal: v3() });
  if (!hit) return null;
  const ch = v3(rig.position.x, rig.position.y + s.headLocal.y - s.cfg.chestOffset, rig.position.z);
  attachWeb(s.webs[1], hit.point, ch, s.cfg, 0, s.headLocal.y - s.cfg.chestOffset, hit.normal, rig.velocity, false, s.headFwd, world.grid);
  let prev = { ...rig.velocity }, pa = null, peakA = 0, peakJ = 0, at = '', sumJ = 0, n = 0;
  for (let k = 0; k < 2.5 * 72; k++) {
    runFrame(s, FRAME);
    if (!s.webs[1].active) break;
    const v = rig.velocity, a = { x: (v.x - prev.x) / FRAME, y: (v.y - prev.y) / FRAME - cfg.gravity, z: (v.z - prev.z) / FRAME }; prev = { ...v };
    const A = Math.hypot(a.x, a.y, a.z) / 9.81; if (A > peakA) peakA = A;
    if (pa) { const J = Math.hypot(a.x - pa.x, a.y - pa.y, a.z - pa.z) / 9.81; sumJ += J; n++; if (J > peakJ) { peakJ = J; at = `t${(k / 72).toFixed(2)} taut ${s.webs[1].taut} lift ${s.webs[1].liftFloor != null} L ${s.webs[1].length.toFixed(1)}`; } }
    pa = a;
  }
  return { peakA, peakJ, avgJ: sumJ / Math.max(1, n), at };
}
