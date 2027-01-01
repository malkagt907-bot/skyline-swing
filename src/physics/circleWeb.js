// v61 circleWeb (PURE): the web in the air is a real, slightly springy rope and nothing else. The user's video 2026-12-22 16:17
// (docs/VIDEO_ANALYSIS_v61.md): "we got momentum so we get higher in the circle … this time we don't make it so we go down" (5:39),
// "more momentum, so an entire circle, it's really important" (6:56), "it's taking me in a direction for no reason" (0:51),
// "too sensitive", "looks like a robot made it" (2:59).
//  • It can only PULL, and only along itself. No sideways push, no lift, no turning you round, no swing that is suddenly over:
//    what you feel is your weight and the web you see. (v60 had about fifteen helpers that faded in and out; 20–60 % of the push
//    did not come from the web.)
//  • It follows you in (always tight) and never lets you out, but it stretches a little, so nothing starts or stops at once.
//  • While it carries you it winds in slowly, as you pull yourself up on a rope: that is where a swing gets its speed from.
//    Fast enough = right round over the top; too slow = you come back down on it.
// Standing on the ground it stays the tether of trueWeb.js.
import { len, dot, v3, set } from './vec.js';
import { raycast } from './collision.js';

const n = { x: 0, y: 0, z: 0 };   // (reused: nothing is allocated 120 times a second)
const smooth = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };

const _o = v3(), _s = v3(), _h = { point: v3(), normal: v3(), t: 0, boxIndex: -1 };
/**
 * v63 (user on v62: "I looked where the web needs to be and it pulled me into the wall"): is there a street to turn into on this web's
 * side, here or within circleOpenTime s ahead? Only then may the pull go sideways to the real spot; on a plain wall you stay in your street.
 */
export function sideOpen(web, point, vel, grid, cfg, look = null) {
  const ol = Math.hypot(web.offX, web.offZ); if (!grid || ol < 0.5) return true;
  set(_s, -web.offX / ol, 0, -web.offZ / ol);
  // (looking: the street has to be open where you LOOK, and ahead of you. Looking at the building the web is on, or back at the web, is no wish to turn.)
  const l = look ? Math.hypot(look.x, look.z) : 0;
  if (l > 0.3) { if ((look.x * web.lineX + look.z * web.lineZ) / l < cfg.circleLookBack) return false;
    const wx = web.visualAnchor.x - point.x, wz = web.visualAnchor.z - point.z, wl = Math.hypot(wx, wz);
    if (wl > 1 && (look.x * wx + look.z * wz) / l / wl > Math.cos(cfg.circleLookWeb * Math.PI / 180)) return false;   // your eyes are on the web itself
    set(_s, look.x / l, 0, look.z / l); }
  const far = Math.max(cfg.circleOpenMin, Math.min(cfg.circleOpenMax, Math.hypot(vel.x, vel.z) * cfg.circleOpenTime)), n = Math.ceil(far / 3);
  for (let k = 0; k <= n; k++) {
    set(_o, point.x + web.lineX * far * k / n, point.y, point.z + web.lineZ * far * k / n);
    if (!raycast(grid, _o, _s, cfg.circleOpenWide, null, _h)) return true;
  }
  return false;
}

const _c = v3();
/**
 * v63 aim assist for cuts (the brief: "snaps to the nearest building edge"): a web shot well to your side on the wall you fly along, just
 * before its corner, sticks AT the corner. Mid-wall it would be behind you by the time you get there, and could not swing you round.
 * Returns the new spot (a shared vector) or null. The web you see sticks there too.
 */
export function cornerSpot(anchor, normal, point, vel, grid, cfg, look = null) {
  // v73 cutTurn: hardly moving, it is your eyes that say which way is on (the web did nothing useful then: it pushed you ahead along the wall)
  let most = cfg.circleCorner; const slow = cfg.turnPull && look && Math.hypot(vel ? vel.x : 0, vel ? vel.z : 0) < cfg.trueLineSpeed && Math.hypot(look.x, look.z) > 0.3;
  if (slow) { vel = look; most = cfg.turnCorner; }
  const hv = vel ? Math.hypot(vel.x, vel.z) : 0, nh = normal ? Math.hypot(normal.x, normal.z) : 0;
  if (!grid || (!slow && hv < cfg.trueLineSpeed) || nh < 0.5) return null;
  const nx = normal.x / nh, nz = normal.z / nh, vn = (vel.x * nx + vel.z * nz) / hv;
  if (Math.abs(vn) > (slow ? 0.97 : 0.5)) return null;                                     // not a wall you fly along
  let fx = vel.x / hv - nx * vn, fz = vel.z / hv - nz * vn; const fl = Math.hypot(fx, fz); fx /= fl; fz /= fl;
  const dx = anchor.x - point.x, dz = anchor.z - point.z, out = -(dx * nx + dz * nz), al = dx * fx + dz * fz;
  let from = cfg.circleCornerFrom;
  if (cfg.turnPull && look && from > cfg.turnFrom) {   // v73: your eyes already go to that side: a web less far to the side is a cut too, when the corner is near
    const l = Math.hypot(look.x, look.z); if (l > 0.3 && -(look.x * nx + look.z * nz) / l > Math.sin(cfg.turnEyes / 57.3) && Math.atan2(out, al) * 57.3 < from) { from = cfg.turnFrom; most = Math.min(most, cfg.turnCorner); }
  }
  if (out < 1 || Math.atan2(out, al) * 57.3 < from) return null;   // shot ahead = a swing down the street
  set(_s, -nx, 0, -nz);
  const wall = (m) => { set(_o, anchor.x + nx * 0.5 + fx * m, anchor.y, anchor.z + nz * 0.5 + fz * m); return raycast(grid, _o, _s, 1.5, null, _h); };
  let a = 0, b = 0; do { a = b; b += 1; if (b > most) return null; } while (wall(b));
  for (let k = 0; k < 5; k++) { const m = (a + b) / 2; if (wall(m)) a = m; else b = m; }
  // How wide is the side street? The web sticks so far before the corner that a round of your distance to the wall ends in the MIDDLE of it
  // (right at the corner you would swing past a narrow street into the building behind it).
  set(_o, anchor.x - nx * 2 + fx * (b + 0.3), anchor.y, anchor.z - nz * 2 + fz * (b + 0.3)); set(_s, fx, 0, fz);
  const wide = raycast(grid, _o, _s, 40, null, _h) ? _h.t : 40, on = Math.max(0, a - Math.max(0.1, (out - wide / 2) * cfg.circleCornerBack));
  set(_c, anchor.x + fx * on, anchor.y, anchor.z + fz * on); _c.fx = fx; _c.fz = fz; _c.past = b - on;
  return _c;
}

/**
 * v72 swingCenter (user: "simple to get in the middle"): how far (m, + = right of your line) the middle of the street is from you. The nearest walls
 * on both sides, here and a little ahead; null where one side is open or the street is too wide. The rope then swings over that middle, not over
 * the line you happen to be on (near a wall you used to stay near that wall for ever).
 */
export function midOffset(point, lx, lz, grid, cfg) {
  if (!grid || !(lx || lz)) return null;
  let l = Infinity, r = Infinity;
  for (let k = 0; k < 3; k++) {
    set(_o, point.x + lx * 6 * k, point.y, point.z + lz * 6 * k);
    set(_s, -lz, 0, lx); if (raycast(grid, _o, _s, cfg.circleCenterWide, null, _h)) r = Math.min(r, _h.t);
    set(_s, lz, 0, -lx); if (raycast(grid, _o, _s, cfg.circleCenterWide, null, _h)) l = Math.min(l, _h.t);
  }
  return l + r <= cfg.circleCenterWide ? (r - l) / 2 : null;
}

const _t = { x: 0, z: 0, fx: 0, fz: 0, mid: 0, e1: 0, e2: 0, wall: 0 };
/**
 * v73 cutTurn (user: "trying to cut and it pushed me forward, when you're starting too slow"): a web shot INTO a side street sticks on the far house
 * of that street, the wall that faces you. That was taken for a swing straight on. Now, when you look that way (or shoot clearly to the side), it is a
 * turn: your new line runs down the middle of that side street. Returns the shared result: x, z = the new line; mid, e1, e2 = the street's middle, near and
 * far wall; wall = m to the wall beside you (all along the way you came). Or null.
 */
export function sideStreet(a, normal, point, look, grid, cfg, vel = null) {
  const nh = normal ? Math.hypot(normal.x, normal.z) : 0; if (!grid || nh < 0.7) return null;
  const fx = -normal.x / nh, fz = -normal.z / nh, dx = a.x - point.x, dz = a.z - point.z, al = dx * fx + dz * fz, right = dx * -fz + dz * fx, S = Math.abs(right);
  if (al < 2 || S < cfg.turnSide) return null;                              // the wall has to face you, the spot to be beside your way
  const sx = -fz * Math.sign(right), sz = fx * Math.sign(right), web = Math.atan2(S, al) * 57.3, l = look ? Math.hypot(look.x, look.z) : 0;
  const eyes = l > 0.3 ? Math.atan2(look.x * sx + look.z * sz, look.x * fx + look.z * fz) * 57.3 : 0;
  // a web on the wall beside you, while you already fly (or, slow, look) down that very street, is an ordinary swing, no turn
  const hv = vel ? Math.hypot(vel.x, vel.z) : 0; if (hv > cfg.trueLineSpeed ? (vel.x * sx + vel.z * sz) / hv > 0.7 : eyes > cfg.turnAlong) return null;
  if (web < cfg.turnWebLeast || (eyes < cfg.turnEyes && web < cfg.turnWeb)) return null;
  set(_o, a.x - fx * 0.3, a.y, a.z - fz * 0.3); set(_s, -fx, 0, -fz);        // the other side of that street
  if (!raycast(grid, _o, _s, cfg.turnWide, null, _h) || _h.t < cfg.turnNarrow) return null;
  const here = point.x * fx + point.z * fz; _t.e2 = here + al; _t.e1 = _t.e2 - 0.3 - _h.t; _t.mid = (_t.e1 + _t.e2) / 2; _t.x = sx; _t.z = sz; _t.fx = fx; _t.fz = fz;
  if (_t.e1 - here > cfg.turnFar) return null;                               // still far from the corner: swing there first
  set(_o, point.x, point.y, point.z); set(_s, sx, 0, sz);
  _t.wall = raycast(grid, _o, _s, S, null, _h) ? _h.t : 0;
  return _t;
}

/** Shot: the rope goes to the real spot; for a web AHEAD the pull starts eased toward your line (you stay mid-street), a web to the side is a cut. */
export function attachCircle(web, point, cfg, vel = null, grid = null, normal = null) {
  const a = web.visualAnchor, turn = cfg.turnPull && !web.corner && !web.floor ? sideStreet(a, normal, point, { x: web.lookX, z: web.lookZ }, grid, cfg, vel) : null;
  web.turn = !!turn; if (turn) { web.lineX = turn.x; web.lineZ = turn.z; web.cut = 0; web.fwdX = turn.fx; web.fwdZ = turn.fz; web.turnMid = turn.mid; web.turnE1 = turn.e1; web.turnE2 = turn.e2; web.turnWall = turn.wall ? point.x * turn.x + point.z * turn.z + turn.wall : -1e9; }
  if (web.corner && cfg.turnPull && (vel ? Math.hypot(vel.x, vel.z) : 0) < cfg.trueLineSpeed) { web.lineX = web.fwdX; web.lineZ = web.fwdZ; }   // v73: also from standing still the way on is along the wall
  web.pullT = 0; web.look = 0; web.gotY = null; web.got = 0; web.best = 0; web.payT = 0; web.spun = 0; web.dir = null;
  const x = point.x - a.x, z = point.z - a.z, al = x * web.lineX + z * web.lineZ;
  web.offX = x - web.lineX * al; web.offZ = z - web.lineZ * al;      // how far beside your line the real spot is
  web.open = !(vel && Math.hypot(vel.x, vel.z) > cfg.trueLineSpeed) || sideOpen(web, point, vel, grid, cfg);
  if (web.turn) web.open = false;
  else if (web.corner) { web.open = true; web.cut = 1; } else if (!web.open) web.cut = 0;
  web.ease = web.lineX || web.lineZ ? cfg.circleMiddle * (1 - web.cut) : 0;
  web.mid = null;
  if (!web.turn && cfg.circleCenter && web.ease > 0) {   // v72: remember where the middle of this street is (applyCircle swings you over it)
    const m = midOffset(point, web.lineX, web.lineZ, grid, cfg); if (m !== null) web.mid = m - point.x * web.lineZ + point.z * web.lineX;
  }
  const ol = Math.hypot(web.offX, web.offZ), h2 = al * al + (a.y - point.y) ** 2, near = Math.min(Math.sqrt(h2 + ol * ol), cfg.circleBeside);
  if (!web.open && h2 < near * near) web.ease = Math.min(web.ease, 1 - Math.sqrt(near * near - h2) / ol);   // (right beside you: never a tiny rope)
  web.ease0 = web.ease;
  web.anchor.x = a.x + web.offX * web.ease; web.anchor.z = a.z + web.offZ * web.ease;
  if (web.corner && cfg.turnPull) {   // v73: slow, the pull takes you straight to the spot, and that is just BEFORE the corner: you hit the wall 0.3 m short of the street. So it hangs just past the corner.
    const m = (_c.past + cfg.turnPast) * smooth((cfg.turnSlow - (vel ? Math.hypot(vel.x, vel.z) : 0)) / 6); web.anchor.x += web.fwdX * m; web.anchor.z += web.fwdZ * m;
  }
  // v117 smallPlace: a roof close above you (the mall, a hall, under a bridge): webs are short there and threw you up and down like a bungee
  web.tight = 0; if (cfg.tightRoof && grid) { set(_o, point.x, point.y, point.z); set(_s, 0, 1, 0); if (raycast(grid, _o, _s, cfg.tightRoof, null, _h)) web.tight = smooth((cfg.tightRoof - _h.t) / (cfg.tightRoof * 0.3)); }
  web.cameWith = vel ? Math.hypot(vel.x, vel.z) : 0;
  // v73 quickStart: shot while slow the web takes hold sooner; with speed it swells as before (a hard start spoils the circles)
  web.ramp = cfg.circleRamp; if (cfg.quickRamp) web.ramp += (cfg.quickRamp - cfg.circleRamp) * smooth((11 - (vel ? Math.hypot(vel.x, vel.z) : 0)) / 6);
  web.length = web.targetLength = web.long0 = Math.hypot(web.anchor.x - point.x, web.anchor.y - point.y, web.anchor.z - point.z);
}

/** One physics step of one web in the air. share = this web's part (two webs: less each). */
export function applyCircle(web, rig, point, cfg, dt, share = 1) {
  const v = rig.velocity, a = web.visualAnchor;
  web.grabT += dt; web.taut = true; web.caught = 0; web.urgent = false;
  // Turning your head toward your web's side = you want to go round it: the pull moves over to the real spot, slowly (never a jump).
  const e0 = web.ease;
  if (web.ease > 0 && web.open) {
    const l = Math.hypot(web.lookX, web.lookZ), side = -(web.offX * web.lookX + web.offZ * web.lookZ), ol = Math.hypot(web.offX, web.offZ);
    const want = l > 0.3 && ol > 0.5 ? smooth((Math.asin(Math.max(-1, Math.min(1, side / l / ol))) * 57.3 - cfg.circleLookFrom) / (cfg.circleLookFull - cfg.circleLookFrom)) : 0;
    if (want > 0) web.ease = Math.max(0, web.ease - want * dt / cfg.circleLookTime);
  }
  // v63: your eyes only brushed past a side street and you still fly along yours: the pull slides back to your line.
  if (!web.open && web.ease < web.ease0 && v.x * web.lineX + v.z * web.lineZ > 0.8 * Math.hypot(v.x, v.z)) web.ease = Math.min(web.ease0, web.ease + dt / cfg.circleBackTime);
  // v72 swingCenter: the rope swings over the middle of the street, less far the faster you already drift there, so that you settle in the middle
  // instead of swinging across it. (Only where the rope hangs moves, softly; it still pulls along itself and nothing else.)
  let moved = web.ease !== e0;
  if (web.mid !== null && web.mid !== undefined && web.ease > 0) {
    const px = -web.lineZ, pz = web.lineX, me = point.x * px + point.z * pz, spot = a.x * px + a.z * pz, off = web.mid - me, k = off * (spot - me) > 0 ? cfg.circleCenter : cfg.circleCenterNear;
    let to = me + Math.max(-cfg.circleCenterMost, Math.min(cfg.circleCenterMost, off * k - (v.x * px + v.z * pz) * cfg.circleCenterCalm));
    to = spot > web.mid ? Math.min(to, spot - 1) : Math.max(to, spot + 1);                  // never past the wall it sticks on
    const f = Math.min(1, dt / cfg.circleCenterTime), now = web.offX * px + web.offZ * pz, d = (to - spot - now) * f; web.offX += px * d; web.offZ += pz * d; moved = true;
  }
  // v73 cutTurn: into the side street: the rope hangs over the middle of THAT street, always so that your way there clears the near corner.
  // The faster you fly on past it, the more it hangs back, so that you end up in the middle.
  if (web.turn) {
    const me = point.x * web.fwdX + point.z * web.fwdZ, vf = v.x * web.fwdX + v.z * web.fwdZ, s = point.x * web.lineX + point.z * web.lineZ, vs = v.x * web.lineX + v.z * web.lineZ;
    const S = a.x * web.lineX + a.z * web.lineZ - s, W = web.turnWall - s, off = web.turnMid - me;
    let to = off - vf * cfg.turnCalm;
    if (W > -0.5) to = Math.max(to, (web.turnE1 + cfg.turnClear - me - Math.max(0, vf) * Math.min(1, Math.max(0.5, W) / Math.max(vs, 3))) * Math.max(S, 1) / Math.max(W, 1));
    to = me + Math.max(-cfg.turnMost, Math.min(cfg.turnMost, to, web.turnE2 - 1.5 - me));
    const f = Math.min(1, dt / cfg.circleCenterTime), now = web.offX * web.fwdX + web.offZ * web.fwdZ, d = (to - (a.x * web.fwdX + a.z * web.fwdZ) - now) * f;
    web.offX += web.fwdX * d; web.offZ += web.fwdZ * d; moved = true;
  }
  if (moved) {
    {
      const L0 = Math.hypot(web.anchor.x - point.x, web.anchor.y - point.y, web.anchor.z - point.z);
      web.anchor.x = a.x + web.offX * web.ease; web.anchor.z = a.z + web.offZ * web.ease;
      web.length += Math.hypot(web.anchor.x - point.x, web.anchor.y - point.y, web.anchor.z - point.z) - L0;   // (the move itself never pulls)
    }
  }
  const x = web.anchor.x - point.x, y = web.anchor.y - point.y, z = web.anchor.z - point.z, d = Math.hypot(x, y, z);
  web.tension = 0;
  if (d < 0.5) return;
  n.x = x / d; n.y = y / d; n.z = z / d;
  const sp = len(v), vIn = dot(v, n);
  // v64 (user on v63: "on the first web boom, full speed … you need to build it, earn it"): one web may only add so much. Your energy counts
  // as speed at the height you shot from, so a dive is not a gift and climbing does not refill it. The faster you came in, the faster you leave.
  if (web.gotY === null) { web.gotY = point.y; web.got = Math.max(cfg.circleFirst, sp); web.best = sp; }
  web.best = Math.max(web.best, sp);
  const cap = web.got + cfg.circleEarn, now = Math.sqrt(Math.max(0, sp * sp - 2 * cfg.gravity * (point.y - web.gotY)));
  const side = web.lineX || web.lineZ ? 1 - web.ease / cfg.circleMiddle : 0, s = smooth(web.grabT / (web.ramp + (cfg.circleCutRamp - web.ramp) * side));   // side: 1 = a cut (you go round the real spot), 0 = a swing down your street, or hardly moving when you shot
  const left = Math.max(side, smooth((cap - Math.max(now, web.gotY > point.y ? 0 : sp)) / cfg.circleEarnFade)), earned = smooth((web.best - cfg.circleWindFrom) / (cfg.circleWindFull - cfg.circleWindFrom));
  const fast = cfg.circleCutSpeed ? cfg.circleSpeed + (cfg.circleCutSpeed - cfg.circleSpeed) * side : cfg.circleSpeed, full = cfg.circleCutSpeed ? cfg.circleFull + (cfg.circleCutFull - cfg.circleFull) * side : cfg.circleFull;   // v72: a cut keeps its own: faster into the bend = past the corner
  // 1. It pulls you in, less and less as you get fast or near, and never hauls you up like a lift.
  const bear = n.y > 0 ? cfg.circleBear * smooth(-v.y / cfg.circleBearAt) * (vIn > 0 ? left + (1 - left) * (cfg.circleBearLeft + (1 - cfg.circleBearLeft) * (1 - smooth((point.y - web.lowY - cfg.circleBearLow / 2) / (cfg.circleBearLow / 2)))) : 1) : 0, slow = bear + (1 - bear) * left * smooth((fast - sp) / (fast - full)), up = n.y > 0 ? 1 - n.y * smooth((v.y - cfg.circleUp + 3) / 3) : web.floor ? cfg.trueFloorDown : 1 + n.y;
  // v76: gone well past a corner you are flying a real circle round this web: from here on it keeps to a comfortable size and press (it wound you in to 6 m at 6 g).
  if (cfg.circleRound && side > 0) { const h = Math.atan2(v.x, -v.z); if (web.dir !== null) { const q = h - web.dir; web.spun += Math.atan2(Math.sin(q), Math.cos(q)) * 57.3; } web.dir = h; }
  const wide = cfg.circleRound ? side * (1 - smooth((Math.abs(web.spun) - cfg.circleSpunFrom) / cfg.circleSpunFor)) : side;
  // v63: in a cut the pull only has to fade with your speed as far as it points AHEAD (it would add speed). A web beside you turns you, at any speed.
  // (and only that part gets the stronger circleCutPull: a web still ahead would speed you up so much that you cannot make the bend)
  const beside = cfg.circleCutFast * wide * smooth(1 - cfg.circleCutAhead * Math.abs(vIn) / (sp + 0.1)), quick = slow + (1 - slow) * beside, stiff = cfg.circleStiff + (cfg.circleCutStiff - cfg.circleStiff) * side;
  const near = cfg.circleNear + (cfg.circleCutNear - cfg.circleNear) * side;
  let T = (cfg.circlePull + (cfg.circleCutPull - cfg.circlePull) * (cfg.circleCutFast ? beside : side)) * share * quick * up * smooth((d - near) / near) * (1 - (web.tight || 0) * (cfg.tightPull || 0));
  // 2. The rope: tight at the distance you got to, and it winds in slowly while it carries you.
  //    Flying close past the spot it does not follow you all the way in: a circle too small for your speed would whip you round.
  // v117: a long web you keep holding: a circle. It winds in quicker and may get a little tighter (lg = 0 .. 1).
  const lg = cfg.circleLongFrom && !web.floor && !web.turn ? smooth(((web.long0 || 0) - cfg.circleLongFrom) / cfg.circleLongFull) * smooth((web.grabT - cfg.circleLongWait) / 0.4) * (1 - side) : 0;
  const least = Math.max(cfg.circleRound && !web.turn ? cfg.circleRoundLeast - lg * 1.5 + (cfg.circleShortest - cfg.circleRoundLeast) * wide : cfg.circleShortest, Math.min(cfg.circleWide, sp * sp / (cfg.circleTurn + lg * (cfg.circleLongTurn || 0) + (cfg.circleCutTurn - cfg.circleTurn) * wide)));
  web.length = Math.max(Math.min(web.length, d), Math.min(web.length, least));
  // v63: a cut web still ahead must not drag you right up to its spot: passing too close you cannot bend round it, it only stops you.
  if (side > 0 && vIn > 0) { const miss = d * Math.sqrt(Math.max(0, 1 - (vIn / (sp + 1e-6)) ** 2)); T *= 1 - side * (1 - smooth((miss - cfg.circleCutPass * least) / (0.5 * least))); }
  // v73 cutTurn: until you fly down the new street it pulls as hard as a cut (at any speed: it turns you), then it is an ordinary swing.
  if (web.turn && n.y > -0.2) T = Math.max(T, cfg.turnPull * share * up * smooth((0.96 - (v.x * web.lineX + v.z * web.lineZ) / (Math.hypot(v.x, v.z) + 0.5)) / 0.5) * smooth(d / 6 - 0.3));
  // v76 circleFlow (user: "more of the circle motion … momentum build … 360 smoother"). Before: the web took hold only after you were past the nearest point,
  // at its limit, so every swing ended with a brake, and high in a circle it kept hauling you in until you fell through the middle (19 m to 4 m, no pull for 0.6 s).
  // Now: it takes over the bend a little before the nearest point (lead, below) with just what your circle needs, and high up it pulls no more than that.
  const need = Math.max(0, (sp * sp - vIn * vIn) / d - cfg.gravity * n.y);   // what it takes to go round at this distance
  const calm = cfg.circleRound ? 1 - smooth((sp - cfg.circleFast) / 4) : 1;   // (already this fast: going round adds no more speed)
  const flow = cfg.circleRound && !web.floor && !web.turn ? 1 - wide : 0;   // (cuts stay as they were)
  if (flow > 0 && T > need) T += (need - T) * flow * smooth((cfg.circleTopFrom - n.y) / 0.4) * cfg.circleTop;
  const stretch = d - web.length;
  const long = lg ? 1 + cfg.circleLongMore * lg : 1;      // v117: the big city's towers make webs of 50-60 m: nobody gets round on those
  if (stretch >= 0) {
    if (!web.floor && n.y > 0 && web.length > Math.max(cfg.circleReelTo, least)) web.length -= cfg.circleReel * (1 - (web.tight || 0) * (cfg.tightWind || 0)) * long * share * slow * smooth(web.pullT / 20) * dt;
    // v62: on the way up it winds in faster, like a climber pulling the rope in: a smaller circle, so you get over the top with less speed.
    if (!web.floor && (v.y > 0 || side > 0) && web.length > Math.max(cfg.circleRound && !web.turn ? cfg.circleRoundTo - lg * 2 + (cfg.circleWindTo - cfg.circleRoundTo) * wide : cfg.circleWindTo, least)) web.length -= cfg.circleWind * (1 - (web.tight || 0) * (cfg.tightWind || 0)) * long * (1 - (1 - calm) * (1 - side)) * share * Math.max(smooth(v.y / 6) * earned, cfg.circleWindCut * side) * smooth(web.pullT / 10) * dt;
    const lead = flow ? flow * smooth(1 - vIn / ((cfg.circleRound * calm + 0.1 * (1 - calm)) * sp + 0.1)) : 0, hold = stiff * stretch - cfg.circleDamp * (vIn > 0 ? vIn * (1 - lead) : vIn) + need * lead;
    if (hold > T) T = hold;
    // v69 turnBack: you look at the web you fly away from = you want back: it holds you harder (still only along itself).
    const lh = Math.hypot(web.lookX, web.lookZ), nh = Math.hypot(n.x, n.z), back = cfg.circleCatchBack && vIn < 0 && lh > 0.3 && nh > 0.1 ? cfg.circleCatchBack * smooth(((web.lookX * n.x + web.lookZ * n.z) / lh / nh - 0.5) / 0.4) : 0;
    // It holds a circle firmly, but flying straight away from it it gives: it slows you softly instead of yanking you back.
    const press = Math.min(cfg.circlePress + lg * (cfg.circleLongTurn || 0) * 0.2 + (cfg.circleCutPress - cfg.circlePress) * wide, Math.max(0, (sp * sp - vIn * vIn) / d - cfg.gravity * n.y) + cfg.circleCatch + back);
    if (T > press) { T = press; web.length = Math.max(web.length, d - T / stiff); }   // (it gives for good: no slingshot back)
  }
  // v64 (user on v63: "less taking you back"): you are round the corner: the web pays out and lets you fly down the side street, also when
  // you let go late. Look further round (past where you fly, to the web's side) and it keeps taking you round: that is a circle you ask for.
  // (Only the turn is let go: 3 and 4 below still keep you off the street.)
  if (side > 0) {
    const hv = Math.hypot(v.x, v.z), ol = Math.hypot(web.offX, web.offZ), l = Math.hypot(web.lookX, web.lookZ);
    if (hv > 3 && ol > 0.5) {
      const cx = -web.offX / ol, cz = -web.offZ / ol, turned = Math.atan2(v.x * cx + v.z * cz, v.x * web.lineX + v.z * web.lineZ) * 57.3;
      const eyes = l > 0.3 ? Math.atan2(web.lookX * cx + web.lookZ * cz, web.lookX * web.lineX + web.lookZ * web.lineZ) * 57.3 : 0;
      const more = smooth(((eyes < -90 ? eyes + 360 : eyes) - turned - cfg.circleCutMore) / 15);
      const free = side * (1 - more) * (turned > 0 ? smooth((turned - cfg.circleCutDone) / (cfg.circleCutGone - cfg.circleCutDone)) : 0);
      if (free > 0) { T *= 1 - free; if (free > 0.5) web.length = Math.max(web.length, d); }
    }
  }
  // 3. Falling at the street under a web above you, it takes as much of the fall as is needed to swing you through above it.
  if (n.y > 0.15 && v.y < 0 && !web.floor) {
    const room = Math.max(0.5, point.y - web.lowY - cfg.circleRoom), need = (v.y * v.y / (2 * room) - cfg.gravity) / n.y;
    if (need > cfg.circleLowFrom) {
      // (a web more ahead than above would mostly pull you FORWARD for that: then only as far as it may add speed at all)
      const only = 1 - (1 - slow) * smooth(vIn / (sp + 1) / 0.4), lift = smooth(n.y / cfg.circleLowSlope);
      T = Math.max(T, Math.min(cfg.circleLowPress, need) * smooth((need - cfg.circleLowFrom) / cfg.circleLowFrom + 0.2) * only * lift); web.urgent = need > 2 * cfg.circleLowFrom;
    }
  }
  // 4. Low over the street a web above you takes your weight and picks you up, still only along itself.
  const low = web.floor ? 0 : (1 - smooth((point.y - web.lowY - cfg.circleLift) / cfg.circleLift)) * smooth((cfg.circleUp - v.y) / 3) * smooth(n.y / 0.2);
  if (low > 0) T = Math.max(T, low * (1 - (web.tight || 0) * (cfg.tightLift || 0)) * Math.min(cfg.circleLiftMost, (cfg.circleLiftBy - cfg.gravity) / Math.max(n.y, 0.2)));
  // v65: you haul yourself somewhere else than to the web: it pays out for that long instead of tugging you back.
  if (web.payT > 0) {
    web.payT -= dt; const pl = Math.hypot(web.payX, web.payY, web.payZ) || 1, to = (web.payX * n.x + web.payY * n.y + web.payZ * n.z) / pl;
    const pay = smooth((0.6 - to) / 0.6) * smooth(web.payT / (0.4 * cfg.aimPullPay)); if (pay > 0) { T *= 1 - pay; web.length = Math.max(web.length, web.length + (d - web.length) * pay); }
  }
  // The pull swells and fades: nothing hits at once.
  const soft = web.turn || !cfg.circleRound ? cfg.circleSmooth : cfg.circleRoundSmooth;
  web.pullT += (T * s - web.pullT) * Math.min(1, dt / (web.urgent ? soft / 2 : soft * (1 - wide) + cfg.circleCutSmooth * wide));
  web.tension = web.pullT;
  v.x += n.x * web.pullT * dt; v.y += n.y * web.pullT * dt; v.z += n.z * web.pullT * dt;
  // v117 smallPlace: it takes the bounce out: the slower you are, the more, up and down more than along
  if (web.tight && cfg.tightCalm) { const q = cfg.tightCalm * web.tight * (0.2 + 0.8 * (1 - smooth(len(v) / cfg.tightSlow))) * share * dt; v.x *= 1 - q; v.z *= 1 - q; v.y *= 1 - 3 * q; }
  // v74 cutSharp: a cut TURNS your speed. The web sped you up to 1.6 × on the way into the bend, so you flew wide. What it adds over cutKeep × the speed you came with (cutLeast m/s at least) it takes for itself: only the speed, never the direction.
  const bend = web.turn ? 1 : smooth((side - 0.5) / 0.4);
  if (cfg.cutKeep && bend > 0 && !web.floor) { const h = Math.hypot(v.x, v.z), most = Math.max(cfg.cutLeast, web.cameWith * cfg.cutKeep); if (h > most) { const k = 1 - bend * (1 - most / h) * Math.min(1, dt / cfg.cutSoft); v.x *= k; v.z *= k; } }
}

