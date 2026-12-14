// "Over the top" probe (BattleGlide free-play 520 s, 66 s): hanging below a web near the top of a 30 m wall,
// one pull. Did you end up ON the roof (in 3 s), or below the edge / against the wall?
import { set } from '../src/physics/vec.js';
import { createRig, createHand } from '../src/rig.js';
import { createGrid, makeBox } from '../src/physics/collision.js';
import { createWeb, attachWeb } from '../src/physics/web.js';
import { createSimState, runFrame } from '../src/physics/step.js';
const FRAME = 1 / 72;
export function climbCase(cfg, y0, z0, webY, both = false, sp = 3, tugs = 1) {
  const rig = createRig({ x: 0, y: y0, z: z0 });
  const s = createSimState(rig, [createHand('left', 3), createHand('right', 3)], [createWeb('left'), createWeb('right')], { grid: createGrid([makeBox(-20, 0, -60, 20, 30, -12)], 8), groundY: 0 }, cfg);
  s.headLocal.y = cfg.playerEyeHeight; set(s.headFwd, 0, 0, -1);
  s.hands.forEach((h, i) => { set(h.gripPos, i ? 0.25 : -0.25, 0.9, -0.5); h.connected = true; });
  const ch = () => ({ x: rig.position.x, y: rig.position.y + s.headLocal.y - s.cfg.chestOffset, z: rig.position.z });
  const ws = both ? [0, 1] : [1];
  for (const i of ws) attachWeb(s.webs[i], { x: i ? 1 : -1, y: webY, z: -12 }, ch(), s.cfg, 0, s.headLocal.y - s.cfg.chestOffset, { x: 0, y: 0, z: 1 }, rig.velocity, false, s.headFwd);
  for (let k = 0; k < 20; k++) runFrame(s, FRAME);
  let maxY = -1e9, onRoof = -1, done = 1, k0 = 0, prevVy = 0, trig = 0;
  for (let k = 0; k < 4 * 72; k++) {
    if (k - k0 < 12) for (const i of ws) s.hands[i].gripPos.z += sp * FRAME; else if (k - k0 < 24) for (const i of ws) s.hands[i].gripPos.z -= sp * FRAME;
    if (s.handPull && !trig) trig = 1;
    // re-web at the peak (the video: tug after tug up the face)
    if (done < tugs && k - k0 > 30 && prevVy > 0 && rig.velocity.y <= 0 && onRoof < 0) { done++; k0 = k; for (const i of ws) attachWeb(s.webs[i], { x: i ? 1 : -1, y: Math.min(webY, rig.position.y + 8), z: -12 }, ch(), s.cfg, 0, s.headLocal.y - s.cfg.chestOffset, { x: 0, y: 0, z: 1 }, rig.velocity, false, s.headFwd); }
    prevVy = rig.velocity.y;
    runFrame(s, FRAME);
    maxY = Math.max(maxY, rig.position.y);
    if (onRoof < 0 && rig.position.z < -12.3 && rig.position.y > 29.5 && rig.grounded) onRoof = k / 72;
  }
  const p = rig.position;
  return { trig, onRoof, maxY: +maxY.toFixed(1), end: `(${p.z.toFixed(1)}, y ${p.y.toFixed(1)})` };
}
