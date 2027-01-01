// The whole player simulation for one frame (PURE). Used by main.js AND the Node tests, so the
// tests exercise exactly what runs on the headset.
//
// state = { rig, hands:[left,right], webs:[left,right], world, cfg, headLocal:{x,y,z}, accumulator }
// Order per fixed step: gravity/drag/integrate → webs (rope + reel) → hands (push) → body collision.

import { blastStep } from './blast.js';
import { v3, set, copy, len, scale } from './vec.js';
import { updateHandTracker } from './handTracker.js';
import { integrateBody, collideBody } from './locomotion.js';
import { createGorillaState, gorillaHands } from './gorilla.js';
import { applyWeb, pullInput, yankBack, zipThrowSpeed, zipPlanTime, zipSolve, zipPush, detachWeb } from './web.js';
import { updateWrap } from './ropeWrap.js';
import { raycast } from './collision.js';
import { featureOn, effectiveConfig, gorillaConfig } from './features.js';
import { truePull, groundPull, middleAccel } from './trueWeb.js';
import { goStep, tugStep } from './goTo.js';
import { haulSpeed, haulWant, haulStep, haulShare } from './handAim.js';
import { createMomentum, momentumStep } from './momentum.js';
import { sideOpen } from './circleWeb.js';
import { placePivot, clampSwingLength, slackWeb, releaseWeb, carryOn, nextWeb, turnMeant } from './web.js';

export function createSimState(rig, hands, webs, world, cfg) {
  cfg = effectiveConfig(cfg);   // v30: the config + the values of every feature that is on (v27 mode: unchanged)
  return { rig, hands, webs, world, cfg,
    cfgG: gorillaConfig(cfg),   // v30 gorilla1210: the 12-10 Gorilla settings, used while no web is involved (null = off)
    webMode: false,             // a web is (or was, until you land / plant a hand) carrying you: web physics
    bodyCfg: cfg,               // settings for gravity / body / Gorilla hands this frame (cfgG or cfg)
    nextEvent: -1, nextFrom: v3(),   // v54 webNext: this hand's held web shot on (one frame), and where it was stuck
    roofPull: null, easeBuf: v3(), easeA: 0,   // v54 pullRoof / pullEase
    handPull: null,             // v30 pullHand: a push in progress { x, y, z, dv, t, T }
    climbOver: null,            // v36 pullClimb: { nx, nz, roofY, t } — carry over the roof edge once you clear it
    pvel: [v3(), v3()], ppk: [0, 0],   // hand velocity at the peak of a pull-back (its direction = the push)
    dropped: [v3(), v3()], dropEvent: -1,   // where a let-go web was stuck (visual: it falls away); event for one frame
    headLocal: v3(0, 1.6, 0), accumulator: 0, planted: 0, pulls: [0, 0],
    renderPos: v3(rig.position.x, rig.position.y, rig.position.z),   // where to DRAW the rig this frame (see runFrame)
    gorilla: createGorillaState(cfg.handVelocitySmoothingFrames),
    zipPending: -1, zipPendingT: 0, zipPendingBack: 0,    // a pull-back waiting a moment for the other hand (two-web throw)
    zip: null,         // a throw in progress: { target, tLeft, push (s left), dvLeft, accel }
    zipArrive: null,   // after a throw at the middle of a wall: { wx, wz, t } soft arrival at that wall
    zipGhostT: 0,      // s: hands slide (don't stop you) right after a throw
    zipEvent: -1,      // set for one frame when a pull-back acts: 0/1 = that hand, 2 = both (sounds/haptics)
    zipKind: '',       // ...'throw' (looked at the web) or 'swing' (looked away: pull along the swing)
    headFwd: v3(0, 0, -1),   // where the head looks (world, unit) — set by main.js every frame
    swingPull: null,         // a pull along the swing in progress: { dv, t, T, webs: [i…] }
    // debug speed ledger (v29, READ-ONLY): how hard each part of the movement changed your velocity,
    // m/s², smoothed over ~0.25 s. Shown on the wrist HUD. Only reads rig.velocity, never writes it.
    ledger: cfg.debugLedger ? createLedger() : null };
}

const LEDGER_KEYS = ['grav', 'web', 'pull', 'rel', 'hit', 'hand'];
function createLedger() {
  const L = { sum: {} };
  for (const k of LEDGER_KEYS) { L[k] = 0; L.sum[k] = 0; }
  return L;
}
const _lv = v3();
/** Ledger: remember the velocity now (copy only). */
function mark(s) { if (s.ledger) { const v = s.rig.velocity; _lv.x = v.x; _lv.y = v.y; _lv.z = v.z; } }
/** Ledger: book how much the velocity changed since mark() to `key` (copy only), then mark again. */
function book(s, key) {
  const L = s.ledger; if (!L) return;
  const v = s.rig.velocity;
  L.sum[key] += Math.hypot(v.x - _lv.x, v.y - _lv.y, v.z - _lv.z);
  _lv.x = v.x; _lv.y = v.y; _lv.z = v.z;
}
/** Ledger: once per frame, turn this frame's velocity changes into smoothed m/s². */
function settleLedger(L, frameDt) {
  if (!L || !(frameDt > 0)) return;
  const k = Math.min(1, frameDt / 0.25);
  for (const key of LEDGER_KEYS) { L[key] += (L.sum[key] / frameDt - L[key]) * k; L.sum[key] = 0; }
}

const _chest = v3(), _rel = v3();
const _co = v3(), _cd = v3(), _chit = { t: 0, boxIndex: -2, normal: v3(), point: v3() };
const len3 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const _wd = v3(), _wh = { point: v3(), normal: v3(), t: 0, boxIndex: -1 };

/**
 * WALL ASSIST while swinging on a web stuck to a wall (v18, the brief's "optional collision
 * assistance"). A pendulum on a wall point carries you INTO that wall when you swing at it at an
 * angle (the Quest video: a slow drift, then face-first into the wall). If that same wall is really
 * in front of you (raycast), only your speed INTO it is limited to what you could stop in the gap
 * left (≤ swingWallBrake m/s²), so you reach it at swingWallTouchSpeed (a soft touch, then gravity
 * holds you against it — v19: it used to stop you swingWallMargin 1.2 m off it). Speed along the wall and up/down
 * is untouched, so you curve along the wall instead of crashing. Not while zipping to the web spot
 * (that has its own arrival). swingWallBrake 0 = off (pure physics).
 */
function wallAssist(web, rig, chest, grid, cfg, dt) {
  if (!web.active || web.zip || !(cfg.swingWallBrake > 0) || Math.abs(web.normal.y) > 0.5) return;
  const nh = Math.hypot(web.normal.x, web.normal.z);
  if (nh < 1e-6) return;
  const wx = web.normal.x / nh, wz = web.normal.z / nh, v = rig.velocity;
  const vInto = -(v.x * wx + v.z * wz);
  if (vInto <= 0) return;
  // Hanging / slow: a soft touch, gravity then holds you on the wall. Swinging fast along it: you
  // keep swingWallFastMargin off it (no grazing the wall at swing speed). Blended in between.
  const along = Math.hypot(v.x + wx * vInto, v.z + wz * vInto);
  const f = Math.min(1, Math.max(0, (along - 3) / 5));
  const vTouch = (cfg.swingWallTouchSpeed || 0) * (1 - f);
  const margin = cfg.swingWallMargin + ((cfg.swingWallFastMargin ?? cfg.swingWallMargin) - cfg.swingWallMargin) * f;
  brakeIntoWall(rig, chest, wx, wz, vTouch, margin, cfg.swingWallBrake, grid, dt);
}

/** Limit your speed into the wall with outward normal (wx, 0, wz) — if that wall is really ahead
 *  (raycast) — to what brake m/s² can stop in the gap left minus margin, arriving at vTouch. */
function brakeIntoWall(rig, chest, wx, wz, vTouch, margin, brake, grid, dt) {
  const v = rig.velocity, vInto = -(v.x * wx + v.z * wz);
  if (vInto <= vTouch) return;
  const range = vInto * vInto / (2 * brake) + margin + 1;
  set(_wd, -wx, 0, -wz);
  if (!raycast(grid, chest, _wd, range, null, _wh)) return;
  if (_wh.normal.x * wx + _wh.normal.z * wz < 0.9) return;   // a different wall
  const vMax = Math.sqrt(vTouch * vTouch + 2 * brake * Math.max(0, _wh.t - margin));
  if (vInto > vMax) { const cut = Math.min(vInto - vMax, 2 * brake * dt); v.x += wx * cut; v.z += wz * cut; }
}

/**
 * Where a throw toward this web should take you (v21, the user's rule "depends on the spot"):
 *  • a roof, or a wall spot with the roof edge within zipEdgeHeight above it → OVER: aim
 *    zipOverClear above the edge, you keep flying up and over onto the roof (clip 3, 14 s);
 *  • the middle of a wall → WALL: aim just off the spot (zipWallStandoff) and arrive softly.
 * Writes the target into out; returns 'over' or 'wall'.
 */
const _o = v3();
export function zipTarget(web, grid, cfg, out, from = null) {
  const p = web.visualAnchor, nm = web.normal, nh = Math.hypot(nm.x, nm.z);
  if (nm.y > 0.5 && from) {
    // a roof spot: aim just over the roof's NEAR edge (the wall between you and the spot, found
    // with a ray at just under roof height) — you clear it still rising and land on the roof
    const hx = p.x - from.x, hz = p.z - from.z, hl = Math.hypot(hx, hz);
    if (hl > 1e-3) {
      set(_o, from.x, p.y - 0.3, from.z); set(_wd, hx / hl, 0, hz / hl);
      if (raycast(grid, _o, _wd, hl, null, _wh) && _wh.t < hl - 0.5) {
        set(out, _wh.point.x + _wd.x * 0.5, p.y + cfg.zipOverClear, _wh.point.z + _wd.z * 0.5);
        return 'over';
      }
    }
  }
  if (nm.y > 0.5 || nh < 1e-6) { set(out, p.x, p.y + cfg.zipOverClear, p.z); return nm.y > 0.5 ? 'over' : 'wall'; }
  const wx = nm.x / nh, wz = nm.z / nh;
  set(_wd, -wx, 0, -wz);
  for (let h = 0.5; h <= cfg.zipEdgeHeight + 1e-6; h += 0.5) {
    set(_o, p.x + wx * 0.6, p.y + h, p.z + wz * 0.6);
    if (!raycast(grid, _o, _wd, 1.2, null, _wh)) {          // the wall ends below this height: an edge
      set(out, p.x + wx * 0.3, p.y + h - 0.25 + cfg.zipOverClear, p.z + wz * 0.3);
      return 'over';
    }
  }
  set(out, p.x + wx * cfg.zipWallStandoff, p.y, p.z + wz * cfg.zipWallStandoff);
  return 'wall';
}

const _tA = v3(), _tB = v3();
/**
 * A pull-back of a web hand (v23, the user: "if I'm looking at the web it pulls me to the place; if
 * I'm not looking at it, it pulls me straight to keep the swing"; seen in BattleGlide, e.g. VIDEO 3
 * SWINGS 6–10 s looking up at the web = up to it, 2–5 s looking down the street = swing on):
 *  • looking at the web (within zipLookAngle) → the THROW to the web spot (zipThrow below);
 *  • looking elsewhere → a smooth push along the swing, web kept (swing pull).
 */
const _lk = v3();
const _zt = v3();
/** v27: a throw at the MIDDLE of a wall face (no roof / edge to go over) while you're moving along
 *  that wall: it would stop you dead against the wall and let go of the web, so you slide down to the
 *  street (Quest video 2026-12-13 13:11). Moving faster than zipWallSwingSpeed along the wall → no throw. */
function wallThrowMidSwing(s, i, both) {
  const { webs, rig, cfg } = s;
  if (!(cfg.zipWallSwingSpeed > 0)) return false;
  for (const k of both ? [i, 1 - i] : [i]) {
    if (zipTarget(webs[k], s.world.grid, cfg, _zt, _chest) !== 'wall') continue;
    const n = webs[k].normal, nh = Math.hypot(n.x, n.z); if (nh < 0.5) continue;
    const v = rig.velocity, nx = n.x / nh, nz = n.z / nh, vn = v.x * nx + v.z * nz;
    const along = Math.hypot(v.x - nx * vn, v.z - nz * vn);
    if (along > cfg.zipWallSwingSpeed && along > Math.abs(vn)) return true;   // going ALONG the wall (a wall ahead still throws)
  }
  return false;
}

/** v51 pullReal: how your body turns (rad/s, level) and moves, averaged over the same 3 frames as the hand tracker. */
function bodyMotion(s, dt) {
  const f = s.headFwd, h = s.headLocal, yaw = Math.hypot(f.x, f.z) > 0.3 ? Math.atan2(f.x, -f.z) : null;
  const b = s.body || (s.body = { yaw: null, x: h.x, y: h.y, z: h.z, q: [], w: 0, vx: 0, vy: 0, vz: 0 });
  if (!(dt > 0)) return;
  let d = yaw == null || b.yaw == null ? 0 : yaw - b.yaw; d -= 2 * Math.PI * Math.round(d / (2 * Math.PI));
  const e = b.q.length >= s.hands[0].tracker.frames ? b.q.shift() : {};
  e.w = d / dt; e.x = (h.x - b.x) / dt; e.y = (h.y - b.y) / dt; e.z = (h.z - b.z) / dt; b.q.push(e);
  b.yaw = yaw; b.x = h.x; b.y = h.y; b.z = h.z; b.w = b.vx = b.vy = b.vz = 0;
  if (s.cfg.aimPullFrames && featureOn(s.cfg, 'circleWeb')) for (let i = 0; i < 2; i++) {   // v71 armTrue: the hand as your body sees it (turned back by your own turn), so turning round is never an arm movement
    const g = s.hands[i], a = (b.arms || (b.arms = [{ n: 0, q: [] }, { n: 0, q: [] }]))[i], y = yaw == null ? a.y || 0 : yaw, c = Math.cos(y), n = Math.sin(y), x = g.gripPos.x - h.x, z = g.gripPos.z - h.z, r = x * c + z * n, f = x * n - z * c, u = g.gripPos.y - h.y;
    if (!g.connected) { a.n = 0; a.q.length = 0; continue; }
    if (a.n) { const o = a.q.length >= s.cfg.aimPullFrames ? a.q.shift() : {}; o.r = (r - a.r) / dt; o.f = (f - a.f) / dt; o.u = (u - a.u) / dt; a.q.push(o); }
    a.n = 1; a.r = r; a.f = f; a.u = u; a.y = y;
  }
  for (const k of b.q) { b.w += k.w / b.q.length; b.vx += k.x / b.q.length; b.vy += k.y / b.q.length; b.vz += k.z / b.q.length; }
}
/** The hand's velocity without what turning / moving your body gives it (what your arm itself does). */
const _arm = v3();
function armVelocity(s, hand) {
  if (s.cfg.aimPullFrames && s.body.arms) {
    const a = s.body.arms[hand === s.hands[1] ? 1 : 0], c = Math.cos(a.y || 0), n = Math.sin(a.y || 0), m = a.q.length || 1; let r = 0, f = 0, u = 0;
    for (const o of a.q) { r += o.r / m; f += o.f / m; u += o.u / m; }
    const l = Math.hypot(r, f, u), k = l > s.cfg.handVelocityCap ? s.cfg.handVelocityCap / l : 1;
    return set(_arm, (r * c + f * n) * k, u * k, (r * n - f * c) * k);
  }
  const b = s.body, v = hand.tracker.velocity, rx = hand.gripPos.x - s.headLocal.x, rz = hand.gripPos.z - s.headLocal.z;
  return set(_arm, v.x - b.vx + b.w * rz, v.y - b.vy, v.z - b.vz - b.w * rx);
}

/** v65 pullAim360: in the air the pull goes where your hand hauls (handAim.js). */
const aimPullOn = (s) => featureOn(s.cfg, 'pullAim360') && featureOn(s.cfg, 'circleWeb') && !s.rig.grounded;
const _wd1 = v3();
function webDir(s, k, out) { const q = s.webs[k].visualAnchor, x = q.x - _chest.x, y = q.y - _chest.y, z = q.z - _chest.z, l = Math.hypot(x, y, z) || 1; return set(out, x / l, y / l, z / l); }
function startHaul(s, i, back, both) {
  const { rig, webs, cfg } = s, arm = armVelocity(s, s.hands[i]), d = webDir(s, i, _wd1), al = Math.hypot(arm.x, arm.y, arm.z) || 1;
  const from = -(arm.x * d.x + arm.y * d.y + arm.z * d.z) / al;
  // hauled straight back at a web by a roof edge: onto that roof, as before
  if (webs[i].active && from > 0.8 && featureOn(cfg, 'pullRoof') && roofAim(s, webs[i].visualAnchor, both ? webs[1 - i].visualAnchor : webs[i].visualAnchor, webs[i].normal, both)) return false;
  const was = s.handPull && s.handPull.aim360 ? s.handPull : null;
  const p = s.handPull = { aim360: true, hands: both ? [i, 1 - i] : [i], hand: { x: arm.x * 0.03, y: arm.y * 0.03, z: arm.z * 0.03 }, v0: { ...rig.velocity }, peak: back, offHands: [], want: v3(), mid: v3(), given: v3(), t: 0, over: false };
  for (const k of p.hands) webs[k].pullReady = false;
  if (was) for (const a of ['x', 'y', 'z']) p.mid[a] = cfg.aimPullHit ? was.mid[a] : was.mid[a] - was.given[a];   // goes on from the one before without a jerk
  // v69: what the haul before still had to give is not lost: the new one starts from there
  if (cfg.aimPullFull && was) { p.rest = { x: was.want.x - was.given.x, y: was.want.y - was.given.y, z: was.want.z - was.given.z }; p.v0.x += p.rest.x; p.v0.y += p.rest.y; p.v0.z += p.rest.z; }
  if (cfg.aimPullFull) p.quiet = true;   // v69 pullFlow: it starts with the first cm of the hand; felt and heard (and the web goes loose) once it is a real haul (followHaul)
  aimHaul(s, p);
  if (!p.quiet) realHaul(s, p);
  return true;
}
function realHaul(s, p) { p.quiet = false; s.zipGhostT = Math.max(s.zipGhostT, s.cfg.aimPullTime + 0.2); s.zipEvent = p.hands.length > 1 ? 2 : p.hands[0]; s.zipKind = 'swing'; }
/** Where this haul takes you, from everything the hand has done so far. */
const _wm = v3(), _came = v3();
function aimHaul(s, p) {
  const { cfg, webs, rig } = s; set(_wm, 0, 0, 0); let n = 0, fl = 0, drop = 0, lx = 0, lz = 0;
  for (const k of p.hands) { const d = webDir(s, k, _wd1), a = webs[k].visualAnchor; _wm.x += d.x; _wm.y += d.y; _wm.z += d.z; n++; if (webs[k].floor) { fl++; drop += rig.position.y - a.y; lx += a.x - _chest.x; lz += a.z - _chest.z; } }
  const l = Math.hypot(_wm.x, _wm.y, _wm.z) || 1; _wm.x /= l; _wm.y /= l; _wm.z /= l;
  haulWant(cfg, p.v0, p.hand, p.peak, _wm, s.headFwd, p.hands.length > 1, fl === n ? { drop: drop / n, level: Math.hypot(lx, lz) / n } : null, p.want, cfg.aimPullBack && webs[p.hands[0]].age < cfg.aimPullBackFor ? set(_came, webs[p.hands[0]].cameX, 0, webs[p.hands[0]].cameZ) : null);
  if (cfg.aimPullFull) {
    const q = haulShare(cfg, Math.hypot(p.hand.x, p.hand.y, p.hand.z) / p.hands.length, p.peak); scale(p.want, p.want, q); if (p.rest) { p.want.x += p.rest.x; p.want.y += p.rest.y; p.want.z += p.rest.z; }
    if (p.quiet && q > cfg.aimPullReal) realHaul(s, p);
  }
}
/** Each frame: follow the hand while it still hauls (the other hand may join). */
function followHaul(s, dt) {
  const p = s.handPull, { cfg, webs } = s; if (!p || !p.aim360 || p.over) return;
  let going = false;
  for (let k = 0; k < 2; k++) {
    const w = webs[k], h = s.hands[k], mine = p.hands.includes(k); if (!h.connected || (!w.active && !mine) || (mine && w.active && w.hauledOff)) continue;   // v66: letting go in the middle of the haul does not cut it short
    const arm = armVelocity(s, h), e = haulSpeed(cfg, arm, webDir(s, k, _wd1));
    if (!mine) { if (p.t < 0.12 && e >= cfg.aimPullYank * 0.7 && w.pullReady) { p.hands.push(k); w.pullReady = false; } else continue; }
    if (e < cfg.aimPullYank * 0.5) continue;
    going = true; p.peak = Math.max(p.peak, e); p.hand.x += arm.x * dt; p.hand.y += arm.y * dt; p.hand.z += arm.z * dt;
  }
  if (going) aimHaul(s, p);
  if (!going || p.t >= cfg.aimPullTime) p.over = true;
  if (p.over && p.quiet) for (const k of p.hands) { webs[k].pullReady = true; webs[k].haulD = 0; }   // it never became a haul: the next one counts
}
/** v68 pullSharp (user: "when you're pulling, the web needs to fade away, not be connected"): as soon as the hand has really hauled
 *  (aimPullOff m, a twitch does not cost you your web), the web comes off it and fades. */
function hauledOff(s) {
  const p = s.handPull, { cfg, webs } = s; if (!p || !p.offHands || !cfg.aimPullHit) return;
  if (p.quiet) return;
  if (p.aim360 ? Math.hypot(p.hand.x, p.hand.y, p.hand.z) / p.hands.length < cfg.aimPullOff : p.t < 0.04) return;
  const off = (p.aim360 ? p.hands : p.offHands).filter((k) => webs[k].active && !webs[k].hauledOff);
  for (const k of off) { copy(s.dropped[k], webs[k].visualAnchor); detachWeb(webs[k]); webs[k].hauledOff = true; }
  if (off.length) { s.dropEvent = off.length === 2 ? 2 : off[0]; s.dropPull = true; }
}

/** v86 groundPull: true = this haul belongs to a web on the floor you stand on (or fly just above). */
function floorPull(s, i, back, both) {
  const { rig, webs, cfg } = s, ks = both ? [i, 1 - i] : [i], arm = armVelocity(s, s.hands[i]); let x = 0, z = 0;
  for (const k of ks) { const a = webs[k].visualAnchor; if (!webs[k].floor || Math.abs(rig.position.y - a.y) > cfg.floorPullStep) return false; x += (a.x - _chest.x) / ks.length; z += (a.z - _chest.z) / ks.length; }
  if (!rig.grounded) {   // skimming low: only a haul away from the spot, everything else goes where the hand goes (pullAim360)
    if (-(arm.x * x + arm.z * z) < 0.6 * Math.hypot(arm.x, arm.y, arm.z) * Math.hypot(x, z)) return false;
    if (back < cfg.truePullYank) return true;   // not yet a haul
  }
  const G = groundPull(cfg, rig.velocity, x, z, arm, back, both); if (!G) return rig.grounded;
  for (const k of ks) webs[k].pullReady = false;
  rig.glide = cfg.floorPullSlide;
  s.handPull = { offHands: ks, x: G.x, y: G.y, z: G.z, dv: G.dv, t: 0, T: cfg.floorPullTime, carry: true, front: false, c: cfg };
  s.zipGhostT = Math.max(s.zipGhostT, cfg.floorPullTime + 0.1); s.zipEvent = both ? 2 : i; s.zipKind = 'swing'; return true;
}

/** v57 trueWeb: haul the web hand back = a push toward the web, the web stays on (at a roof edge: onto that roof, as v54). */
function doTruePull(s, i, back, both) {
  if (featureOn(s.cfg, 'groundPull')) { const g = floorPull(s, i, back, both); if (g) return; }
  if (aimPullOn(s) && startHaul(s, i, back, both)) return;
  const { rig, webs, cfg } = s, ks = both ? [i, 1 - i] : [i], a = webs[i].visualAnchor, b = both ? webs[1 - i].visualAnchor : a;
  for (const k of ks) webs[k].pullReady = false;
  const roof = featureOn(cfg, 'pullRoof') ? roofAim(s, a, b, webs[i].normal, both) : null;
  if (roof) { doHandPull(s, i, back, both); return; }
  const dirs = ks.map((k) => { const q = webs[k].visualAnchor, x = q.x - _chest.x, y = q.y - _chest.y, z = q.z - _chest.z, l = Math.hypot(x, y, z) || 1; return { x: x / l, y: y / l, z: z / l }; });
  const arm = { x: 0, y: 0, z: 0 }; for (const k of ks) { arm.x += s.pvel[k].x; arm.y += s.pvel[k].y; arm.z += s.pvel[k].z; }
  const f = ks.every((k) => webs[k].floor) ? { drop: rig.position.y - (a.y + b.y) / 2, level: Math.hypot((a.x + b.x) / 2 - _chest.x, (a.z + b.z) / 2 - _chest.z) } : null;
  const P = truePull(cfg, rig.velocity, dirs, arm, back, rig.grounded, f && f.drop > -0.5 ? f : null);
  if (!P) return;
  for (const k of ks) if (webs[k].gotY != null) webs[k].got += P.dv * cfg.circleEarnPull;   // v64: speed you make with your own arm is earned: the web keeps carrying it
  const T = cfg.aimPullHit ? cfg.aimPullStand : cfg.truePullTime;
  if (cfg.aimPullHit && rig.grounded) {   // the web is gone after the haul: what it went on giving (along + up, the more the higher it is) is in the push
    const k = P.dv * cfg.aimPullStandMore, x = P.x * k, y = P.y * k + P.dv * cfg.aimPullStandUp * (0.5 + Math.max(0, dirs[0].y)), z = P.z * k, l = Math.hypot(x, y, z) || 1;
    P.x = x / l; P.y = y / l; P.z = z / l; P.dv = l;
  }
  s.handPull = { offHands: ks, x: P.x, y: P.y, z: P.z, dv: P.dv, t: 0, T, carry: rig.grounded, front: false, c: cfg };
  s.zipGhostT = Math.max(s.zipGhostT, cfg.truePullTime + 0.1);
  s.zipEvent = both ? 2 : i; s.zipKind = 'swing';
}

/** v57: along a street, a gentle push toward its middle (not while a web beside you takes you round a cut), and wallFlow. A turn only. */
function trueSteer(s, dt) {
  const { rig, cfg } = s, v = rig.velocity, hv = Math.hypot(v.x, v.z);
  let want = 0;
  if (!rig.grounded && s.webMode && hv > cfg.trueCenterSpeed && !s.handPull && !s.roofPull && !s.webs.some((w) => w.active && (w.cut > 0.3 || w.zip))) {
    const tx = v.x / hv, tz = v.z / hv, side = (sg) => { set(_co, _chest.x, _chest.y, _chest.z); set(_cd, -tz * sg, 0, tx * sg); return raycast(s.world.grid, _co, _cd, cfg.trueCenterReach, null, _chit) && Math.abs(_chit.normal.x * _cd.x + _chit.normal.z * _cd.z) > 0.8 ? _chit.t : null; };
    want = middleAccel(cfg, side(-1), side(1), 0);
  }
  if (featureOn(cfg, 'wallFlow')) { const away = wallFlow(s, hv); if (away) want = away; }
  s.steerA = (s.steerA || 0) + (want - (s.steerA || 0)) * Math.min(1, dt / cfg.steerEase);
  if (Math.abs(s.steerA) < 0.02 || hv < 1) return;
  const q = s.steerA / hv * dt, c = Math.cos(q), n = Math.sin(q), vx = v.x;
  v.x = vx * c - v.z * n; v.z = v.z * c + vx * n;
}

function doPullBack(s, i, back, both) {
  const { webs, cfg } = s;
  if (featureOn(cfg, 'trueWeb')) { doTruePull(s, i, back, both); return; }
  if (featureOn(cfg, 'pullHand')) { doHandPull(s, i, back, both); return; }
  const a = webs[i].visualAnchor, b = both ? webs[1 - i].visualAnchor : a;
  set(_lk, (a.x + b.x) / 2 - _chest.x, (a.y + b.y) / 2 - (_chest.y + cfg.chestOffset), (a.z + b.z) / 2 - _chest.z);
  const l = Math.hypot(_lk.x, _lk.y, _lk.z) || 1, h = s.headFwd;
  const cosA = (_lk.x * h.x + _lk.y * h.y + _lk.z * h.z) / l;
  if (!cfg.swingPull || (cosA >= Math.cos(cfg.zipLookAngle * Math.PI / 180) && !wallThrowMidSwing(s, i, both))) { doZip(s, i, back, both); s.zipKind = 'throw'; return; }
  const dv = Math.min(cfg.swingPullMax * (both ? cfg.zipTwoWebScale : 1),
    (cfg.swingPullMin + Math.max(0, back - cfg.zipYankMin) * cfg.swingPullPerYank) * (both ? cfg.zipTwoWebScale : 1));
  s.swingPull = { dv, t: 0, T: cfg.swingPullTime, webs: both ? [0, 1] : [i] };
  s.zipEvent = both ? 2 : i; s.zipKind = 'swing';
}

/**
 * One physics step of a swing pull: push along the swing — your velocity with the part along the rope
 * taken out (so it never yanks you toward the web or away from it); when you're nearly still, the way
 * you look (level), with the rope part taken out. Smooth: acceleration follows a sine bump over T
 * (0 → peak → 0), total dv. Stops if the web is let go.
 */
const _sp = v3();
function swingPullStep(s, dt) {
  const p = s.swingPull, { rig, webs, cfg } = s, v = rig.velocity;
  const w = webs[p.webs[0]];
  if (!w.active || p.t >= p.T) { s.swingPull = null; return; }
  let rx = 0, ry = 0, rz = 0, n = 0;
  for (const k of p.webs) if (webs[k].active) { rx += webs[k].anchor.x - _chest.x; ry += webs[k].anchor.y - _chest.y; rz += webs[k].anchor.z - _chest.z; n++; }
  const rl = Math.hypot(rx, ry, rz) || 1; rx /= rl; ry /= rl; rz /= rl;
  const vr = v.x * rx + v.y * ry + v.z * rz;
  set(_sp, v.x - rx * vr, v.y - ry * vr, v.z - rz * vr);
  if (Math.hypot(_sp.x, _sp.y, _sp.z) < cfg.swingPullMinDirSpeed) {
    const h = s.headFwd, hl = Math.hypot(h.x, h.z) || 1;
    set(_sp, h.x / hl, 0, h.z / hl);
    const d = _sp.x * rx + _sp.y * ry + _sp.z * rz;
    set(_sp, _sp.x - rx * d, _sp.y - ry * d, _sp.z - rz * d);
  }
  const sl = Math.hypot(_sp.x, _sp.y, _sp.z);
  const t0 = p.t, t1 = Math.min(p.T, p.t + dt);
  p.t = t1;
  if (sl < 1e-6) return;
  // ∫ sine bump over [t0, t1]: dv · (cos(πt0/T) − cos(πt1/T)) / 2
  const k = p.dv * (Math.cos(Math.PI * t0 / p.T) - Math.cos(Math.PI * t1 / p.T)) / 2 / sl;
  v.x += _sp.x * k; v.y += _sp.y * k; v.z += _sp.z * k;
}

/**
 * v43 swingJump: let go of the web(s) (the normal release: lift when rising, boost) and launch. Direction = the way you
 * fly + swingJumpSteer × where you look (level) + swingJumpUp; swingJumpTurn of the off-direction part of your speed is
 * TURNED onto it (speed kept, like pullAim), then swingJumpBoost m/s is added, all front-loaded over swingJumpTime.
 */
function swingJump(s) {
  const { rig, webs, cfg } = s, v = rig.velocity, sp = Math.hypot(v.x, v.y, v.z) || 1, h = s.headFwd, hl = Math.hypot(h.x, h.z) || 1;
  let x = v.x / sp + h.x / hl * cfg.swingJumpSteer, y = Math.max(0, v.y / sp) + cfg.swingJumpUp, z = v.z / sp + h.z / hl * cfg.swingJumpSteer;
  const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l;
  for (const w of webs) if (w.active) releaseWeb(w, v, cfg, rig);
  const al = v.x * x + v.y * y + v.z * z;
  s.handPull = { x, y, z, dv: cfg.swingJumpBoost, t: 0, T: cfg.swingJumpTime, carry: false, front: true,
    aim: { x: v.x - x * al, y: v.y - y * al, z: v.z - z * al, k: cfg.swingJumpTurn, t: 0, T: cfg.swingJumpTime } };
  s.swingPull = null; s.zip = null;
  s.zipEvent = 2; s.zipKind = 'swing'; s.jumpEvent = true;
}

/**
 * v30 pullHand (user: "take your controller back like pulling something to get yourself closer; the
 * web won't stay connected, it goes down and fades away; it works with where your hands push"; answers:
 * fly past keeping speed, the HAND decides the direction, a small help, lifts you from the ground):
 * a push the opposite way to the hand's pull-back motion (its velocity at the pull's peak), spread over
 * pullHandTime as a smooth sine bump; the web(s) let go (they fall away, drawn by webs.js). Speed you
 * have is kept: the push only adds.
 */
function doHandPull(s, i, back, both) {
  const { rig, webs, cfg } = s;
  // v31 (user: "it's not pulling you, and when it does it's a weak tiny move up"): the push goes TOWARD
  // the web (both webs: their middle), steered by the way your hand pulls (pullHandHandShare × the
  // opposite of the hand's motion) — v30 used the hand alone, so a pull-back often pushed you sideways
  // or away and, with the web gone, you fell (probe: up to 4.8 m lower, farther from the web).
  const a = webs[i].visualAnchor, b = both ? webs[1 - i].visualAnchor : a;
  let wx = (a.x + b.x) / 2 - _chest.x, wy = (a.y + b.y) / 2 - _chest.y, wz = (a.z + b.z) / 2 - _chest.z;
  const wl = Math.hypot(wx, wy, wz) || 1; wx /= wl; wy /= wl; wz /= wl;
  let hx = -s.pvel[i].x, hy = -s.pvel[i].y, hz = -s.pvel[i].z;
  if (both) { hx -= s.pvel[1 - i].x; hy -= s.pvel[1 - i].y; hz -= s.pvel[1 - i].z; }
  const hl = Math.hypot(hx, hy, hz), k = hl > 1e-6 ? cfg.pullHandHandShare / hl : 0;
  let x = wx + hx * k, y = wy + hy * k, z = wz + hz * k;
  // v34 (user: "get you more up and far"): plus pullHandUp straight up and pullHandFwd along where you look
  // (level), so a pull carries you over and onward instead of only into the web's wall
  const fl = Math.hypot(s.headFwd.x, s.headFwd.z);
  y += cfg.pullHandUp || 0;
  if (fl > 1e-6 && cfg.pullHandFwd) { x += s.headFwd.x / fl * cfg.pullHandFwd; z += s.headFwd.z / fl * cfg.pullHandFwd; }
  const l = Math.hypot(x, y, z) || 1;
  x /= l; y /= l; z /= l;
  const roof = featureOn(cfg, 'pullRoof') ? roofAim(s, a, b, webs[i].normal, both) : null;
  if (roof) {
    s.roofPull = roof; s.handPull = s.pullTurn = s.climbOver = null; set(s.easeBuf, 0, 0, 0);
    for (const k of both ? [i, 1 - i] : [i]) { copy(s.dropped[k], webs[k].visualAnchor); detachWeb(webs[k]); }
    if (!both && webs[1 - i].active) detachWeb(webs[1 - i]);
    s.dropEvent = both ? 2 : i; s.zipGhostT = Math.max(s.zipGhostT, 0.6); s.zipEvent = both ? 2 : i; s.zipKind = 'throw';
    return;
  }
  // v37 pullSkim (free-play video 12:40 / 16:40: a two-hand tug at the FLOOR ahead, from the air, skims you
  // forward): a floor/roof web (normal up) pulled in the air aimed you flat or DOWN into the ground (probe: 8 m
  // up → −0.11, ground hit). Now it lifts at least pullSkimUp, like a pull from the ground does.
  const floorWeb = webs[i].normal.y > 0.5 && (!both || webs[1 - i].normal.y > 0.5);
  // v44 pullWhere (user, PULL BUG video 2026-12-17: on a high roof, webs on a lower roof / the street below → pulled
  // forward and UP instead of down onto it; "fix the pull in every place in the map"; forward + up is good only while
  // swinging). Probe tests/v44cases.mjs: every pull at a spot below you went up (66–84° off the web), pulls at a wall
  // from a roof ~45° too high — the ground lift (pullHandGroundUp), pullHandUp/Fwd and pullSkim pushed you up. Now,
  // except while swinging fast at a floor/roof web (the v37 skim stays) and the swing pulls (pullSteer path, below),
  // the push goes TOWARD the web (both: their middle) + pullHandHandShare × your arm, a small lift only when the spot
  // is not below you, and from the ground only enough lift to leave it when the spot is level or above.
  const hvNow = Math.hypot(rig.velocity.x, rig.velocity.z);
  const lowOverWeb = floorWeb && _chest.y - (a.y + b.y) / 2 < cfg.pullWhereSkimHeight;   // just above the floor you pull at
  // a web clearly ABOVE you keeps the v34 pull (toward it + pullHandUp + along your look: climbs, high walls — v36 climb tests)
  const where = featureOn(cfg, 'pullWhere') && (wy < cfg.pullWhereBelow || (featureOn(cfg, 'pull360') && !rig.grounded && !floorWeb)) && !(floorWeb && !rig.grounded && (hvNow >= cfg.pullWhereSwingSpeed || lowOverWeb));
  let reaim = null;
  if (where) {
    // a roof / floor web: aim pullWhereRoofAim m above the spot, so you land ON it (not into its edge)
    if (floorWeb) { const ax = wx * wl, ay = wy * wl + cfg.pullWhereRoofAim, az = wz * wl, al = Math.hypot(ax, ay, az) || 1; wx = ax / al; wy = ay / al; wz = az / al; }
    x = wx + hx * k; y = wy + hy * k; z = wz + hz * k;
    const below = wy < -cfg.pullWhereBelow;
    // standing on a roof, the spot below you: a hop off first (a flat push stopped at the edge), aimed down once airborne
    if (below && rig.grounded) { reaim = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 + (floorWeb ? cfg.pullWhereRoofAim : 0), z: (a.z + b.z) / 2, k }; y = Math.max(y, cfg.pullWhereHop); }
    if (!below) y += cfg.pullWhereUp;
    const l2 = Math.hypot(x, y, z) || 1; x /= l2; y /= l2; z /= l2;
    if (rig.grounded && !below && y < cfg.pullWhereGroundLift) {
      const h = Math.hypot(x, z), up = cfg.pullWhereGroundLift;
      if (h < 1e-6) { x = 0; z = 0; y = 1; } else { const q = Math.sqrt(1 - up * up) / h; x *= q; z *= q; y = up; }
    }
  }
  const minUp = rig.grounded ? cfg.pullHandGroundUp : (floorWeb && featureOn(cfg, 'pullSkim') ? cfg.pullSkimUp : -2);
  if (y < minUp && !where) {     // from the ground (or a floor web in the air): up into the air
    const up = minUp, h = Math.hypot(x, z);
    if (h < 1e-6) { x = 0; z = 0; y = 1; } else { const k = Math.sqrt(1 - up * up) / h; x *= k; z *= k; y = up; }
  }
  // v39 pullMiddle (user 2026-12-15: "swinging on the right side, I pull with my right hand: push me to the
  // middle, forward, away from the right wall"): a pull at a web on a SIDE wall while you move along that wall
  // (faster than zipWallSwingSpeed, in the air) pushes you forward along the street and OUT from the wall toward
  // the middle (pullMiddleOut) and a little up — before, it aimed at the web, i.e. into that wall.
  // v40 pullSteer (user 2026-12-15: "you can push right, left, up and down — going straight, a pull should take you
  // forward AND up, now it's only forward"): in the air, moving, at a web that is not on the floor: the push goes
  // along your travel, pullSteerUp up, plus the way your arm steers it — the OPPOSITE of the hand's motion across
  // your travel (pull the hand down → more up; pull it in from the right → to the left), plus pullMiddle's push out
  // from a side wall you are close to.
  const steer = featureOn(cfg, 'pullSteer') && !rig.grounded && steerDir(s, i, both);
  if (steer) { x = steer.x; y = steer.y; z = steer.z; }
  const hv0 = hvNow || 1, looksAt = !steer && !rig.grounded && pullLook(s, wx, wz, rig.velocity.x / hv0, rig.velocity.z / hv0) > 0.5;   // v50: you look at your web = go to it
  const middle = !steer && !looksAt && featureOn(cfg, 'pullMiddle') && !rig.grounded && middleDir(s, i, both);
  if (middle) {   // the up part stays what the normal pull gives (toward the high web + pullHandUp); only the level part
    const l0 = Math.hypot(x, y, z) || 1, up = y / l0, lv = Math.sqrt(Math.max(0, 1 - up * up));   // turns forward + out of the wall
    const ml = Math.hypot(middle.x, middle.z) || 1;
    x = middle.x / ml * lv; y = Math.max(up, cfg.pullMiddleUp); z = middle.z / ml * lv;
  }
  // v52 pullSoft: how strong / sharp this pull is (web above you in the air = the softest)
  const pc = featureOn(cfg, 'pullSoft') ? Object.assign(Object.create(cfg), !rig.grounded && wy > cfg.pullWhereBelow ? cfg.pullSoftAbove : cfg.pullSoftBelow) : cfg;
  const dv = Math.min(pc.pullHandMax, pc.pullHandMin + Math.max(0, back - pc.pullHandYankMin) * pc.pullHandPerYank) * (both ? (pc.pullHandTwoScale || cfg.zipTwoWebScale) : 1);
  // the push carries your weight while it acts (like the web you let go of did): otherwise gravity eats
  // its upward part during those 0.3 s (v30: 8 cm hop from the ground, a sag in the air)
  const P0 = { x, y, z, dv };
  let P = P0;
  if (featureOn(cfg, 'pullClimb') && !middle && !steer) P = climbAim(s, a, b, webs[i].normal, P, both) || P;
  s.handPull = { x: P.x, y: P.y, z: P.z, dv: P.dv, t: 0, T: pc.pullHandTime, carry: true, front: !!cfg.pullHandFront, c: pc };
  if (reaim && P === P0) s.handPull.reaim = reaim;   // v44 pullWhere: re-aimed at the spot below once you leave the roof
  // v38 pullFollow: the push follows the real arm (see followRate) — P.dv is then the least it gives, the cap the most
  if (featureOn(cfg, 'pullFollow') && P === P0) {   // (a climb is planned to the roof edge: its push stays exact)
    const hs = both ? [i, 1 - i] : [i], dirs = hs.map((k) => { const p = s.pvel[k], l = Math.hypot(p.x, p.y, p.z) || 1; return { k, x: p.x / l, y: p.y / l, z: p.z / l }; });
    const cap = Math.max(P.dv, pc.pullHandMax * (both ? (pc.pullHandTwoScale || 1) : 1));
    Object.assign(s.handPull, { follow: true, dirs, rate: 0, given: 0, cap, quiet: 0, tail: 0, scale: both ? (pc.pullHandTwoScale || 1) : 1 });
  }
  // v43 pullAim (user 2026-12-16: "you pull straight / down / up and you go up a little bit and then you just swing
  // forward — it needs to be a sharp move, but not that sharp"): the push only ADDED to your speed, so at swing speed
  // (20 m/s) a 10 m/s pull up still left you going mostly forward. Now the pull also takes away pullAimTurn of the part
  // of your velocity that is NOT along the pull, front-loaded over pullAimTime — you head where you pulled. No speed
  // is made or lost: the sideways part is TURNED onto the pull (your speed stays), then the push adds as before.
  if ((steer || (where && !rig.grounded && !middle)) && featureOn(cfg, 'pullAim') && (P === P0 || !featureOn(cfg, 'pull360'))) {   // v44: also every air pull of pullWhere
    // v52 pullSoft: the push goes where you pull, but your swing speed is turned onto a FLATTER line (pullTurnUp × the up part):
    // it was turned straight up (20 m/s forward → 33 m high). Speed kept, as before.
    const t = { x: s.handPull.x, y: s.handPull.y, z: s.handPull.z };
    if (pc.pullTurnUp > 0 && t.y > 0) { const y = t.y * pc.pullTurnUp, q = Math.hypot(t.x, y, t.z); if (q > 0.2) { t.x /= q; t.y = y / q; t.z /= q; } }
    const v = rig.velocity, al = v.x * t.x + v.y * t.y + v.z * t.z;
    const lx = v.x - t.x * al, ly = v.y - t.y * al, lz = v.z - t.z * al;
    if (featureOn(cfg, 'pull360')) {   // v50: the same turn (speed kept), but as a bounded force over ~0.1–0.4 s
      const k = cfg.pullTurnShare, sp2 = v.x * v.x + v.y * v.y + v.z * v.z, L2 = (lx * lx + ly * ly + lz * lz) * (1 - k) * (1 - k);
      const add = Math.sqrt(Math.max(0, sp2 - L2)) - al;
      s.pullTurn = { c: pc, t: 0, dx: t.x * add - lx * k, dy: t.y * add - ly * k, dz: t.z * add - lz * k };
    } else s.handPull.aim = { x: lx, y: ly, z: lz, k: cfg.pullAimTurn, t: 0, T: cfg.pullAimTime };
  }
  for (const k of both ? [i, 1 - i] : [i]) { copy(s.dropped[k], webs[k].visualAnchor); detachWeb(webs[k]); }
  s.dropEvent = both ? 2 : i;
  s.zipGhostT = Math.max(s.zipGhostT, cfg.zipHandGhostTime);   // hands on the floor/walls don't stop the push
  s.zipEvent = both ? 2 : i; s.zipKind = 'throw';
}

/** v40 pullSteer applies: in the air, moving level faster than zipWallSwingSpeed, the web(s) not on the floor and
 *  you not heading INTO the web's wall (that is a climb / a throw to the wall: the v36 pull as before). */
function steerable(s, ks) {
  const { rig, webs, cfg } = s, v = rig.velocity, hv = Math.hypot(v.x, v.z);
  if (rig.grounded || hv < cfg.zipWallSwingSpeed) return false;
  for (const k of ks) {
    const n = webs[k].normal, nh = Math.hypot(n.x, n.z);
    if (n.y > 0.5) return false;
    if (nh > 1e-6 && -(v.x * n.x + v.z * n.z) / (nh * hv) > cfg.pullSteerIntoWall) {
      // v41 pullToWeb: a web on the wall ahead is a normal pull (forward + up) — only a web HIGH on it (steeper
      // than pullWebClimbSlope) is the v36 climb up and over
      if (!featureOn(cfg, 'pullToWeb')) return false;
      const a = webs[k].visualAnchor, h = Math.hypot(a.x - _chest.x, a.z - _chest.z);
      if (a.y - _chest.y > h * cfg.pullWebClimbSlope || h < cfg.pullWebClimbDist) return false;   // high on it, or close: climb
    }
  }
  return true;
}
/** v50 pull360: 0 = the pull keeps you going forward (v41), 1 = it goes straight to the web. Like the swing (v48): where you
 *  LOOK decides — the more you look off your travel toward the web's side (or back at a web behind you), the more. */
function pullLook(s, wx, wz, tx, tz) {
  const { cfg, headFwd: h } = s;
  if (!featureOn(cfg, 'pull360')) return 0;
  const hl = Math.hypot(h.x, h.z), wl = Math.hypot(wx, wz);
  if (hl < 0.1 || wl < 0.1) return 0;
  const c = (h.x * tx + h.z * tz) / hl, look = Math.acos(Math.max(-1, Math.min(1, c))) * 180 / Math.PI;
  const same = (tx * h.z - tz * h.x) * (tx * wz - tz * wx) > 0 || (look > 150 && wx * tx + wz * tz < 0);
  return same ? Math.max(0, Math.min(1, (look - cfg.pullLookFrom) / cfg.pullLookRamp)) : 0;
}
/** v50 pull360: turn your speed onto the pull with a bounded, soft-started force (v43 did it within ~2 frames: 50–85 g). */
function pullTurnStep(s, dt) {
  const p = s.pullTurn, v = s.rig.velocity, cfg = p.c;
  p.t += dt;
  const left = Math.hypot(p.dx, p.dy, p.dz);
  if (left < 0.05 || p.t > cfg.pullTurnTime || s.rig.grounded) { s.pullTurn = null; return; }
  const a = Math.min(left, cfg.pullTurnAccel * Math.min(1, p.t / cfg.pullTurnRamp) * dt) / left;
  v.x += p.dx * a; v.y += p.dy * a; v.z += p.dz * a;
  p.dx *= 1 - a; p.dy *= 1 - a; p.dz *= 1 - a;
}

/** v40 pullSteer direction (unit) or null: not a floor web, in the air, moving > zipWallSwingSpeed level. */
const _sd = { x: 0, y: 0, z: 0 };
function steerDir(s, i, both) {
  const { rig, webs, cfg } = s, v = rig.velocity;
  if (!steerable(s, both ? [i, 1 - i] : [i])) return null;
  const hv = Math.hypot(v.x, v.z);
  // the push's base direction. v40: your level travel. v41 pullToWeb (user, Quest 2026-12-15: "it only gets you
  // forward, and when you look around it goes the wrong way — make it go up and down too"; BattleGlide 1:06 up a
  // wall and over, 16:40 down at the park): TOWARD the web you pulled (both: their middle) — so where you shot it
  // (up, down, left, right) is where you go — plus the same lift.
  let toWeb = 0;
  let fx = v.x / hv, fy = 0, fz = v.z / hv, up = cfg.pullSteerUp, side = cfg.pullSteerSide;
  if (featureOn(cfg, 'pullToWeb')) {
    const a = webs[i].visualAnchor, b = both ? webs[1 - i].visualAnchor : a;
    fx = (a.x + b.x) / 2 - _chest.x; fy = (a.y + b.y) / 2 - _chest.y; fz = (a.z + b.z) / 2 - _chest.z;
    let fl = Math.hypot(fx, fy, fz) || 1; fx /= fl; fy /= fl; fz /= fl;
    // never backward: a web you've already passed keeps its up/down and sideways part, not the "back" part
    // (bot: pulls at passed webs braked you, 28.4 → 25.3 m/s, and dropped you to the street)
    const tx = v.x / hv, tz = v.z / hv, al = fx * tx + fz * tz;
    toWeb = pullLook(s, fx, fz, tx, tz);
    if (al < cfg.pullWebMinFwd && toWeb < 1) { const m = (cfg.pullWebMinFwd - al) * (1 - toWeb); fx += m * tx; fz += m * tz; fl = Math.hypot(fx, fy, fz) || 1; fx /= fl; fy /= fl; fz /= fl; }
    up = cfg.pullWebUp; side = cfg.pullWebSteer;
  }
  let hx = -s.pvel[i].x, hy = -s.pvel[i].y, hz = -s.pvel[i].z;
  if (both) { hx -= s.pvel[1 - i].x; hy -= s.pvel[1 - i].y; hz -= s.pvel[1 - i].z; }
  const hl = Math.hypot(hx, hy, hz);
  let sx = 0, sy = 0, sz = 0;
  if (hl > 1e-6) {                                                  // the arm's steer: across the base direction only
    const along = hx * fx + hy * fy + hz * fz;
    sx = (hx - fx * along) / hl * side; sy = (hy - fy * along) / hl * side; sz = (hz - fz * along) / hl * side;
  }
  let ox = 0, oz = 0;
  if (featureOn(cfg, 'pullMiddle')) { const m = wallOut(s, i, both); ox = m.x * (1 - toWeb); oz = m.z * (1 - toWeb); }
  const x = fx + sx + ox, y = fy + up + sy, z = fz + sz + oz, l = Math.hypot(x, y, z) || 1;
  _sd.x = x / l; _sd.y = y / l; _sd.z = z / l;
  return _sd;
}
/** v40: pullMiddle's push out from the side wall(s) you pulled at — pullMiddleOut right at the wall, none from pullMiddleDist. */
const _wo = { x: 0, z: 0 };
function wallOut(s, i, both) {
  const { webs, cfg } = s;
  _wo.x = 0; _wo.z = 0;
  for (const k of both ? [i, 1 - i] : [i]) {
    const n = webs[k].normal, h = Math.hypot(n.x, n.z), a = webs[k].visualAnchor;
    if (Math.abs(n.y) > 0.5 || h < 1e-6) continue;
    const dw = ((_chest.x - a.x) * n.x + (_chest.z - a.z) * n.z) / h;
    const w = Math.max(0, Math.min(1, (cfg.pullMiddleDist - dw) / cfg.pullMiddleDist));
    _wo.x += n.x / h * w * cfg.pullMiddleOut; _wo.z += n.z / h * w * cfg.pullMiddleOut;
  }
  const l = Math.hypot(_wo.x, _wo.z);
  if (l > cfg.pullMiddleOut) { _wo.x *= cfg.pullMiddleOut / l; _wo.z *= cfg.pullMiddleOut / l; }
  return _wo;
}

/** v39 pullMiddle direction (unit), or null when it does not apply: the pulled web(s) on side walls and you
 *  moving along them. Forward = your travel along the wall; out = away from the wall(s) (two opposite walls cancel). */
const _md = { x: 0, y: 0, z: 0 };
function middleDir(s, i, both) {
  const { rig, webs, cfg } = s, v = rig.velocity;
  let nx = 0, nz = 0;
  for (const k of both ? [i, 1 - i] : [i]) {
    const n = webs[k].normal, h = Math.hypot(n.x, n.z), a = webs[k].visualAnchor;
    if (Math.abs(n.y) > 0.5 || h < 1e-6) return null;              // a floor/roof/ceiling web: not this
    // the closer you are to that wall, the more the push goes out from it (none from pullMiddleDist = mid-street)
    const dw = ((_chest.x - a.x) * n.x + (_chest.z - a.z) * n.z) / h;
    const w = Math.max(0, Math.min(1, (cfg.pullMiddleDist - dw) / cfg.pullMiddleDist));
    nx += n.x / h * w; nz += n.z / h * w;
  }
  const nl = Math.hypot(nx, nz), ux = nl > 1e-6 ? nx / nl : 0, uz = nl > 1e-6 ? nz / nl : 0;
  // travel along the wall (your velocity without the part into / out of it)
  const n0 = webs[i].normal, h0 = Math.hypot(n0.x, n0.z), wx = n0.x / h0, wz = n0.z / h0;
  const out = v.x * wx + v.z * wz;
  let fx = v.x - out * wx, fz = v.z - out * wz;
  const fl = Math.hypot(fx, fz);
  if (fl < cfg.zipWallSwingSpeed) return null;                       // not moving along it: climb / normal pull
  fx /= fl; fz /= fl;
  const o = cfg.pullMiddleOut * Math.min(1, nl);
  const x = fx + ux * o, z = fz + uz * o, l = Math.hypot(x, z);
  _md.x = x / l; _md.y = 0; _md.z = z / l;
  return _md;
}

/**
 * v36 pullClimb (BattleGlide free-play video, 520 s / 66 s / 792 s: a pull at a web high on a wall carries
 * you UP the wall and over its roof edge; repeated tugs climb a tower). Before: a pull at a wall web never
 * reached the roof — you hit the wall and slid to the street (tools probe, all 20 cases).
 * Wall web (horizontal normal) and you within pullClimbReach of that wall: the push is aimed so you RISE to
 * the web spot (+ pullClimbAbove), or clear the roof edge by pullClimbClear when the roof is within
 * pullClimbRoofSearch above the web, and drift into the wall so you arrive as you peak. Only what is missing
 * from your current speed is added, never more than the normal pull cap (no extra strength). Returns null
 * when it does not apply (then the normal pull is used).
 */
function climbAim(s, a, b, n, P, both) {
  const { rig, cfg } = s;
  const nh = Math.hypot(n.x, n.z);
  if (Math.abs(n.y) > 0.5 || nh < 1e-6) return null;
  const nx = n.x / nh, nz = n.z / nh;                                   // out of the wall
  const ax = (a.x + b.x) / 2, ay = (a.y + b.y) / 2, az = (a.z + b.z) / 2;
  const d = (_chest.x - ax) * nx + (_chest.z - az) * nz;                // your distance from the wall
  if (d < 0 || d > cfg.pullClimbReach) return null;
  // roof edge just above the web spot? (horizontal probes into the wall, going up)
  let roofY = null;
  for (let h = 0.5; h <= cfg.pullClimbRoofSearch + 1e-9; h += 0.5) {
    set(_co, ax + nx * 0.3, ay + h, az + nz * 0.3); set(_cd, -nx, 0, -nz);
    if (!raycast(s.world.grid, _co, _cd, 0.8, null, _chit)) { roofY = ay + h; break; }
  }
  const feet = rig.position.y, chestUp = _chest.y - feet;
  const H = roofY !== null ? roofY + cfg.pullClimbClear - feet : ay + cfg.pullClimbAbove - _chest.y;
  if (H <= 0) return null;
  const g = Math.abs(s.bodyCfg.gravity), v = rig.velocity;
  const vy = Math.sqrt(2 * g * H), tUp = vy / g;
  const vin = Math.max(0, d - cfg.pullClimbStandOff) / tUp;           // reach the wall as you peak
  const curIn = -(v.x * nx + v.z * nz);
  let dy = Math.max(0, vy - v.y), di = Math.max(0, vin - curIn);
  // keep the along-the-wall part of the normal pull (your hand / look steer)
  const along = P.x * -nz + P.z * nx;
  let tx = -nx * di + -nz * along * P.dv * 0.5, tz = -nz * di + nx * along * P.dv * 0.5;
  const tot = Math.hypot(tx, dy, tz);
  if (tot < 1e-6) return null;
  const cap = Math.min(cfg.pullHandMax * (both ? (cfg.pullHandTwoScale || 1) : 1), Math.max(P.dv, tot));
  const dv = Math.min(cap, tot);
  s.climbOver = roofY !== null ? { nx: -nx, nz: -nz, ax, az, roofY, t: cfg.pullClimbOverTime } : null;
  return { x: tx / tot, y: dy / tot, z: tz / tot, dv };
}

/** Over the edge: once your feet clear the roof you climbed to, move onto it (at least pullClimbOverSpeed). */
function climbOverStep(s, dt) {
  const c = s.climbOver, r = s.rig, v = r.velocity;
  c.t -= dt;
  if (c.t <= 0) { s.climbOver = null; return; }
  if (r.position.y < c.roofY + 0.05) return;
  const out = -((r.position.x - c.ax) * c.nx + (r.position.z - c.az) * c.nz);   // how far out from that wall
  if (out > 2.5) { s.climbOver = null; return; }                               // not at that roof edge
  const vin = v.x * c.nx + v.z * c.nz;
  if (vin < s.cfg.pullClimbOverSpeed) { const k = s.cfg.pullClimbOverSpeed - vin; v.x += c.nx * k; v.z += c.nz * k; }
  s.climbOver = null;
}

/**
 * v38 pullFollow (user: "the pull feels unnatural"): the push used to be a fixed 0.25 s shape (≈ 9 g from the first
 * frame, however you moved). Now it FOLLOWS your arm like hauling a rope: acceleration = pullFollowGain × how fast
 * the hand(s) still move back along the pull (input rate, once per frame), so a long strong haul carries you
 * farther and a flick less; it ends when the arm stops (pullFollowStop s quiet) or after pullFollowMaxTime. If the
 * arm gave less than the normal pull (P.dv), the rest comes at once over pullFollowTail s (a pull is always felt).
 */
function followRate(s, frameDt) {
  const p = s.handPull;
  if (!p || !p.follow || p.tail) return;
  const cfg = p.c;
  let u = 0;
  for (const d of p.dirs) { const hv = s.hands[d.k].tracker.velocity; u += Math.max(0, hv.x * d.x + hv.y * d.y + hv.z * d.z); }
  u /= p.dirs.length;
  p.rate = Math.min(cfg.pullFollowMaxAccel * p.scale, cfg.pullFollowGain * u * p.scale);
  p.quiet = u < cfg.pullFollowStopSpeed ? p.quiet + frameDt : 0;
  if (p.quiet >= cfg.pullFollowStop || p.t >= cfg.pullFollowMaxTime || p.given >= p.cap - 1e-6) {
    const rest = Math.max(0, p.dv - p.given);
    if (rest < 0.05) { s.handPull = null; return; }
    p.tail = rest; p.tailT = 0; p.rate = 0;
    p.tailDur = Math.max(cfg.pullFollowTail, 2 * rest / cfg.pullFollowTailAccel);   // never harsher than a normal pull
  }
}

/** One physics step of the hand pull: smooth sine bump over T, total dv, along the fixed direction. */
function handPullStep(s, dt) {
  const p = s.handPull, v = s.rig.velocity;
  if (p.aim360) {
    if (haulStep(p, v, s.cfg, dt)) s.handPull = null;
    // the web never works against your own haul: it pays out while you pull yourself away from it
    if (!p.quiet) for (const k of p.hands) if (s.webs[k].active) { s.webs[k].payX = p.want.x; s.webs[k].payY = p.want.y; s.webs[k].payZ = p.want.z; s.webs[k].payT = s.cfg.aimPullPay; }
    return;
  }
  if (p.reaim) p.airT = s.rig.grounded ? 0 : (p.airT || 0) + dt;
  if (p.reaim && p.airT >= s.cfg.pullWhereAirTime) {   // v44 pullWhere: really off the roof — the rest of the push goes at the spot
    const q = p.reaim, r = s.rig.position, cx = r.x + s.headLocal.x, cy = r.y + s.headLocal.y - s.cfg.chestOffset, cz = r.z + s.headLocal.z;
    let x = q.x - cx, y = q.y - cy, z = q.z - cz; const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l;
    if (p.dirs) for (const d of p.dirs) { d.x = -x; d.y = -y; d.z = -z; }
    p.x = x; p.y = y; p.z = z; p.reaim = null;
  }
  if (p.aim && p.aim.t < p.aim.T) {                 // v43 pullAim: turn off the sideways part, front-loaded
    const q = p.aim, t1 = Math.min(q.T, q.t + dt), F = (u) => 1 - (1 - u) * (1 - u), f = q.k * (F(t1 / q.T) - F(q.t / q.T));
    const s0 = Math.hypot(v.x, v.y, v.z);
    q.t = t1; v.x -= q.x * f; v.y -= q.y * f; v.z -= q.z * f;
    // TURNED, not braked: the speed taken off the sideways part goes along the pull (speed kept, none made)
    const al = v.x * p.x + v.y * p.y + v.z * p.z, s1sq = v.x * v.x + v.y * v.y + v.z * v.z, add = Math.sqrt(Math.max(0, s0 * s0 - s1sq + al * al)) - Math.abs(al);   // v49: |al| — flying AWAY from the pull, −al added 2 × your speed: you were flipped round in one step (86 g)
    if (add > 0) { v.x += p.x * add; v.y += p.y * add; v.z += p.z * add; }
  }
  if (p.follow) {
    let a = 0;
    if (p.tail) {                                   // the rest of the normal pull, front-loaded over pullFollowTail
      const T = p.tailDur, t0 = p.tailT, t1 = Math.min(T, t0 + dt), F = (u) => 1 - (1 - u) * (1 - u);
      a = p.tail * (F(t1 / T) - F(t0 / T)); p.tailT = t1;
      if (t1 >= T) s.handPull = null;
    } else a = Math.min(p.rate * dt, p.cap - p.given);
    p.given += a; p.t += dt;
    v.x += p.x * a; v.y += p.y * a; v.z += p.z * a;
    if (p.carry) v.y -= s.bodyCfg.gravity * dt;
    return;
  }
  const t0 = p.t, t1 = Math.min(p.T, p.t + dt);
  p.t = t1;
  // v35 (user: "less delay"): front-loaded — strongest at once, fading smoothly to 0 (share given by time u
  // = 1 − (1 − u)²). v30–v34 used a sine bump: it started at 0 and only half was given after T/2.
  const F = (u) => (p.front ? 1 - (1 - u) * (1 - u) : (1 - Math.cos(Math.PI * u)) / 2);
  const k = p.dv * (F(t1 / p.T) - F(t0 / p.T));
  v.x += p.x * k; v.y += p.y * k; v.z += p.z * k;
  if (p.carry) v.y -= s.bodyCfg.gravity * (t1 - t0);
  if (p.t >= p.T) s.handPull = null;
}

/** v54: no new spot and you get low: the rope you still hold catches you at its real length, from where it really sticks. */
function realCatch(s, w) {
  const { cfg, rig } = s, va = w.visualAnchor;
  if (!featureOn(cfg, 'webNext') || w.normal.y > 0.5 || rig.position.y - (s.world.groundY ?? 0) > cfg.webNextLow || va.y - _chest.y < cfg.swingHoldUp) return;
  copy(w.anchor, va); w.length = w.targetLength = len3(va, _chest);
  w.spent = w.loaded = w.held = w.turn = w.stray = w.owed = false; w.through = 0; w.slackT = 0; w.caught = 0; w.gave = 0; w.travelPivot = false; w.nWraps = 0; w.wrapLen = 0;
  const f = s.headFwd, l = Math.hypot(f.x, f.z); if (l > 0.1) w.travel = { x: f.x / l, z: f.z / l };
}

/** A held web's swing is over: what now? Looking at your web = swing back to it (carryOn); else the next real spot (v54). */
function holdOn(s, w, v, die = false) {
  const { cfg } = s, r2f = s.headLocal.y - cfg.chestOffset, f = s.headFwd;
  if (featureOn(cfg, 'webNext')) {
    const ax = w.visualAnchor.x - _chest.x, az = w.visualAnchor.z - _chest.z, al = Math.hypot(ax, az), fl = Math.hypot(f.x, f.z);
    if (!(al > cfg.hangMinDist && fl > 0.1 && (ax * f.x + az * f.z) / (al * fl) > cfg.hangLookCos)) {
      const i = s.webs.indexOf(w);
      if (s.zipPending === i || (w.nextT || 0) > s.time) return false;
      copy(s.nextFrom, w.visualAnchor);
      if (nextWeb(w, _chest, cfg, v, s.world.groundY, r2f, f, s.world.grid)) { s.nextEvent = i; return true; }
      w.nextT = s.time + cfg.webNextRetry;
      return false;
    }
  }
  return carryOn(w, _chest, cfg, v, s.world.groundY, r2f, die, f);
}

/**
 * v55 wallFlow (user's video 2026-12-21, 12:27–12:57): swinging at a wall at an angle ended with your face on it, speed gone. On a
 * web, the swing bends to run ALONG that wall, wallFlowGap m off it: just as hard as needed to come round in the room that is left
 * (so nothing happens far away), a turn only (no speed made or lost). Head-on (> wallFlowHeadOn°) = you mean that wall: untouched.
 * Returns the sideways acceleration (sign = turn direction) or 0.
 */
function wallFlow(s, hv) {
  const { rig, cfg } = s, v = rig.velocity;
  if (rig.grounded || s.handPull || s.roofPull || s.pullTurn || hv < cfg.wallFlowMinSpeed) return 0;
  if (!s.webs.some((w) => w.active && !w.zip && !w.pulled && w.nWraps === 0) && !(cfg.wallFlowFree && s.webMode)) return 0;
  set(_co, _chest.x, _chest.y, _chest.z); set(_cd, v.x / hv, 0, v.z / hv);
  if (!raycast(s.world.grid, _co, _cd, Math.max(6, hv * cfg.wallFlowTime), null, _chit)) return 0;
  const nl = Math.hypot(_chit.normal.x, _chit.normal.z); if (nl < 0.5) return 0;
  const nx = _chit.normal.x / nl, nz = _chit.normal.z / nl, into = -(_cd.x * nx + _cd.z * nz);
  if (into < 0.05 || into > Math.sin(cfg.wallFlowHeadOn * Math.PI / 180)) return 0;
  const room = Math.max(0.3, _chit.t * into - cfg.wallFlowGap), need = hv * hv * (1 - Math.sqrt(1 - into * into)) / room;
  if (need < cfg.wallFlowFrom) return 0;
  return Math.sign(_cd.x * nz - _cd.z * nx) * Math.min(cfg.wallFlowAccel, need * 1.15);
}

/**
 * v54 swingSteer: while a web holds you, looking to the side it sticks on turns the swing that way, all the time (before, your
 * look counted only in the frame you shot). It only TURNS the level speed (none made or lost); the swing point turns with you.
 */
function swingSteerStep(s, dt) {
  const { rig, cfg } = s, v = rig.velocity, f = s.headFwd, hv = Math.hypot(v.x, v.z), fl = Math.hypot(f.x, f.z);
  let want = 0;
  if (!rig.grounded && !s.handPull && !s.roofPull && hv > cfg.steerMinSpeed && fl > 0.3) {
    const tx = v.x / hv, tz = v.z / hv, lx = f.x / fl, lz = f.z / fl;
    const ang = Math.atan2(tx * lz - tz * lx, tx * lx + tz * lz), deg = Math.abs(ang) * 180 / Math.PI, sg = Math.sign(ang);
    const open = featureOn(cfg, 'turnOpen');   // v55: your look also takes you back out of a turn, away from the web's side
    const hold = s.webs.some((w) => {
      if (!w.active || !w.taut || w.zip || w.pulled || w.switchBack || w.nWraps > 0) return false;
      const webSide = sg * (tx * (w.visualAnchor.z - _chest.z) - tz * (w.visualAnchor.x - _chest.x));   // > 0: you look to the web's side
      return w.turn ? open && webSide < 0 : open || webSide > -1;
    });
    if (hold && deg > cfg.steerFrom && deg < 150 && (!open || turnMeant(cfg, _chest, f, v, s.world.grid))) {
      want = sg * cfg.steerAccel * Math.min(1, (deg - cfg.steerFrom) / cfg.steerRamp);
      // not into a wall: the way you would fly a moment later must be free
      set(_co, _chest.x, _chest.y, _chest.z);
      for (const q of [0.35, 0.8]) {
        const a = sg * Math.min(q, Math.abs(ang)), c = Math.cos(a), n = Math.sin(a);
        set(_cd, tx * c - tz * n, 0, tz * c + tx * n);
        if (raycast(s.world.grid, _co, _cd, cfg.steerClear, null, _chit)) { want = 0; break; }
      }
    }
  }
  if (featureOn(cfg, 'wallFlow')) { const away = wallFlow(s, hv); if (away) want = away; }
  s.steerA = (s.steerA || 0) + (want - (s.steerA || 0)) * Math.min(1, dt / cfg.steerEase);
  if (Math.abs(s.steerA) < 0.05 || hv < 1) return;
  const q = s.steerA / hv * dt, c = Math.cos(q), n = Math.sin(q), vx = v.x;
  v.x = vx * c - v.z * n; v.z = v.z * c + vx * n;
  for (const w of s.webs) {
    if (!w.active || w.zip || w.nWraps > 0) continue;
    const ax = w.anchor.x - _chest.x, az = w.anchor.z - _chest.z;
    w.anchor.x = _chest.x + ax * c - az * n; w.anchor.z = _chest.z + az * c + ax * n;
    if (w.travel) { const t = w.travel.x; w.travel.x = t * c - w.travel.z * n; w.travel.z = w.travel.z * c + t * n; }
  }
}

/** v54 pullEase: the pull's push goes through a short store: all of it reaches you, but it swells and fades. */
function pullEaseStep(s, ex, ey, ez, dt) {
  const v = s.rig.velocity, b = s.easeBuf, cfg = s.cfg;
  b.x += v.x - ex; b.y += v.y - ey; b.z += v.z - ez; v.x = ex; v.y = ey; v.z = ez;
  const l = len(b);
  if (l < 1e-4) { s.easeA = 0; return; }
  s.easeA = Math.min(s.easeA + cfg.pullEaseSlew * dt, Math.max(l / cfg.pullEaseTau, 4), cfg.pullEaseMax);
  const k = Math.min(1, s.easeA * dt / l);
  v.x += b.x * k; v.y += b.y * k; v.z += b.z * k; scale(b, b, 1 - k);
}

/**
 * v54 pullRoof: a pull at a web just under a roof edge carries you ONTO that roof: a planned arc (over the edge by
 * pullRoofClear, down pullRoofIn m in), never higher. Returns the plan or null (then the normal pull).
 */
function roofAim(s, a, b, n, both) {
  const { rig, cfg } = s, nh = Math.hypot(n.x, n.z), v = rig.velocity, f = s.headFwd;
  if (Math.abs(n.y) > 0.5 || nh < 1e-6) return null;
  const nx = n.x / nh, nz = n.z / nh, ax = (a.x + b.x) / 2, ay = (a.y + b.y) / 2, az = (a.z + b.z) / 2;
  const d = (_chest.x - ax) * nx + (_chest.z - az) * nz;
  if (d < 0 || d > cfg.pullRoofReach) return null;
  // you mean that roof: you look at it, or fly at it, or are slow (flying past along the wall = the normal pull)
  const hv = Math.hypot(v.x, v.z), wx = ax - _chest.x, wz = az - _chest.z, wl = Math.hypot(wx, wz) || 1, fl = Math.hypot(f.x, f.z) || 1;
  if (hv > 3 && (wx * f.x + wz * f.z) / (wl * fl) < 0.6 && -(v.x * nx + v.z * nz) / hv < 0.5) return null;
  // v57: swinging fast along that wall you mean "onward", unless you have turned to face the wall
  if (featureOn(cfg, 'trueWeb') && hv > cfg.trueRoofSpeed && -(v.x * nx + v.z * nz) / hv < 0.5 && -(f.x * nx + f.z * nz) / fl < 0.6) return null;
  let roofY = null;
  for (let h = 0.25; h <= cfg.pullRoofSearch + 1e-9; h += 0.25) {
    set(_co, ax + nx * 0.3, ay + h, az + nz * 0.3); set(_cd, -nx, 0, -nz);
    if (!raycast(s.world.grid, _co, _cd, 0.3 + cfg.pullRoofIn, null, _chit)) { roofY = ay + h; break; }
  }
  if (roofY === null || roofY + cfg.pullRoofClear < rig.position.y) return null;
  if (featureOn(cfg, 'trueWeb') && roofY - rig.position.y > cfg.trueRoofUp) return null;   // v57: too far up for one pull (no rocket)
  const p = { x: ax - nx * cfg.pullRoofIn, z: az - nz * cfg.pullRoofIn, roofY, nx, nz, ax, az, t: 0, a: 0, push: true };
  set(_co, p.x, roofY + 0.5, p.z); set(_cd, 0, -1, 0);
  if (!raycast(s.world.grid, _co, _cd, 1, null, _chit)) return null;
  p.roofY = _chit.point.y;
  const u = roofNeed(s, p);
  return Math.hypot(u.x - v.x, u.y - v.y, u.z - v.z) > (both ? cfg.pullRoofMaxTwo : cfg.pullRoofMax) ? null : p;
}
const _ru = v3();
/** The speed that, from here, flies you over the edge and down onto the spot. */
function roofNeed(s, p) {
  const { rig, cfg } = s, g = Math.abs(cfg.gravity), H = Math.max(0.05, p.roofY + cfg.pullRoofClear - rig.position.y) * 1.08;   // (a little more: the air slows you)
  const vy = Math.sqrt(2 * g * H), T = vy / g + Math.sqrt(2 * cfg.pullRoofClear / g);
  return set(_ru, (p.x - _chest.x) / T, vy, (p.z - _chest.z) / T) || _ru;
}
function roofPullStep(s, dt) {
  const { rig, cfg } = s, p = s.roofPull, v = rig.velocity;
  set(_chest, rig.position.x + s.headLocal.x, rig.position.y + s.headLocal.y - cfg.chestOffset, rig.position.z + s.headLocal.z);
  p.t += dt;
  const out = (_chest.x - p.ax) * p.nx + (_chest.z - p.az) * p.nz;
  if (p.t > 3 || out < -1 || (p.t > 0.4 && rig.grounded) || s.webs.some((w) => w.active)) { s.roofPull = null; return; }
  if (p.push) {
    roofNeed(s, p);
    const x = _ru.x - v.x, y = _ru.y - v.y, z = _ru.z - v.z, l = Math.hypot(x, y, z);
    p.a = Math.min(cfg.pullRoofAccel, p.a + cfg.pullRoofAccel / cfg.pullRoofRamp * dt, Math.max(l / 0.06, 15));
    const k = Math.min(1, p.a * dt / Math.max(l, 1e-6));
    v.x += x * k; v.y += y * k; v.z += z * k;
    if (l < 0.3 || p.t > cfg.pullRoofTime) p.push = false;
  } else if (rig.position.y > p.roofY + 0.05 && out < 2.5) {   // over the edge: the wall took your level speed on the way up
    const vin = -(v.x * p.nx + v.z * p.nz), add = Math.min(Math.max(0, cfg.pullClimbOverSpeed - vin), 40 * dt);
    v.x -= p.nx * add; v.z -= p.nz * add;
  }
}

/** v53 swingCarry: this web now only takes your speed — you are past its swing point by more than swingCarryAngle (seen along
 *  the way you fly) and look where you fly. Corner swings (the point beside you) and looking back never count. */
function swingCarries(s, w, v) {
  const cfg = s.cfg;
  if (!featureOn(cfg, 'swingCarry') || w.switchBack) return false;
  const hv = Math.hypot(v.x, v.z), f = s.headFwd, fl = Math.hypot(f.x, f.z);
  if (fl < 0.1) return false;
  // looking on, the swing point behind you and no longer getting forward: this swing is over (it would only swing you back)
  const back = ((_chest.x - w.anchor.x) * f.x + (_chest.z - w.anchor.z) * f.z) / fl, vf = (v.x * f.x + v.z * f.z) / fl;
  const ax = w.visualAnchor.x - _chest.x, az = w.visualAnchor.z - _chest.z, al = Math.hypot(ax, az);
  const atWeb = al > cfg.hangMinDist && (ax * f.x + az * f.z) / (al * fl) > cfg.hangLookCos;   // looking at your web = you want to stay with it
  if (!atWeb && (w.loaded || w.taut) && hv < cfg.swingCarrySlow && back > cfg.swingThroughPast && vf < cfg.swingThroughSpeed && vf > -cfg.swingThroughSpeed) return true;
  if (hv < cfg.swingCarrySpeed) return false;
  const onLook = vf / hv >= cfg.swingCarryLook;   // flying where you look; if not, only a web behind your look counts (it turns you round)
  const past = ((_chest.x - w.anchor.x) * v.x + (_chest.z - w.anchor.z) * v.z) / hv, up = w.anchor.y - _chest.y;
  const tr = w.travel, base = tr && (tr.x * f.x + tr.z * f.z) / fl > cfg.swingCarryStraight ? cfg.swingCarryAngle : cfg.swingCarryTurnAngle;
  const k = !onLook ? 0 : Math.max(0, Math.min(1, (cfg.swingCarryHigh - (s.rig.position.y - (s.world.groundY ?? 0))) / (cfg.swingCarryHigh - cfg.swingCarryLow)));   // low = climb first
  const lim = (base + k * Math.max(0, cfg.swingCarryLowAngle - base)) * Math.PI / 180;
  return (onLook && past > 0 && Math.atan2(past, up) > lim) || (back > 0 && Math.atan2(back, up) > lim);
}

/** Throw toward web i (or both webs: the middle of their two targets, zipTwoWebScale faster),
 *  then let go of the web(s). */
function doZip(s, i, back, both) {
  const { rig, webs, world, cfg } = s;
  const kindA = zipTarget(webs[i], world.grid, cfg, _tA, _chest);
  let kind = kindA, speed = zipThrowSpeed(back, cfg);
  if (both) {
    const kindB = zipTarget(webs[1 - i], world.grid, cfg, _tB, _chest);
    set(_tA, (_tA.x + _tB.x) / 2, (_tA.y + _tB.y) / 2, (_tA.z + _tB.z) / 2);
    kind = kindA === 'over' && kindB === 'over' ? 'over' : 'wall';
    speed = Math.min(cfg.zipSpeedMax * cfg.zipTwoWebScale, speed * cfg.zipTwoWebScale);
  }
  const wall = kind === 'wall' ? (kindA === 'wall' ? webs[i] : webs[1 - i]) : null;
  const t = zipPlanTime(_chest, _tA, speed, cfg, kind === 'over');
  // a harder pull-back also pushes harder (still soft-started): accel scales with the throw speed
  const accel = cfg.zipAccel * Math.min(2, Math.max(1, speed / cfg.zipSpeedMin));
  const vReq = zipSolve(_chest, rig.velocity, _tA, t, cfg, v3(), accel);
  // v27: never faster than the fastest throw (zipSpeedMax; or your speed now, if already faster). A far
  // web used to ask for ~40 m/s (at ~10 g for half a second): it should fall short instead, as planned.
  const cap = Math.max(cfg.zipSpeedMax * (both ? cfg.zipTwoWebScale : 1), len(rig.velocity)), vl = len(vReq);
  if (vl > cap) scale(vReq, vReq, cap / vl);
  s.zip = { vReq, push: cfg.zipPushTime, dvLeft: cfg.zipMaxDeltaV, accel };
  const nh = wall ? Math.hypot(wall.normal.x, wall.normal.z) : 0;
  s.zipArrive = wall && nh > 1e-6 && Math.abs(wall.normal.y) < 0.5 ? { wx: wall.normal.x / nh, wz: wall.normal.z / nh, t: t + cfg.zipArriveExtra } : null;
  s.zipGhostT = Math.min(t, cfg.zipHandGhostTime);
  detachWeb(webs[i]); if (both) detachWeb(webs[1 - i]);
  s.zipEvent = both ? 2 : i;
}

/** v49: forget every push in progress (respawn): a pull, throw, jump or climb no longer carries on at the spawn. */
export function resetMotion(s) {
  s.goTo = s.airTug = s.blast = null;
  s.momentum = null; s.body = null;
  s.zip = s.swingPull = s.handPull = s.pullTurn = s.climbOver = s.zipArrive = s.roofPull = null; set(s.easeBuf, 0, 0, 0); s.easeA = 0;
  s.zipPending = -1; s.zipGhostT = 0; s.webMode = false; s.ppk[0] = s.ppk[1] = 0;
  s.rig.glide = 0; s.rig.boostLeft = 0; s.rig.liftLeft = 0; s.rig.webPulling = false;
}

const _on = [false, false], set2 = (w) => { _on[0] = w[0].active; _on[1] = w[1].active; return _on; };
export function physicsStep(s, dt) {
  const { rig, hands, webs, world, cfg } = s;
  // Floor friction (and the heavier falling gravity) are off while a web holds or pulls you.
  if (rig.glide > 0 && (s.hands[0].contact || s.hands[1].contact)) rig.glide = 0;   // a hand on the floor: your own hands move you again
  rig.webPull = webs[0].taut || webs[1].taut || rig.webPulling;
  const bc = s.bodyCfg || cfg;   // v30: 12-10 Gorilla settings when no web is involved (gorilla1210)
  mark(s);
  if (s.goTo) {   // v94: one web on a monkey: you fly to it (a building web takes over at once)
    set(_chest, rig.position.x + s.headLocal.x, rig.position.y + s.headLocal.y - cfg.chestOffset, rig.position.z + s.headLocal.z);
    if (webs[0].active || webs[1].active || !goStep(s.goTo, rig, _chest, cfg, dt)) s.goTo = null;
  }
  if (s.blast && !blastStep(s.blast, rig.velocity, cfg, dt)) s.blast = null;   // v116: the bazooka at the floor
  if (s.airTug && (rig.grounded || s.goTo || !tugStep(s.airTug, rig.velocity, cfg, dt))) s.airTug = null;   // v101
  integrateBody(rig, bc, dt);
  book(s, 'grav');
  set(_chest, rig.position.x + s.headLocal.x, rig.position.y + s.headLocal.y - cfg.chestOffset, rig.position.z + s.headLocal.z);
  let swingG = true;   // the extra swing gravity is added once, by the first taut web
  for (let i = 0; i < webs.length; i++) {
    updateWrap(webs[i], _chest, world.grid, cfg);   // rope bends round building corners
    applyWeb(webs[i], rig, _chest, cfg, dt, swingG);
    wallAssist(webs[i], rig, _chest, world.grid, cfg, dt);
    if (webs[i].taut) swingG = false;
  }
  book(s, 'web');
  // the throw's push: steer onto the projectile path to the target, spread over zipPushTime
  if (s.zip) {
    const z = s.zip;
    z.push -= dt;
    // smooth start: the push's strength ramps up over zipRampTime (no sudden kick), then holds
    const ramp = Math.min(1, (cfg.zipPushTime - z.push) / cfg.zipRampTime);
    if (z.push >= -1e-9 && z.dvLeft > 0) z.dvLeft -= zipPush(rig.velocity, z.vReq, Math.min(z.dvLeft, z.accel * ramp * dt));
    if (z.push <= 0) s.zip = null;
  }
  if (s.swingPull) { set(_chest, rig.position.x + s.headLocal.x, rig.position.y + s.headLocal.y - cfg.chestOffset, rig.position.z + s.headLocal.z); swingPullStep(s, dt); }
  // v68 pullSharp: its push is shaped in haulStep; the v54 softener on top smeared it out again (never more than 4.7 g, half of it after 0.4 s)
  const ease = featureOn(cfg, 'pullEase') && !(cfg.aimPullHit && s.handPull && s.handPull.offHands), ev = rig.velocity, ex = ev.x, ey = ev.y, ez = ev.z;
  if (s.pullTurn) pullTurnStep(s, dt);
  if (s.handPull) handPullStep(s, dt);
  if (ease) pullEaseStep(s, ex, ey, ez, dt);
  if (s.roofPull) roofPullStep(s, dt);
  if (featureOn(cfg, 'trueWeb')) trueSteer(s, dt); else if (featureOn(cfg, 'swingSteer')) swingSteerStep(s, dt);
  if (s.climbOver) climbOverStep(s, dt);
  // soft arrival at the wall a throw was aimed at (stop at the spot; the hands can then grab it)
  if (s.zipArrive) {
    s.zipArrive.t -= dt;
    if (s.zipArrive.t <= 0) s.zipArrive = null;
    else brakeIntoWall(rig, _chest, s.zipArrive.wx, s.zipArrive.wz, cfg.zipWallTouchSpeed, cfg.swingWallMargin, cfg.zipWallBrake, world.grid, dt);
  }
  if (featureOn(cfg, 'earnSpeed') && featureOn(cfg, 'circleWeb') && s.webMode) momentumStep(s.momentum || (s.momentum = createMomentum()), rig.velocity, set2(webs), rig.grounded, !!s.handPull, cfg, dt); else if (s.momentum) s.momentum = null;   // v71
  book(s, 'pull');
  // release boost (webReleaseBoost), spread evenly over webReleaseBoostTime along your travel
  if (rig.boostLeft > 0) {
    const v = rig.velocity, sp = Math.hypot(v.x, v.y, v.z), dv = Math.min(rig.boostLeft, cfg.webReleaseBoost / cfg.webReleaseBoostTime * dt);
    rig.boostLeft -= dv;
    if (sp > 1e-3) { const k = (sp + dv) / sp; v.x *= k; v.y *= k; v.z *= k; }
  }
  if (rig.liftLeft > 0) {   // v26 release lift (up), spread the same way
    const dv = Math.min(rig.liftLeft, cfg.webReleaseLift / cfg.webReleaseBoostTime * dt + 1e-9);
    rig.liftLeft -= dv; rig.velocity.y += dv;
  }
  book(s, 'rel');
  collideBody(rig, s.headLocal, world, bc);
  book(s, 'hit');
}

/**
 * Advance one rendered frame: update hand velocity trackers (once per frame, since input is
 * sampled per frame), then run fixed physics steps. Returns the number of steps run.
 */
export function runFrame(s, frameDt) {
  const { cfg } = s;
  s.time = (s.time || 0) + frameDt;
  for (const h of s.hands) {
    if (h.connected && frameDt > 0) updateHandTracker(h.tracker, h.gripPos, frameDt, cfg.handVelocityCap);
  }
  // Grip = hold on to walls — except on a hand with a web, where Grip = PULL (webGripPull).
  for (let i = 0; i < s.hands.length; i++) s.hands[i].holdGrip = cfg.gripHold && s.hands[i].gripDown && !(cfg.webGripPull && s.webs[i].active);
  // Web pull input (Grip held / arm yank), once per frame like all input. The force itself is
  // applied in every fixed physics step (applyWeb), so it is frame-rate independent.
  set(_chest, s.rig.position.x + s.headLocal.x, s.rig.position.y + s.headLocal.y - cfg.chestOffset, s.rig.position.z + s.headLocal.z);
  let pulling = 0;
  for (let i = 0; i < s.webs.length; i++) {
    const h = s.hands[i];
    set(_rel, h.gripPos.x - s.headLocal.x, h.gripPos.y - (s.headLocal.y - cfg.chestOffset), h.gripPos.z - s.headLocal.z);
    s.pulls[i] = h.connected ? pullInput(s.webs[i], _chest, h.tracker.velocity, h.grip, cfg, frameDt, _rel) : (s.webs[i].pull = 0);
    if (s.pulls[i] > 0) pulling++;
  }
  if (featureOn(cfg, 'pullReal')) bodyMotion(s, frameDt);
  // Zip throw (v21): a quick pull-back of a web hand throws you toward its web and lets go of it.
  s.zipEvent = -1; s.dropEvent = -1; s.dropPull = false; s.nextEvent = -1; s.jumpEvent = false;
  // v43 swingJump (user decision 2026-12-13: "A/X = swing jump: let go + a powerful controllable launch from the swing's
  // velocity/direction"): A or X in the air with a web on = let go of every web and launch the way you fly, steered by
  // where you look, with a lift.
  if (featureOn(cfg, 'swingJump') && !s.rig.grounded && (s.hands[0].primaryPressed || s.hands[1].primaryPressed) && (s.webs[0].active || s.webs[1].active)) { swingJump(s); s.zipPending = -1; }
  if (cfg.zipThrow && !s.jumpEvent) {
    const backs = [0, 0];
    // v31 pullHand: a lighter pull-back counts (pullHandYankMin); v27: zipYankMin
    const trueOn = featureOn(cfg, 'trueWeb'), circleOn = trueOn && featureOn(cfg, 'circleWeb');
    const aimOn = trueOn && circleOn && featureOn(cfg, 'pullAim360'), yMin = aimOn ? (cfg.aimPullFull ? cfg.aimPullFrom : cfg.aimPullYank) : trueOn ? cfg.truePullYank : featureOn(cfg, 'pullHand') ? cfg.pullHandYankMin : cfg.zipYankMin;
    const late = (w) => aimOn && w.haulD > 0 && w.goneT < cfg.aimPullLate;
    for (let i = 0; i < s.webs.length; i++) {
      const w = s.webs[i], h = s.hands[i];
      // v66: the trigger let go while the arm is already hauling: the haul still counts (people let go IN the pull)
      if (w.active) w.goneT = 0; else { w.goneT = (w.goneT || 0) + frameDt; if (!late(w)) { w.haulD = 0; continue; } }
      w.age = (w.age || 0) + frameDt;
      // v63: where you look counts from the first frame (it waited for the arm's zipArmDelay: part of the lag of a cut)
      if (circleOn) { w.lookX = s.headFwd.x; w.lookZ = s.headFwd.z; if (w.ease > 0 && !w.turn) w.open = sideOpen(w, _chest, s.rig.velocity, s.world.grid, cfg, s.headFwd); }
      if (!h.connected || w.age < (aimOn && cfg.aimPullArm ? cfg.aimPullArm : cfg.zipArmDelay)) continue;
      set(_rel, h.gripPos.x - s.headLocal.x, h.gripPos.y - (s.headLocal.y - cfg.chestOffset), h.gripPos.z - s.headLocal.z);
      backs[i] = yankBack(w, _chest, h.tracker.velocity, _rel, cfg);
      const arm = featureOn(cfg, 'pullReal') ? armVelocity(s, h) : null;
      if (arm) backs[i] = Math.min(backs[i], yankBack(w, _chest, arm, _rel, cfg));
      // v40 pullSteer: in the air and moving, a quick yank of the web hand in ANY direction is a pull (it steers
      // the push) — before, only a pull AWAY from the web counted, so pulling up or toward the web's side did nothing
      if (arm && aimPullOn(s)) { const q = h.tracker.velocity; backs[i] = Math.min(haulSpeed(cfg, arm, webDir(s, i, _wd1)), Math.hypot(q.x, q.y, q.z)); }   // v65: a haul any way
      // v69: just after a shot only a clear, quick haul away from the web counts, but at once. An arm still swinging out from the shot is no haul: it must come to rest (or turn round) first.
      if (aimOn && arm && cfg.aimPullArm && w.age < cfg.zipArmDelay) {
        const d = webDir(s, i, _wd1), to = (arm.x * d.x + arm.y * d.y + arm.z * d.z) / Math.max(backs[i], 0.1);
        if (to > 0.1 && backs[i] >= cfg.aimPullYank) w.swungOut = true;
        if (to > -0.4 || backs[i] < cfg.aimPullSure) backs[i] = 0;
      }
      if (w.swungOut) { if (haulSpeed(cfg, arm, webDir(s, i, _wd1)) < cfg.aimPullYank || w.age > 0.5) w.swungOut = false; else backs[i] = 0; }
      if (trueOn) { w.lookX = s.headFwd.x; w.lookZ = s.headFwd.z; w.drawV = Math.max(0, backs[i]); }
      if (trueOn) {   // v57: one haul = one pull (the hand must come to rest first); only hauling back counts
        if (backs[i] < (aimOn ? cfg.aimPullYank : yMin) * 0.5) { w.pullReady = true; w.haulD = 0; } else w.haulD = (w.haulD || 0) + backs[i] * frameDt;
        if (aimOn && w.haulD < cfg.aimPullReach) backs[i] = Math.min(backs[i], yMin * 0.99);   // v66: the hand must really travel (a twitch is no haul), then an easy arm is enough
        if (!w.pullReady || (s.handPull && !(s.handPull.aim360 && (s.handPull.over || (cfg.aimPullFull && s.handPull.t >= 0.12 && !s.handPull.hands.includes(i)))))) backs[i] = 0;   // (v65: a haul that is only fading out makes room for the next; v69: the other hand need not wait for the first one's haul to end)
      } else if (featureOn(cfg, 'pullSteer') && steerable(s, [i])) {
        const hv = h.tracker.velocity, hs = Math.min(Math.hypot(hv.x, hv.y, hv.z), arm ? Math.hypot(arm.x, arm.y, arm.z) : Infinity);
        if (hs >= cfg.pullSteerYank) backs[i] = Math.max(backs[i], hs);
      }
      // v30 pullHand: remember the hand's motion at the strongest moment of its pull-back (= the push direction)
      if (backs[i] > s.ppk[i]) { s.ppk[i] = backs[i]; copy(s.pvel[i], h.tracker.velocity); }
    }
    if (s.zipPending < 0) { for (let k = 0; k < 2; k++) if (backs[k] < yMin) s.ppk[k] = 0; }
    if (s.zipPending >= 0) {
      const i = s.zipPending, o = 1 - i;
      s.zipPendingBack = Math.max(s.zipPendingBack, backs[i]);
      s.zipPendingT -= frameDt;
      if (!s.webs[i].active && !late(s.webs[i])) s.zipPending = -1;                       // let go meanwhile: no throw
      else {
        if ((s.webs[o].active || late(s.webs[o])) && backs[o] >= yMin) s.zipPendingBoth = true;
        if (s.zipPendingBoth) s.zipPendingBack = Math.max(s.zipPendingBack, backs[o]);
        if (s.zipPendingT <= 0) { doPullBack(s, i, s.zipPendingBack, s.zipPendingBoth && (s.webs[o].active || late(s.webs[o]))); s.zipPending = -1; }
      }
    } else {
      const a = backs[0] >= yMin, b = backs[1] >= yMin;
      // a pull-back starts: measure it for zipPairWindow (its peak speed = the throw's strength), and
      // the other hand may join in that time (two-web throw)
      if (a || b) { const i = a && b ? (backs[0] >= backs[1] ? 0 : 1) : a ? 0 : 1; s.zipPending = i; const o = 1 - i, join = s.webs[o].active && (a && b ? false : backs[o] > cfg.pullQuickJoin);
        s.zipPendingT = cfg.aimPullHit && aimPullOn(s) ? 0 : featureOn(cfg, 'pullHand') ? (featureOn(cfg, 'pullQuick') && !s.rig.grounded && !join ? 0 : cfg.pullHandPairWindow) : cfg.zipPairWindow; s.zipPendingBack = backs[i];
        if (a && b) s.zipPendingBoth = true; else s.zipPendingBoth = false; 
        if (s.zipPendingT <= 0) { doPullBack(s, i, s.zipPendingBack, s.zipPendingBoth); s.zipPending = -1; } }
    }
  }
  followRate(s, frameDt); followHaul(s, frameDt); hauledOff(s);
  if (s.zipGhostT > 0) s.zipGhostT -= frameDt;
  // While a web pulls you, your hands slide over floors and walls instead of stopping you (a
  // touching Gorilla hand sets your speed — it used to cancel the pull every frame). Same just after a throw.
  s.rig.webPulling = pulling > 0 || s.zipGhostT > 0 || !!s.goTo;
  const trueW = featureOn(cfg, 'trueWeb'), two = s.webs[0].active && s.webs[1].active;
  if (trueW) {                                        // two webs: the nearer one pulls more (v58: 15:35, 19:18)
    const q = (w) => 1 / Math.max(4, Math.hypot(w.anchor.x - s.rig.position.x, w.anchor.y - s.rig.position.y, w.anchor.z - s.rig.position.z)), a = two ? q(s.webs[0]) : 1, b = two ? q(s.webs[1]) : 1;
    s.webs[0].pairShare = two ? 2 * cfg.truePair * a / (a + b) : 1; s.webs[1].pairShare = two ? 2 * cfg.truePair * b / (a + b) : 1;
  }
  for (const w of s.webs) w.pullShare = pulling > 1 ? 1 / pulling : 1;   // two webs share one pull strength
  // v30 gorilla1210: is a web carrying you? (a web on, a throw/pull in progress, or flying after one
  // until you land or plant a hand). Yes = the v27 web physics; no = the approved 12-10 Gorilla settings.
  if (s.webs[0].active || s.webs[1].active || s.zip || s.swingPull || s.handPull || s.roofPull || s.goTo) s.webMode = true;
  else if (s.rig.grounded || s.planted > 0) s.webMode = false;
  s.bodyCfg = s.cfgG && !s.webMode ? s.cfgG : cfg;
  // v30 swingMiddle: a web shot while standing becomes a swing rope once you leave the ground moving
  // (stepping/jumping off a roof): its pivot then goes over your line, like a web shot in the air.
  if (!trueW && featureOn(cfg, 'swingMiddle') && !s.rig.grounded) {
    for (const w of s.webs) {
      if (!w.active || !w.groundShot || w.zip) continue;   // v43: never while a Grip reel pulls you to the real spot
      if (len(s.rig.velocity) <= cfg.middleMinSpeed) continue;
      w.groundShot = false;
      set(_chest, s.rig.position.x + s.headLocal.x, s.rig.position.y + s.headLocal.y - cfg.chestOffset, s.rig.position.z + s.headLocal.z);
      if (placePivot(w, w.visualAnchor, _chest, cfg, w.normal, s.rig.velocity, s.headFwd, false, s.world.grid)) { w.length = Math.max(cfg.minRopeLength, len3(w.anchor, _chest)); w.targetLength = w.length; w.taut = false; }
      // v31: a long web from the roof no longer drops you to the street before it catches
      if (clampSwingLength(w, _chest, cfg, s.world.groundY, s.headLocal.y - cfg.chestOffset)) w.taut = false;
    }
  }
  // v34 swingNatural (video anotherone.mp4, 13–18 s: hung in mid-air 28 m from the building, swaying, stuck):
  // a swing point that is not where the web sticks (travel-line pivot, rope fitted to the space below) only
  // makes sense while the swing carries you forward. Swinging BACK (away from the web spot) or nearly
  // stopped, the point slides to the real web spot at pivotHomeSpeed; the rope pays out as it slides (no
  // yank), so you swing over to the building — where your hands can push off — instead of hanging in the air.
  if (!trueW && featureOn(cfg, 'swingNatural') && cfg.pivotHomeSpeed > 0) {
    const r = s.rig, v = r.velocity, sp = len(v);
    set(_chest, r.position.x + s.headLocal.x, r.position.y + s.headLocal.y - cfg.chestOffset, r.position.z + s.headLocal.z);
    for (const w of s.webs) {
      if (!w.active) { w.travel = null; continue; }
      // the way you were going when this web took you (horizontal), kept for the web's life
      if (!w.travel) { const hv = Math.hypot(v.x, v.z); w.travel = hv > 1 ? { x: v.x / hv, z: v.z / hv } : { x: 0, z: 0 }; }
      // v48 swingAim: a stray web (shot behind you, it carried you on) lets go when its swing is over, also when its rope
      // is bent round a corner — instead of leaving you hanging stuck beside the wall (corner stress: 17/300 → see tests)
      // v51 hangSwing: the swing died (slow, the swing point above you) but your web is off to the side: swing over to it
      if (featureOn(cfg, 'hangSwing') && w.held && !w.spent && !w.zip && !w.pulled && !r.grounded && !s.handPull) {
        const px = w.anchor.x - _chest.x, py = w.anchor.y - _chest.y, pz = w.anchor.z - _chest.z;
        w.hangT = sp < cfg.hangSpeed && Math.hypot(px, pz) < cfg.hangOver * py ? (w.hangT || 0) + frameDt : 0;
        if (w.hangT >= cfg.hangTime) { w.hangT = 0; if (holdOn(s, w, v, true)) continue; }
      }
      if (w.held) {   // v50 swingHold: only once you hang still: the swing point drifts to the real spot (never left hanging in mid-air, v34)
        w.restT = sp <= cfg.pivotHomeSlow ? (w.restT || 0) + frameDt : w.drift ? w.restT : 0;
        if (w.restT < cfg.swingHoldRest || w.zip || r.grounded) continue;
        const va = w.visualAnchor, a = w.anchor, gx = va.x - a.x, gy = Math.min(0, va.y - a.y), gz = va.z - a.z, gap = Math.hypot(gx, gy, gz);   // (never lifts you)
        w.drift = gap > 0.05;
        if (w.drift) { const st = Math.min(1, cfg.swingHoldDrift * frameDt / gap); set(a, a.x + gx * st, a.y + gy * st, a.z + gz * st); }
        continue;
      }
      if (w.stray && !w.pulled && !w.zip && !w.spent && !r.grounded && sp <= cfg.pivotHomeSlow) { slackWeb(w, v, cfg, r); continue; }
      if (w.zip || r.grounded || w.nWraps > 0 || w.liftFloor != null) continue;   // v35: never while the rope bends round a corner; v38: nor while a street lift raises you
      const va = w.visualAnchor, a = w.anchor;
      const gx = va.x - a.x, gy = va.y - a.y, gz = va.z - a.z, gap = Math.hypot(gx, gy, gz);
      if (gap < 0.05) continue;
      const back = cfg.pivotHomeBack !== false && v.x * w.travel.x + v.z * w.travel.z < -0.5;   // swinging BACK the way you came
      if (!back && sp > cfg.pivotHomeSlow) continue;
      if (w.switchBack && sp > cfg.pivotHomeSlow) continue;   // v42: turning back on purpose — the point stays on your line
      const st = Math.min(gap, cfg.pivotHomeSpeed * frameDt) / gap;
      set(a, a.x + gx * st, a.y + gy * st, a.z + gz * st);
      w.length = Math.max(w.length, len3(a, _chest));
      w.targetLength = Math.max(w.targetLength, Math.min(w.length, w.targetLength + cfg.pivotHomeSpeed * frameDt));
    }
  }
  // v39 swingThrough (user 2026-12-15: "the swing doesn't go through and just gets you back"; probe: holding a web
  // 5 s, about half the swings carried you up the far side and then dragged you BACK the way you came). A swing
  // that has gone under its swing point and is ahead of it, and no longer carries you forward (forward speed <
  // swingThroughSpeed), is over: the web lets go (with the normal release, so rising = the bounce up). A web shot
  // behind you, a corner turn (you end beside the spot, not ahead), wraps, pulls and zips never let go by this.
  if (!trueW && featureOn(cfg, 'swingThrough')) {
    const r = s.rig, v = r.velocity;
    set(_chest, r.position.x + s.headLocal.x, r.position.y + s.headLocal.y - cfg.chestOffset, r.position.z + s.headLocal.z);
    for (const w of s.webs) {
      if (!w.active || w.spent) { if (!w.active) w.through = 0; continue; }
      const tr = w.travel;
      if (!tr || (tr.x === 0 && tr.z === 0) || w.drift || w.zip || r.grounded || w.nWraps > 0 || w.liftFloor != null || s.handPull || s.swingPull) continue;
      const carry = swingCarries(s, w, v);   // v53
      const along = (_chest.x - w.anchor.x) * tr.x + (_chest.z - w.anchor.z) * tr.z;
      if (along <= 0 && !carry) { w.through = 1; continue; }          // behind / under the swing point: the swing is still ahead
      if (!carry && (w.through !== 1 || along < cfg.swingThroughPast)) continue;
      if (v.x * tr.x + v.z * tr.z >= cfg.swingThroughSpeed && !carry) continue;
      if (featureOn(cfg, 'swingHold') && holdOn(s, w, v)) continue;
      if (featureOn(cfg, 'webNext') && r.position.y - (s.world.groundY ?? 0) < cfg.webNextLow) continue;   // v54: nothing to go on to and low = still a rope; high = you fly on free   // v50: the next swing
      slackWeb(w, v, cfg, r); w.through = 0;   // v40: loose, not gone (user: "poof disappear")
    }
  }
  // v50 swingHold: a web that went loose while you hold it takes you again as soon as you stop rising
  if (!trueW && featureOn(cfg, 'swingHold') && !s.rig.grounded && !s.handPull && !s.swingPull) {
    const r = s.rig, v = r.velocity;
    set(_chest, r.position.x + s.headLocal.x, r.position.y + s.headLocal.y - cfg.chestOffset, r.position.z + s.headLocal.z);
    for (const w of s.webs) if (w.active && w.spent && !w.zip && !w.gripPull && v.y < cfg.swingHoldRise && !holdOn(s, w, v)) realCatch(s, w);
  }
  // v32 swingNatural (bug video: dragged along the street on a tight web at 12–17 m/s, couldn't get up):
  // a tight web that drags you along the floor shortens (autoShortenSpeed, carrying you) until the bottom
  // of its arc is swingFloorClear above the floor you were on — it lifts you into a swing. v27 did this
  // all the time (swingMinHeight); here only from the floor, and it ends once that height is reached.
  if (!trueW && featureOn(cfg, 'swingNatural') && cfg.swingFloorClear > 0) {
    const r = s.rig, hs = Math.hypot(r.velocity.x, r.velocity.z), feet = s.headLocal.y - cfg.chestOffset;
    // v38 streetStart (bug video 2026-12-14: low in the street with a web high up a wall, moving slowly, nothing
    // happened "for a long time" — probe: 12 of 24 street starts below 3 m/s stayed on the floor 4 s): low by the
    // street (feet < swingFloorClear up) and moving at all, a high web lifts you into a swing the same way a tight
    // web dragging you does (v32): no need to run at 3 m/s first. Its swing point goes over the way you look
    // (along the street, not into the wall). Standing still: still nothing (v18 decision).
    const gY = s.world.groundY ?? 0, lowNow = r.grounded || r.position.y - gY < cfg.swingFloorClear;
    const moving = r.grounded ? hs > cfg.streetStartMinSpeed : len(r.velocity) > cfg.streetStartMinSpeed;
    // only the slow case (below pivotTravelMinSpeed along the street): faster, the swing already works (and a fast
    // swing that dips low must not have its swing point moved mid-swing — swing bot: 387 → 235 m when it did)
    const street = featureOn(cfg, 'streetStart') && lowNow && moving && hs < cfg.pivotTravelMinSpeed;
    for (const w of s.webs) {
      if (!w.active || w.zip) { w.liftFloor = null; continue; }
      if (w.liftFloor == null && street && !w.pulled && w.anchor.y > r.position.y + feet + cfg.swingFloorClear + cfg.streetStartAbove) {
        set(_chest, r.position.x + s.headLocal.x, r.position.y + s.headLocal.y - cfg.chestOffset, r.position.z + s.headLocal.z);
        if (w.groundShot || !w.travelPivot) {
          w.groundShot = false;
          if (placePivot(w, w.visualAnchor, _chest, cfg, w.normal, r.velocity, s.headFwd, true, s.world.grid)) { w.length = Math.max(cfg.minRopeLength, len3(w.anchor, _chest)); w.targetLength = w.length; w.taut = false; }
        }
        w.liftFloor = r.grounded ? r.position.y : gY;
      }
      if (r.grounded && w.taut && hs > cfg.swingLiftMinSpeed && w.anchor.y > r.position.y + feet + cfg.swingFloorClear) w.liftFloor = r.position.y;
      if (w.liftFloor == null) continue;
      const target = Math.max(cfg.ropeTakeUpMinLength, w.anchor.y - w.liftFloor - cfg.swingFloorClear - feet);   // v33: never a short rope
      if (w.length <= target + 0.05) { w.liftFloor = null; continue; }
      w.targetLength = Math.min(w.targetLength, target);
    }
  }
  // Gorilla hands run once per rendered frame (like the original), body physics at a fixed rate.
  mark(s);
  const onWeb = s.webs[0].active || s.webs[1].active || s.zip || s.swingPull || s.handPull || s.roofPull || s.goTo; s.offWeb = onWeb ? 0 : s.rig.grounded || !s.webMode ? 9 : (s.offWeb ?? 0) + frameDt; s.rig.webFree = s.offWeb >= (cfg.wallAfterWeb || 0);
  s.planted = gorillaHands(s.rig, s.hands, s.headLocal, s.world, s.bodyCfg, s.gorilla, frameDt);
  book(s, 'hand');
  const fixed = 1 / cfg.physicsHz;
  s.accumulator += frameDt;
  let steps = 0;
  s.wallTouch = false;   // body touched a wall in ANY step of this frame (tests / probes read it)
  while (s.accumulator >= fixed && steps < cfg.maxSubstepsPerFrame) {
    physicsStep(s, fixed);
    if (s.rig.wallHit) s.wallTouch = true;
    s.accumulator -= fixed;
    steps++;
  }
  if (steps === cfg.maxSubstepsPerFrame) s.accumulator = 0; // drop backlog, never spiral
  settleLedger(s.ledger, frameDt);
  // Smooth drawing: 120 Hz physics in 72 Hz frames runs 1 or 2 steps per frame, so at speed the
  // body would jump 1 step, then 2, then 1… (judder). Draw it where it was `fixed - accumulator`
  // ago instead (≤ 1 step = 8 ms behind): it then moves the same distance every frame.
  const back = fixed - s.accumulator, v = s.rig.velocity, p = s.rig.position;
  set(s.renderPos, p.x - v.x * back, p.y - v.y * back, p.z - v.z * back);
  return steps;
}
