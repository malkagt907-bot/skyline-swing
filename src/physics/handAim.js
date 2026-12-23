// v65 pullAim360 (user's narrated BattleGlide video 2026-12-23, docs/VIDEO_ANALYSIS_v65.md): the pull goes where your HAND hauls, not where
// the web sits: hand down = up, hand up = down, hand left = right, hand back = forward. The web and your eyes only bend it a little. A slow
// hand does nothing. It TURNS your speed and adds hardly any, and it swells and fades instead of kicking. PURE functions.
const smooth = (t) => { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); };

/** How much this hand motion counts as a haul (m/s). Straight back from the web counts fully, sideways less, toward the web not at all. */
export function haulSpeed(cfg, arm, web) {
  const l = Math.hypot(arm.x, arm.y, arm.z); if (l < 0.2) return 0;
  const c = (arm.x * web.x + arm.y * web.y + arm.z * web.z) / l;                       // 1 = straight at the web (shooting, reaching out)
  return l * (1 - cfg.aimPullSide * (1 + Math.min(c, 0))) * (1 - smooth((c - 0.5) / 0.3));
}

/**
 * The whole change of speed (m/s) one haul asks for. v = your velocity when it began, hand = how far the hand has moved since, peak = its
 * hardest speed (haulSpeed), web / look = unit directions, floor = { drop, level } to a web on a roof or the street, or null. Into out.
 */
export function haulWant(cfg, v, hand, peak, web, look, two, floor, out) {
  const l = Math.hypot(hand.x, hand.y, hand.z) || 1, hx = -hand.x / l, hy = -hand.y / l, hz = -hand.z / l, c = hx * web.x + hy * web.y + hz * web.z;
  const h = 1 - cfg.aimPullWeb - cfg.aimPullLook;
  let x = hx * h + web.x * cfg.aimPullWeb + look.x * cfg.aimPullLook, y = hy * h + web.y * cfg.aimPullWeb + look.y * cfg.aimPullLook, z = hz * h + web.z * cfg.aimPullWeb + look.z * cfg.aimPullLook;
  if (hy > -0.3) y += cfg.aimPullLift * smooth((hy + 0.3) / 0.3);                       // a little up, unless you haul yourself down
  const n = Math.hypot(x, y, z) || 1; x /= n; y /= n; z /= n;
  const dv = Math.min(cfg.aimPullMax, cfg.aimPullMin + Math.max(0, peak - cfg.truePullYank) * cfg.aimPullPerYank) * (two ? cfg.aimPullTwo : 1);
  let dx = x * dv, dy = y * dv, dz = z * dv;
  // hauling well to the side or back: part of the speed that does not go there is taken off (you turn, you do not drift)
  const hs = Math.hypot(v.x, v.z), hd = Math.hypot(x, z);
  if (hs > 3 && hd > 0.2) {
    const ux = x / hd, uz = z / hd, a = v.x * ux + v.z * uz, k = cfg.aimPullTurn * hd * smooth((0.75 - a / hs) / 0.75);
    dx -= (v.x - ux * a) * k; dz -= (v.z - uz * a) * k;
  }
  if (y > 0) dy += (cfg.aimPullCarry + Math.min(cfg.aimPullCatch, Math.max(0, -v.y))) * smooth((hy + 0.1) / 0.5);   // it stops your fall first, and carries your weight while it lasts
  // straight at a web close under you on a roof / the street: you skim just over the spot, or land on it when slow
  if (floor && c > 0.75 && floor.drop > -0.5 && floor.drop < cfg.aimPullSkim && floor.level > floor.drop * 0.7) {
    const go = Math.hypot(v.x + dx, v.z + dz), t = Math.max(0.35, Math.min(1, floor.level / Math.max(go, 1))), over = hs > cfg.trueSkimSpeed ? cfg.trueSkimOver : cfg.trueLandOver;
    dy = Math.max(-cfg.trueSkimMax, Math.min(cfg.trueSkimMax, (over - floor.drop) / t - cfg.gravity * t / 2 - v.y));
  }
  dy = Math.max(Math.min(dy, Math.max(0, cfg.aimPullUp - v.y)), Math.min(0, -cfg.aimPullDown - v.y));
  // hardly any speed for free: it may only bring a slow player up to aimPullSlow (and a fall it stops does not come out as speed forward)
  const h1 = Math.hypot(v.x + dx, v.z + dz), hm = Math.max(hs + cfg.aimPullGain, cfg.aimPullSlow);
  if (h1 > hm) { dx = (v.x + dx) * hm / h1 - v.x; dz = (v.z + dz) * hm / h1 - v.z; }
  const nx = v.x + dx, ny = v.y + dy, nz = v.z + dz, s1 = Math.hypot(nx, ny, nz), most = Math.max(Math.hypot(v.x, v.y, v.z) + cfg.aimPullGain, cfg.aimPullSlow);
  const k = s1 > most ? most / s1 : 1; out.x = nx * k - v.x; out.y = ny * k - v.y; out.z = nz * k - v.z;
  return out;
}

/** One physics step of a haul in progress p = { want, mid, given, t, over }: two soft steps in a row = it swells and fades, never a kick. */
export function haulStep(p, v, cfg, dt) {
  const k = Math.min(1, dt / cfg.aimPullSoft); let left = 0;
  for (const a of ['x', 'y', 'z']) {
    p.mid[a] += (p.want[a] - p.mid[a]) * k; const d = (p.mid[a] - p.given[a]) * k; p.given[a] += d; v[a] += d; left += Math.abs(p.want[a] - p.given[a]);
  }
  p.t += dt; return (p.over && left < 0.15) || p.t > cfg.aimPullTime + 8 * cfg.aimPullSoft;
}
