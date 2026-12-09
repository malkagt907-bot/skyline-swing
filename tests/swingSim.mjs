// Swing feel probe (not a test): prints what a few typical swings do. node tests/swingSim.mjs
import { CONFIG } from '../src/config.js';
import { v3, set, len } from '../src/physics/vec.js';
import { createRig, createHand } from '../src/rig.js';
import { createGrid } from '../src/physics/collision.js';
import { createWeb, attachWeb, detachWeb } from '../src/physics/web.js';
import { createSimState, runFrame } from '../src/physics/step.js';
const FRAME = 1 / 72;
function setup(cfg = CONFIG) {
  const rig = createRig({ x: 0, y: 0, z: 0 });
  const hands = [createHand('left', 3), createHand('right', 3)];
  const s = createSimState(rig, hands, [createWeb('left'), createWeb('right')], { grid: createGrid([], 8), groundY: 0 }, cfg);
  s.headLocal.y = cfg.playerEyeHeight;
  hands.forEach((h, i) => { set(h.gripPos, i ? 0.2 : -0.2, 0.3, -0.4); h.connected = true; });
  return s;
}
const chest = (s) => v3(s.rig.position.x, s.rig.position.y + s.headLocal.y - s.cfg.chestOffset, s.rig.position.z);
export function swing(label, { y = 25, vz = -6, anchor = [0, 40, -18], hold = 3, motion, cfg = CONFIG } = {}) {
  const s = setup(cfg);
  set(s.rig.position, 0, y, 0); set(s.rig.velocity, 0, 0, vz);
  for (let i = 0; i < 3; i++) runFrame(s, FRAME);
  attachWeb(s.webs[1], v3(...anchor), chest(s), cfg, 0, s.headLocal.y - cfg.chestOffset);
  let t = 0, minY = 1e9, maxSp = 0, rel = null, best = null;
  const v0 = len(s.rig.velocity);
  while (t < hold) {
    motion?.(s, t); runFrame(s, FRAME); t += FRAME;
    minY = Math.min(minY, s.rig.position.y); maxSp = Math.max(maxSp, len(s.rig.velocity));
    // best release = highest forward+up launch: score = vz forward with vy>0
    if (s.rig.velocity.y > 0 && (!best || -s.rig.velocity.z + s.rig.velocity.y > best.score)) best = { score: -s.rig.velocity.z + s.rig.velocity.y, t, v: { ...s.rig.velocity }, p: { ...s.rig.position } };
  }
  console.log(`${label.padEnd(34)} start ${v0.toFixed(1)} m/s · lowest y ${minY.toFixed(1)} · top speed ${maxSp.toFixed(1)} · best release t=${best?.t.toFixed(2)} vz ${best ? (-best.v.z).toFixed(1) : '-'} vy ${best ? best.v.y.toFixed(1) : '-'} @y ${best ? best.p.y.toFixed(1) : '-'}`);
  return s;
}
if (process.argv[1]?.endsWith("swingSim.mjs")) {
  swing('rooftop hop, web ahead');
  swing('standing drop, web ahead', { vz: 0 });
  swing('fast run, web ahead', { vz: -14 });
  swing('web straight above', { anchor: [0, 40, 0] });
  swing('web far ahead (slack catch)', { anchor: [0, 30, -40] });
  // pull during swing: yank right hand back 3 m/s for 0.2 s at t=0.3
  swing('rooftop hop + yank at 0.3s', { motion: (s, t) => { if (t > 0.3 && t < 0.5) s.hands[1].gripPos.z += 3 * FRAME; } });
}
