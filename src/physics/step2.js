// ROPE2 frame + physics step (PURE) — v28. step.js calls these when cfg.webModel === 'rope2';
// the legacy path in step.js is unchanged. Order per fixed step:
//   gravity/drag (no gravity on a wall) → rope wrapping → rope solver (one or two webs, held by
//   the hands) → yank push → release fade → wall → ground skim → body collision.
// Velocity is changed only by: gravity/drag, the rope solver, the yank push, the release fade, the
// wall and the skim — each bounded.

import { v3, set, copy, sub, len, addScaled } from './vec.js';
import { integrateBody, collideBody } from './locomotion.js';
import { updateWrap, ropePivot } from './ropeWrap.js';
import { solveRopes, detectYank } from './rope.js';
import { createWallState, wallStep } from './wall.js';
import { groundSkim } from './ground.js';

export function createRope2State() {
  return {
    handFrom: [v3(), v3()], handTo: [v3(), v3()], handOk: [false, false],
    rates: [v3(), v3()], holds: [v3(), v3()], relPrev: [v3(), v3()], relOk: [false, false], grips: [0, 0],
    stepIdx: 0, stepN: 1,
    yank: null,        // { left, total, T, webs: [i…], age } push toward the web spot(s) in progress
    yankEvent: -1,     // set for one frame when a yank fires: 0/1 = that hand, 2 = both
    wall: createWallState(),
  };
}

const _rel = v3(), _tp = v3(), _hw = v3(), _d = v3(), _off = v3();

/** Per rendered frame (before Gorilla + physics): hand points, hand speeds, yank detection. */
export function rope2Frame(s, frameDt, nSteps) {
  const { cfg, hands, webs } = s, r = s.r2;
  r.stepIdx = 0; r.stepN = Math.max(1, nSteps);
  r.yankEvent = -1;
  for (let i = 0; i < hands.length; i++) {
    const h = hands[i];
    copy(r.handFrom[i], r.handTo[i]);
    if (h.connected) {
      // the hand point, kept within an arm's reach of the head (tracking glitches can't fling you)
      sub(_off, h.gripPos, s.headLocal);
      const a = len(_off);
      if (a > cfg.ropeArmReach) addScaled(_off, s.headLocal, _off, cfg.ropeArmReach / a); else copy(_off, h.gripPos);
      if (!r.handOk[i]) { copy(r.handFrom[i], _off); r.handOk[i] = true; }
      copy(r.handTo[i], _off);
    } else if (!r.handOk[i]) {
      // no controller (yet): the rope holds the chest
      set(r.handTo[i], s.headLocal.x, s.headLocal.y - cfg.chestOffset, s.headLocal.z); copy(r.handFrom[i], r.handTo[i]);
    }
    // a tracking jump (or lost tracking): the hand point jumps with no speed (rope pays out/in)
    sub(_d, r.handTo[i], r.handFrom[i]);
    const jump = len(_d) > cfg.handTeleportDistance || !h.connected || !(frameDt > 0);
    if (jump) { copy(r.handFrom[i], r.handTo[i]); set(r.rates[i], 0, 0, 0); }
    else {
      // the hand's speed, eased over ropeHandSmooth (an arm can't go from still to fast in one frame;
      // tracking noise would otherwise jolt the rope)
      let rx = _d.x / frameDt, ry = _d.y / frameDt, rz = _d.z / frameDt;
      const sp = Math.hypot(rx, ry, rz);
      if (sp > cfg.handVelocityCap) { const k = cfg.handVelocityCap / sp; rx *= k; ry *= k; rz *= k; }
      const a = 1 - Math.exp(-frameDt / cfg.ropeHandSmooth), q = r.rates[i];
      set(q, q.x + (rx - q.x) * a, q.y + (ry - q.y) * a, q.z + (rz - q.z) * a);
    }
    // a web hand does not touch walls/floors Gorilla-style (it holds the web); the free hand does
    h.webHeld = webs[i].active;
    r.grips[i] = webs[i].active && h.connected ? h.grip : 0;   // grip on a web hand = reel in
    // YANK: hand relative to the head (room walking / head turns don't count)
    set(_rel, h.gripPos.x - s.headLocal.x, h.gripPos.y - s.headLocal.y, h.gripPos.z - s.headLocal.z);
    if (h.connected && r.relOk[i] && webs[i].active && !jump && (webs[i].age || 0) >= cfg.yankArmDelay) {
      sub(_d, _rel, r.relPrev[i]);
      const p = ropePivot(webs[i]);
      set(_hw, s.rig.position.x + h.gripPos.x, s.rig.position.y + h.gripPos.y, s.rig.position.z + h.gripPos.z);
      sub(_tp, p, _hw);
      const imp = detectYank(webs[i], _d, _tp, frameDt, cfg);
      if (imp > 0) startYank(s, i, imp);
    }
    copy(r.relPrev[i], _rel); r.relOk[i] = h.connected;
  }
  if (r.yank) r.yank.age += frameDt;
}

/** After Gorilla hands (per frame): is a hand on a wall? (starts the wall stick) */
export function rope2HandsOnWall(s) {
  let on = false;
  for (const h of s.hands) if (h.contact && Math.abs(h.normal.y) < s.cfg.wallSlope) on = true;
  s.rig.handOnWall = on;
}

function startYank(s, i, imp) {
  const r = s.r2, cfg = s.cfg, y = r.yank;
  if (y && y.age <= cfg.yankPairWindow && y.webs.length === 1 && y.webs[0] !== i) {
    // both hands within the window: one push toward the middle of the two webs, same cap
    const total = Math.min(cfg.yankMaxImpulse, y.total + imp);
    y.left += total - y.total; y.total = total; y.webs = [0, 1];
    r.yankEvent = 2;
    return;
  }
  r.yank = { left: imp, total: imp, T: cfg.yankTime, webs: [i], age: 0 };
  r.yankEvent = i;
}

/** One fixed physics step (rope2). */
export function physicsStep2(s, dt) {
  const { rig, webs, world, cfg } = s, r = s.r2;
  r.stepIdx++;
  const f = Math.min(1, r.stepIdx / r.stepN);
  for (let i = 0; i < 2; i++) {
    const a = r.handFrom[i], b = r.handTo[i];
    set(r.holds[i], a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f, a.z + (b.z - a.z) * f);
  }
  rig.webPull = webs[0].taut || webs[1].taut;
  integrateBody(rig, cfg, dt);                         // (no gravity while on a wall: rig.onWall)
  for (let i = 0; i < webs.length; i++) {
    if (!webs[i].active) continue;
    set(_hw, rig.position.x + r.holds[i].x, rig.position.y + r.holds[i].y, rig.position.z + r.holds[i].z);
    updateWrap(webs[i], _hw, world.grid, cfg);          // rope bends round building corners
  }
  const free = !rig.grounded && !r.wall.on;
  solveRopes(webs, rig, r.holds, r.rates, cfg, dt, free, r.grips);
  // yank: one push toward the web spot(s), spread over yankTime (no one-frame kick); web stays on
  if (r.yank) {
    const y = r.yank;
    let dx = 0, dy = 0, dz = 0;
    for (const k of y.webs) if (webs[k].active) { const p = ropePivot(webs[k]); dx += p.x - rig.position.x - r.holds[k].x; dy += p.y - rig.position.y - r.holds[k].y; dz += p.z - rig.position.z - r.holds[k].z; }
    const l = Math.hypot(dx, dy, dz);
    // let go of the web during the yank = you fly on toward the spot with what it gave you so far
    // (the direction is kept from the last step)
    if (l > 1e-6) { y.dx = dx / l; y.dy = dy / l; y.dz = dz / l; }
    // (the push waits while a yanked web is still in its soft catch: the two never add up)
    const catching = y.webs.some((k) => webs[k].active && webs[k].catching);
    if (y.dx !== undefined && y.left > 0 && !catching) {
      const dv = Math.min(y.left, y.total / y.T * dt);
      rig.velocity.x += y.dx * dv; rig.velocity.y += y.dy * dv; rig.velocity.z += y.dz * dv;
      y.left -= dv;
    }
    if (!(y.left > 1e-9)) r.yank = null;
  }
  // a released web's last pull fades out (releaseRope)
  if (rig.relLeft > 0) {
    const k = Math.min(rig.relLeft, dt) / cfg.ropeReleaseFade;
    // linear fade: the pull's strength goes from full to 0 over ropeReleaseFade
    const strength = rig.relLeft / cfg.ropeReleaseFade;
    rig.velocity.x += rig.relPull.x * strength * dt; rig.velocity.y += rig.relPull.y * strength * dt; rig.velocity.z += rig.relPull.z * strength * dt;
    rig.relLeft -= dt;
    if (rig.relLeft <= 0 || k <= 0) { rig.relLeft = 0; set(rig.relPull, 0, 0, 0); }
  }
  // walls (stick / run / corners / crest / leave)
  wallStep(r.wall, rig, s.headLocal, world, cfg, dt, (n) => {
    for (let i = 0; i < webs.length; i++) {
      const w = webs[i];
      if (!w.active || !w.taut) continue;
      const p = ropePivot(w);
      const out = (p.x - rig.position.x - r.holds[i].x) * n.x + (p.z - rig.position.z - r.holds[i].z) * n.z;
      if (out > cfg.wallWebLeaveDist) return true;
    }
    return false;
  }, webs[0].active || webs[1].active);
  // ground skim (only while a tight web holds you from above)
  let fromAbove = false;
  for (let i = 0; i < webs.length; i++) {
    const w = webs[i];
    if (w.active && w.taut && ropePivot(w).y > rig.position.y + s.headLocal.y) fromAbove = true;
  }
  groundSkim(rig, world, cfg, dt, fromAbove);
  collideBody(rig, s.headLocal, world, cfg);
}
