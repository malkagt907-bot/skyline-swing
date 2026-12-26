// v57 trueWeb (PURE): ONE honest web. The user's narrated video 2026-12-21 19:43 (docs/VIDEO_ANALYSIS_v57_narrated.md):
//  • one trigger press = one web. It sticks where you shot it and holds until you let go: it never shoots on by itself,
//    never goes loose, never lets go ("it's creating another web for no reason", 22:33 / 22:52 / 23:43).
//  • always tight: it pulls you from the first moment, also when it is long ("straight line and stretch all the time", 8:24).
//  • you swing in a circle round it; hold on too long and it takes you back (6:12, 21:43). Letting go in time is the skill.
//  • where the WEB is decides where you go, not where you look (17:20–17:54): ahead = along the street, beside you = a cut.
//  • standing, it is a tether: you can walk toward it, not away (13:38–14:14).
// Replaces the hidden swing points and the rules that moved them (v30–v56); those run only with this switch off.
import { len, dot, addScaled, sub, copy, v3 } from './vec.js';

const _d = v3(), _n = v3(), _t = v3();
const smooth = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };

/** How much this web is a cut (0 = straight swing along your way … 1 = round the real spot), from where you shot it. */
export function cutShare(cfg, point, anchor, fx, fz) {
  const x = anchor.x - point.x, z = anchor.z - point.z, h = Math.hypot(x, z);
  if (h < 0.5) return 1;
  const deg = Math.acos(Math.max(-1, Math.min(1, (x * fx + z * fz) / h))) * 180 / Math.PI;
  return smooth((deg - cfg.trueCutFrom) / (cfg.trueCutFull - cfg.trueCutFrom));
}

/** A fresh web. Height and distance are the real spot's; only sideways the pull is eased toward your line (easier to stay mid-street). */
export function attachTrue(web, anchor, point, cfg, vel, look, normal) {
  web.lookX = look ? look.x : 0; web.lookZ = look ? look.z : 0; web.grabT = 0; web.fx = web.fy = web.fz = 0; web.pullReady = true; web.hauledOff = web.swungOut = false; web.cameX = vel ? vel.x : 0; web.cameZ = vel ? vel.z : 0; web.haulD = 0; web.drawV = 0; web.lineX = web.lineZ = 0; web.climbed = web.done = false; web.floor = !!normal && normal.y > 0.5;
  const hv = vel ? Math.hypot(vel.x, vel.z) : 0, ll = look ? Math.hypot(look.x, look.z) : 0;
  let fx = 0, fz = 0;
  if (hv > cfg.trueLineSpeed) { fx = vel.x / hv; fz = vel.z / hv; } else if (ll > 0.1) { fx = look.x / ll; fz = look.z / ll; }
  web.cut = fx || fz ? cutShare(cfg, point, anchor, fx, fz) : 1;
  if (fx || fz) {
    const nh = normal ? Math.hypot(normal.x, normal.z) : 0;
    if (nh > 0.5) {                                   // a side wall: your line runs along it, not into it
      const nx = normal.x / nh, nz = normal.z / nh, vn = fx * nx + fz * nz;
      if (Math.abs(vn) < 0.7) { fx -= nx * vn; fz -= nz * vn; const l = Math.hypot(fx, fz); fx /= l; fz /= l; }
    }
    web.lineX = fx; web.lineZ = fz;
    const x = point.x - anchor.x, z = point.z - anchor.z, al = x * fx + z * fz, k = cfg.trueMiddle * (1 - web.cut);
    web.anchor.x = anchor.x + (x - fx * al) * k; web.anchor.z = anchor.z + (z - fz * al) * k;
  }
  web.length = web.targetLength = Math.hypot(web.anchor.x - point.x, web.anchor.y - point.y, web.anchor.z - point.z);
  web.taut = true;
}

/**
 * One physics step of one web. share = this web's part of the pull (two webs: less each).
 * v59 (user 15:12 "it's not smooth"): what the web does to you swells and fades over trueSmooth seconds, so no force ever kicks in
 * at once. A delay only: it never leaves you faster than the unsmoothed web would. Keeping you off the street reacts quicker.
 */
export function applyTrue(web, rig, point, cfg, dt, share = 1) {
  const v = rig.velocity, x = v.x, y = v.y, z = v.z;
  web.urgent = false;
  webStep(web, rig, point, cfg, dt, share);
  if (!(cfg.trueSmooth > 0)) return;
  if (web.grabT === 0) { web.fx = web.fy = web.fz = 0; return; }       // standing (tether)
  const raw = len(v), k = Math.min(1, dt / (web.urgent ? cfg.trueSmooth / 3 : cfg.trueSmooth));
  web.fx += ((v.x - x) / dt - web.fx) * k; web.fy += ((v.y - y) / dt - web.fy) * k; web.fz += ((v.z - z) / dt - web.fz) * k;
  v.x = x + web.fx * dt; v.y = y + web.fy * dt; v.z = z + web.fz * dt;
  const now = len(v), most = Math.max(raw, Math.hypot(x, y, z)); if (now > most && now > 0) { const q = most / now; v.x *= q; v.y *= q; v.z *= q; }
}

/** How much you look at your web (level): 0 at trueLookFrom degrees off it, 1 at trueLookFull. */
function lookAt(web, n, nh, cfg) {
  const l = Math.hypot(web.lookX, web.lookZ);
  if (l < 0.3 || nh < 0.2) return 0;
  const deg = Math.acos(Math.max(-1, Math.min(1, (web.lookX * n.x + web.lookZ * n.z) / l / nh))) * 180 / Math.PI;
  return smooth((cfg.trueLookFrom - deg) / (cfg.trueLookFrom - cfg.trueLookFull));
}

function webStep(web, rig, point, cfg, dt, share) {
  const v = rig.velocity;
  sub(_d, web.anchor, point);
  const d = len(_d);
  web.taut = true; web.tension = 0; web.caught = 0;
  if (d < 0.5) return;
  _n.x = _d.x / d; _n.y = _d.y / d; _n.z = _d.z / d;
  const ground = Math.hypot(v.x, v.z), run = rig.grounded && ground > cfg.trueRunSpeed;
  if (rig.grounded && !run) {                         // standing: a tether (level only: it never lifts you by itself)
    web.grabT = 0;
    const h = Math.hypot(_d.x, _d.z);
    web.length = Math.min(web.length, d + cfg.trueSlack);
    if (web.drawV > cfg.trueDrawMin) web.length = Math.min(web.length, d) - Math.min(web.drawV, cfg.trueDrawMax) * dt;   // hand drawn back = that much closer (13:38)
    if (d > web.length && h > 0.5) {
      const nx = _d.x / h, nz = _d.z / h, out = -(v.x * nx + v.z * nz), over = Math.min(d - web.length, 0.05);
      rig.position.x += nx * over; rig.position.z += nz * over;
      const cut = Math.min(Math.max(0, out), cfg.truePress * dt); v.x += nx * cut; v.z += nz * cut;
      if (out > cut + 0.01) web.length = d;             // (a hard run-out is braked, never stopped dead)
      web.tension = 12;                               // (you feel it only while it holds or draws you, 15:14)
    }
    return;
  }
  web.grabT += dt;
  const side0 = v.x * -web.lineZ + v.z * web.lineX;
  const sp = len(v), vIn = dot(v, _n), s = smooth(web.grabT / cfg.trueRamp);
  // how hard it may press you: more only when you would hit the street otherwise
  const room = Math.max(0.5, point.y - web.lowY - cfg.trueLowRoom), stop = v.y < 0 && _n.y > 0.1 ? v.y * v.y / (2 * room) - cfg.gravity : 0;
  const hv = Math.hypot(v.x, v.z), nh = Math.hypot(_n.x, _n.z), hold = web.floor ? 0 : lookAt(web, _n, nh, cfg) * (1 - web.cut),   // v59: 1 = you look at your web
    past = hv > 1 ? smooth(-(v.x * _n.x + v.z * _n.z) / hv / cfg.trueBehind) * (1 - web.cut) * (1 - hold) : 0, behind = past;   // past a web you shot ahead, looking on
  const tiny = sp > cfg.trueLineSpeed ? cfg.trueTinyPress + (1 - cfg.trueTinyPress) * smooth(d / cfg.trueTiny) : 1;   // v58: a web 1–3 m from you stretches past, it does not stop you dead
  // v60: past a web that is above you it goes on turning you upward (the second half of a swing: the reference rises as far as it fell),
  // until you climb steeply; then it lets you fly on instead of taking you over the top and back.
  // One web = one swing: over the top (you climbed and start to fall again) it is done and only trails behind you, it never hauls you back.
  if (behind > 0.3 && v.y > cfg.trueTopSpeed) web.climbed = true; else if (web.climbed && v.y < 0) web.done = true;
  const up60 = behind > 0 && !web.done ? smooth(_n.y / 0.3) * (1 - smooth((v.y / Math.max(sp, 1) - cfg.trueClimbFrom) / (cfg.trueClimbFull - cfg.trueClimbFrom))) : 0;
  const pastPress = cfg.truePastPress * smooth((_n.y + 0.3) / 0.3) + (cfg.trueSwingPress - cfg.truePastPress) * up60;
  const press = web.floor && _n.y < 0 ? cfg.trueFloorPress : Math.max((cfg.truePress + (pastPress - cfg.truePress) * behind) * tiny, Math.min(cfg.trueLowPress, stop * (1 - behind)));
  // running / sliding along the street with a high web on: it picks you up into the swing
  if (run && _n.y > 0.1 && web.anchor.y > point.y + 3 && v.y < cfg.trueRunLift) { const a = (cfg.trueRunLift * 4 - cfg.gravity) * s; v.y += a * dt; web.tension += a; }
  // v58: the same just above the street: a high web picks you up again instead of letting you slide along low
  const low = run ? 0 : 1 - smooth((point.y - web.lowY - cfg.trueLowRoom) / cfg.trueLiftUnder);
  if (low > 0 && web.anchor.y > point.y + 3 && v.y < cfg.trueRunLift && v.y > -cfg.trueRunLift) { const a = (cfg.trueRunLift * 2 - cfg.gravity) * s * low * smooth(_n.y / cfg.trueHoldSlope) * smooth((cfg.trueRunLift - v.y) / 2); v.y += a * dt; web.tension += a; }
  // v60: how much of your weight the web carries on the way in: little up high (you DROP into the swing), all of it down low (you sweep along the street) or when you hardly move along (climbing up to a roof), in a cut, or on a web level with / below you
  const deep = 1 - smooth((point.y - web.lowY - cfg.trueSweepFull) / (cfg.trueSweepFrom - cfg.trueSweepFull)) * smooth((hv - 7) / 7) * (1 - web.cut) * smooth(_n.y / 0.3), hang = cfg.trueHang + (1 - cfg.trueHang) * deep, carry = cfg.trueDrop + (cfg.trueCarry - cfg.trueDrop) * deep;
  // 1. The web contracts: a steady pull toward it while you are closing in or level with it. It bends your way at any speed;
  //    along your flight it adds speed only below trueFull … trueSpeed, so it never pumps you up.
  const near = smooth((d - cfg.trueNear) / cfg.trueNear);
  //    (v60: also while you fall slowly under a web ahead: it takes you forward out of the fall. Before, it gave nothing until you closed in by yourself.)
  const level = v.x * _n.x + v.z * _n.z, T = cfg.truePull * share * s * near * (web.done ? hold : 1) * Math.max(0, Math.min(1, Math.max(vIn, nh > 0.3 ? nh * (1 + level / nh) : 0)));
  // v60: it scoops you up before the street whenever it is above you, also when you fall past it slowly (before: only while you
  // were already closing in, so a fresh long web let you drop to the street at 16 m/s with the web on)
  const lift = stop > cfg.trueLowFrom && web.anchor.y > point.y + 3 && !web.floor ? Math.min(-v.y / dt, Math.max(0, Math.min(cfg.trueLowPress, stop) - T * _n.y) * s * (1 - behind)) : 0;
  v.y += lift * dt; web.tension += lift;
  if (T > 0) {
    const k = Math.max(0, Math.min(1, (cfg.trueSpeed - sp) / (cfg.trueSpeed - cfg.trueFull))), ax = sp > 0.1 && vIn > 0 ? T * (vIn / sp) * (k - 1) / sp * dt : 0;
    const up = _n.y > 0 && v.y > 0 ? Math.max(0, Math.min(1, (cfg.trueUpMax - v.y) / 4)) : 1;   // …and never hauls you up faster than trueUpMax
    v.x += _n.x * T * dt; v.y += _n.y * T * (_n.y < 0 ? (web.floor ? cfg.trueFloorDown : cfg.trueDown) : up * hang) * dt; v.z += _n.z * T * dt; v.x += v.x * ax; v.y += v.y * ax; v.z += v.z * ax;
    web.tension += T;
    // a long web high ahead carries your weight too (it only slows a fall, it never lifts you by itself)
    // (v59: one level with you still carries trueLevel of it: "it's pulling me down … it needs to make sense", 15:12 at 0:25)
    if (v.y < 0 && _n.y > -0.3 && !web.floor) {
      const c = Math.max(0, -cfg.gravity * carry * (_n.y > 0 ? cfg.trueLevel + (1 - cfg.trueLevel) * smooth(_n.y / 0.3) : cfg.trueLevel * smooth(1 + _n.y / 0.3)) * Math.min(1, -v.y / 3) * s - T * _n.y - lift);
      v.y += c * dt; web.tension += c;
    }
  }
  // v58: past a web that is still above you it keeps you off the street too (straight up: no braking, never lifts you by itself)
  if (behind > 0 && v.y < 0 && web.anchor.y > point.y + 2 && stop > cfg.trueLowFrom) {
    const c = Math.min(-v.y / dt, Math.min(cfg.trueLowPress, stop) * behind * s * smooth(_n.y / cfg.trueHoldSlope));
    v.y += c * dt; web.tension += c;
  }
  // v60: held on after the swing is over, the web still bears part of your weight (straight up, never back), so holding on too long is a glide down, not a drop to the street.
  // The same past a web that is only level with you (it cannot swing you up).
  const glide = Math.max(cfg.trueRoundHang * hold * smooth(-vIn / 5), cfg.trueAfter * (web.done ? 1 : behind * (1 - smooth(_n.y / 0.4))));   // (looking back at it to swing round: more)
  if (glide > 0 && v.y < 0) { const c = -cfg.gravity * glide * Math.min(1, -v.y / 3) * smooth(_n.y / 0.3 + 0.8); v.y += c * dt; web.tension += c; }
  // 2. The bend into the circle swells in (a turn only: speed kept), so there is no kink when the web takes your whole weight.
  const s0 = Math.sin(cfg.trueEase * Math.PI / 180), sp1 = len(v), in1 = dot(v, _n);
  if (sp1 > 1 && in1 > 0 && in1 < s0 * sp1) {
    const need = (sp1 * sp1 - in1 * in1) / d - cfg.gravity * _n.y;
    const turn = Math.max(0, (1 - in1 / (s0 * sp1)) * Math.min(need, press) * s - web.tension);
    if (turn > 0) {
      const c = in1 / sp1 / sp1, px = _n.x - v.x * c, py = _n.y - v.y * c, pz = _n.z - v.z * c, pl = Math.hypot(px, py, pz) || 1;
      v.x += px / pl * turn * dt; v.y += py / pl * turn * dt; v.z += pz / pl * turn * dt;
      const q = sp1 / len(v); v.x *= q; v.y *= q; v.z *= q; web.tension += turn;
    }
  }
  // v59: looking at a web you fly away from, it swings you ROUND to it: it turns your speed that way, a little up, and does not eat it.
  // Before, it let you fly on and on (a 25 m web became 120 m): 15:12 at 0:07 "it's just pulling me off".
  const sp2 = len(v), away = -dot(v, _n), round = hold > 0 && away > 0 && sp2 > 2 ? hold * smooth(away / sp2 / 0.3) : 0;
  if (round > 0) {
    let side = (v.x * _n.z - v.z * _n.x) >= 0 ? 1 : -1; if (hv < 0.1) side = 0;   // the shorter way round
    _t.x = _n.x - v.z / (hv || 1) * side * cfg.trueRoundSide; _t.y = cfg.trueRoundUp; _t.z = _n.z + v.x / (hv || 1) * side * cfg.trueRoundSide;
    addScaled(_t, _t, v, -dot(_t, v) / sp2 / sp2); const tl = len(_t);
    if (tl > 1e-3) {
      const turn = cfg.trueRound * round * s, q = Math.min(0.2, turn * dt / sp2), cq = Math.cos(q), sq = Math.sin(q) * sp2 / tl;
      v.x = v.x * cq + _t.x * sq; v.y = v.y * cq + _t.y * sq; v.z = v.z * cq + _t.z * sq; web.tension += turn;
    }
  }
  // 3. The rope: it follows you in, and never lets you out — pressing you at most `press`; what needs more stretches it (a wider curve).
  web.length = Math.min(web.length, d);
  if (stop > cfg.trueLowFrom) web.urgent = true;
  const out = -dot(v, _n);
  if (out > 0) {
    const most = Math.max(0, press * s - web.tension) * (1 - round * cfg.trueRoundKeep) * dt, cut = Math.min(out, most);
    // past a web you shot ahead it turns your speed upward more than it brakes it (22:25 "it pulls me back")
    const br = sp > 1 ? cut * Math.max(0, -(v.x * _n.x + v.y * _n.y + v.z * _n.z) / len(v)) * behind * cfg.trueNoBrake / len(v) : 0;
    addScaled(v, v, _n, cut); v.x += v.x * br; if (v.y > 0) v.y += v.y * br; v.z += v.z * br; web.tension += cut / dt;   // (never into a fall: that pulled you down harder than gravity)
    // (v60: not both this and the line above: past a web they gave you back more than it took, an elevator)
    // part of what the catch takes out goes on as swing speed (never more than it took)
    const k = cfg.trueKeep * (1 - behind * Math.max(0, 1 - 2 * web.cut)), add2 = out > 0.5 ? k * k * cut * (2 * out - cut) : 0;
    if (add2 > 0) { addScaled(_t, v, _n, -dot(v, _n)); const ts = len(_t); if (ts > 0.3) addScaled(v, v, _t, Math.min(cfg.trueKeepMax * dt, Math.sqrt(ts * ts + add2) - ts) / ts); }   // (never harder than trueKeepMax: a tiny web cannot fling you up)
    if (out > most + 1e-6) web.length = d;            // stretched
    else if (d > web.length) addScaled(rig.position, rig.position, _n, Math.min(d - web.length, 0.05));
  }
  // 4. Coming in, a web ahead leans you a little to its side (v58: 15:15, 19:18). Once you are past it, its braking must not
  //    turn into sideways speed (that threw you into the wall).
  //    (v60: from the moment the web is level behind you along your line, so the long swing up does not throw you sideways either)
  const over = Math.max(past, smooth(-(_d.x * web.lineX + _d.z * web.lineZ) / cfg.trueNear) * Math.max(0, 1 - 2 * web.cut) * (1 - hold));
  if (over > 0) {
    const more = (v.x * -web.lineZ + v.z * web.lineX - side0) * over;
    v.x -= -web.lineZ * more; v.z -= web.lineX * more;
  }
}

/**
 * v57: a pull (the web hand hauled back) = a push TOWARD the web spot(s), a little up, steered a little by your arm. The web
 * stays on. Not a rocket (user 6:59, 16:17, 23:07 "going up crazy"): it never takes you up faster than truePullUpMax nor adds
 * speed over truePullSpeed. Returns { x, y, z, dv } or null.
 */
export function truePull(cfg, vel, dirs, arm, back, grounded, floor = null) {
  let x = 0, y = 0, z = 0;
  for (const q of dirs) { x += q.x; y += q.y; z += q.z; }
  let l = Math.hypot(x, y, z); if (l < 1e-6) return null; x /= l; y /= l; z /= l;
  const below = y < -0.15, al = Math.hypot(arm.x, arm.y, arm.z);
  if (al > 1e-6) { x -= arm.x / al * cfg.truePullArm; y -= arm.y / al * cfg.truePullArm; z -= arm.z / al * cfg.truePullArm; }
  if (!below) y += cfg.truePullLift;
  l = Math.hypot(x, y, z); x /= l; y /= l; z /= l;
  if (grounded && y < cfg.truePullHop) { const h = Math.hypot(x, z) || 1, q = Math.sqrt(1 - cfg.truePullHop ** 2) / h; x *= q; z *= q; y = cfg.truePullHop; }
  const dv = Math.min(cfg.truePullMax, cfg.truePullMin + Math.max(0, back - cfg.truePullYank) * cfg.truePullPerYank) * (dirs.length > 1 ? cfg.truePullTwo : 1);
  const sp = len(vel); let dx = x * dv, dy = y * dv, dz = z * dv;
  // the web is well to the side of / behind the way you fly: part of the speed that does not go there is taken off (never more speed)
  const hs = Math.hypot(vel.x, vel.z), hd = Math.hypot(x, z);
  if (hs > 3 && hd > 0.2) {                           // (level only: a pull ahead while falling keeps all your forward speed)
    const ux = x / hd, uz = z / hd, a = vel.x * ux + vel.z * uz, k = cfg.truePullTurn * smooth((0.75 - a / hs) / 0.75);
    dx -= (vel.x - ux * a) * k; dz -= (vel.z - uz * a) * k;
  }
  if (floor && floor.level > floor.drop * 0.7) {
    // a web on the floor / a roof ahead and below: skim (12:34 crossing the park "boom, down, up, forward"): the up / down part is
    // what flies you just over the spot; slow = down onto it. (A web nearly under you: straight down to it, below.)
    const go = Math.hypot(vel.x + dx, vel.z + dz), t = Math.max(0.35, Math.min(1, floor.level / Math.max(go, 1)));
    const over = hs > cfg.trueSkimSpeed ? cfg.trueSkimOver : cfg.trueLandOver;
    dy = Math.max(-cfg.trueSkimMax, Math.min(cfg.trueSkimMax, (over - floor.drop) / t - cfg.gravity * t / 2 - vel.y));
  } else if (y > 0 && vel.y < 0) dy += Math.min(cfg.truePullCatch, -vel.y) * y;      // it stops your fall first
  dy = Math.min(dy, Math.max(0, cfg.truePullUpMax - vel.y));
  const nx = vel.x + dx, ny = vel.y + dy, nz = vel.z + dz, n = Math.hypot(nx, ny, nz), most = Math.max(sp, cfg.truePullSpeed);
  if (n > most) { const k = most / n; dx = nx * k - vel.x; dy = ny * k - vel.y; dz = nz * k - vel.z; }
  const D = Math.hypot(dx, dy, dz);
  return D < 0.05 ? null : { x: dx / D, y: dy / D, z: dz / D, dv: D };
}

/**
 * v86 groundPull (user: "do webs on the ground … the pull method on the ground, like on the roof"): you stand or slide on a street or a
 * roof, the web sticks to the same floor, you haul: a low, quick glide over the floor to that spot. x, z = the way to the spot (m),
 * arm = your hand's speed (steers), back = how fast you haul. Slides already under way are carried on. Returns { x, y, z, dv } or null.
 */
export function groundPull(cfg, vel, x, z, arm, back, two) {
  const D = Math.hypot(x, z); if (D < 0.8) return null;
  const al = Math.hypot(arm.x, arm.z) || 1; let ux = x / D - arm.x / al * cfg.floorPullArm, uz = z / D - arm.z / al * cfg.floorPullArm;
  const l = Math.hypot(ux, uz) || 1; ux /= l; uz /= l;
  const along = vel.x * ux + vel.z * uz, haul = Math.min(cfg.floorPullMax, cfg.floorPullMin + Math.max(0, back - cfg.truePullYank) * cfg.floorPullPer) * (two ? cfg.floorPullTwo : 1);
  const v = Math.max(along, Math.min(haul + Math.max(0, along) * cfg.floorPullKeep, cfg.floorPullMost, Math.max(4, D / cfg.floorPullShort)));   // near spot = a small one, you do not shoot past it
  const t = Math.max(cfg.floorPullAir[0], Math.min(cfg.floorPullAir[1], D / v)), dx = ux * v - vel.x, dz = uz * v - vel.z, dy = Math.max(0, -cfg.gravity * t / 2 - vel.y), dv = Math.hypot(dx, dy, dz);
  return dv < 0.05 ? null : { x: dx / dv, y: dy / dv, z: dz / dv, dv };
}

/** The middle-of-the-street help: flying along a street close to one side, a gentle push toward the middle (m/s², signed; + = right of travel). */
export function middleAccel(cfg, left, right, vSide) {
  if (left == null || right == null) return 0;
  const off = (right - left) / 2;                     // + = more room on the right
  return Math.max(-cfg.trueCenter, Math.min(cfg.trueCenter, off * cfg.trueCenterGain - vSide * cfg.trueCenterDamp));
}
