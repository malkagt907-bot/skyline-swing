// Street swing probe (not a test): reproduces playtest situations in the real arena.
// node tests/streetSim.mjs
import { CONFIG } from '../src/config.js';
import { v3, set, len } from '../src/physics/vec.js';
import { createRig, createHand } from '../src/rig.js';
import { createGrid, raycast } from '../src/physics/collision.js';
import { createWeb, attachWeb, releaseWeb, findWebTarget } from '../src/physics/web.js';
import { createSimState, runFrame } from '../src/physics/step.js';
import { arenaBoxes } from '../src/world/arenaLayout.js';
const FRAME = 1 / 72;
export function street(label, { start = [0, 0, 0], vel = [0, 0, 0], aims = [], time = 3, arms = 0, cfg = CONFIG, releaseAt = null, yankAt = null } = {}) {
  const rig = createRig({ x: start[0], y: start[1], z: start[2] });
  set(rig.velocity, ...vel);
  const hands = [createHand('left', 3), createHand('right', 3)];
  const world = { grid: createGrid(arenaBoxes(), 8), groundY: 0 };
  const s = createSimState(rig, hands, [createWeb('left'), createWeb('right')], world, cfg);
  s.headLocal.y = cfg.playerEyeHeight;
  hands.forEach((h, i) => { set(h.gripPos, i ? 0.25 : -0.25, 0.35, -0.35); h.connected = true; });
  for (let k = 0; k < 3; k++) runFrame(s, FRAME);
  const rc = (o, d, m, out) => raycast(world.grid, o, d, m, null, out);
  for (const [i, dir] of aims) {
    const o = v3(rig.position.x, rig.position.y + s.headLocal.y, rig.position.z);
    const l = Math.hypot(...dir); const d = v3(dir[0] / l, dir[1] / l, dir[2] / l);
    const hit = findWebTarget(rc, o, d, cfg.webMaxRange, cfg.aimAssistAngle, { point: v3(), normal: v3() });
    if (!hit) { console.log('  miss', dir); continue; }
    const chest = v3(rig.position.x, rig.position.y + s.headLocal.y - cfg.chestOffset, rig.position.z);
    attachWeb(s.webs[i], hit.point, chest, cfg, 0, s.headLocal.y - cfg.chestOffset, hit.normal);
    console.log(`  web ${i} hit (${hit.point.x.toFixed(1)},${hit.point.y.toFixed(1)},${hit.point.z.toFixed(1)}) pivot (${s.webs[i].anchor.x.toFixed(1)},${s.webs[i].anchor.y.toFixed(1)},${s.webs[i].anchor.z.toFixed(1)}) len ${s.webs[i].length.toFixed(1)} → ${s.webs[i].targetLength.toFixed(1)}`);
  }
  let t = 0, maxSp = 0, wallHits = 0, maxY = 0, lastWall = false, pulls = 0, firstSp = [];
  while (t < time) {
    if (arms) hands.forEach((h, i) => { h.gripPos.z = -0.35 + 0.3 * Math.sin(2 * Math.PI * arms * t + i); h.gripPos.y = 0.35 + 0.15 * Math.cos(2 * Math.PI * arms * t); });
    if (yankAt !== null && t >= yankAt && t < yankAt + 0.25) hands.forEach((h) => { h.gripPos.y -= 3.5 * FRAME; h.gripPos.z += 1 * FRAME; });
    if (releaseAt !== null && Math.abs(t - releaseAt) < FRAME / 2) s.webs.forEach((w) => releaseWeb(w, rig, cfg));
    runFrame(s, FRAME); t += FRAME;
    const sp = len(rig.velocity); maxSp = Math.max(maxSp, sp); maxY = Math.max(maxY, rig.position.y);
    if (s.pulls[0] || s.pulls[1]) pulls++;
    const nearWall = Math.abs(rig.position.x) > 11 - 0.5;
    if (nearWall && !lastWall) wallHits++; lastWall = nearWall;
    if (Math.abs(t - 0.5) < FRAME / 2 || Math.abs(t - 1) < FRAME / 2) firstSp.push(sp.toFixed(1));
  }
  console.log(`${label.padEnd(36)} speed@0.5s/1s ${firstSp.join('/')} · max ${maxSp.toFixed(1)} m/s · max y ${maxY.toFixed(1)} · wall hits ${wallHits} · pull frames ${pulls} · end x ${rig.position.x.toFixed(1)} z ${rig.position.z.toFixed(1)}`);
}
if (process.argv[1]?.endsWith('streetSim.mjs')) {
  street('A floor, web low on wall ahead-right', { aims: [[1, [0.6, 0.3, -1]]] });
  street('B floor, both webs low on walls', { aims: [[0, [-0.6, 0.3, -1]], [1, [0.6, 0.3, -1]]] });
  street('C floor, web high ahead-right', { aims: [[1, [0.5, 1.2, -1]]] });
  street('D roof-height run, web high right', { start: [0, 25, 0], vel: [0, 0, -8], aims: [[1, [0.5, 1, -1]]] });
  street('E same + relaxed arm swinging', { start: [0, 25, 0], vel: [0, 0, -8], aims: [[1, [0.5, 1, -1]]], arms: 1 });
  street('F floor high web + arm swinging', { aims: [[1, [0.5, 1.2, -1]]], arms: 1 });
}
if (process.argv[1]?.endsWith('streetSim.mjs')) {
  // BattleGlide opener: two webs high up the building, both hands yanked down → zip up
  street("G floor, 2 high webs + double yank", { aims: [[0, [0.45, 1.6, -1]], [1, [0.55, 1.6, -1]]], time: 2.5, yankAt: 0.2 });
}
