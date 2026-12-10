import { CONFIG } from '../src/config.js';
import { v3, set, len } from '../src/physics/vec.js';
import { createRig, createHand } from '../src/rig.js';
import { createGrid, makeBox } from '../src/physics/collision.js';
import { createWeb, attachWeb } from '../src/physics/web.js';
import { createSimState, runFrame } from '../src/physics/step.js';
const FRAME = 1 / 72;
export function groundPull(cfg, anchor, { speed = 3, time = 0.25, wallZ = -6, verbose = false } = {}) {
  const rig = createRig({ x: 0, y: 0, z: 0 });
  const hands = [createHand('left', cfg.handVelocitySmoothingFrames), createHand('right', cfg.handVelocitySmoothingFrames)];
  const webs = [createWeb('l'), createWeb('r')];
  const world = { grid: createGrid([makeBox(-20, 0, wallZ - 20, 20, 40, wallZ)], 8), groundY: 0 };
  const s = createSimState(rig, hands, webs, world, cfg);
  s.headLocal.y = cfg.playerEyeHeight;
  hands.forEach((h, i) => { set(h.gripPos, i ? 0.2 : -0.2, cfg.playerEyeHeight - 0.3, -0.35); h.connected = true; });
  for (let i = 0; i < 20; i++) runFrame(s, FRAME);
  attachWeb(webs[1], anchor, v3(0, s.headLocal.y - cfg.chestOffset, 0), cfg, 0, s.headLocal.y - cfg.chestOffset, v3(0, 0, 1), rig.velocity);
  let maxY = 0, maxSp = 0, t = 0, maxG = 0; const pv = { ...rig.velocity };
  for (; t < 1.5; t += FRAME) {
    if (t < time) { hands[1].gripPos.z += speed * FRAME; hands[1].gripPos.y -= speed * 0.5 * FRAME; }
    runFrame(s, FRAME);
    maxY = Math.max(maxY, rig.position.y); maxSp = Math.max(maxSp, len(rig.velocity));
    const g = Math.hypot(rig.velocity.x - pv.x, rig.velocity.y - pv.y - cfg.gravity * FRAME, rig.velocity.z - pv.z) / FRAME / 9.81;
    if (t > 0.05) maxG = Math.max(maxG, g); Object.assign(pv, rig.velocity);
    if (verbose && Math.round(t / FRAME) % 4 === 0) console.log(t.toFixed(2), 'y', rig.position.y.toFixed(2), 'z', rig.position.z.toFixed(2), 'v', len(rig.velocity).toFixed(1), 'gr', +rig.grounded, 'pull', s.pulls[1].toFixed(1), 'taut', +webs[1].taut, 'L', webs[1].length.toFixed(1));
  }
  return { maxY, maxSp, maxG, z: rig.position.z };
}
if (process.argv[1]?.endsWith('groundPull.probe.mjs')) {
  for (const a of [[0, 12, -6], [0, 4, -6], [0, 25, -6], [0, 3, -2.5]])
    console.log(a.join(','), JSON.stringify(groundPull(CONFIG, v3(...a))));
  groundPull(CONFIG, v3(0, 12, -6), { verbose: true });
}
