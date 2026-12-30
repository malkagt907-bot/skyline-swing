// Keeps the big city fluid. PURE (no three.js). When many pictures in a row come too late, small details are shown from less far away: 1 = as built, down to `least`.
// Single hiccups (something loads) do not count, and it never goes back up by itself: a city that swells and shrinks would be seen.
export const PACE = { window: 3, late: 1 / 64, share: 0.4, down: 0.82, least: 0.45, rest: 4, hiccup: 0.12, sharp: [1, 0.9, 0.8] };
export function makePace(from = 1, P = PACE) {
  let step = 0, t = 0, n = 0, bad = 0, rest = P.rest; const pace = { scale: from, sharp: P.sharp[0] };      // sharp = share of the picture's points that are really drawn: that goes first, it is seen least
  /** Every picture, dt = its true length in seconds. Returns the scale to use. */
  pace.step = (dt) => {
    if (dt > P.hiccup || dt <= 0) return pace.scale; if (rest > 0) { rest -= dt; return pace.scale; }
    t += dt; n++; if (dt > P.late) bad++; if (t < P.window) return pace.scale;
    if (bad / n > P.share && step < P.sharp.length - 1) { pace.sharp = P.sharp[++step]; rest = P.rest; } else if (bad / n > P.share && pace.scale > P.least) { pace.scale = Math.max(P.least, pace.scale * P.down); rest = P.rest; } t = n = bad = 0; return pace.scale;
  };
  return pace;
}
