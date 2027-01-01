// Keeps the big city fluid. PURE (no three.js). When many pictures in a row come too late, first small details are shown from less far away, only then the picture gets a little less sharp,
// and it never gets blurry: 0.84 of the city's picture (framebufferCity 1.2) is still as sharp as the headset's own (v115: the user saw everything blurred while swinging; it went down to 0.7 and it went first).
// Single hiccups and the time while files still arrive do not count. After a good while everything comes back step by step; a step that did not hold is tried again later and later.
export const PACE = { window: 3, late: 1 / 64, share: 0.4, good: 0.1, rest: 4, hiccup: 0.12, up: 12, upMost: 200, begin: 1, least: 0.45,
  levels: [[1, 1], [1, 0.92], [0.82, 0.92], [0.67, 0.92], [0.67, 0.84], [0.55, 0.84], [0.45, 0.84]] };      // [how far details reach, share of the picture's points that are really drawn]
export function makePace(from = 1, P = PACE) {
  let level = P.begin, t = 0, n = 0, bad = 0, rest = P.rest, fine = 0, wait = P.up, raised = false; const pace = { scale: from, sharp: 1, get level() { return level; } }, again = () => { t = n = bad = 0; };
  const show = () => { pace.scale = from * P.levels[level][0]; pace.sharp = P.levels[level][1]; }; show();
  /** Every picture, dt = its true length in seconds; loading = files still arrive. Returns the scale of the distances to use. */
  pace.step = (dt, loading = false) => {
    if (loading) { again(); rest = Math.max(rest, 2); return pace.scale; }
    if (dt > P.hiccup || dt <= 0) return pace.scale; if (rest > 0) { rest -= dt; return pace.scale; }
    t += dt; n++; if (dt > P.late) bad++; if (t < P.window) return pace.scale; const r = bad / n; again();
    if (r > P.share) { if (raised) { wait = Math.min(P.upMost, wait * 2); raised = false; } fine = 0; rest = P.rest; if (level < P.levels.length - 1) level++; }
    else { fine = r < P.good ? fine + P.window : 0; if (fine >= wait && level > 0) { fine = 0; raised = true; rest = 1; level--; } }
    show(); return pace.scale;
  };
  return pace;
}
