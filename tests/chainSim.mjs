// Swing-chain bot (not a test): swings down the long street like a player would and reports how it
// feels in numbers. node tests/chainSim.mjs   (import { chain } to try config variants)
// Player model: fire a web ahead/up at the next building (alternate hands), hold, release near the
// top of the upswing (rising slows down) or when close to the anchor, fall briefly, fire again.
import { CONFIG } from '../src/config.js';
import { v3, set, len } from '../src/physics/vec.js';
import { createRig, createHand } from '../src/rig.js';
import { createGrid, raycast } from '../src/physics/collision.js';
import { createWeb, attachWeb, releaseWeb, findWebTarget } from '../src/physics/web.js';
import { createSimState, runFrame } from '../src/physics/step.js';
import { arenaBoxes } from '../src/world/arenaLayout.js';
const FRAME = 1 / 72;

export function chain(cfg = CONFIG, { time = 14, startY = 20, startV = 8, aimUp = 0.9, aimSide = 0.55, airTime = 0.35, verbose = false } = {}) {
  const rig = createRig({ x: 0, y: startY, z: 0 }); set(rig.velocity, 0, 0, -startV);
  const hands = [createHand('left', 3), createHand('right', 3)];
  const world = { grid: createGrid(arenaBoxes(), 8), groundY: 0 };
  const s = createSimState(rig, hands, [createWeb('l'), createWeb('r')], world, cfg);
  s.headLocal.y = cfg.playerEyeHeight;
  hands.forEach((h, i) => { set(h.gripPos, i ? 0.25 : -0.25, 0.35, -0.35); h.connected = true; });
  const rc = (o, d, m, out) => raycast(world.grid, o, d, m, null, out);
  let peakVy = 0;
  let t = 0, hand = 1, held = -1, heldT = 0, air = airTime, swings = 0, misses = 0;
  let maxSp = 0, minY = 1e9, maxY = -1e9, maxJerk = 0, floorT = 0, wallT = 0, spSum = 0, n = 0;
  const prevV = v3(); set(prevV, rig.velocity.x, rig.velocity.y, rig.velocity.z);
  const log = [];
  while (t < time) {
    const chest = v3(rig.position.x, rig.position.y + s.headLocal.y - cfg.chestOffset, rig.position.z);
    if (held < 0) {
      air -= FRAME;
      if (air <= 0) {
        if (rig.position.x > 3) hand = 0; else if (rig.position.x < -3) hand = 1;   // steer: web the far side
        const o = v3(rig.position.x, rig.position.y + s.headLocal.y, rig.position.z);
        const side = hand ? aimSide : -aimSide;
        let hit = null;
        for (const up of [aimUp, aimUp * 0.6, aimUp * 0.3]) {      // a player looks for a reticle
          const l = Math.hypot(side, up, 1), d = v3(side / l, up / l, -1 / l);
          hit = findWebTarget(rc, o, d, cfg.webMaxRange, cfg.aimAssistAngle, { point: v3(), normal: v3() });
          if (hit && hit.point.y - o.y > 6) break;
          hit = null;
        }
        if (hit) {
          attachWeb(s.webs[hand], hit.point, chest, cfg, 0, s.headLocal.y - cfg.chestOffset, hit.normal, rig.velocity);
          held = hand; heldT = 0; swings++; peakVy = 0;
          if (verbose) log.push(`t${t.toFixed(1)} web${hand} → (${hit.point.x.toFixed(0)},${hit.point.y.toFixed(0)},${hit.point.z.toFixed(0)}) from x${rig.position.x.toFixed(1)} y${rig.position.y.toFixed(0)} z${rig.position.z.toFixed(0)} v${len(rig.velocity).toFixed(0)} pivot x${s.webs[hand].anchor.x.toFixed(1)}`);
        } else { misses++; air = 0.2; }
        hand = 1 - hand;
      }
    } else {
      heldT += FRAME;
      const w = s.webs[held];
      const dA = Math.hypot(w.anchor.x - chest.x, w.anchor.y - chest.y, w.anchor.z - chest.z);
      const pastAnchor = rig.position.z < w.anchor.z - 1;
      peakVy = Math.max(peakVy, rig.velocity.y);
      const topOfSwing = peakVy > 2 && rig.velocity.y < 0.4 * peakVy;   // upswing is slowing down
      if (heldT > 0.4 && (dA < cfg.webHoldReelStop + 1.5 || topOfSwing || pastAnchor) || heldT > 3) {
        releaseWeb(w, rig, cfg);
        if (verbose) log.push(`t${t.toFixed(1)} release at x${rig.position.x.toFixed(1)} vx${rig.velocity.x.toFixed(1)} y${rig.position.y.toFixed(0)} z${rig.position.z.toFixed(0)} v(${rig.velocity.y.toFixed(1)} up, ${(-rig.velocity.z).toFixed(1)} fwd) held ${heldT.toFixed(1)}s`);
        held = -1; air = airTime;
      }
    }
    runFrame(s, FRAME); t += FRAME;
    const v = rig.velocity, sp = len(v);
    // felt acceleration (minus gravity), in g — spikes = jerky / uncomfortable
    const ax = (v.x - prevV.x) / FRAME, ay = (v.y - prevV.y) / FRAME - cfg.gravity, az = (v.z - prevV.z) / FRAME;
    const gNow = Math.hypot(ax, ay, az) / 9.81;
    if (verbose && gNow > 4) log.push(`  !! ${gNow.toFixed(1)} g at t${t.toFixed(2)} held=${held} heldT=${heldT.toFixed(2)} y${rig.position.y.toFixed(0)}`);
    maxJerk = Math.max(maxJerk, gNow);
    set(prevV, v.x, v.y, v.z);
    maxSp = Math.max(maxSp, sp); spSum += sp; n++;
    minY = Math.min(minY, rig.position.y); maxY = Math.max(maxY, rig.position.y);
    if (rig.grounded) floorT += FRAME;
    if (Math.abs(rig.position.x) > 10.3) wallT += FRAME;
  }
  const r = { dist: -rig.position.z, avgSp: spSum / n, maxSp, minY, maxY, maxG: maxJerk, floorT, wallT, swings, misses };
  if (verbose) console.log(log.join('\n'));
  return r;
}
export const fmt = (r) => `went ${r.dist.toFixed(0)} m · avg ${r.avgSp.toFixed(1)} max ${r.maxSp.toFixed(1)} m/s · y ${r.minY.toFixed(0)}–${r.maxY.toFixed(0)} · peak ${r.maxG.toFixed(1)} g · floor ${r.floorT.toFixed(1)}s wall ${r.wallT.toFixed(1)}s · ${r.swings} swings ${r.misses} misses`;
if (process.argv[1]?.endsWith('chainSim.mjs')) {
  const r = chain(CONFIG, { verbose: true });
  console.log(fmt(r));
}
