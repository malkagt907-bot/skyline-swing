// Two-hand tug at the FLOOR ahead (free-play video 12:40 roof, 16:40 park/lake, 1000 s): standing on a roof /
// flying low over open ground, both webs on the floor ~8-12 m ahead, two-hand pull-back.
// Reports forward distance + height after 1.5 s, lowest point, and whether you hit the floor.
import { set } from '../src/physics/vec.js';
import { createRig, createHand } from '../src/rig.js';
import { createGrid, makeBox } from '../src/physics/collision.js';
import { createWeb, attachWeb } from '../src/physics/web.js';
import { createSimState, runFrame } from '../src/physics/step.js';
const FRAME = 1 / 72;
export function floorTug(cfg, { air = false, ahead = 10, h0 = 4, v0 = 6 } = {}) {
  const roofY = air ? 0 : 20;
  const boxes = air ? [] : [makeBox(-30, 0, -200, 30, roofY, 30)];
  const rig = createRig({ x: 0, y: roofY + (air ? h0 : 0), z: 0 });
  const s = createSimState(rig, [createHand('left', 3), createHand('right', 3)], [createWeb('left'), createWeb('right')], { grid: createGrid(boxes, 8), groundY: 0 }, cfg);
  s.headLocal.y = cfg.playerEyeHeight; set(s.headFwd, 0, 0, -1);
  s.hands.forEach((h, i) => { set(h.gripPos, i ? 0.25 : -0.25, 0.9, -0.5); h.connected = true; });
  if (air) set(rig.velocity, 0, 0, -v0); else rig.grounded = true;
  for (let k = 0; k < 6; k++) runFrame(s, FRAME);
  const ch = () => ({ x: rig.position.x, y: rig.position.y + s.headLocal.y - s.cfg.chestOffset, z: rig.position.z });
  for (const i of [0, 1]) attachWeb(s.webs[i], { x: i ? 1 : -1, y: roofY, z: rig.position.z - ahead }, ch(), s.cfg, 0, s.headLocal.y - s.cfg.chestOffset, { x: 0, y: 1, z: 0 }, rig.velocity, false, s.headFwd);
  const z0 = rig.position.z; let minY = 1e9, hit = false, fired = false;
  for (let k = 0; k < 1.5 * 72; k++) {
    if (k < 12) for (const i of [0, 1]) s.hands[i].gripPos.z += 3 * FRAME;
    runFrame(s, FRAME);
    if (s.handPull) { fired = true; s._pv = { x: s.handPull.x.toFixed(2), y: s.handPull.y.toFixed(2), z: s.handPull.z.toFixed(2), dv: s.handPull.dv.toFixed(1) }; }
    minY = Math.min(minY, rig.position.y - roofY);
    if (k > 6 && rig.position.y - roofY < 0.05 && air) hit = true;
  }
  return { dir: s._pv, fired, fwd: +(z0 - rig.position.z).toFixed(1), y: +(rig.position.y - roofY).toFixed(1), minY: +minY.toFixed(1), hit };
}
