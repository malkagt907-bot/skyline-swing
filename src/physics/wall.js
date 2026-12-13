// WALLS for rope2 (PURE) — v28, SpidyVR-style: a body in the air that comes into a wall STAYS on it.
//
//  AIR → ON-WALL: the body touches a near-vertical wall while in the air (not standing on the
//    ground, not just after leaving a wall). Speed into the wall goes; wallCarry of it is turned
//    into speed along the wall (a wall run), never more than came in.
//  ON-WALL: gravity does not pull (you stick, like SpidyVR — the user's choice), the head is kept
//    wallClearance off the face (no face in the wall, no camera inside it), speed along the wall is
//    kept: above wallRunSpeed it fades slowly (wallRunBrake, a run), below it you come to rest
//    (wallStopRate / wallStopBrake) and stay; with a web on, no braking along the wall. Upward speed fades like a jump (wallUpBrake). Gorilla hands work as
//    on the ground: push the wall to walk / climb along it. The wall is the nearest face within
//    wallReach of the head, so going slowly past an outside corner turns you round it (the velocity
//    turns with the face); too fast for that turn (wallCornerAccel) and you fly on past the corner.
//  LEAVING: a push away from the wall (Gorilla shove, ≥ wallLeaveSpeed) = jump off; a tight web
//    pulling away from the wall = straight into a swing; the top edge = up and over onto the roof
//    (crestHop up + crestPush over it for crestTime); no wall within reach for wallGrace = off the
//    end; standing on the ground. A left wall can't take you again for wallRecatchTime.

import { v3, set, copy, addScaled, dot } from './vec.js';
import { sphereVsWorld } from './collision.js';

export function createWallState() {
  return { on: false, n: v3(1, 0, 0), lostT: 0, cooldown: 0, crestT: 0, crestN: v3(), justLeft: '', lastLeft: '', entered: false };
}

const _head = v3(), _n = v3();

function leave(ws, cfg, why) { ws.on = false; ws.cooldown = cfg.wallRecatchTime; ws.lostT = 0; ws.justLeft = why; ws.lastLeft = why; }

/** Nearest wall/roof face to point c within r (boxes only, not the ground plane): depth, normal → out. */
function nearestFace(world, c, r, out) {
  return sphereVsWorld({ grid: world.grid, groundY: null }, c, r, out);
}

/**
 * One physics step, after the ropes and before body collision.
 * pullsAway(n) → true when a tight web pulls the body away from a wall with normal n.
 */
export function wallStep(ws, rig, headLocal, world, cfg, dt, pullsAway, webbed) {
  ws.justLeft = ''; ws.entered = false;
  if (ws.cooldown > 0) ws.cooldown -= dt;
  const v = rig.velocity;
  if (ws.crestT > 0) { ws.crestT -= dt; addScaled(v, v, ws.crestN, cfg.crestPush * dt); }
  set(_head, rig.position.x + headLocal.x, rig.position.y + headLocal.y, rig.position.z + headLocal.z);

  if (!ws.on) {
    rig.onWall = false;
    // enter, in the air: the body touched a wall last step, or the head came within wallEnterGap
    // of one while moving toward it, or a Gorilla hand is on it
    if (rig.grounded || ws.cooldown > 0) return;
    if (world.groundY != null && rig.position.y - world.groundY < cfg.wallMinHeight) return;
    const depth = nearestFace(world, _head, cfg.wallReach, _n);
    if (!(depth > 0) || Math.abs(_n.y) > cfg.wallSlope) return;
    // SOFT ARRIVAL: flying at a wall, the speed into it is taken off over the last metre (at most
    // wallArriveDecel), part of it carried on along the wall (wallCarry) — you land on it, no crash
    const gap = cfg.wallReach - depth, into = -dot(v, _n);
    if (into > 0 && !rig.wallHit) {
      const need = into * into / (2 * Math.max(0.05, gap - cfg.wallClearance));
      const cut = Math.min(into, Math.min(need, cfg.wallArriveDecel) * dt);
      const total = Math.hypot(v.x, v.y, v.z), rem = into - cut;
      addScaled(v, v, _n, into);                      // v = the part along the wall
      const along = Math.hypot(v.x, v.y, v.z);
      if (along > 1e-3) {   // along speed grows by wallCarry × what was taken, never past the speed you had
        const k = Math.min(Math.sqrt(Math.max(0, total * total - rem * rem)) / along, 1 + cfg.wallCarry * cut / total);
        v.x *= k; v.y *= k; v.z *= k;
      }
      addScaled(v, v, _n, -rem);                      // what still goes into the wall
    }
    if (!rig.wallHit && !rig.handOnWall && !(gap <= cfg.wallEnterGap && dot(v, _n) < 0)) return;
    const nh = Math.hypot(_n.x, _n.z); set(ws.n, _n.x / nh, 0, _n.z / nh);
    const vIn = -dot(v, ws.n);
    if (vIn > 0) {
      const total = Math.hypot(v.x, v.y, v.z);
      addScaled(v, v, ws.n, vIn);                                // speed into the wall goes...
      const a = Math.hypot(v.x, v.y, v.z);
      // ...part of it runs on along it (SpidyVR): grazing keeps the speed, head-on stops; never
      // faster than you came
      if (a > 1e-3) { const k = Math.min(total / a, 1 + cfg.wallCarry * vIn / total); v.x *= k; v.y *= k; v.z *= k; }
    }
    ws.on = true; ws.lostT = 0; ws.entered = true;
    rig.onWall = true;
    return;
  }

  // on the wall
  if (rig.grounded) { leave(ws, cfg, 'ground'); rig.onWall = false; return; }
  const depth = nearestFace(world, _head, cfg.wallReach, _n);
  if (!(depth > 0)) {
    ws.lostT += dt;
    if (ws.lostT >= cfg.wallGrace) { leave(ws, cfg, 'end'); rig.onWall = false; }
    return;
  }
  ws.lostT = 0;
  if (_n.y > cfg.wallSlope) {
    // the nearest face is the roof above the wall top: climbed / ran over the edge → onto the roof
    if (v.y < cfg.crestHop) v.y = cfg.crestHop;
    set(ws.crestN, -ws.n.x, 0, -ws.n.z); ws.crestT = cfg.crestTime;
    leave(ws, cfg, 'crest'); rig.onWall = false; return;
  }
  if (_n.y < -cfg.wallSlope) { leave(ws, cfg, 'ceiling'); rig.onWall = false; return; }
  // follow the face (an outside corner turns it): turn the horizontal velocity with it — slowly
  // round the corner; too fast to turn that tight (> wallCornerAccel) = you fly on past it
  const nh = Math.hypot(_n.x, _n.z); _n.x /= nh; _n.z /= nh; _n.y = 0;
  const c = ws.n.x * _n.x + ws.n.z * _n.z, s = ws.n.x * _n.z - ws.n.z * _n.x;
  if (Math.hypot(v.x, v.z) * Math.atan2(Math.abs(s), c) / dt > cfg.wallCornerAccel) { leave(ws, cfg, 'corner'); rig.onWall = false; return; }
  if (c < 0.99999) { const vx = v.x, vz = v.z; v.x = vx * c - vz * s; v.z = vx * s + vz * c; }
  copy(ws.n, _n);
  // leaving: pushed off, or a web pulls you away from the wall
  const vOut = dot(v, ws.n);
  if (vOut > cfg.wallLeaveSpeed) { leave(ws, cfg, 'push'); rig.onWall = false; return; }
  if (pullsAway(ws.n)) { leave(ws, cfg, 'web'); rig.onWall = false; return; }
  rig.onWall = true;
  // no speed into the wall; keep the head wallClearance off it (eased, never a jump)
  if (vOut < 0) addScaled(v, v, ws.n, -vOut);
  const gap = cfg.wallReach - depth, err = gap - cfg.wallClearance;
  const step = Math.max(-cfg.wallHoldSpeed * dt, Math.min(cfg.wallHoldSpeed * dt, err));
  addScaled(rig.position, rig.position, ws.n, -step);
  // up fades like a jump; down is caught (you grab the wall: no slide); sideways (no web on,
  // SpidyVR): a run fades slowly, a walk comes to rest
  if (v.y > 0) v.y = Math.max(0, v.y - cfg.wallUpBrake * dt);
  else if (v.y < 0) v.y = Math.min(0, v.y + cfg.wallDownBrake * dt);
  const sp = Math.hypot(v.x, v.z);
  if (sp > 1e-6 && !webbed) {
    const slower = sp > cfg.wallRunSpeed ? sp - cfg.wallRunBrake * dt : sp * Math.exp(-cfg.wallStopRate * dt) - cfg.wallStopBrake * dt;
    const k = Math.max(0, slower) / sp; v.x *= k; v.z *= k;
  }
}
