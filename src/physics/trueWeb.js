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
  web.grabT = 0; web.pullReady = true; web.ahead = false;
  const hv = vel ? Math.hypot(vel.x, vel.z) : 0, ll = look ? Math.hypot(look.x, look.z) : 0;
  let fx = 0, fz = 0;
  if (hv > cfg.trueLineSpeed) { fx = vel.x / hv; fz = vel.z / hv; } else if (ll > 0.1) { fx = look.x / ll; fz = look.z / ll; }
  web.cut = fx || fz ? cutShare(cfg, point, anchor, fx, fz) : 1;
  web.ahead = web.cut < 0.5;                          // shot ahead: once you fly past it, it stretches more (a long, wide swing on)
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

/** One physics step of one web. share = this web's part of the pull (two webs: less each). */
export function applyTrue(web, rig, point, cfg, dt, share = 1) {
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
    web.tension = 2;
    if (d > web.length && h > 0.5) {
      const nx = _d.x / h, nz = _d.z / h, out = -(v.x * nx + v.z * nz), over = Math.min(d - web.length, 0.05);
      rig.position.x += nx * over; rig.position.z += nz * over;
      const cut = Math.min(Math.max(0, out), cfg.truePress * dt); v.x += nx * cut; v.z += nz * cut;
      if (out > cut + 0.01) web.length = d;             // (a hard run-out is braked, never stopped dead)
      web.tension = 12;
    }
    return;
  }
  web.grabT += dt;
  const side0 = v.x * -web.lineZ + v.z * web.lineX;
  const sp = len(v), vIn = dot(v, _n), s = smooth(web.grabT / cfg.trueRamp);
  // how hard it may press you: more only when you would hit the street otherwise
  const room = Math.max(0.5, point.y - web.lowY - cfg.trueLowRoom), stop = v.y < 0 && _n.y > 0.1 ? v.y * v.y / (2 * room) - cfg.gravity : 0;
  const hv = Math.hypot(v.x, v.z), behind = web.ahead && hv > 1 ? smooth(-(v.x * _n.x + v.z * _n.z) / hv / cfg.trueBehind) : 0;
  const press = Math.max(cfg.truePress + (cfg.truePastPress - cfg.truePress) * behind, Math.min(cfg.trueLowPress, stop * (1 - behind)));
  // running / sliding along the street with a high web on: it picks you up into the swing
  if (run && _n.y > 0.1 && web.anchor.y > point.y + 3 && v.y < cfg.trueRunLift) { const a = (cfg.trueRunLift * 4 - cfg.gravity) * s; v.y += a * dt; web.tension += a; }
  // 1. The web contracts: a steady pull toward it while you are closing in or level with it. It bends your way at any speed;
  //    along your flight it adds speed only below trueFull … trueSpeed, so it never pumps you up.
  const near = smooth((d - cfg.trueNear) / cfg.trueNear);
  const T = cfg.truePull * share * s * near * Math.max(0, Math.min(1, vIn));
  if (T > 0) {
    const k = Math.max(0, Math.min(1, (cfg.trueSpeed - sp) / (cfg.trueSpeed - cfg.trueFull))), ax = sp > 0.1 ? T * (vIn / sp) * (k - 1) / sp * dt : 0;
    const up = _n.y > 0 && v.y > 0 ? Math.max(0, Math.min(1, (cfg.trueUpMax - v.y) / 4)) : 1;   // …and never hauls you up faster than trueUpMax
    v.x += _n.x * T * dt; v.y += _n.y * T * up * dt; v.z += _n.z * T * dt; v.x += v.x * ax; v.y += v.y * ax; v.z += v.z * ax;
    const lift = stop > cfg.trueLowFrom && web.anchor.y > point.y + 3 ? Math.max(0, Math.min(cfg.trueLowPress, stop) - T * _n.y) * s : 0;
    v.y += lift * dt; web.tension += T + lift;
    // a long web high ahead carries your weight too (it only slows a fall, it never lifts you by itself)
    if (v.y < 0 && _n.y > 0) {
      const c = Math.max(0, -cfg.gravity * cfg.trueCarry * smooth(_n.y / 0.3) * Math.min(1, -v.y / 3) * s - T * _n.y - lift);
      v.y += c * dt; web.tension += c;
    }
  }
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
  // 3. The rope: it follows you in, and never lets you out — pressing you at most `press`; what needs more stretches it (a wider curve).
  web.length = Math.min(web.length, d);
  const out = -dot(v, _n);
  if (out > 0) {
    const most = Math.max(0, press * s - web.tension) * dt, cut = Math.min(out, most);
    // past a web you shot ahead it turns your speed upward more than it brakes it (22:25 "it pulls me back")
    const br = sp > 1 ? cut * Math.max(0, -(v.x * _n.x + v.y * _n.y + v.z * _n.z) / len(v)) * behind * cfg.trueNoBrake / len(v) : 0;
    addScaled(v, v, _n, cut); v.x += v.x * br; v.y += v.y * br; v.z += v.z * br; web.tension += cut / dt;
    // part of what the catch takes out goes on as swing speed (never more than it took)
    const k = cfg.trueKeep, add2 = out > 0.5 ? k * k * cut * (2 * out - cut) : 0;
    if (add2 > 0) { addScaled(_t, v, _n, -dot(v, _n)); const ts = len(_t); if (ts > 0.3) addScaled(v, v, _t, (Math.sqrt(ts * ts + add2) - ts) / ts); }
    if (out > most + 1e-6) web.length = d;            // stretched
    else if (d > web.length) addScaled(rig.position, rig.position, _n, Math.min(d - web.length, 0.05));
  }
  // 4. A web you shot ahead swings you along your line (up / down, on / back); only a web beside you takes you round to its side.
  if (web.ahead) {
    const more = (v.x * -web.lineZ + v.z * web.lineX - side0) * (1 - web.cut) * cfg.trueMiddle;
    v.x -= -web.lineZ * more; v.z -= web.lineX * more;
  }
}

/**
 * v57: a pull (the web hand hauled back) = a push TOWARD the web spot(s), a little up, steered a little by your arm. The web
 * stays on. Not a rocket (user 6:59, 16:17, 23:07 "going up crazy"): it never takes you up faster than truePullUpMax nor adds
 * speed over truePullSpeed. Returns { x, y, z, dv } or null.
 */
export function truePull(cfg, vel, dirs, arm, back, grounded) {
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
  if (y > 0 && vel.y < 0) dy += Math.min(cfg.truePullCatch, -vel.y) * y;      // it stops your fall first
  dy = Math.min(dy, Math.max(0, cfg.truePullUpMax - vel.y));
  const nx = vel.x + dx, ny = vel.y + dy, nz = vel.z + dz, n = Math.hypot(nx, ny, nz), most = Math.max(sp, cfg.truePullSpeed);
  if (n > most) { const k = most / n; dx = nx * k - vel.x; dy = ny * k - vel.y; dz = nz * k - vel.z; }
  const D = Math.hypot(dx, dy, dz);
  return D < 0.05 ? null : { x: dx / D, y: dy / D, z: dz / D, dv: D };
}

/** The middle-of-the-street help: flying along a street close to one side, a gentle push toward the middle (m/s², signed; + = right of travel). */
export function middleAccel(cfg, left, right, vSide) {
  if (left == null || right == null) return 0;
  const off = (right - left) / 2;                     // + = more room on the right
  return Math.max(-cfg.trueCenter, Math.min(cfg.trueCenter, off * cfg.trueCenterGain - vSide * cfg.trueCenterDamp));
}
