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
import { len, dot } from './vec.js';

const n = { x: 0, y: 0, z: 0 };   // (reused: nothing is allocated 120 times a second)
const smooth = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };

/** Shot: the rope goes to the real spot; for a web AHEAD the pull starts eased toward your line (you stay mid-street), a web to the side is a cut. */
export function attachCircle(web, point, cfg) {
  const a = web.visualAnchor;
  web.ease = web.lineX || web.lineZ ? cfg.circleMiddle * (1 - web.cut) : 0; web.pullT = 0; web.look = 0;
  const x = point.x - a.x, z = point.z - a.z, al = x * web.lineX + z * web.lineZ;
  web.offX = x - web.lineX * al; web.offZ = z - web.lineZ * al;      // how far beside your line the real spot is
  web.anchor.x = a.x + web.offX * web.ease; web.anchor.z = a.z + web.offZ * web.ease;
  web.length = web.targetLength = Math.hypot(web.anchor.x - point.x, web.anchor.y - point.y, web.anchor.z - point.z);
}

/** One physics step of one web in the air. share = this web's part (two webs: less each). */
export function applyCircle(web, rig, point, cfg, dt, share = 1) {
  const v = rig.velocity, a = web.visualAnchor;
  web.grabT += dt; web.taut = true; web.caught = 0; web.urgent = false;
  // Turning your head toward your web's side = you want to go round it: the pull moves over to the real spot, slowly (never a jump).
  if (web.ease > 0) {
    const l = Math.hypot(web.lookX, web.lookZ), side = -(web.offX * web.lookX + web.offZ * web.lookZ), ol = Math.hypot(web.offX, web.offZ);
    const want = l > 0.3 && ol > 0.5 ? smooth((Math.asin(Math.max(-1, Math.min(1, side / l / ol))) * 57.3 - cfg.circleLookFrom) / (cfg.circleLookFull - cfg.circleLookFrom)) : 0;
    if (want > 0) {
      web.ease = Math.max(0, web.ease - want * dt / cfg.circleLookTime);
      const L0 = Math.hypot(web.anchor.x - point.x, web.anchor.y - point.y, web.anchor.z - point.z);
      web.anchor.x = a.x + web.offX * web.ease; web.anchor.z = a.z + web.offZ * web.ease;
      web.length += Math.hypot(web.anchor.x - point.x, web.anchor.y - point.y, web.anchor.z - point.z) - L0;   // (the move itself never pulls)
    }
  }
  const x = web.anchor.x - point.x, y = web.anchor.y - point.y, z = web.anchor.z - point.z, d = Math.hypot(x, y, z);
  web.tension = 0;
  if (d < 0.5) return;
  n.x = x / d; n.y = y / d; n.z = z / d;
  const sp = len(v), vIn = dot(v, n), s = smooth(web.grabT / cfg.circleRamp);
  // 1. It pulls you in, less and less as you get fast or near, and never hauls you up like a lift.
  const bear = n.y > 0 ? cfg.circleBear * smooth(-v.y / cfg.circleBearAt) : 0, slow = bear + (1 - bear) * smooth((cfg.circleSpeed - sp) / (cfg.circleSpeed - cfg.circleFull)), up = n.y > 0 ? 1 - n.y * smooth((v.y - cfg.circleUp + 3) / 3) : web.floor ? cfg.trueFloorDown : 1 + n.y;
  let T = cfg.circlePull * share * slow * up * smooth((d - cfg.circleNear) / cfg.circleNear);
  // 2. The rope: tight at the distance you got to, and it winds in slowly while it carries you.
  //    Flying close past the spot it does not follow you all the way in: a circle too small for your speed would whip you round.
  const least = Math.max(cfg.circleShortest, Math.min(cfg.circleWide, sp * sp / cfg.circleTurn));
  web.length = Math.max(Math.min(web.length, d), Math.min(web.length, least));
  const stretch = d - web.length;
  if (stretch >= 0) {
    if (!web.floor && n.y > 0 && web.length > Math.max(cfg.circleReelTo, least)) web.length -= cfg.circleReel * share * slow * smooth(web.pullT / 20) * dt;
    // v62: on the way up it winds in faster, like a climber pulling the rope in: a smaller circle, so you get over the top with less speed.
    const side = 1 - web.ease / cfg.circleMiddle;   // 1 = a cut: you go round the real spot
    if (!web.floor && (v.y > 0 || side > 0) && web.length > Math.max(cfg.circleWindTo, least)) web.length -= cfg.circleWind * share * Math.max(smooth(v.y / 6), cfg.circleWindCut * side) * smooth(web.pullT / 10) * dt;
    const hold = cfg.circleStiff * stretch - cfg.circleDamp * vIn;
    if (hold > T) T = hold;
    // It holds a circle firmly, but flying straight away from it it gives: it slows you softly instead of yanking you back.
    const press = Math.min(cfg.circlePress, Math.max(0, (sp * sp - vIn * vIn) / d - cfg.gravity * n.y) + cfg.circleCatch);
    if (T > press) { T = press; web.length = Math.max(web.length, d - T / cfg.circleStiff); }   // (it gives for good: no slingshot back)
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
  if (low > 0) T = Math.max(T, low * Math.min(cfg.circleLiftMost, (cfg.circleLiftBy - cfg.gravity) / Math.max(n.y, 0.2)));
  // The pull swells and fades: nothing hits at once.
  web.pullT += (T * s - web.pullT) * Math.min(1, dt / (web.urgent ? cfg.circleSmooth / 2 : cfg.circleSmooth));
  web.tension = web.pullT;
  v.x += n.x * web.pullT * dt; v.y += n.y * web.pullT * dt; v.z += n.z * web.pullT * dt;
}

