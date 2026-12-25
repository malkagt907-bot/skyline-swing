// v65 pullAim360 (user's narrated BattleGlide video 2026-12-23, docs/VIDEO_ANALYSIS_v65.md): the pull goes where your HAND hauls, not where
// the web sits: hand down = up, hand up = down, hand left = right, hand back = forward. The web and your eyes only bend it a little. A slow
// hand does nothing. It TURNS your speed and adds hardly any, and it swells and fades instead of kicking. PURE functions.
const smooth = (t) => { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); };

/** How much this hand motion counts as a haul (m/s). Straight back from the web counts fully, sideways less, toward the web not at all. */
export function haulSpeed(cfg, arm, web) {
  const l = Math.hypot(arm.x, arm.y, arm.z); if (l < 0.2) return 0;
  const c = (arm.x * web.x + arm.y * web.y + arm.z * web.z) / l;                       // 1 = straight at the web (shooting, reaching out)
  let out = smooth((c - 0.5) / 0.3);
  // v67: a web far below you: hauling DOWN is a haul too (it was taken for reaching out at the web: no pull at all), unless the hand also goes out to it
  if (cfg.aimPullFree && out > 0) { const wh = Math.hypot(web.x, web.z), to = wh > 0.05 ? (arm.x * web.x + arm.z * web.z) / wh / l : 0; out *= 1 - smooth((-arm.y / l - 0.7) / 0.2) * smooth((0.35 - to) / 0.2); }
  return l * (1 - cfg.aimPullSide * (1 + Math.min(c, 0))) * (1 - out);
}

/**
 * The whole change of speed (m/s) one haul asks for. v = your velocity when it began, hand = how far the hand has moved since, peak = its
 * hardest speed (haulSpeed), web / look = unit directions, floor = { drop, level } to a web on a roof or the street, or null. Into out.
 */
export function haulWant(cfg, v, hand, peak, web, look, two, floor, out, came = null) {   // came = { x, z }: your velocity when the web was shot
  const l = Math.hypot(hand.x, hand.y, hand.z) || 1, hx = -hand.x / l, hz = -hand.z / l, c0y = -hand.y / l;
  // v70 pullSteady: an arm pulling back rises a little by itself. Only a hand hauled clearly UP takes you down (17° up threw you down at 15 m/s: "I pulled and fell to the floor")
  const hy = cfg.aimPullLevel && c0y < 0 ? c0y * smooth((-c0y - cfg.aimPullLevel) / (cfg.aimPullPlunge - cfg.aimPullLevel)) : c0y, c = hx * web.x + hy * web.y + hz * web.z;
  const h = 1 - cfg.aimPullWeb - cfg.aimPullLook;
  // v67 (aimPullFree): a web below you (or eyes looking down) never takes away height when your hand hauls down = up
  const up = cfg.aimPullFree ? smooth(hy / 0.3) : 0, wy = web.y < 0 ? web.y * (1 - up) : web.y, ly = look.y < 0 ? look.y * (1 - up) : look.y;
  let x = hx * h + web.x * cfg.aimPullWeb + look.x * cfg.aimPullLook, y = hy * h + wy * cfg.aimPullWeb + ly * cfg.aimPullLook, z = hz * h + web.z * cfg.aimPullWeb + look.z * cfg.aimPullLook;
  if (hy > -0.3) y += cfg.aimPullLift * smooth((hy + 0.3) / 0.3);                       // a little up, unless you haul yourself down
  const n = Math.hypot(x, y, z) || 1; x /= n; y /= n; z /= n;
  // v75 pullKeen: hauled clearly across your way (left / right) or clearly up / down: a sharper push, and to the side you really turn. Straight back stays gentle.
  const sp0 = Math.hypot(v.x, v.z), kx = sp0 > 3 ? v.x / sp0 : look.x, kz = sp0 > 3 ? v.z / sp0 : look.z, side = cfg.aimPullKeen ? smooth((Math.abs(x * kz - z * kx) - 0.4) / 0.35) : 0, plumb = cfg.aimPullKeen ? smooth((Math.abs(y) - 0.65) / 0.25) : 0;
  out.keen = Math.max(side, plumb);
  const dv = (1 + (cfg.aimPullKeen || 0) * side + (cfg.aimPullKeenDown || 0) * (y < 0 ? plumb : 0)) * Math.min(cfg.aimPullMax, cfg.aimPullMin + Math.max(0, peak - cfg.aimPullYank) * cfg.aimPullPerYank) * (two ? cfg.aimPullTwo : 1);
  let dx = x * dv, dy = y * dv, dz = z * dv;
  // hauling well to the side or back: part of the speed that does not go there is taken off (you turn, you do not drift)
  const hs = Math.hypot(v.x, v.z), hd = Math.hypot(x, z);
  if (hs > 3 && hd > 0.2) {
    const ux = x / hd, uz = z / hd, a = v.x * ux + v.z * uz, k = (cfg.aimPullTurn + ((cfg.aimPullKeenTurn || cfg.aimPullTurn) - cfg.aimPullTurn) * side) * hd * smooth((0.75 + 0.2 * side - a / hs) / (0.75 - 0.25 * side));
    dx -= (v.x - ux * a) * k; dz -= (v.z - uz * a) * k;
    // v67: hauled against the way you fly: that speed is stopped too, so that you really go back (v66 only slowed you down)
    if (a < 0 && cfg.aimPullBrake) { const b = -a * cfg.aimPullBrake * hd; dx += ux * b; dz += uz * b; }
  }
  // v69 turnBack: a web behind you, your eyes on that side too: you want to go BACK. Whichever way the hand hauls, you fly back with
  // about the speed you came with (a haul down only threw you up while you drifted on; one hand barely stopped you).
  out.back = 0; const c0 = came || v, cs = Math.hypot(c0.x, c0.z);   // (the web has slowed you since: what you came with counts)
  if (cfg.aimPullBack && cs > 3) {
    const wh = Math.hypot(web.x, web.z), lh = Math.hypot(look.x, look.z);
    if (wh > 0.1 && lh > 0.1) {
      const ux = web.x / wh, uz = web.z / wh, sw = smooth((-(ux * c0.x + uz * c0.z) / cs - 0.2) / 0.5) * smooth((-(look.x * c0.x + look.z * c0.z) / lh / cs - 0.1) / 0.5) * smooth(wh / 0.4);
      const more = sw * Math.max(0, cs * cfg.aimPullBack - ((v.x + dx) * ux + (v.z + dz) * uz)); dx += ux * more; dz += uz * more; if (more > 1) out.back = sw;
    }
  }
  if (y > 0) dy += (cfg.aimPullCarry + Math.min(cfg.aimPullCatch, Math.max(0, -v.y))) * (cfg.aimPullFree ? smooth((hy + 0.5) / 0.6) : smooth((hy + 0.1) / 0.5));   // it stops your fall first, and carries your weight while it lasts
  // straight at a web close under you on a roof / the street: you skim just over the spot, or land on it when slow
  if (floor && c > 0.75 && floor.drop > -0.5 && floor.drop < cfg.aimPullSkim && floor.level > floor.drop * 0.7) {
    const go = Math.hypot(v.x + dx, v.z + dz), skim = hs > cfg.trueSkimSpeed, t = Math.max(skim && cfg.aimPullSkimFor ? cfg.aimPullSkimFor : 0.35, Math.min(1, floor.level / Math.max(go, 1))), over = skim ? cfg.trueSkimOver : cfg.trueLandOver;   // v70: fast = you stay up for aimPullSkimFor s (it flew you into the street at the spot)
    dy = Math.max(-cfg.trueSkimMax, Math.min(cfg.trueSkimMax, (over - floor.drop) / t - cfg.gravity * t / 2 - v.y));
  }
  dy = Math.max(Math.min(dy, Math.max(0, cfg.aimPullUp - v.y)), Math.min(0, -cfg.aimPullDown - v.y));
  // hardly any speed for free: it may only bring a slow player up to aimPullSlow (and a fall it stops does not come out as speed forward)
  const h1 = Math.hypot(v.x + dx, v.z + dz), hm = Math.max(hs + cfg.aimPullGain, cfg.aimPullBack ? cs * cfg.aimPullBack : 0, cfg.aimPullSlow);
  if (h1 > hm) { dx = (v.x + dx) * hm / h1 - v.x; dz = (v.z + dz) * hm / h1 - v.z; }
  const nx = v.x + dx, ny = v.y + dy, nz = v.z + dz, s1 = Math.hypot(nx, ny, nz), most = Math.max(Math.hypot(v.x, v.y, v.z) + (cfg.aimPullFree && y > 0 ? cfg.aimPullClimb : cfg.aimPullGain), cfg.aimPullSlow);
  // v67: over that, height goes before speed: you give some speed for the climb, and get it back when you fall (as in the video)
  if (cfg.aimPullFree && s1 > most && y > 0) { const h2 = Math.hypot(nx, nz), hk = h2 > 0.1 ? Math.min(1, Math.sqrt(Math.max(0, most * most - ny * ny)) / h2) : 1; out.x = nx * hk - v.x; out.y = dy; out.z = nz * hk - v.z; return out; }
  const k = s1 > most ? most / s1 : 1; out.x = nx * k - v.x; out.y = ny * k - v.y; out.z = nz * k - v.z;
  return out;
}

/** v69 pullFlow: how much of the push the hand has asked for by now, 0…1: it grows with the way the hand has come (aimPullFull m), and a slow hand asks for nothing. */
export function haulShare(cfg, way, peak) {
  // v70 pullSteady: an easy arm must travel further before it counts (every small move was a pull); a quick one counts as soon as before
  const q = cfg.aimPullEasyFrom ? 1 - smooth((peak - cfg.aimPullEasy) / (cfg.aimPullQuick - cfg.aimPullEasy)) : 0, from = cfg.aimPullReach + q * ((cfg.aimPullEasyFrom || 0) - cfg.aimPullReach), full = cfg.aimPullFull + q * ((cfg.aimPullEasyFull || 0) - cfg.aimPullFull);
  return smooth((way - from) / (full - from)) * smooth((peak - cfg.aimPullFrom) / cfg.aimPullFromTo);
}

/** One physics step of a haul in progress p = { want, mid, given, t, over }: two soft steps in a row = it swells and fades, never a kick. */
export function haulStep(p, v, cfg, dt) {
  // v68 pullSharp: the push is there at once (aimPullHit g within aimPullEase s) and over in about 0.1 s, like the video (half of it came after 0.3 s: lazy)
  if (cfg.aimPullHit) {
    const w = p.want, x = (w.x - p.given.x) / cfg.aimPullTail, y = (w.y - p.given.y) / cfg.aimPullTail, z = (w.z - p.given.z) / cfg.aimPullTail, l = Math.hypot(x, y, z), hit = Math.max(cfg.aimPullHit + ((cfg.aimPullBackHit || cfg.aimPullHit) - cfg.aimPullHit) * (w.back || 0), cfg.aimPullKeen ? cfg.aimPullHit + (cfg.aimPullKeenHit - cfg.aimPullHit) * (w.keen || 0) : 0) * (cfg.aimPullBig ? Math.max(1, Math.min(cfg.aimPullBigMost, Math.hypot(w.x, w.y, w.z) / cfg.aimPullBig)) : 1), m = Math.min(1, hit * 9.81 / (l || 1)), e = Math.min(1, dt / cfg.aimPullEase);
    p.mid.x += (x * m - p.mid.x) * e; p.mid.y += (y * m - p.mid.y) * e; p.mid.z += (z * m - p.mid.z) * e;   // here: the acceleration
    for (const a of ['x', 'y', 'z']) { const d = p.mid[a] * dt; p.given[a] += d; v[a] += d; }
    p.t += dt; return (p.over && l * cfg.aimPullTail < 0.15) || p.t > cfg.aimPullTime + 0.6;
  }
  // v67: a big change of speed takes longer instead of pressing harder than aimPullPress (two soft steps peak at 0.37 × change / tau)
  const w = p.want, tau = cfg.aimPullPress ? Math.max(cfg.aimPullSoft, 0.37 * Math.hypot(w.x, w.y, w.z) / (cfg.aimPullPress * 9.81)) : cfg.aimPullSoft;
  p.tau = Math.max(p.tau || 0, tau); const k = Math.min(1, dt / p.tau); let left = 0;
  for (const a of ['x', 'y', 'z']) {
    p.mid[a] += (p.want[a] - p.mid[a]) * k; const d = (p.mid[a] - p.given[a]) * k; p.given[a] += d; v[a] += d; left += Math.abs(p.want[a] - p.given[a]);
  }
  p.t += dt; return (p.over && left < 0.15) || p.t > cfg.aimPullTime + 8 * p.tau;
}
