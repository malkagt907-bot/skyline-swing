// v30 Gorilla bot: scripted arm motions (stand, run strokes on the floor, jumps, climb a wall, push off
// it, land) through the real per-frame physics. Used by tests/gorilla1210.test.js to prove the Gorilla
// movement is EXACTLY the version the user approved on 12-10 (commit 739b4c1) whenever no web is used.
// `root` = path prefix of the code tree to load (so the same script can run the 12-10 code too).
export async function gorillaRun(root = '..', cfgPatch = null) {
  const { CONFIG } = await import(root + '/src/config.js');
  const { set } = await import(root + '/src/physics/vec.js');
  const { createRig, createHand } = await import(root + '/src/rig.js');
  const { createGrid, makeBox } = await import(root + '/src/physics/collision.js');
  const { createWeb } = await import(root + '/src/physics/web.js');
  const { createSimState, runFrame } = await import(root + '/src/physics/step.js');
  const cfg = cfgPatch ? { ...CONFIG, ...cfgPatch } : CONFIG;
  const FRAME = 1 / 72;
  const boxes = [makeBox(-20, 0, -12, 20, 6, -8), makeBox(6, 0, -6, 9, 1.2, -3)];   // a wall ahead, a low block to the right
  const rig = createRig({ x: 0, y: 0, z: 0 });
  const hands = [createHand('left', cfg.handVelocitySmoothingFrames), createHand('right', cfg.handVelocitySmoothingFrames)];
  const s = createSimState(rig, hands, [createWeb('left'), createWeb('right')], { grid: createGrid(boxes, 8), groundY: 0 }, cfg);
  s.headLocal.y = cfg.playerEyeHeight;
  const out = [];
  let hy = 0.6, hz = -0.3;
  const at = (y, z, side = 0.2) => s.hands.forEach((h, i) => { set(h.gripPos, i ? side : -side, y, z); h.connected = true; });
  const step = (n, f) => { for (let k = 0; k < n; k++) { f(k); runFrame(s, FRAME); out.push(rig.position.x, rig.position.y, rig.position.z, rig.velocity.x, rig.velocity.y, rig.velocity.z); } };
  at(hy, hz); step(40, () => {});                                                     // stand
  for (let r = 0; r < 6; r++) {                                                       // run strokes toward the wall (−z)
    step(10, (k) => { hy = 0.02; hz = -0.5 + k * 0.08; at(hy, hz); });               //   hands on the floor, pulled back
    step(8, (k) => { hy = 0.3; hz = 0.3 - k * 0.1; at(hy, hz); });                   //   lift and reach forward
  }
  step(30, () => at(0.6, -0.3));
  at(0.15, -0.3); step(10, () => {});                                                 // jump: hands drive into the floor
  step(10, (k) => at(0.15 - k * 0.05, -0.3));
  step(60, (k) => at(0.4 + k * 0.01, -0.3));
  for (let c = 0; c < 8; c++) {                                                       // climb: hands on the wall ahead, pulled down
    step(8, (k) => at(1.4 - k * 0.1, -1.2));
    step(6, (k) => at(1.4, -0.3 - k * 0.15));
  }
  step(12, (k) => at(1.0, -1.2 + k * 0.12));                                          // push off the wall
  step(120, () => at(0.6, -0.3));                                                     // fall, land, stand
  return out;
}
