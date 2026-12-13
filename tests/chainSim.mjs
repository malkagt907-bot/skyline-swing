// Swing-chain bot (not a test): swings down the long street like a player would and reports how it
// feels in numbers. node tests/chainSim.mjs   (import { chain } to try config variants)
// Player model: fire a web ahead/up at the next building (alternate hands), hold, release near the
// top of the upswing (rising slows down) or when close to the anchor, fall briefly, fire again.
import { CONFIG } from '../src/config.js';
import { v3, set, len } from '../src/physics/vec.js';
import { createRig, createHand } from '../src/rig.js';
import { createGrid, raycast } from '../src/physics/collision.js';
import { createWeb, attachWeb, releaseWeb as releaseWebLegacy, findWebTarget } from '../src/physics/web.js';
import { attachRope, releaseRope } from '../src/physics/rope.js';
import { createSimState, runFrame } from '../src/physics/step.js';
import { arenaBoxes } from '../src/world/arenaLayout.js';
const FRAME = 1 / 72;

export function chain(cfg = CONFIG, { time = 14, startY = 20, startV = 8, aimUp = 0.9, aimSide = 0.55, airTime = 0.35, picky = 6, yank = 3, trace = null, verbose = false, path = null, overlap = 0, reel = 0 } = {}) {
  const rig = createRig({ x: 0, y: startY, z: 0 }); set(rig.velocity, 0, 0, -startV);
  const hands = [createHand('left', 3), createHand('right', 3)];
  const world = { grid: createGrid(arenaBoxes(), 8), groundY: 0 };
  const s = createSimState(rig, hands, [createWeb('l'), createWeb('r')], world, cfg);
  s.headLocal.y = cfg.playerEyeHeight;
  hands.forEach((h, i) => { set(h.gripPos, i ? 0.25 : -0.25, 0.35, -0.35); h.connected = true; });
  const rc = (o, d, m, out) => raycast(world.grid, o, d, m, null, out);
  let peakVy = 0, yankSp = 0;
  let t = 0, hand = 1, held = -1, heldT = 0, air = airTime, swings = 0, misses = 0;
  let oldWeb = null, oldT = 0;   // overlap: the next web is shot while the old one is still held (hand-over-hand)
  // v28: either web model; timings for the gravity calibration (hold / free flight / rise after letting go)
  const releaseWeb = (w, vel, c, rg) => (c.webModel === 'rope2' ? releaseRope(w, rg, c) : releaseWebLegacy(w, vel, c, rg));
  const holds = [], flights = [], rises = []; let freeT = -1, riseT = -1;
  let ySum = 0, maxSp = 0, minY = 1e9, maxY = -1e9, maxJerk = 0, floorT = 0, wallT = 0, spSum = 0, n = 0;
  const prevV = v3(); set(prevV, rig.velocity.x, rig.velocity.y, rig.velocity.z);
  const hist = []; let touchT = 99, lastTouchGround = false, lastTouchWall = false;
  const log = [], spikes = [];
  while (t < time) {
    const chest = v3(rig.position.x, rig.position.y + s.headLocal.y - cfg.chestOffset, rig.position.z);
    if (held < 0) {
      air -= FRAME;
      if (air <= 0) {
        const px = rig.position.x + rig.velocity.x * 0.6;   // where you're drifting to (a player sees the wall coming)
        if (px > 3) hand = 0; else if (px < -3) hand = 1;   // steer: web the far side
        const o = v3(rig.position.x, rig.position.y + s.headLocal.y, rig.position.z);
        const side = hand ? aimSide : -aimSide;
        let hit = null;
        for (const up of [aimUp, aimUp * 0.6, aimUp * 0.3, 0.8, 1.2]) {      // a player looks for a reticle (and looks up if none)
          const l = Math.hypot(side, up, 1), d = v3(side / l, up / l, -1 / l);
          hit = findWebTarget(rc, o, d, cfg.webMaxRange, cfg.aimAssistAngle, { point: v3(), normal: v3() });
          if (hit && hit.point.y - o.y > picky) break;
          hit = null;
        }
        if (hit) {
          if (cfg.webModel === 'rope2') { const gp = hands[hand].gripPos; attachRope(s.webs[hand], hit.point, hit.normal, v3(rig.position.x + gp.x, rig.position.y + gp.y, rig.position.z + gp.z), cfg); }
          else attachWeb(s.webs[hand], hit.point, chest, cfg, 0, s.headLocal.y - cfg.chestOffset, hit.normal, rig.velocity);
          if (freeT >= 0) flights.push(freeT); freeT = -1;
          held = hand; heldT = 0; swings++; peakVy = 0; yankSp = yank;   // BattleGlide players pull the hand back on every swing
          if (verbose) log.push(`t${t.toFixed(1)} web${hand} → (${hit.point.x.toFixed(0)},${hit.point.y.toFixed(0)},${hit.point.z.toFixed(0)}) from x${rig.position.x.toFixed(1)} y${rig.position.y.toFixed(0)} z${rig.position.z.toFixed(0)} v${len(rig.velocity).toFixed(0)} pivot x${s.webs[hand].anchor.x.toFixed(1)}`);
        } else { misses++; air = 0.2; }
        hand = 1 - hand;
      }
    } else {
      heldT += FRAME;
      const w = s.webs[held];
      if (yankSp) {   // hand goes back (away from the anchor) for 0.2 s, then slowly returns
        const g = hands[held].gripPos, ax = w.anchor.x - chest.x, ay = w.anchor.y - chest.y, az = w.anchor.z - chest.z, al = Math.hypot(ax, ay, az);
        const k = heldT < 0.2 ? -yankSp : heldT < 0.6 ? yankSp * 0.5 : 0;
        g.x += ax / al * k * FRAME; g.y += ay / al * k * FRAME; g.z += az / al * k * FRAME;
      }
      // reel (rope2: grip) on the way down a swing, let go of the grip on the way up
      hands[held].grip = reel && rig.velocity.y < 0 ? reel : 0;
      const dA = Math.hypot(w.anchor.x - chest.x, w.anchor.y - chest.y, w.anchor.z - chest.z);
      const pastAnchor = rig.position.z < w.anchor.z - 1 && rig.velocity.y < 0;   // past it and already falling again
      peakVy = Math.max(peakVy, rig.velocity.y);
      const topOfSwing = peakVy > 2 && rig.velocity.y < 0.4 * peakVy;   // upswing is slowing down
      const hv = Math.hypot(rig.velocity.x, rig.velocity.z);
      const launch = pastAnchorZ(rig, w) && rig.velocity.y > 0.6 * hv && hv > 4;   // upswing, ~30° up: the classic let-go
      if (heldT > 0.4 && (dA < cfg.ropeTakeUpMinLength + 1.5 || topOfSwing || pastAnchor || launch) || heldT > 3) {
        holds.push(heldT); freeT = 0; riseT = rig.velocity.y > 0 ? 0 : -1;
        if (overlap > 0) { oldWeb = w; oldT = overlap; held = -1; air = 0; }
        else releaseWeb(w, rig.velocity, cfg, rig);
        if (verbose) log.push(`t${t.toFixed(1)} release at x${rig.position.x.toFixed(1)} vx${rig.velocity.x.toFixed(1)} y${rig.position.y.toFixed(0)} z${rig.position.z.toFixed(0)} v(${rig.velocity.y.toFixed(1)} up, ${(-rig.velocity.z).toFixed(1)} fwd) held ${heldT.toFixed(1)}s`);
        if (!(overlap > 0)) { held = -1; air = airTime; }
      }
    }
    if (oldWeb) { oldT -= FRAME; if (oldT <= 0) { releaseWeb(oldWeb, rig.velocity, cfg, rig); oldWeb = null; } }
    runFrame(s, FRAME); t += FRAME;
    if (freeT >= 0) freeT += FRAME;
    if (riseT >= 0) { riseT += FRAME; if (rig.velocity.y <= 0 || held >= 0) { rises.push(riseT); riseT = -1; } }
    if (path) path.push({ t, y: rig.position.y, vx: rig.velocity.x, vy: rig.velocity.y, vz: rig.velocity.z, webs: s.webs.map(w => +w.active).join(""), taut: s.webs.map(w => +w.taut).join("") });
    if (t <= FRAME * 1.5) hist.length = 0, hist.push({ x: prevV.x, y: prevV.y, z: prevV.z });
    if (trace && t >= trace[0] && t <= trace[1] && held >= 0) { const w = s.webs[held]; const c = v3(rig.position.x, rig.position.y + s.headLocal.y - cfg.chestOffset, rig.position.z); log.push(`   t${t.toFixed(3)} y${rig.position.y.toFixed(3)} vy${rig.velocity.y.toFixed(2)} vz${rig.velocity.z.toFixed(2)} gr${+rig.grounded} L${w.length.toFixed(2)} tgt${w.targetLength.toFixed(2)} d${Math.hypot(w.anchor.x-c.x,w.anchor.y-c.y,w.anchor.z-c.z).toFixed(2)} taut${+w.taut} pull${w.pull.toFixed(2)} zip${+w.zip} hold${+w.holding} piv(${w.anchor.x.toFixed(1)},${w.anchor.y.toFixed(1)},${w.anchor.z.toFixed(1)}) nW${w.nWraps}`); }
    const v = rig.velocity, sp = len(v);
    // felt acceleration (minus gravity), in g — spikes = jerky / uncomfortable
    // measured over 3 frames (= exactly 5 physics steps at 72 fps / 120 Hz): a single frame holds
    // 1 OR 2 steps, which made every reading flicker ±40% (aliasing), not the motion itself.
    hist.push({ x: v.x, y: v.y, z: v.z }); const o = hist.length > 3 ? hist.shift() : hist[0], W = FRAME * Math.max(1, hist.length);
    const ax = (v.x - o.x) / W, ay = (v.y - o.y) / W - cfg.gravity, az = (v.z - o.z) / W;
    const gNow = Math.hypot(ax, ay, az) / 9.81;
    {
    if (verbose && gNow > 4) log.push(`  !! ${gNow.toFixed(1)} g at t${t.toFixed(2)} gr=${rig.grounded} wall=${(rig.wallHit || s.wallTouch)} hands=${hands.map(h=>h.contact?1:0)} v=${len(v).toFixed(1)} taut=${s.webs.map(w=>w.taut?1:0)} held=${held} heldT=${heldT.toFixed(2)} y${rig.position.y.toFixed(2)} dv=(${(v.x-prevV.x).toFixed(2)},${(v.y-prevV.y).toFixed(2)},${(v.z-prevV.z).toFixed(2)}) L=${held>=0?s.webs[held].length.toFixed(2):"-"}`);
    maxJerk = Math.max(maxJerk, gNow);
    touchT = (rig.grounded || (rig.wallHit || s.wallTouch)) ? 0 : touchT + 1;   // (a landing stays in the 3-frame window 2 more frames)
    const gTouch = rig.grounded || rig.position.y < 0.15 || (touchT < 3 && lastTouchGround), wTouch = (rig.wallHit || s.wallTouch) || (touchT < 3 && !lastTouchGround && touchT < 99 && lastTouchWall);
    if (rig.grounded || (rig.wallHit || s.wallTouch)) { lastTouchGround = rig.grounded; lastTouchWall = (rig.wallHit || s.wallTouch); }
    if (gNow > 7) spikes.push(`${gNow.toFixed(0)}g ${gTouch ? (rig.position.y < 0.5 ? 'floor' : 'roof') : ''}${wTouch ? 'wall' : ''}${hands.some(h => h.contact) ? 'hand' : ''}${s.webs.some(w => w.taut) ? 'rope' : ''}${held < 0 ? '(free)' : ''} L${held >= 0 ? s.webs[held].length.toFixed(0) : '-'} v${len(v).toFixed(0)}`);
    }
    set(prevV, v.x, v.y, v.z);
    maxSp = Math.max(maxSp, sp); spSum += sp; ySum += rig.position.y; n++;
    minY = Math.min(minY, rig.position.y); maxY = Math.max(maxY, rig.position.y);
    if (rig.grounded && rig.position.y < 0.5) floorT += FRAME;
    if ((rig.wallHit || s.wallTouch)) wallT += FRAME;
  }
  const avg = (a) => a.length ? a.reduce((p, q) => p + q, 0) / a.length : NaN;
  const r = { hold: avg(holds), flight: avg(flights), rise: avg(rises), spikes, avgY: ySum / n, dist: -rig.position.z, avgSp: spSum / n, maxSp, minY, maxY, maxG: maxJerk, floorT, wallT, swings, misses };
  if (verbose) console.log(log.join('\n'));
  return r;
}
const pastAnchorZ = (rig, w) => rig.position.z < w.anchor.z + 2;
export const fmt = (r) => `went ${r.dist.toFixed(0)} m · avg ${r.avgSp.toFixed(1)} max ${r.maxSp.toFixed(1)} m/s · y ${r.minY.toFixed(0)}–avg ${r.avgY.toFixed(0)}–${r.maxY.toFixed(0)} · peak ${r.maxG.toFixed(1)} g · floor ${r.floorT.toFixed(1)}s wall ${r.wallT.toFixed(1)}s · ${r.swings} swings ${r.misses} misses`;
if (process.argv[1]?.endsWith('chainSim.mjs')) {
  const r = chain(CONFIG, { verbose: true });
  console.log(fmt(r));
}
