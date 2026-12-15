// v40 probes (tests/v40.test.js): the Quest-video wall swing (hug) and the arm-steered pull (steer)
const { v3, set, len } = await import('../src/physics/vec.js');
const { createRig, createHand } = await import('../src/rig.js');
const { createGrid } = await import('../src/physics/collision.js');
const { createWeb, attachWeb } = await import('../src/physics/web.js');
const { createSimState, runFrame } = await import('../src/physics/step.js');
const { arenaBoxes } = await import('../src/world/arenaLayout.js');
const FRAME = 1 / 72;
// v39 video 7–9 s: hugging the left wall (x -11), moving along it, web on that wall ahead/up.
export function hug(cfg, { gap = 1.5, y0 = 8, sp = 15, wy = 22, wz = -18, t = 3, trace = false } = {}) {
  const rig = createRig({ x: -11 + gap, y: y0, z: 0 });
  const world = { grid: createGrid(arenaBoxes(), 8), groundY: 0 };
  const s = createSimState(rig, [createHand('left', 3), createHand('right', 3)], [createWeb('left'), createWeb('right')], world, cfg);
  s.headLocal.y = cfg.playerEyeHeight; set(s.headFwd, 0, 0, -1);
  s.hands.forEach((h, i) => { set(h.gripPos, i ? 0.25 : -0.25, 0.9, -0.4); h.connected = true; });
  set(rig.velocity, 0, 0, -sp); rig.grounded = false; runFrame(s, FRAME);
  const ch = v3(rig.position.x, rig.position.y + s.headLocal.y - s.cfg.chestOffset, rig.position.z);
  attachWeb(s.webs[0], v3(-11, wy, wz), ch, s.cfg, 0, s.headLocal.y - s.cfg.chestOffset, v3(1, 0, 0), rig.velocity, false, s.headFwd, world.grid);
  const w = s.webs[0]; let minZ = 1e9, back = 0, gone = -1, minY = 1e9, maxY = -1e9, wall = 0;
  for (let k = 0; k < t * 72; k++) {
    runFrame(s, FRAME);
    const p = rig.position; minZ = Math.min(minZ, p.z); back = Math.max(back, p.z - minZ); minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
    if (!w.active && gone < 0) gone = +(k / 72).toFixed(2); if (s.wallTouch) wall++;
    if (trace && k % 9 === 0) console.log((k / 72).toFixed(2), 'x', p.x.toFixed(1), 'y', p.y.toFixed(1), 'z', p.z.toFixed(1), 'v', rig.velocity.x.toFixed(1), rig.velocity.y.toFixed(1), rig.velocity.z.toFixed(1), 'on', w.active, 'piv', w.anchor.x.toFixed(1), w.anchor.y.toFixed(1), w.anchor.z.toFixed(1), 'L', w.length.toFixed(1), 'taut', w.taut, 'led', JSON.stringify(s.ledger));
  }
  return { fwd: +(-minZ).toFixed(1), back: +back.toFixed(1), gone, minY: +minY.toFixed(1), maxY: +maxY.toFixed(1), endV: +len(rig.velocity).toFixed(1), wall };
}

export function steer(cfg, arm, { x0 = 0, sp = 14, web = [11, 30, -42], n = [-1, 0, 0] } = {}) {
  const rig = createRig({ x: x0, y: 14, z: -20 });
  const world = { grid: createGrid(arenaBoxes(), 8), groundY: 0 };
  const s = createSimState(rig, [createHand('left', 3), createHand('right', 3)], [createWeb('left'), createWeb('right')], world, cfg);
  s.headLocal.y = cfg.playerEyeHeight; set(s.headFwd, 0, 0, -1);
  s.hands.forEach((h, i) => { set(h.gripPos, i ? 0.25 : -0.25, 0.9, -0.5); h.connected = true; });
  set(rig.velocity, 0, 0, -sp); rig.grounded = false; runFrame(s, FRAME);
  const ch = v3(rig.position.x, rig.position.y + s.headLocal.y - s.cfg.chestOffset, rig.position.z);
  attachWeb(s.webs[1], v3(...web), ch, s.cfg, 0, s.headLocal.y - s.cfg.chestOffset, v3(...n), rig.velocity, false, s.headFwd, world.grid);
  for (let k = 0; k < 12; k++) runFrame(s, FRAME);
  const v0 = { ...rig.velocity }, y0 = rig.position.y; const l = Math.hypot(...arm), a = arm.map((q) => q / l * 3);
  let fired = false;
  for (let k = 0; k < 30; k++) { if (k < 12) { const g = s.hands[1].gripPos; g.x += a[0] * FRAME; g.y += a[1] * FRAME; g.z += a[2] * FRAME; } runFrame(s, FRAME); if (s.handPull) fired = true; }
  // velocity change minus gravity over the 30 frames
  const v = rig.velocity, dvx = v.x - v0.x, dvy = v.y - v0.y - cfg.gravity * 30 * FRAME * 0, dvz = v.z - v0.z;
  return { fired, side: +dvx.toFixed(1), up: +(v.y - v0.y).toFixed(1), fwd: +(-dvz).toFixed(1), dy: +(rig.position.y - y0).toFixed(1) };
}
