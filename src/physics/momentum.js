// v71 earnSpeed (PURE). User: "momentum is something important that you need to build from zero … when you're doing your first web you're
// getting full momentum". A fall from a roof was turned into full speed along the street by the very first web (0 → 16 → 23 m/s).
// Now the web takes part of that fall for itself: along the ground, one web may bring you only `earn` m/s over the speed you have already
// built up. Speed you have is never taken away, a climb or a fall (up / down) is not touched, and a quick tap of a web earns little.
const clamp01 = (t) => (t < 0 ? 0 : t > 1 ? 1 : t);

export const createMomentum = () => ({ built: 0, cap: 0, on: [false, false], since: 9 });

/** One physics step. m = createMomentum(), v = your velocity (changed), webs = [active, active], grounded, pulling = your own arm hauls you now. */
export function momentumStep(m, v, webs, grounded, pulling, cfg, dt) {
  const h = Math.hypot(v.x, v.z); m.since += dt;
  if (grounded) m.built += (h - m.built) * Math.min(1, dt / cfg.earnForget);          // standing: you start from zero again
  else if (h < m.built - cfg.earnSlack) m.built -= (m.built - cfg.earnSlack - h) * Math.min(1, dt / cfg.earnFade);   // you got slow: it fades
  for (let i = 0; i < 2; i++) {
    if (webs[i] && !m.on[i]) {                                                           // a new web
      const from = Math.max(m.built, h, cfg.earnFirst), step = cfg.earnStep + (cfg.earnStepTop - cfg.earnStep) * clamp01((from - cfg.earnFrom) / (cfg.earnTop - cfg.earnFrom));
      m.cap = Math.max(webs[1 - i] && m.on[1 - i] ? m.cap : 0, from + step * clamp01((m.since + cfg.earnTap) / cfg.earnGap)); m.since = 0;
    }
    m.on[i] = !!webs[i];
  }
  if (pulling) { m.built = Math.max(m.built, h); m.cap = Math.max(m.cap, h); }          // your own arm earned it
  else if ((webs[0] || webs[1]) && !grounded) {
    if (h > m.cap) { const k = 1 - (h - m.cap) / h * Math.min(1, dt / cfg.earnSoft); v.x *= k; v.z *= k; }
    m.built = Math.max(m.built, Math.min(h, m.cap));
  } else if (!grounded) m.built = Math.max(m.built, h);
}
