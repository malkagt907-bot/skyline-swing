// v41 probe (tests/v41.test.js): hold a web 4 s from many starts; did the rope pull you backward / yank you down?
// Loose rope that tightens again: count back yanks / down yanks / street drags while HOLDING the web 4 s.
const { v3, set } = await import('../src/physics/vec.js');
const { createRig, createHand } = await import('../src/rig.js');
const { createGrid, raycast } = await import('../src/physics/collision.js');
const { createWeb, attachWeb, findWebTarget } = await import('../src/physics/web.js');
const { createSimState, runFrame } = await import('../src/physics/step.js');
const { arenaBoxes } = await import('../src/world/arenaLayout.js');
const F = 1 / 72, grid = createGrid(arenaBoxes(), 8);
export function run(cfg, { x0, y0, sp, vy, aim }) {
  const rig = createRig({ x: x0, y: y0, z: -20 }), world = { grid, groundY: 0 };
  const s = createSimState(rig, [createHand('left', 3), createHand('right', 3)], [createWeb('left'), createWeb('right')], world, cfg);
  s.headLocal.y = cfg.playerEyeHeight; set(s.headFwd, 0, 0, -1);
  s.hands.forEach((h, i) => { set(h.gripPos, i ? 0.25 : -0.25, 0.9, -0.4); h.connected = true; });
  set(rig.velocity, 0, vy, -sp); rig.grounded = false; runFrame(s, F);
  const o = v3(rig.position.x, rig.position.y + s.headLocal.y, rig.position.z), l = Math.hypot(...aim);
  const hit = findWebTarget((a, b, c, e) => raycast(grid, a, b, c, null, e), o, v3(aim[0] / l, aim[1] / l, aim[2] / l), s.cfg.webMaxRange, s.cfg.aimAssistAngle, { point: v3(), normal: v3() });
  if (!hit) return null;
  const ch = v3(rig.position.x, rig.position.y + s.headLocal.y - s.cfg.chestOffset, rig.position.z);
  attachWeb(s.webs[1], hit.point, ch, s.cfg, 0, s.headLocal.y - s.cfg.chestOffset, hit.normal, rig.velocity, false, s.headFwd, grid);
  const hist = []; let maxF = -1e9, yankBack = 0, yankDown = 0, street = false, slackT = 0, maxSlack = 0;
  for (let k = 0; k < 4 * 72; k++) {
    const v0 = { ...rig.velocity }; runFrame(s, F); const v = rig.velocity, w = s.webs[1];
    if (w.active && !w.taut && !w.spent) slackT += F; else { maxSlack = Math.max(maxSlack, slackT); slackT = 0; }
    hist.push({ f: -v.z, y: v.y, t: w.active && w.taut && !w.spent , wall: !!s.wallTouch });
    if (hist.length > 22) { const a = hist[hist.length - 22], b = hist[hist.length - 1];
       if (b.t && (a.y - b.y) - 22 * F * 13.5 > 4 && !hist.slice(-22).some(q=>q.wall)) yankDown++; }
    const hz = -rig.position.z; if (hz > maxF) maxF = hz; if (maxF - hz > 2 && !s.wallTouch) yankBack++;
    if (rig.position.y < 0.5 && w.active && !w.spent) street = true;
  }
  return { yankBack: yankBack > 0, yankDown: yankDown > 0, street, maxSlack };
}
export function cases() { const out = []; for (const sp of [6, 10, 15, 20]) for (const vy of [-4, 0, 5, 10]) for (const y0 of [6, 14, 24]) for (const x0 of [-7, 0, 7]) for (const aim of [[0.6, 0.9, -1], [-0.6, 0.9, -1], [0.8, 1.6, -0.6], [0.4, 0.5, -1], [0, 1, -0.3], [1, 0.4, 0.2]]) out.push({ sp, vy, y0, x0, aim }); return out; }
