// Keeps the big city fluid. PURE (no three.js). When many pictures in a row come too late, first the picture gets a little less sharp, then small details are shown from less far away.
// Single hiccups and the time while files still arrive do not count. If less sharpness did not help, the graphics chip was not the slow part and the sharpness comes back. After a good while everything
// comes back step by step; a step that did not hold is tried again later and later, so nothing swells and shrinks all the time (v111: it only ever went down, one slow minute at the start left a poor picture for good).
export const PACE = { window: 3, late: 1 / 64, share: 0.4, helped: 0.75, good: 0.1, down: 0.82, least: 0.45, rest: 4, hiccup: 0.12, up: 12, upMost: 200, sharp: [1, 0.9, 0.8, 0.7], begin: 1 };
export function makePace(from = 1, P = PACE) {
  let step = P.begin, t = 0, n = 0, bad = 0, rest = P.rest, fine = 0, wait = P.up, was = 0, tried = null, useless = false, raised = false;
  const pace = { scale: from, sharp: P.sharp[step] }, low = () => pace.scale < from - 1e-6, show = () => { pace.sharp = P.sharp[step]; }, again = () => { t = n = bad = 0; };      // sharp = share of the picture's points that are really drawn
  /** Every picture, dt = its true length in seconds; loading = files still arrive. Returns the scale of the distances to use. */
  pace.step = (dt, loading = false) => {
    if (loading) { again(); rest = Math.max(rest, 2); return pace.scale; }
    if (dt > P.hiccup || dt <= 0) return pace.scale; if (rest > 0) { rest -= dt; return pace.scale; }
    t += dt; n++; if (dt > P.late) bad++; if (t < P.window) return pace.scale; const r = bad / n; again();
    if (r > P.share) {
      if (raised) { wait = Math.min(P.upMost, wait * 2); raised = false; } fine = 0; rest = P.rest;
      if (tried !== null && r > was * P.helped) { step = tried; useless = true; }      // it did not help: back to where the sharpness was
      tried = null;
      if (!useless && step < P.sharp.length - 1) { tried = step; was = r; step++; } else pace.scale = Math.max(P.least, pace.scale * P.down);
      show(); return pace.scale;
    }
    tried = null; fine = r < P.good ? fine + P.window : 0;
    if (fine >= wait && (low() || step > 0)) { fine = 0; raised = true; useless = false; rest = 1; if (low()) pace.scale = Math.min(from, pace.scale / P.down); else step--; show(); }
    return pace.scale;
  };
  return pace;
}
