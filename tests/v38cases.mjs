// v38 probes as test helpers: street start (bug video 2026-12-14) and sharp turns at a crossing.
import { CONFIG } from '../src/config.js';
import { v3, set, len } from '../src/physics/vec.js';
import { createRig, createHand } from '../src/rig.js';
import { createGrid, makeBox, raycast } from '../src/physics/collision.js';
import { createWeb, attachWeb, releaseWeb, findWebTarget } from '../src/physics/web.js';
import { createSimState, runFrame } from '../src/physics/step.js';
import { arenaBoxes } from '../src/world/arenaLayout.js';
const FRAME = 1 / 72;
export function low(cfg, { v0 = 3, hop = 0, aim = [0.5, 1.2, -1], t = 4 } = {}) {
  const rig = createRig({ x: 0, y: 0, z: 0 });
  const world = { grid: createGrid(arenaBoxes(), 8), groundY: 0 };
  const s = createSimState(rig, [createHand('left', 3), createHand('right', 3)], [createWeb('left'), createWeb('right')], world, cfg);
  s.headLocal.y = cfg.playerEyeHeight; set(s.headFwd, 0, 0, -1);
  s.hands.forEach((h, i) => { set(h.gripPos, i ? 0.25 : -0.25, 0.35, -0.35); h.connected = true; });
  for (let k = 0; k < 4; k++) runFrame(s, FRAME);
  set(rig.velocity, 0, hop, -v0); if (hop) rig.grounded = false;
  if (hop) for (let k = 0; k < 6; k++) runFrame(s, FRAME);
  const o = v3(rig.position.x, rig.position.y + s.headLocal.y, rig.position.z);
  const l = Math.hypot(...aim), d = v3(aim[0] / l, aim[1] / l, aim[2] / l);
  const hit = findWebTarget((a, b, c, e) => raycast(world.grid, a, b, c, null, e), o, d, s.cfg.webMaxRange, s.cfg.aimAssistAngle, { point: v3(), normal: v3() });
  if (!hit) return 'miss';
  const ch = v3(rig.position.x, rig.position.y + s.headLocal.y - s.cfg.chestOffset, rig.position.z);
  attachWeb(s.webs[1], hit.point, ch, s.cfg, 0, s.headLocal.y - s.cfg.chestOffset, hit.normal, rig.velocity, rig.grounded, s.headFwd);
  let maxY = 0, maxSp = 0, ground = 0, path = [];
  for (let k = 0; k < t * 72; k++) {
    runFrame(s, FRAME);
    maxY = Math.max(maxY, rig.position.y); maxSp = Math.max(maxSp, len(rig.velocity));
    if (rig.position.y < 0.3) ground++;
    if (k % 36 === 35) path.push(`${rig.position.y.toFixed(1)}@${len(rig.velocity).toFixed(0)}`);
  }
  return { hitY: +hit.point.y.toFixed(1), maxY: +maxY.toFixed(1), maxSp: +maxSp.toFixed(1), lowShare: +(ground / (t * 72)).toFixed(2), path: path.join(' ') };
}

export function turn(cfg, { y0 = 18, z0 = -42, sp = 14, look = 70, web = [11, 34, -80], nrm = [-1, 0, 0], x0 = 0 } = {}) {
  const rig = createRig({ x: x0, y: y0, z: z0 });
  const world = { grid: createGrid(arenaBoxes(), 8), groundY: 0 };
  const s = createSimState(rig, [createHand('left', 3), createHand('right', 3)], [createWeb('left'), createWeb('right')], world, cfg);
  s.headLocal.y = cfg.playerEyeHeight;
  const a = look * Math.PI / 180; set(s.headFwd, Math.sin(a), 0, -Math.cos(a));
  s.hands.forEach((h, i) => { set(h.gripPos, i ? 0.25 : -0.25, 0.9, -0.4); h.connected = true; });
  set(rig.velocity, 0, 0, -sp); rig.grounded = false;
  runFrame(s, FRAME);
  const ch = v3(rig.position.x, rig.position.y + s.headLocal.y - s.cfg.chestOffset, rig.position.z);
  attachWeb(s.webs[1], v3(...web), ch, s.cfg, 0, s.headLocal.y - s.cfg.chestOffset, v3(...nrm), rig.velocity, false, s.headFwd, world.grid);
  let t = 0, held = true, minY = 1e9, hits = 0, maxG = 0, prev = v3(0, 0, -sp), relT = null;
  while (t < 4) {
    runFrame(s, FRAME); t += FRAME;
    const v = rig.velocity;
    if (held && (Math.atan2(v.x, -v.z) * 180 / Math.PI > 75 || t > 2.5)) { releaseWeb(s.webs[1], v, s.cfg, rig); held = false; relT = t; }
    minY = Math.min(minY, rig.position.y); if (s.wallTouch) { hits++; }
    const g = Math.hypot(v.x - prev.x, v.y - prev.y + 9.81 * FRAME, v.z - prev.z) / FRAME / 9.81; maxG = Math.max(maxG, g); copy3(prev, v);
  }
  const v = rig.velocity, p = rig.position;
  const inCross = p.x > 12 && p.z < -63 && p.z > -79;
  return { heading: Math.round(Math.atan2(v.x, -v.z) * 180 / Math.PI), relT: relT && +relT.toFixed(2), inCross, end: `x ${p.x.toFixed(0)} y ${p.y.toFixed(0)} z ${p.z.toFixed(0)}`, sp: +len(v).toFixed(1), minY: +minY.toFixed(1), wallFrames: hits, maxG: +maxG.toFixed(1) };
}
function copy3(a, b) { a.x = b.x; a.y = b.y; a.z = b.z; }

/** Pull feel: hanging, web 25 m ahead-up (outside the climb reach), the web hand pulled back dist m at sp m/s.
 *  Returns { total (m/s the pull gave), endMs (when it finished), peakG }. */
export function pullFeel(cfg, dist, sp) {
  const rig = createRig({ x: 0, y: 20, z: 0 });
  const s = createSimState(rig, [createHand('left', 3), createHand('right', 3)], [createWeb('left'), createWeb('right')], { grid: createGrid([makeBox(-20, 0, -60, 20, 60, -25)], 8), groundY: 0 }, cfg);
  s.headLocal.y = cfg.playerEyeHeight; set(s.headFwd, 0, 0, -1);
  s.hands.forEach((h, i) => { set(h.gripPos, i ? 0.25 : -0.25, 0.9, -0.5); h.connected = true; });
  const ch = () => ({ x: rig.position.x, y: rig.position.y + s.headLocal.y - s.cfg.chestOffset, z: rig.position.z });
  attachWeb(s.webs[1], { x: 1, y: 35, z: -25 }, ch(), s.cfg, 0, s.headLocal.y - s.cfg.chestOffset, { x: 0, y: 0, z: 1 }, rig.velocity, false, s.headFwd);
  for (let k = 0; k < 20; k++) runFrame(s, FRAME);
  const n = Math.round(dist / sp / FRAME);
  let last = 0, endMs = -1, peak = 0, started = false;
  for (let k = 0; k < 60; k++) {
    if (k < n) s.hands[1].gripPos.z += sp * FRAME;
    runFrame(s, FRAME);
    const p = s.handPull;
    if (p) { started = true; const g = p.follow ? p.given : p.dv * (p.front ? 1 - (1 - p.t / p.T) ** 2 : (1 - Math.cos(Math.PI * p.t / p.T)) / 2); peak = Math.max(peak, g - last); last = g; }
    else if (started && endMs < 0) endMs = Math.round((k + 1) * FRAME * 1000);
  }
  return { total: +last.toFixed(1), endMs, peakG: +(peak / FRAME / 9.81).toFixed(1) };
}
