// Web physics (PURE, no Three.js). Brief §5. Rebuilt 2026-12-12 (v16) — see NOTES.md "Web rebuild".
//
// A web is a ROPE from the body (chest) to a point on a building. Every fixed physics step,
// applyWeb() runs these stages, each with ONE job, in this order:
//
//   1. PULL        (input → force)    holding the pull accelerates you toward the web spot
//   2. ARRIVAL     (pull only)        closing on the web spot, you brake so you arrive, not slam;
//                                     still pulling once there = held at the spot
//   3. ROPE LENGTH (geometry only)    the rope reels in behind you; the swing-height assist
//   4. CONSTRAINT  (the rope itself)  never further than the rope's length: remove outward speed
//
// Gravity, drag and collisions live in locomotion.js; the rope never moves you through a wall
// (collideBody runs after it). Velocity is only ever changed by forces (bounded m/s²): nothing in
// here sets a speed, teleports, or depends on frame rate.
//
// Two anchors: `visualAnchor` is where the web REALLY sticks (drawn). `anchor` is the swing pivot:
// for a swing it may sit sideways over your line of travel (wallPivotAssist, keeps swings in the
// street). The pull always pulls along the rope you're on, toward `anchor`:
//  • slow (standing, hanging, < webZipMaxSpeed) when you start pulling, or a web you shot while
//    not swinging = a ZIP: the pivot becomes the
//    real web spot (rope length = the distance at that moment, so nothing jumps) and you fly there,
//    brake, and are held there while you keep pulling;
//  • swinging fast = a SWING PULL: the rope you swing on shortens, so you speed up and rise along
//    your swing line instead of being dragged sideways into the wall the web is on.

import { v3, set, copy, sub, scale, addScaled, dot, len, dist, normalize } from './vec.js';
import { createWraps, ropePivot } from './ropeWrap.js';
import { integrateBody } from './locomotion.js';
import { featureOn } from './features.js';
import { attachTrue, applyTrue } from './trueWeb.js';
import { attachCircle, applyCircle, cornerSpot } from './circleWeb.js';
import { raycast } from './collision.js';

export function createWeb(side) {
  return { side, active: false, anchor: v3(), visualAnchor: v3(), normal: v3(0, 1, 0),
    length: 0, targetLength: 0, taut: false, caught: 0,
    pull: 0,          // pull command this step, 0..1 (from pullInput, once per frame)
    pullShare: 1,     // 1 / number of webs pulling (two webs share one arm strength)
    pulled: false,    // has been pulled since attaching (the rope then reels in all the way)
    travelPivot: false, // the pivot was moved over your line of travel (a fast swing)
    zip: false,       // the pull goes to the real web spot (arrival braking + holding there)
    holding: false,   // zipped all the way to the spot and still pulling: held there (no bobbing)
    yank: 0, yankT: 0,
    // rope wrapping (ropeWrap.js): wraps[0..nWraps-1] = corners the rope bends round; wrapLen =
    // rope lying still from the anchor to the last wrap; web.length is then the FREE part only.
    wraps: createWraps(), nWraps: 0, wrapLen: 0, prevChest: v3(), prevOk: false,
    tension: 0 };   // m/s² the web pulled on you last step (sound / vibration / tests)
}

/**
 * Attach at `anchor` (the hit point); rope length = current distance from `point` (the chest).
 * Swing-height assist: if the bottom of the swing arc would be lower than swingMinHeight above the
 * ground, the rope shortens (autoShortenSpeed) to targetLength. `ropeToFeet` = chest → feet.
 * `surfaceNormal` + `vel`: the wall pivot assist (pivot moved sideways over your line of travel).
 */
/**
 * v77: where a web shot NOW really sticks. In the air a shot well to your side catches the building's edge (cornerSpot), up to 12 m from where you
 * point. attachWeb and the aim mark both ask here, so what you see is what you get. out: { point, normal, corner, edge (point on that edge, same height), fx, fz }.
 */
export function landingSpot(anchor, normal, point, cfg, vel, grounded, look, grid, out) {
  out.corner = false; copy(out.normal, normal || UP); copy(out.point, anchor);
  if (grounded || !featureOn(cfg, 'trueWeb') || !featureOn(cfg, 'circleWeb')) return out;
  const q = cornerSpot(anchor, normal, point, vel, grid, cfg, look); if (!q) return out;
  out.corner = true; out.fx = q.fx; out.fz = q.fz; copy(out.point, q); set(out.edge, q.x + q.fx * q.past, q.y, q.z + q.fz * q.past); return out;
}
export const createLanding = () => ({ point: v3(), normal: v3(), edge: v3(), corner: false, fx: 0, fz: 0 });
const UP = v3(0, 1, 0), _land = createLanding();

export function attachWeb(web, anchor, point, cfg, groundY = null, ropeToFeet = 1.2, surfaceNormal = null, vel = null, grounded = false, look = null, grid = null) {
  web.active = true; web.spent = false; web.loaded = false; web.shotBehind = undefined; web.switchBack = false; web.stray = false; web.gave = 0; web.held = false; web.owed = false; web.restT = 0; web.drift = false;
  web.groundShot = false; web.grabT = 0; web.grabbing = false; web.lowY = groundY == null ? -1e9 : groundY + ropeToFeet;   // chest height standing on the street
  // v50: a fresh swing rope stretches a little while it catches you (not into the street: the arc bottom is ≥ 3 m up)
  web.giveMax = featureOn(cfg, 'swingHold') ? (groundY == null ? cfg.swingGive : Math.max(0, Math.min(cfg.swingGive, (point.y - groundY - ropeToFeet - 1) / 2))) : 0;
  web.pulled = false; web.zip = false; web.travelPivot = false;
  web.nWraps = 0; web.wrapLen = 0; web.prevOk = false; web.tension = 0; web.holding = false; web.pull = 0; web.yank = 0; web.yankT = 0; web.age = 0;
  if (surfaceNormal) copy(web.normal, surfaceNormal); else set(web.normal, 0, 1, 0);
  web.corner = false;
  const land = landingSpot(anchor, surfaceNormal, point, cfg, vel, grounded, look, grid, _land);
  if (land.corner) { anchor = land.point; web.corner = true; web.fwdX = land.fx; web.fwdZ = land.fz; }
  copy(web.visualAnchor, anchor);
  copy(web.anchor, anchor);
  if (featureOn(cfg, 'trueWeb')) { attachTrue(web, anchor, point, cfg, vel, look, surfaceNormal); if (featureOn(cfg, 'circleWeb')) attachCircle(web, point, cfg, vel, grid, surfaceNormal); return; }   // v57: one honest web
  const hs = vel ? Math.hypot(vel.x, vel.z) : 0;
  // v18: shot while standing on the ground = a plain rope to where it sticks. It does nothing by
  // itself ("stationary attachments do not pull you"): no hidden pivot in the air, no shortening
  // that lifted you ~8 m. Grip pulls you in; running / jumping swings you on it.
  if (grounded && hs < cfg.pivotTravelMinSpeed) {
    // a little slack, like a real line lying there: standing still it never tugs you along the floor
    web.length = Math.max(cfg.minRopeLength, dist(point, web.anchor) + cfg.webGroundSlack);
    web.targetLength = web.length;
    web.taut = false; web.caught = 0;
    web.groundShot = featureOn(cfg, 'swingMiddle');   // v30: becomes a swing rope when you leave the ground moving (step.js)
    return;
  }
  web.switchBack = switchBack(cfg, vel, look, point, anchor);
  if (web.switchBack) web.travel = { x: web.switchBack.x, z: web.switchBack.z };   // the new way: swingThrough / pivot home judge by it
  placePivot(web, anchor, point, cfg, surfaceNormal, vel, look, false, grid);
  if (featureOn(cfg, 'swingAim') && !grounded && web.travelPivot && !web.switchBack) fitSwingRope(web, point, cfg, hs, vel);
  if (featureOn(cfg, 'swingClose') && !grounded && web.travelPivot) lengthenSwing(web, point, cfg, hs, vel, groundY, ropeToFeet);
  clampSwingLength(web, point, cfg, groundY, ropeToFeet);   // v31 (swingNatural on; length set again just below)
  // v19: slow (hanging) on a wall web = the rope goes to where it really sticks, so gravity swings
  // you in to the wall and holds you against it (it used to hang you under a hidden point in mid-air,
  // as far from the wall as you shot it from). swingWallBrake eases that arrival into a soft touch.
  web.length = Math.max(cfg.minRopeLength, dist(point, web.anchor));
  web.targetLength = web.length;
  if (groundY !== null && cfg.swingMinHeight > 0) {
    const maxLen = web.anchor.y - groundY - cfg.swingMinHeight - ropeToFeet;
    // Low anchor (just above the street): never shorten more than swingMaxShorten of the rope.
    const lowAnchor = web.anchor.y - groundY < cfg.swingHighAnchor;
    const floor = lowAnchor ? web.length * (1 - cfg.swingMaxShorten) : 0;
    web.targetLength = Math.max(cfg.minRopeLength, floor, Math.min(web.length, maxLen));
  }
  web.taut = false;
  web.caught = 0;
}

/**
 * Travel-line pivot (wallPivotAssist): remove the forward part of (you − anchor), move the pivot by the
 * sideways rest, so the swing goes along your line of travel instead of into the wall. v27: only when
 * moving faster than pivotTravelMinSpeed horizontally. v30 swingMiddle: also when moving slower
 * sideways but faster than middleMinSpeed in any direction (falling, stepping off a roof): the line
 * then is the way you LOOK. Hanging still: no move (rope to the real spot). Returns true if moved.
 */
export function placePivot(web, anchor, point, cfg, surfaceNormal, vel, look = null, forceLook = false, grid = null) {
  if (!vel || !(cfg.wallPivotAssist > 0) || (surfaceNormal && surfaceNormal.y >= 0.5)) return false;
  const hs = Math.hypot(vel.x, vel.z);
  let fx, fz;
  if (hs > cfg.pivotTravelMinSpeed) { fx = vel.x / hs; fz = vel.z / hs; }
  else if (look && ((featureOn(cfg, 'swingMiddle') && len(vel) > cfg.middleMinSpeed) || forceLook) && Math.hypot(look.x, look.z) > 0.1) {
    const ll = Math.hypot(look.x, look.z); fx = look.x / ll; fz = look.z / ll;
  } else return false;
  const nl = surfaceNormal ? Math.hypot(surfaceNormal.x, surfaceNormal.z) : 0;
  // v51 middleLook: drifting slowly INTO the wall you web while you look along it = the swing goes the way you look
  let byLook = false;
  if (look && nl > 0.5 && hs > cfg.pivotTravelMinSpeed && hs < cfg.middleLookMax && featureOn(cfg, 'middleLook')) {
    const ll = Math.hypot(look.x, look.z), nx = surfaceNormal.x / nl, nz = surfaceNormal.z / nl;
    if (ll > 0.1 && -(fx * nx + fz * nz) > cfg.middleLookInto) {
      const lx = look.x / ll, lz = look.z / ll;
      if (lx * fx + lz * fz < Math.cos(cfg.middleLookAngle * Math.PI / 180) && Math.abs(lx * nx + lz * nz) <= 0.7) { fx = lx; fz = lz; byLook = true; }
    }
  }
  if (nl > 0.5) {
    const nx = surfaceNormal.x / nl, nz = surfaceNormal.z / nl, vn = nx * fx + nz * fz;
    if (Math.abs(vn) > 0.7) { fx = nx; fz = nz; }          // web on the face in front of you
    else { fx -= nx * vn; fz -= nz * vn; const fl = Math.hypot(fx, fz); fx /= fl; fz /= fl; } // side wall: along the street
  }
  const hx = point.x - anchor.x, hz = point.z - anchor.z;
  const along = hx * fx + hz * fz;
  const assist = cfg.wallPivotAssist * (1 - (byLook ? 0 : 1) * turnShare(cfg, vel, look, hx, hz, anchor, surfaceNormal, grid, point));
  web.turn = assist < cfg.wallPivotAssist;
  addScaled(web.anchor, anchor, { x: hx - fx * along, y: 0, z: hz - fz * along }, assist);
  // v51: …with the swing point a little out from that wall, so the rope also brakes your drift into it
  if (byLook) { const o = cfg.middleLookOut * hs; web.anchor.x += surfaceNormal.x / nl * o; web.anchor.z += surfaceNormal.z / nl * o; }
  web.travelPivot = true;
  return true;
}

/**
 * v48 swingAim: the rope fits what you are doing (user 2026-12-20; probe tests/v48ropes.mjs).
 *  • a cut / drift (the swing goes round the real spot): the swing point is at most swingCutSide m to your side. A web
 *    across the street gave a 20–34 m rope that hardly turned you and let you drop.
 *  • a stray web behind you while you look ahead: the swing point goes swingStrayAhead m ahead on your line, so the rope
 *    carries you on. It went dead at once (v41: so it would not pull you back) and you fell ~17 m with a web on.
 */
function fitSwingRope(web, point, cfg, hs, vel) {
  const a = web.anchor;
  if (!web.turn && hs >= cfg.swingStraySpeed) {
    const tx = vel.x / hs, tz = vel.z / hs, al = (a.x - point.x) * tx + (a.z - point.z) * tz;
    if (al < -1 && a.y > point.y + 1) { a.x += tx * (cfg.swingStrayAhead - al); a.z += tz * (cfg.swingStrayAhead - al); web.stray = true; }
  }
  const tx = vel.x / Math.max(1e-6, hs), tz = vel.z / Math.max(1e-6, hs);
  if (web.turn) {
    // sideways reach at most swingCutSide (the forward part stays: nearer, you would swing into the wall before the corner)
    const al = (a.x - point.x) * tx + (a.z - point.z) * tz, sx = a.x - point.x - tx * al, sz = a.z - point.z - tz * al, sl = Math.hypot(sx, sz);
    if (sl > cfg.swingCutSide) { const k = cfg.swingCutSide / sl; a.x = point.x + tx * al + sx * k; a.z = point.z + tz * al + sz * k;
      if (a.y > point.y) a.y = Math.min(a.y, point.y + Math.max(cfg.swingCutUp, (a.y - point.y) * k)); }   // and lower with it, like a nearer web
  }
}

/**
 * v49 swingClose (random-play probe tests/playFuzz.mjs): flying close beside a wall and webbing it a few metres away gave a
 * swing rope of 1.5–4 m: a whip (7 g), or over at once (430 of 485 ropes that went dead right away), or stuck. The swing
 * point moves out along the rope, the same way you aimed, until the rope is swingMinLength long (the mirror of
 * clampSwingLength, which shortens too long ones). Only a side wall: a wall straight ahead of you is a web to land on.
 */
function lengthenSwing(web, point, cfg, hs, vel, groundY, ropeToFeet) {
  const a = web.anchor, n = web.normal, nh = Math.hypot(n.x, n.z);
  if (hs < cfg.swingMinLengthSpeed || nh < 0.5) return;
  if (!web.switchBack && !web.turn && Math.abs(vel.x * n.x + vel.z * n.z) / (nh * hs) > 0.7) return;
  if (web.turn && !cfg.swingMinLengthTurn) return;
  const dx = a.x - point.x, dy = a.y - point.y, dz = a.z - point.z, D = Math.hypot(dx, dy, dz);
  // ...and never so short for your speed that the swing presses you harder than swingMinLengthDecel
  const min = Math.max(web.turn ? cfg.swingMinLengthTurn : cfg.swingMinLength, hs * hs / cfg.swingMinLengthDecel);
  if (D < 0.1 || D >= min || dy <= 0) return;
  let f = min / D;
  // low over the street: only as long as the bottom of the swing stays clear of it
  if (groundY != null && D - dy > 1e-6) f = Math.min(f, Math.max(1, (point.y - (groundY + cfg.swingFloorClear + ropeToFeet)) / (D - dy)));
  set(a, point.x + dx * f, point.y + dy * f, point.z + dz * f);
}

/**
 * v42 swingSwitch (user 2026-12-16: "swinging forward and you want to switch back — it won't work, you keep going
 * forward or go to the ground"; probe tests/v42cases.mjs: 0 of 147 back-turns turned, 87 dropped you to the street).
 * You LOOK back (≥ swingSwitchLook° off your travel) and the web sticks where you look (behind you, within
 * acos(swingSwitchAim) of your look): that web is on purpose. It is NOT paid out like a stray web behind you
 * (swingNoBackCatch): the rope catches you and the pendulum swings you back the way you look. The swing point stays
 * on your line (travel-line pivot), so you swing back down the street, not into the side wall.
 * Returns the look way {x, z} (unit) or false.
 */
function switchBack(cfg, vel, look, point, anchor) {
  if (!vel || !look || !featureOn(cfg, 'swingSwitch')) return false;
  const hs = Math.hypot(vel.x, vel.z), ll = Math.hypot(look.x, look.z);
  const hx = anchor.x - point.x, hz = anchor.z - point.z, hl = Math.hypot(hx, hz);
  if (hs < cfg.pivotTravelMinSpeed || ll < 0.1 || hl < 0.5) return false;
  const tx = vel.x / hs, tz = vel.z / hs, lx = look.x / ll, lz = look.z / ll;
  const cosLook = tx * lx + tz * lz;
  const back = cosLook <= Math.cos(cfg.swingSwitchLook * Math.PI / 180);
  // v48 swingAim: your hand counts too. A web shot beside-and-behind you while you look at least swingAimLook° toward
  // that side is on purpose (in VR the hand goes all the way, the head only part): before, it went dead at once and
  // you fell. Looking straight ahead it is still a stray web.
  if (!back && featureOn(cfg, 'swingAim') && cosLook < Math.cos(cfg.swingAimLook * Math.PI / 180) && (tx * lz - tz * lx) * (tx * hz - tz * hx) > 0 && (hx * tx + hz * tz) / hl < -cfg.ropeBackCatchCos) return { x: hx / hl, z: hz / hl };
  if (!back) return false;   // not looking back
  if ((hx * tx + hz * tz) / hl >= 0) return false;                                       // web not behind you
  if ((hx * lx + hz * lz) / hl < cfg.swingSwitchAim) return false;                        // not where you look
  return { x: lx, z: lz };
}

/**
 * v38 swingTurn (the user's sharp turns; BattleGlide free-play 9:19: a web on the corner of a tower ahead-right
 * carries you round it, the view turns ~140°). The travel-line pivot above keeps every swing going straight
 * (probe: a corner web at a crossing turned you 0 of 6 times). Looking toward where you want to go — more than
 * swingTurnLook° off your travel — with the web on that same side: the pivot stays (part way) at the real web
 * spot, so the rope pulls you round it. Returns 0 (straight, as before) … 1 (fully the real spot).
 */
/**
 * v55 turnOpen (user's video 2026-12-21, 12:27 / 12:38 / 12:46: the web dragged them into the wall they webbed; BattleGlide in the same
 * video: they look at the web's building for 1–2 s and fly on down the street). To AIM you look at a building, and v38/v47/v54 read
 * that look as "turn this way". Now a turn needs an OPEN way where you look: a street, not a wall. True = open.
 */
const _lo = v3(), _ld = v3();
export function lookOpen(cfg, from, look, grid) {
  const l = look ? Math.hypot(look.x, look.z) : 0;
  if (!grid || l < 0.1) return false;
  set(_ld, look.x / l, 0, look.z / l);
  for (const o of [0, cfg.turnOpenSide, -cfg.turnOpenSide]) {
    set(_lo, from.x - _ld.z * o, from.y, from.z + _ld.x * o);
    if (raycast(grid, _lo, _ld, cfg.turnOpenDist, null, _th)) return false;
  }
  return true;
}
/** v55: you want to turn = you look well to the side (turnOpenLook°: more than aiming needs), or into an open street. */
export function turnMeant(cfg, point, look, vel, grid, deg = cfg.turnOpenLook) {
  const l = look ? Math.hypot(look.x, look.z) : 0, h = Math.hypot(vel.x, vel.z);
  if (l < 0.1 || h < 0.1) return false;
  return (look.x * vel.x + look.z * vel.z) / (l * h) < Math.cos(deg * Math.PI / 180) || lookOpen(cfg, point, look, grid);
}
const _tc = v3(), _td = v3(), _th = { point: v3(), normal: v3(), t: 0, boxIndex: -1 };
function turnShare(cfg, vel, look, hx, hz, anchor, n, grid, point) {
  const lookOn = !!look && featureOn(cfg, 'swingTurn'), cornerOn = featureOn(cfg, 'swingCorner');
  if (!lookOn && !cornerOn) return 0;
  const hs = Math.hypot(vel.x, vel.z);
  if (hs < cfg.pivotTravelMinSpeed) return 0;
  if (featureOn(cfg, 'turnOpen') && !turnMeant(cfg, point, look, vel, grid, cfg.turnOpenCorner)) return 0;   // v55: you look AT a building = you aim
  const tx = vel.x / hs, tz = vel.z / hs, webSide = tx * -hz - tz * -hx;      // which side of your travel (sign)
  let share = 0;
  if (lookOn) {
    const ll = Math.hypot(look.x, look.z);
    if (ll >= 0.1) {
      const lx = look.x / ll, lz = look.z / ll;
      let ang = Math.acos(Math.max(-1, Math.min(1, tx * lx + tz * lz))) * 180 / Math.PI;
      // v48 swingAim: where your hand shot counts as much as where you look (the middle of the two)
      // — but only when you do look to that side (swingAimMinLook°): looking ahead stays the straight swing
      if (featureOn(cfg, 'swingAim') && ang >= cfg.swingAimMinLook) { const hl = Math.hypot(hx, hz) || 1, webAng = Math.acos(Math.max(-1, Math.min(1, -(tx * hx + tz * hz) / hl))) * 180 / Math.PI; ang = Math.max(ang, (ang + webAng) / 2); }
      const lookSide = tx * lz - tz * lx;
      if (lookSide * webSide > 0) share = Math.max(0, Math.min(1, (ang - cfg.swingTurnLook) / cfg.swingTurnRamp));
    }
  }
  // v47 swingCorner (user: "drift — fast, close to a building, a web to the right side → take me round right, a half
  // circle"; BattleGlide free play 9:19, 14:01, 14:10, 15:35: a web on the wall BESIDE you near the block's corner
  // carries you round it). Probe tests/v47cases.mjs: looking ahead that never turned you (0 of 24, left and right).
  // Now: a side-wall web within swingCornerReach m of you (horizontally) whose wall ends within swingTurnCorner m
  // past the spot = the swing goes round the real spot by swingCornerShare, whatever way you look.
  let cornerShare = 0;
  const nh0 = n ? Math.hypot(n.x, n.z) : 0;
  if (cornerOn && nh0 > 0.5 && Math.abs((tx * n.x + tz * n.z) / nh0) <= 0.7) {
    const toWall = Math.abs((hx * n.x + hz * n.z) / nh0);   // you ↔ the wall, straight out from it
    // only with speed ("I'm taking speed"): slow, a rope to the real spot near a corner just hangs you on the wall
    if (toWall <= cfg.swingCornerReach && hs >= cfg.swingCornerMinSpeed && Math.abs(webSide) > 1e-6) cornerShare = cfg.swingCornerShare;
    if (featureOn(cfg, 'swingAim') && hx * tx + hz * tz > 1) cornerShare = 0;   // v48: the spot is already behind you — nothing to drift round
  }
  if (share <= 0 && cornerShare <= 0) return 0;
  // Only where there IS a corner to go round: a wall facing you, or a side wall that ends within swingTurnCorner m
  // past the web spot (the corner of the block). Looking at the side wall you web mid-street = straight swing (no
  // pull into that wall).
  const nh = n ? Math.hypot(n.x, n.z) : 0;
  if (grid && nh > 0.5) {
    const nx = n.x / nh, nz = n.z / nh, vn = tx * nx + tz * nz;
    if (Math.abs(vn) <= 0.7) {
      let ax = tx - nx * vn, az = tz - nz * vn; const al = Math.hypot(ax, az); ax /= al; az /= al;
      let corner = false;
      // v48: close to the wall, a corner far past the spot cannot be cut: the rope would pull you into the wall first
      const reach = featureOn(cfg, 'swingAim') ? Math.min(cfg.swingTurnCorner, Math.abs(hx * nx + hz * nz) + cfg.swingAimCorner) : cfg.swingTurnCorner;
      for (let k = 1; k <= reach && !corner; k++) {
        set(_tc, anchor.x + ax * k + nx * 0.3, anchor.y, anchor.z + az * k + nz * 0.3); set(_td, -nx, 0, -nz);
        if (!raycast(grid, _tc, _td, 0.8, null, _th)) corner = true;
      }
      if (!corner) return 0;
    } else cornerShare = 0;                         // a wall facing you: only the look turn (v38)
  }
  return Math.max(share, cornerShare);
}

/**
 * v31 swingNatural: a swing rope is never so long that the bottom of its arc hits the street (a web
 * shot far from a roof gave a 45–74 m rope: you dropped to the street before it caught). When the web
 * is shot (or a standing web becomes a swing), the pivot moves along the rope toward you to the length
 * where the lowest point keeps the feet swingFloorClear m above the street. Nothing changes while you
 * swing (the rope is exactly as long as the distance: taut, no jump). The web is still drawn to where
 * it sticks (visualAnchor). Only when there is room below you (> 2 m). Returns true if shortened.
 */
export function clampSwingLength(web, point, cfg, groundY, ropeToFeet) {
  if (groundY == null || !(cfg.swingFloorClear > 0) || !featureOn(cfg, 'swingNatural')) return false;
  const a = web.anchor, dx = a.x - point.x, dy = a.y - point.y, dz = a.z - point.z, D = Math.hypot(dx, dy, dz);
  if (D < 1e-6) return false;
  const room = point.y - (groundY + cfg.swingFloorClear + ropeToFeet);   // how far below you the arc may go
  let f = 1;
  if (room >= 2 && D - dy > room) f = room / (D - dy);                   // lowest point (a.y − D) not clear
  // v32 (user: "the web is too long so it's hard to swing and start it"): never longer than swingMaxLength
  if (cfg.swingMaxLength > 0 && D * f > cfg.swingMaxLength) f = cfg.swingMaxLength / D;
  f = Math.max(cfg.minRopeLength / D, f);
  if (f >= 1) return false;
  set(a, point.x + dx * f, point.y + dy * f, point.z + dz * f);
  web.length = web.targetLength = f * D;
  return true;
}

export function detachWeb(web) { web.slackT = 0; web.spent = false; web.nWraps = 0; web.wrapLen = 0; web.prevOk = false; web.tension = 0; web.zip = false; web.holding = false; web.active = false; web.taut = false; web.pull = 0; web.pulled = false; web.yank = 0; web.yankT = 0; web.caught = 0; }

/** Let go (trigger released): the web just disappears. Your velocity is untouched (all momentum kept). */
/**
 * Let go of a web. Always keeps all your velocity. Optional launch boost (webReleaseBoost m/s, off by
 * default): only when letting go of a TIGHT rope while moving faster than webReleaseBoostMinSpeed,
 * added along your direction of travel (never turns you), so a well-timed release flings you on.
 */
/** v40 swingThrough: the swing is over — the web goes loose (stays on until you let go of the trigger) with the
 *  same lift/boost a let-go at that moment gives. */
export function slackWeb(web, vel, cfg, rig) {
  // v50 swingHold: you still hold it — the push up belongs to letting go (it threw you up, then you fell a long way)
  if (featureOn(cfg, 'swingHold')) web.owed = web.taut; else releaseKick(web, vel, cfg, rig);
  web.spent = true; web.taut = false; web.tension = 0;
}
export function releaseWeb(web, vel = null, cfg = null, rig = null) {
  releaseKick(web, vel, cfg, rig);
  detachWeb(web);
}
function releaseKick(web, vel, cfg, rig) {
  if (cfg && cfg.aimPullFree && web.payT > 0) return;   // v67: your haul already is the push: letting go adds nothing on top (it added 5 m/s or not, by chance)
  if (vel && cfg && web.active && ((web.taut && !web.spent) || web.owed)) {
    web.owed = false;
    const sp = len(vel);
    // v26: letting go of a tight web while RISING (the end of a swing) adds webReleaseLift up — the
    // bounce up at the end of each swing in the Spider-Man videos. Spread like the boost.
    if (sp > cfg.webReleaseBoostMinSpeed && vel.y > 0 && cfg.webReleaseLift > 0) { if (rig) rig.liftLeft = (rig.liftLeft || 0) + cfg.webReleaseLift; else vel.y += cfg.webReleaseLift; }
    // v25: given the rig, the boost is handed to the physics step, which spreads it evenly over
    // webReleaseBoostTime (was added in one frame: a 1.4 m/s pop felt as an ~11 g spike at every release)
    if (cfg.webReleaseBoost > 0 && sp > cfg.webReleaseBoostMinSpeed) { if (rig) rig.boostLeft = (rig.boostLeft || 0) + cfg.webReleaseBoost; else scale(vel, vel, (sp + cfg.webReleaseBoost) / sp); }
  }
}

/**
 * v50 swingHold (user, Quest videos 2026-12-20: "taking a rope for long, it's not straight, takes you back and gets you on
 * the ground"). v40 made a web DEAD for good once its swing was over. Now a web you keep holding starts the next swing: the
 * swing point moves ahead on your way (as high as the real spot allows), rope = the distance now (tight, no jump). Past
 * swingHoldReach from the real spot it stays right above you: you hang and settle, never dragged back, never dropped.
 * Returns false (nothing changed) when the web sticks too low to hold you (a floor web, or you are above it).
 */
export function carryOn(web, point, cfg, vel, groundY, ropeToFeet, die = false, look = null) {
  const va = web.visualAnchor, up = Math.min(va.y + cfg.swingHoldLift - point.y, cfg.swingHoldUpMax);
  if (up < cfg.swingHoldUp || web.normal.y > 0.5) return false;
  const sp2 = vel.x * vel.x + vel.y * vel.y + vel.z * vel.z;
  if (web.spent && up < Math.min(cfg.swingHoldUpMax, sp2 / cfg.swingHoldDecel) && point.y - (groundY ?? 0) > cfg.swingHoldLow) return false;   // falling fast, web barely above: a moment later
  const hv = Math.hypot(vel.x, vel.z), tr = web.travel;
  let x = 0, z = 0;
  if (hv > 2 || !tr || (tr.x === 0 && tr.z === 0)) { if (hv > 0.1) { x = vel.x / hv; z = vel.z / hv; } } else { x = tr.x; z = tr.z; }
  const past = (point.x - va.x) * x + (point.z - va.z) * z;
  // low over the street: the lowest point of the arc stays clear of it, and the rope gives less while it brakes you
  const room = groundY == null ? Infinity : Math.max(0.3, point.y - (groundY + cfg.swingFloorClear + ropeToFeet)), L = up + room;
  const al = Math.hypot(va.x - point.x, va.z - point.z), ll = look ? Math.hypot(look.x, look.z) : 0;
  const atWeb = al > cfg.hangMinDist && ll > 0.1 && ((va.x - point.x) * look.x + (va.z - point.z) * look.z) / (al * ll) > cfg.hangLookCos;
  // v53 swingCarry: only looking at your web takes you back to it; else it carries you on (v51 turned you round hangReach m past the web)
  const onward = featureOn(cfg, 'swingCarry') && ll > 0.1 && !atWeb;
  if (onward && hv <= 2) { x = look.x / ll; z = look.z / ll; }   // (nearly) stopped: where you look, not the old way (into the wall)
  const toLook = onward ? (x * look.x + z * look.z) / ll : 1;
  if (toLook < cfg.swingCarryLook && toLook > -0.9) {   // bumped off your way (a wall): the next swing turns toward where you look
    const gx = x + look.x / ll, gz = z + look.z / ll, g = Math.hypot(gx, gz); x = gx / g; z = gz / g;
  }
  const reach = onward ? Infinity : featureOn(cfg, 'hangSwing') ? cfg.hangReach : cfg.swingHoldReach;
  let ahead = Math.max(0, Math.min(up * cfg.swingHoldAhead, reach - past, Math.sqrt(L * L - up * up)));
  // v51 hangSwing (Quest video 2026-12-20, 0–2 s and 16–19 s: hanging dead still in mid-air with the web going sideways;
  // probe tests/v51cases.mjs: 240 of 276 long holds): nothing left ahead = swing back toward the web, like on a real rope.
  // You choose with your look: looking ahead it carries you on (up to hangReach), looking at your web you swing to it.
  if (featureOn(cfg, 'hangSwing') && (reach - past < cfg.hangMinAhead || (past > 0 && atWeb) || (die && past < 0))) {
    const nm = web.normal, nh = Math.hypot(nm.x, nm.z) || 1, nx = nm.x / nh, nz = nm.z / nh;
    const out = (point.x - va.x) * nx + (point.z - va.z) * nz, keep = out < 0 ? out : Math.max(cfg.hangWallNear, Math.min(cfg.hangWallFar, out));
    let gx = va.x + nx * keep - point.x, gz = va.z + nz * keep - point.z, g = Math.hypot(gx, gz);
    // along your own line when the web is ahead of / behind you on it (stays mid-street, no cut into the wall beside you)
    if (tr && (tr.x !== 0 || tr.z !== 0)) {
      let p = (va.x - point.x) * tr.x + (va.z - point.z) * tr.z;
      const face = out > 0 && Math.abs(nx * tr.x + nz * tr.z) > 0.7 ? cfg.hangWallNear : 0;   // toward a wall facing you: stop short of it
      p = Math.sign(p) * Math.max(0, Math.abs(p) - face);
      if (Math.abs(p) > cfg.hangMinDist || out < 0) { gx = tr.x * p; gz = tr.z * p; g = Math.abs(p); }
    }
    if (g > cfg.hangMinDist) { x = gx / g; z = gz / g; ahead = Math.min(up * cfg.swingHoldAhead, g, Math.sqrt(L * L - up * up)); }
    else if (die) return false;                         // right under your web: hanging still is what a rope does
  } else if (die && ahead < 1) return false;
  web.giveMax = groundY == null ? cfg.swingHoldGive : Math.max(0.5, Math.min(cfg.swingHoldGive, (point.y - groundY - ropeToFeet - 1) / 2));
  set(web.anchor, point.x + x * ahead, point.y + up, point.z + z * ahead);
  web.length = web.targetLength = Math.hypot(ahead, up);
  web.travel = { x, z }; web.travelPivot = true; web.held = true; web.restT = 0; web.drift = false;
  web.spent = false; web.loaded = false; web.shotBehind = false; web.switchBack = false; web.stray = false; web.turn = false;
  web.owed = false; web.gave = 0; web.through = 0; web.slackT = 0; web.caught = 0; web.nWraps = 0; web.wrapLen = 0;
  clampSwingLength(web, point, cfg, groundY, ropeToFeet);
  return true;
}

/**
 * v54 webNext: the held web's swing is over → shoot on to a REAL spot: rays around where you fly / look, the web hand's side
 * first. (carryOn moved only the hidden swing point: the drawn web stayed behind, stretched, and you hung on nothing.)
 */
const _straight = new WeakMap();
const _nh = { point: v3(), normal: v3(), t: 0, boxIndex: -1 }, _nd = v3(), _nb = v3(), _nn = v3();
export function nextWeb(web, point, cfg, vel, groundY, ropeToFeet, look, grid) {
  const hv = Math.hypot(vel.x, vel.z), ll = look ? Math.hypot(look.x, look.z) : 0;
  let x = 0, z = 0;
  if (ll > 0.1) { x = look.x / ll; z = look.z / ll; }
  if (hv > 2 && (ll <= 0.1 || (vel.x * x + vel.z * z) / hv > 0)) { x += vel.x / hv; z += vel.z / hv; }
  const l = Math.hypot(x, z);
  if (l < 1e-6) return false;
  x /= l; z /= l;
  const hand = web.side === 'left' ? -1 : 1;
  let best = Infinity;
  for (const sd of [hand, -hand]) for (const yaw of [15, 30, 45, 62]) for (const pit of [25, 38, 52]) {
    const a = sd * yaw * Math.PI / 180, e = pit * Math.PI / 180, c = Math.cos(e);
    set(_nd, (x * Math.cos(a) - z * Math.sin(a)) * c, Math.sin(e), (z * Math.cos(a) + x * Math.sin(a)) * c);
    if (!raycast(grid, point, _nd, cfg.webNextMax, null, _nh) || _nh.t < cfg.webNextMin || _nh.normal.y > 0.5) continue;
    const up = _nh.point.y - point.y, al = (_nh.point.x - point.x) * x + (_nh.point.z - point.z) * z;
    if (up < cfg.webNextUp || al < cfg.webNextAhead) continue;
    const score = Math.abs(al - 14) + Math.abs(up - cfg.webNextHigh) + (sd === hand ? 0 : 5);
    if (score < best) { best = score; copy(_nb, _nh.point); copy(_nn, _nh.normal); }
  }
  if (best === Infinity) return false;
  const age = web.age;
  // you did not aim this one: it never whips you round a corner by itself (only your look turns you)
  if (!_straight.has(cfg)) _straight.set(cfg, { ...cfg, features: { ...cfg.features, swingCorner: false } });
  attachWeb(web, _nb, point, _straight.get(cfg), groundY, ropeToFeet, _nn, vel, false, look, grid);
  web.age = age; web.through = 0; web.travel = hv > 2 ? { x: vel.x / hv, z: vel.z / hv } : { x, z };
  return true;
}

/** Fastest you may close on the web spot at distance d while pulling: v² = 2·a·s braking to
 *  arrive at webArriveDist, plus enough left to coast webZipOvershoot m past it (pop over a ledge). */
export function zipArriveSpeed(d, cfg) {
  return Math.sqrt(2 * -cfg.gravity * cfg.webZipOvershoot + 2 * cfg.webArriveDecel * Math.max(0, d - cfg.webArriveDist));
}

/**
 * PULL INPUT (once per rendered frame, input rate). Sets web.pull (0..1) from:
 *  • Grip held on the web hand (analog: half squeeze = half pull) — the main "hold to pull" input;
 *  • a yank of the web hand back (away from the web): (hand speed − webPullMinSpeed) / webYankFullSpeed,
 *    kept for webPullFollow s after the arm stops, so a quick yank gives a short full-strength pull.
 * Both feed the SAME pull force (one model, no separate physics). Returns the command.
 */
export function pullInput(web, point, handVel, grip, cfg, frameDt, handRel = null) {
  if (!web.active) { web.pull = 0; return 0; }
  let yank = 0;
  if (cfg.webYankPull) {
    const dx = web.visualAnchor.x - point.x, dy = web.visualAnchor.y - point.y, dz = web.visualAnchor.z - point.z;
    const d = Math.hypot(dx, dy, dz) || 1;
    const hs = Math.hypot(handVel.x, handVel.y, handVel.z);
    let back = -(handVel.x * dx + handVel.y * dy + handVel.z * dz) / d;
    // "roughly away from the web" (back, down, back-and-down) counts at almost the full arm speed
    if (hs > 0 && back > cfg.webPullAngleCos * hs) back = Math.max(back, hs * 0.9);
    // v20: OR the arm drawn back in toward your body (hand moving back toward the chest), whatever
    // way the web lies — like hauling a rope in hand over hand. Hanging under a web high on a wall,
    // pulling your hand back toward you is "away from the wall", not "away from the web", and used
    // to do nothing. handRel = hand position relative to the chest (play-space, the real arm).
    // Only while the hand is out on the web's side of you (reaching for the rope): a hand that's
    // already behind you coming forward again is the arm resetting, not a pull.
    if (cfg.webArmPull && handRel && (handRel.x * dx + handRel.y * dy + handRel.z * dz) / d > 0.1) {
      const rl = Math.hypot(handRel.x, handRel.y, handRel.z), hl = Math.hypot(handRel.x, handRel.z);
      // straight in toward the chest...
      if (rl > 0.15) back = Math.max(back, -(handVel.x * handRel.x + handVel.y * handRel.y + handVel.z * handRel.z) / rl);
      // ...or level back from out in front of you (hand raised to a web up a wall, drawn back)
      if (hl > 0.15) back = Math.max(back, -(handVel.x * handRel.x + handVel.z * handRel.z) / hl);
    }
    yank = Math.min(1, Math.max(0, (back - cfg.webPullMinSpeed) / cfg.webYankFullSpeed));
  }
  if (yank > 0) { web.yank = Math.max(web.yank, yank); web.yankT = cfg.webPullFollow; }
  else if (web.yankT > 0) { web.yankT -= frameDt; if (web.yankT <= 0) web.yank = 0; }
  const g = cfg.webGripPull && grip > cfg.webGripDeadzone ? Math.min(1, (grip - cfg.webGripDeadzone) / (1 - cfg.webGripDeadzone) * 1.25) : 0;
  web.pull = Math.max(g, web.yank);
  web.gripPull = g > 0 && featureOn(cfg, 'gripReel');
  return web.pull;
}

// ---------------------------------------------------------------------------------------------
// ZIP THROW (v21, from the user's reference videos "copy movement 1-3", e.g. clip 3 at 13.5–14.8 s):
// a small pull-back of the web hand THROWS you toward the web spot and the web lets go — you fly
// free (gravity only), you are not tied to the web on the way. Harder pull-back = faster throw.
// ---------------------------------------------------------------------------------------------

/** How fast (m/s) the web hand is being pulled back: away from the web, or (hand out on the web's
 *  side of you) drawn back in toward your body — at any hand height. 0 if not. handRel = hand
 *  relative to the chest (play space). */
export function yankBack(web, point, handVel, handRel, cfg) {
  const dx = web.visualAnchor.x - point.x, dy = web.visualAnchor.y - point.y, dz = web.visualAnchor.z - point.z;
  const d = Math.hypot(dx, dy, dz) || 1;
  const hs = Math.hypot(handVel.x, handVel.y, handVel.z);
  let back = -(handVel.x * dx + handVel.y * dy + handVel.z * dz) / d;
  if (hs > 0 && back > cfg.webPullAngleCos * hs) back = Math.max(back, hs * 0.9);
  if (handRel) {
    // the web's side of you: into the wall it's stuck on (wall webs), or horizontally toward it (roofs)
    const nm = web.normal, nh = Math.hypot(nm.x, nm.z);
    let sx, sz;
    if (Math.abs(nm.y) < 0.5 && nh > 1e-6) { sx = -nm.x / nh; sz = -nm.z / nh; }
    else { const hl = Math.hypot(dx, dz); sx = hl > 1e-6 ? dx / hl : 0; sz = hl > 1e-6 ? dz / hl : 0; }
    if (handRel.x * sx + handRel.z * sz > 0.05) {
      back = Math.max(back, -(handVel.x * sx + handVel.z * sz));
      const rl = Math.hypot(handRel.x, handRel.y, handRel.z);
      if (rl > 0.15) back = Math.max(back, -(handVel.x * handRel.x + handVel.y * handRel.y + handVel.z * handRel.z) / rl);
    }
  }
  return Math.max(0, back);
}

/** Throw speed (m/s) for a pull-back of `back` m/s (0 = not a throw yet). */
export function zipThrowSpeed(back, cfg) {
  if (back < cfg.zipYankMin) return 0;
  return Math.min(cfg.zipSpeedMax, cfg.zipSpeedMin + (back - cfg.zipYankMin) * cfg.zipSpeedPerYank);
}

/**
 * Plan a throw from `from` to `target`: the flight time. t = distance / speed (harder pull-back =
 * faster throw = shorter t). Going OVER an edge (over = true), never longer than the time to rise to
 * the target at the top of the arc (t_apex = √(2·rise/g)): you arrive still rising or at the top, so
 * you clear the edge instead of dropping onto it. To the middle of a wall, never shorter than
 * zipWallApexShare × t_apex: you arrive near the top of the arc (a gentle stop at the spot, not
 * shooting on up the wall).
 */
export function zipPlanTime(from, target, speed, cfg, over = false) {
  const dx = target.x - from.x, dy = target.y - from.y, dz = target.z - from.z;
  let t = Math.hypot(dx, dy, dz) / Math.max(1e-3, speed);
  if (dy > 0) { const ta = Math.sqrt(2 * dy / -cfg.gravity); t = over ? Math.min(t, ta) : Math.max(t, ta * cfg.zipWallApexShare); }
  return Math.min(cfg.zipMaxTime, Math.max(cfg.zipMinTime, t));
}

/**
 * Solve the throw: the velocity to push you to (vReq, written to out) so that — pushed toward it at
 * most cfg.zipAccel for cfg.zipPushTime, then flying free with the game's own gravity AND air
 * resistance (integrateBody, the same function the game runs) — your chest is at `target` after t
 * seconds. Found by simulating the flight and correcting the aim (a few rounds). Change from your
 * current velocity capped at zipMaxDeltaV (very far webs fall short).
 */
const _sim = { position: v3(), velocity: v3(), grounded: false, webPull: true };
export function zipSolve(pos, vel, target, t, cfg, out, accel = cfg.zipAccel) {
  const G = -cfg.gravity, dt = 1 / cfg.physicsHz, n = Math.max(1, Math.round(t / dt));
  set(out, (target.x - pos.x) / t, (target.y - pos.y) / t + 0.5 * G * t, (target.z - pos.z) / t);
  for (let it = 0; it < 10; it++) {
    capDelta(out, vel, cfg.zipMaxDeltaV);
    copy(_sim.position, pos); copy(_sim.velocity, vel);
    let dvLeft = cfg.zipMaxDeltaV;
    for (let k = 0; k < n; k++) {
      integrateBody(_sim, cfg, dt);
      if ((k + 1) * dt <= cfg.zipPushTime + 1e-9 && dvLeft > 0) dvLeft -= zipPush(_sim.velocity, out, Math.min(dvLeft, accel * Math.min(1, (k + 1) * dt / cfg.zipRampTime) * dt));
    }
    const ex = target.x - _sim.position.x, ey = target.y - _sim.position.y, ez = target.z - _sim.position.z;
    if (Math.hypot(ex, ey, ez) < 0.03) break;
    out.x += ex / t; out.y += ey / t; out.z += ez / t;
  }
  capDelta(out, vel, cfg.zipMaxDeltaV);
  return out;
}
function capDelta(out, vel, max) {
  const dx = out.x - vel.x, dy = out.y - vel.y, dz = out.z - vel.z, l = Math.hypot(dx, dy, dz);
  if (l > max) { const k = max / l; set(out, vel.x + dx * k, vel.y + dy * k, vel.z + dz * k); }
}

/** One physics step of the throw's push: move your velocity toward vReq by at most maxDv (an
 *  impulse spread over ~0.2 s, not a one-frame kick). Returns the change applied (m/s). */
export function zipPush(vel, vReq, maxDv) {
  let ix = vReq.x - vel.x, iy = vReq.y - vel.y, iz = vReq.z - vel.z;
  const il = Math.hypot(ix, iy, iz);
  if (il > maxDv) { const k = maxDv / il; ix *= k; iy *= k; iz *= k; }
  vel.x += ix; vel.y += iy; vel.z += iz;
  return Math.min(il, maxDv);
}

const _d = v3(), _n = v3(), _t = v3();

/** First pull on this web: zip (slow) or swing pull (fast) — see the top of this file. */
function startPull(web, rig, point, cfg) {
  web.pulled = true;
  // v49: Grip takes a loose web (swing over) up again — it did nothing on it, the rope was just there
  if (web.spent && web.gripPull) { web.spent = false; web.stray = false; web.length = web.targetLength = dist(point, ropePivot(web)); }
  web.targetLength = Math.min(web.targetLength, web.length);
  // (a pivot that was only moved out from the wall for a slow hang sits above you: never pull there)
  if (web.travelPivot && len(rig.velocity) >= cfg.webZipMaxSpeed && !web.gripPull) return;   // v49: Grip always reels to the REAL web spot (v43's rule)
  if (web.nWraps > 0) return;           // rope bent round corners: pull along it, the spot is not in reach
  web.zip = true;
  copy(web.anchor, web.visualAnchor);   // pivot → the real spot; rope length = distance now: no jump
  web.length = Math.max(cfg.minRopeLength, dist(point, web.anchor));
  web.targetLength = web.length;        // no swing-height shortening on a zip
}

/**
 * One web, one fixed physics step. `point` = the chest (rope point on the body); the rope's
 * position correction is applied to rig.position. `swingGravity`: add the extra swing gravity
 * (only the first taut web does, so two webs don't make you twice as heavy).
 */
/**
 * v56 webGrab: a far web swings you round a point part way along it (swingMaxLength). Flying in, you outran that point: the rope
 * shrank to 2–5 m and went dead while the web you see was still far ahead. While the real spot is farther on, the swing point keeps
 * grabKeep m ahead of you, sliding along your line toward the real spot (forward and up only, never past it).
 */
function grabSlide(web, point, cfg, v) {
  if (!web.travelPivot || web.turn || web.switchBack || web.stray || web.zip || web.pulled || web.pull > 0 || web.nWraps > 0) return;
  const a = web.anchor, va = web.visualAnchor, h = Math.hypot(v.x, v.z); if (h < 3) return;
  const tx = v.x / h, tz = v.z / h, dx = a.x - point.x, dy = a.y - point.y, dz = a.z - point.z, d = Math.hypot(dx, dy, dz);
  if (d >= cfg.grabKeep || dx * tx + dz * tz <= 0) return;
  const f = (va.x - a.x) * tx + (va.z - a.z) * tz, u = Math.max(0, va.y - a.y), l = Math.hypot(f, u);
  if (f <= 0 || l < 0.1) return;
  const m = Math.min(l, cfg.grabKeep - d) / l;
  a.x += tx * f * m; a.y += u * m; a.z += tz * f * m;
  web.length = Math.max(web.length, Math.hypot(a.x - point.x, a.y - point.y, a.z - point.z)); web.targetLength = web.length;
}
export function applyWeb(web, rig, point, cfg, dt, swingGravity = true) {
  if (!web.active) return;
  if (featureOn(cfg, 'trueWeb')) {
    if (!(web.gripPull && web.pull > 0)) {              // (Grip = reel in to the spot: the v43 winch below)
      if (web.zip) { web.zip = web.pulled = web.holding = false; web.length = dist(point, web.anchor); }
      if (featureOn(cfg, 'circleWeb') && !rig.grounded) applyCircle(web, rig, point, cfg, dt, web.pairShare || 1);   // v61: in the air a real rope
      else applyTrue(web, rig, point, cfg, dt, web.pairShare || 1);
      return;
    }
  }
  const pull = web.pull;
  if (pull > 0 && (!web.pulled || (web.spent && web.gripPull))) startPull(web, rig, point, cfg);
  if (!web.spent && featureOn(cfg, 'webGrab')) grabSlide(web, point, cfg, rig.velocity);
  const piv = ropePivot(web);                            // anchor, or the last corner the rope wraps
  sub(_d, piv, point);
  const d = len(_d);
  if (d < 1e-6) return;
  // v40 swingThrough: a swing that is over stays attached but loose — it pays out, never pulls (no snap back, no poof)
  if (web.spent) { if (d > web.length) web.length = d; web.taut = false; web.tension = 0; web.caught = 0; return; }
  scale(_n, _d, 1 / d);                                  // unit, body → pivot
  const v = rig.velocity;
  // v41: was this web shot BEHIND you while you fly on? (decided on its first step)
  if (web.shotBehind === undefined && web.switchBack) web.shotBehind = false;   // v42: on purpose (swingSwitch)
  if (web.shotBehind === undefined) { const hv = Math.hypot(v.x, v.z); web.shotBehind = hv > (cfg.ropeBackCatchMinSpeed ?? cfg.swingTakeUpMinSpeed) && (v.x * _n.x + v.z * _n.z) / hv < -cfg.ropeBackCatchCos; }
  const wrapped = web.nWraps > 0;
  web.tension = 0;

  addScaled(_t, v, _n, -dot(v, _n));                    // sideways (swing) part of your velocity
  const ts2 = dot(_t, _t);
  // gravity's pull along the rope (the one gravity from locomotion.js — v20: no separate web gravity)
  const gAlong = Math.max(0, -cfg.gravity * _n.y);

  // 1. PULL: a force toward the web spot, webPullAccel × command, until you close on it at
  //    webPullMaxSpeed. It only ADDS speed toward the web: sideways swing speed and speed you
  //    already have are kept. Gravity still acts (it is not cancelled), so pulling up is slower
  //    than pulling down, like a real rope. One rope has one strength (ropeTurnMaxDecel): holding
  //    you on your arc (speed²/length + gravity along it) comes first, the pull gets the rest, but
  //    never less than half — so a pull is always felt, and never adds up to a whip.
  const room = cfg.ropeTurnMaxDecel > 0 ? cfg.ropeTurnMaxDecel - gAlong - ts2 / Math.max(0.5, d) : Infinity;
  const pullA = pull * web.pullShare * Math.min(cfg.webPullAccel, Math.max((web.zip ? cfg.webPullMinShare : cfg.webSwingPullMinShare) * cfg.webPullAccel, room));
  // Arrived and still pulling: the pull HOLDS you at the spot (like a winch): it steers your whole
  // velocity toward "closing at the speed you can still stop in" with the same pull force, so you
  // settle there instead of bobbing round it. Let go on arrival = you fly on (overshoot pop).
  if (pull === 0 || !web.zip) web.holding = false;
  else if (wrapped) web.holding = false;
  else if (d < cfg.webArriveDist + 1) web.holding = true;
  // v18: also when you've got as close as you will (no longer closing) near the spot — a zip that
  // arrives beside a ledge or wall used to circle the spot on a short rope instead of holding you.
  else if (d < cfg.webArriveDist + 3 && dot(v, _n) < 0.5 && len(v) < 8) web.holding = true;
  else if (d > cfg.webArriveDist + 3) web.holding = false;
  if (web.holding) {
    const vt = Math.min(cfg.webPullMaxSpeed, Math.sqrt(2 * cfg.webArriveDecel * Math.max(0, d - cfg.webArriveDist)));
    const dx = _n.x * vt - v.x, dy = _n.y * vt - v.y, dz = _n.z * vt - v.z, dl = Math.hypot(dx, dy, dz);
    const a = Math.min(dl, pull * cfg.webPullAccel * dt);
    if (dl > 1e-9) { v.x += dx / dl * a; v.y += dy / dl * a; v.z += dz / dl * a; }
  } else if (pull > 0) {
    const vIn = dot(v, _n), vMax = Math.min(cfg.webPullMaxSpeed, zipArriveSpeed(d + web.wrapLen, cfg));
    if (vIn < vMax) addScaled(v, v, _n, Math.min(vMax - vIn, pullA * dt));
    web.tension += pullA;
  }

  // 2. ARRIVAL (zip): closing on the web spot faster than you could stop
  //    in the distance left (braking ≤ webArriveDecel), you slow down — no overshoot, no slam.
  //    Same for flying into the wall the web is on (only the speed INTO it; sliding up it is kept).
  if (web.zip && !wrapped && !web.holding && cfg.webArriveDecel > 0) {
    const brake = 2.5 * cfg.webArriveDecel * dt;
    const vIn = dot(v, _n), vCap = zipArriveSpeed(d, cfg);
    if (vIn > vCap) addScaled(v, v, _n, -Math.min(vIn - vCap, brake));
    const nm = web.normal, va = web.visualAnchor;
    const gap = (point.x - va.x) * nm.x + (point.y - va.y) * nm.y + (point.z - va.z) * nm.z;
    // (only when you are IN FRONT of that surface: below a roof web, the roof is not in your way)
    if (gap > 0) {
      const vInto = -dot(v, nm), vMaxIn = Math.sqrt(2 * cfg.webArriveDecel * Math.max(0, gap - cfg.webArriveDist));
      if (vInto > vMaxIn) addScaled(v, v, nm, Math.min(vInto - vMaxIn, brake));
    }
  }

  // 2c. v56 webGrab (user 2026-12-21, "you did not change nothing"; probe tests/v56cases.mjs with their arm and head motion: a web
  //     gave NO force for 1.1 s after the shot and for 78 % of the time held (v40 only took in the rope while you flew toward the
  //     swing point: free fall), then a short rope whipped you round it). A web now takes you at once: it contracts and pulls along
  //     the rope, swelling in over grabRamp. Across your flight = it bends your path up into the swing; along your flight it only
  //     adds speed below grabFull … grabSpeed, so it never pumps you up.
  const grab = featureOn(cfg, 'webGrab') && pull === 0 && !web.zip && !web.holding && !wrapped && !rig.grounded && (web.travelPivot || web.held);
  web.grabbing = false;
  // how hard a swing may press: more only when you would hit the street otherwise (stop the fall in the room that is left)
  const press = grab ? Math.max(cfg.grabMaxPress, v.y < 0 ? Math.min(cfg.grabLowPress, v.y * v.y / (2 * Math.max(0.5, point.y - web.lowY - cfg.grabLowRoom)) - cfg.gravity) : 0) : 0;
  if (grab) {
    web.grabT = (web.grabT || 0) + dt;
    const sp = len(v), vIn = dot(v, _n);
    if (vIn > 0 && d >= web.length - 0.3 && _n.y > cfg.grabMinUp) {
      const s = Math.min(1, web.grabT / cfg.grabRamp), T = cfg.grabPull * s * s * (3 - 2 * s) * Math.min(1, d / cfg.grabNear);
      const k = Math.max(0, Math.min(1, (cfg.grabSpeed - sp) / (cfg.grabSpeed - cfg.grabFull))), c = sp > 0.1 ? vIn / sp : 1;
      const ax = sp > 0.1 ? T * c * (k - 1) / sp : 0;          // take out the part along the flight that would go over grabSpeed
      addScaled(v, v, _n, T * dt); v.x += v.x * ax * dt; v.y += v.y * ax * dt; v.z += v.z * ax * dt;
      // falling low over the street with the web still far ahead: it holds you up as hard as it takes to stop the fall in the room left
      const up = v.y < 0 && piv.y > point.y + 3 ? v.y * v.y / (2 * Math.max(0.5, point.y - web.lowY - cfg.grabLowRoom)) - cfg.gravity : 0;
      const lift = up > cfg.grabLowFrom ? Math.max(0, Math.min(cfg.grabLowPress, up) - T * _n.y) * s : 0;
      v.y += lift * dt;
      web.tension += T + lift; web.grabbing = true;
    }
  }

  // 2b. v39 swingEase (user: "make the swing smoother, the camera should move right"; probe: when the rope
  //     takes you from the straight take-up into the swing circle, the bend went from 0 to ~4 g in ONE
  //     frame — a kink in the camera path). Over the last swingEaseAngle° of the approach the path already
  //     starts to curve toward the swing point, ramping to the circle's full turn as you reach it. It only
  //     TURNS your velocity (speed kept exactly), so it adds and removes no energy.
  if (pull === 0 && !web.zip && !wrapped && cfg.swingEaseAngle > 0 && featureOn(cfg, 'swingEase') && d >= web.length - 0.05) {
    const sp = len(v), vIn = dot(v, _n), s0 = Math.sin(cfg.swingEaseAngle * Math.PI / 180);
    if (sp > 1 && vIn > 0 && vIn < s0 * sp) {
      const k = 1 - vIn / (s0 * sp);                             // 0 at the start of the ease → 1 at the circle
      const vt2 = sp * sp - vIn * vIn;
      // what the rope will have to give: the circle's turn minus what gravity already does (signed: a swing point
      // below you needs less, maybe nothing — then the rope stays slack and nothing is eased)
      const need = vt2 / Math.max(0.5, d) - cfg.gravity * _n.y;
      const turn = need > 0 ? (grab ? Math.max(0, k * Math.min(need, press) - web.tension) : k * need) * dt : 0;                 // m/s of sideways change this step
      // direction: the part of "toward the swing point" across your velocity
      const vx = v.x / sp, vy = v.y / sp, vz = v.z / sp, c = vIn / sp;
      let px = _n.x - vx * c, py = _n.y - vy * c, pz = _n.z - vz * c;
      const pl = Math.hypot(px, py, pz);
      if (pl > 1e-6) {
        v.x += px / pl * turn; v.y += py / pl * turn; v.z += pz / pl * turn;
        const k2 = sp / len(v); v.x *= k2; v.y *= k2; v.z *= k2;  // same speed
      }
    }
  }

  // 3. ROPE LENGTH. The rope never gets shorter than holds you on a circle at ropeTurnMaxDecel
  //    (tangential speed² / length, plus gravity along it): flying fast past the
  //    anchor never whips you round a tiny circle — the rope just stays slack for a moment.
  addScaled(_t, v, _n, -dot(v, _n));
  const turnMin = cfg.ropeTurnMaxDecel > 0 ? dot(_t, _t) / Math.max(10, cfg.ropeTurnMaxDecel - gAlong) : 0;
  let shortened = 0;   // metres the swing-height assist took in this step (carries you, below)
  //  a) reel-in: moving toward the anchor, the rope follows you in (keeps what you gained; never
  //     pushes you). Pulling: all the way. Just swinging: not tighter than ropeTakeUpMinLength.
  // v40 swingTakeUp (Quest video 2026-12-15 21:18, 7–9 s: "the rope goes in a straight line, gets you back, then
  // poof"): a fresh web shot ahead of you while you fly level or falling toward it went SLACK at 12 m (the v33
  // floor), you dropped, and it caught you only after you passed its swing point — pulling you back. Before the
  // rope has caught you once (and not while rising toward it, the v33 case) it now follows you in: tight from
  // the start, you go straight into the swing.
  const hvT = Math.hypot(v.x, v.z);
  // v41 swingNoBackCatch: also after the first catch, while the web spot is still AHEAD of you (you fly toward
  // it, not rising): the rope keeps following you in — a loose rope there was what later yanked you back/down
  const aheadT = hvT > 1e-6 && (v.x * _n.x + v.z * _n.z) / hvT > cfg.ropeAheadTakeUpCos && featureOn(cfg, 'swingNoBackCatch');
  const fresh = (!web.loaded || aheadT) && v.y < cfg.swingTakeUpRise && hvT > cfg.swingTakeUpMinSpeed && featureOn(cfg, 'swingTakeUp');
  const floor = web.pulled || fresh ? cfg.minRopeLength : web.held && (!web.loaded || featureOn(cfg, 'ropeTight')) ? cfg.swingHoldMin : featureOn(cfg, 'ropeTight') ? cfg.ropeTightMin : cfg.ropeTakeUpMinLength;
  //     Zipping (v18): never reels in rope you are already flying back out into — passing beside
  //     the web spot at vAway you'd reach d + vAway² / (2·ropeCatchDecel) anyway; reeling in tighter
  //     than that only turned the pass into a hard rope catch (7–9 g) or a whirl round the spot.
  const vAway = web.zip ? Math.max(0, -dot(v, _n)) : 0;
  const reach = vAway > 0 && cfg.ropeCatchDecel > 0 ? d + vAway * vAway / (2 * cfg.ropeCatchDecel) : 0;
  //     Standing (on the ground, slow, not pulling): no take-up (v18) — the slack stays, so a web never
  //     tugs you along the floor while you stand (it was reeled tight, then dragged you ~0.1 m/s).
  const standing = rig.grounded && pull === 0 && Math.hypot(v.x, v.z) < cfg.pivotTravelMinSpeed;
  if (d < web.length && web.length > floor && !standing) {
    web.length = Math.max(cfg.minRopeLength, floor, d, Math.min(web.length, Math.max(turnMin, reach)));
    web.targetLength = Math.min(web.targetLength, web.length);
  }
  //  a2) wrapped round a corner (v17): the rope can only pull on you up to ropeTurnMaxDecel; when a
  //     turn round the corner needs more, the rope slips out over the edge (it pays out as you move
  //     out, stage 4 below). It stays tight the whole time: no slack, no snap.
  const slips = wrapped && !web.pulled;
  if (slips && d > web.length) web.length = d;
  //  b) swing-height assist: shortens toward targetLength (paused while a catch has used half the
  //     rope's stretch — shortening then would only add stretch).
  if (web.length > web.targetLength && d <= web.length + 0.5 * cfg.ropeStretch + 0.05) {
    const l0 = web.length;
    web.length = Math.min(l0, Math.max(web.targetLength, turnMin, l0 - cfg.autoShortenSpeed * dt));
    shortened = l0 - web.length;
  }

  // 4. CONSTRAINT: only when the rope is tight (d ≥ length). A rope, not a rod: slack = no force.
  web.taut = d >= web.length - 1e-6;
  if (!web.taut) { web.caught = 0; web.slackT = (web.slackT || 0) + dt; return; }
  // v41 swingNoBackCatch (user, Quest 2026-12-15: "the rope is not straight, then it pulls you back / down onto
  // the floor"): a rope that was LOOSE (slack ≥ ropeSlackCatchTime) and goes tight again where the web spot is
  // BELOW you would only yank you down. (Behind-and-above is the normal back-swing: swingThrough loosens it.) It pays out instead
  // and the web goes loose for good (spent: still attached, never pulls). Not while pulling / zipping / wrapped.
  const slackWas = web.slackT || 0; web.slackT = 0;
  //  Also a web shot BEHIND you while you fly on (before it ever caught you): it would only stop you and swing you back.
  if (!web.pulled && !web.zip && !wrapped && (slackWas >= cfg.ropeSlackCatchTime || (web.shotBehind && !web.loaded)) && featureOn(cfg, 'swingNoBackCatch')) {
    const hv = Math.hypot(v.x, v.z), ahead = hv > 1e-6 ? (v.x * _n.x + v.z * _n.z) / hv : 0, outV = -dot(v, _n);
    if (outV > 0.5 && ((web.shotBehind && !web.loaded && hv > (cfg.ropeBackCatchMinSpeed ?? cfg.swingTakeUpMinSpeed) && ahead < -cfg.ropeBackCatchCos) || (slackWas >= cfg.ropeSlackCatchTime && _n.y < -(cfg.ropeSlackBelowCos ?? cfg.ropeBackCatchCos)))) {   // v43 ropeSlackBelowCos 0.1 (was 0.2): the last 3 down-yanks of the v41 probe
      web.length = d; web.spent = true; web.taut = false; web.tension = 0; web.caught = 0; return;
    }
  }
  // How hard the rope may act this step: what a pendulum needs to hold you on its circle
  // (holdDecel), what stops an outward fall inside the stretch that's left (progressive: stiffer as
  // it stretches, so it never runs out and never has to snap you back), and the soft catch.
  const vToward = dot(v, _n); let stretch = d - web.length;
  const vOut0 = -vToward, giveLeft = Math.max(0.05, cfg.ropeStretch - Math.max(0, stretch));
  const needDecel = vOut0 > 0 && cfg.ropeStretch > 0 ? vOut0 * vOut0 / (2 * giveLeft) : 0;
  addScaled(_t, v, _n, -vToward);
  const holdDecel = dot(_t, _t) / Math.max(0.5, web.length) + gAlong;
  let budget = cfg.ropeCatchDecel > 0 ? Math.max(cfg.ropeCatchDecel * (pull > 0 ? 0.5 : 1), needDecel, holdDecel) * dt : Infinity;
  if (slips && cfg.ropeTurnMaxDecel > 0) budget = Math.min(budget, Math.max(cfg.ropeCatchDecel, cfg.ropeTurnMaxDecel) * dt);
  // v56 webGrab: never harder than grabMaxPress: the rope pays out (a wider, softer curve) instead of whipping you round a short one
  if (grab && !web.switchBack && !web.turn && vToward <= 0) {
    const cap = press * dt;
    if (budget > cap || holdDecel * dt > cap) { budget = Math.min(budget, cap); if (stretch > 0) { web.length = d; web.targetLength = Math.max(web.targetLength, d); stretch = 0; } }
  }
  // Position: back onto the rope sphere, keeping up to ropeStretch of give during a catch; the
  // stretch goes away smoothly afterwards (ropeStretchReturn m/s), never in a jump.
  // (at most swingBackGive m, braking harder as it runs out, so it neither pins you nor lets you sink)
  const backGive = wrapped ? 0 : web.held ? web.giveMax - web.gave : (web.switchBack || web.stray) && featureOn(cfg, 'swingClose') ? cfg.swingBackGive - web.gave : featureOn(cfg, 'swingHold') && !web.zip && !web.pulled && web.giveMax > 0 ? web.giveMax - web.gave : 0;
  if (backGive > 0 && vOut0 > 0) budget = Math.max(budget, vOut0 * vOut0 / (2 * Math.max(0.3, backGive)) * dt);
  const catching = vToward < -budget;
  // v49 swingClose: a web behind you (looked back, or a stray one) stops you while you fly away from it. The rope gives as
  // far as that soft stop needs; it stopped your BODY in one frame while the speed only bled off (an invisible wall).
  if (backGive > 0 && catching && stretch > 0) { const g = Math.min(stretch, backGive); web.gave += g; web.length += g; web.targetLength = Math.max(web.targetLength, web.length); stretch -= g; }
  const give = Math.min(cfg.ropeStretch, Math.max(0, stretch - (catching ? 0 : cfg.ropeStretchReturn * dt)));
  const moved = Math.max(0, stretch - give);
  if (moved > 0) addScaled(rig.position, rig.position, _n, moved);
  // A rope that moves you moves you WITH velocity (else you'd keep "falling" while held up, then
  // thump into the floor). Only for webs well above you: a low web never drags you along the floor.
  const carryIn = piv.y - point.y > cfg.ropeCarryMinAbove ? Math.max(shortened, moved) : 0;
  if (carryIn > 0 && pull === 0) {
    const need = carryIn / dt, vt = dot(v, _n);
    if (vt < need) { const a = Math.min(need - vt, budget); addScaled(v, v, _n, a); budget -= a; web.tension += a / dt; }
  }
  // Remove outward speed (the rope stops you going further)...
  const vOut = -dot(v, _n);
  if (vOut > 0) {
    const removed = Math.min(vOut, budget);
    if (removed > 0.05) web.loaded = true;   // v40: the rope has caught you (see swingTakeUp)
    addScaled(v, v, _n, removed);
    web.tension += removed / dt;
    // ...and when the rope snaps tight, turn part of that speed into swing speed instead of losing
    // it (ropeCatchKeep). v18: the swing speed added is at most k² × the kinetic energy the rope
    // took out in THIS step (vOut² − (vOut − removed)²). Over one soft catch this adds up to exactly
    // k²·vOut₀² (as before), but it can never create energy: v17 counted the whole catch (web.caught)
    // again every step, so circling a web spot while pulling pumped you up to 80 m/s.
    addScaled(_t, v, _n, -dot(v, _n));
    const ts = len(_t), k = cfg.ropeCatchKeep;
    web.caught = vOut > 0.5 ? web.caught + removed : 0;
    const add2 = vOut > 0.5 && !(pull > 0) ? k * k * removed * (2 * vOut - removed) : 0;
    if (ts > 0.3 && add2 > 0) addScaled(v, v, _t, (Math.sqrt(ts * ts + add2) - ts) / ts);
  } else web.caught = 0;
}

/**
 * Find where a web fired from `origin` along unit `dir` would stick.
 * raycastFn(origin, dir, maxDist, outHit) → outHit | null  (outHit.point, outHit.t). The raycast
 * returns the NEAREST hit, so a web can never stick through a building.
 * Tries the exact ray, then two rings of rays inside the aim-assist cone; picks the nearest hit of
 * the innermost ring that hits. Returns outHit or null.
 */
const _u = v3(), _w = v3(), _rd = v3(), _probe = { point: v3(), normal: v3(), t: 0, boxIndex: -1 };
export function findWebTarget(raycastFn, origin, dir, maxDist, assistDeg, outHit) {
  if (raycastFn(origin, dir, maxDist, outHit)) return outHit;
  if (assistDeg <= 0) return null;
  if (Math.abs(dir.y) < 0.9) set(_u, 0, 1, 0); else set(_u, 1, 0, 0);
  set(_w, dir.y * _u.z - dir.z * _u.y, dir.z * _u.x - dir.x * _u.z, dir.x * _u.y - dir.y * _u.x);
  normalize(_w, _w);
  set(_u, _w.y * dir.z - _w.z * dir.y, _w.z * dir.x - _w.x * dir.z, _w.x * dir.y - _w.y * dir.x);
  for (const frac of [0.5, 1]) {
    const tanA = Math.tan(assistDeg * frac * Math.PI / 180);
    let bestT = Infinity;
    for (let k = 0; k < 8; k++) {
      const a = k * Math.PI / 4;
      set(_rd,
        dir.x + (_u.x * Math.cos(a) + _w.x * Math.sin(a)) * tanA,
        dir.y + (_u.y * Math.cos(a) + _w.y * Math.sin(a)) * tanA,
        dir.z + (_u.z * Math.cos(a) + _w.z * Math.sin(a)) * tanA);
      normalize(_rd, _rd);
      if (raycastFn(origin, _rd, maxDist, _probe) && _probe.t < bestT) {
        bestT = _probe.t;
        if (!outHit.point) outHit.point = v3();
        if (!outHit.normal) outHit.normal = v3();
        copy(outHit.point, _probe.point); copy(outHit.normal, _probe.normal);
        outHit.t = _probe.t; outHit.boxIndex = _probe.boxIndex;
      }
    }
    if (bestT < Infinity) return outHit;
  }
  return null;
}
