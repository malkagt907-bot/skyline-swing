// When the landing air and the landing tap play. Pure logic (no WebAudio), so Node can test it.
// Falling: a soft rush of air starts just before you touch the ground, so it has slowed down when you
// arrive; the touch itself is a tiny tap. A web that catches you, or a miss of the roof, lets the air fade.

/** Seconds until you reach a floor `height` m below you, falling at `down` m/s with gravity `g` (m/s²). */
export function timeToGround(height, down, g) {
  if (height <= 0) return 0;
  return (Math.sqrt(down * down + 2 * g * height) - down) / g;
}

export const createLanding = () => ({ airborne: false, down: 0, air: false });

/**
 * One frame. height = m to the ground below (Infinity = none), vy = up/down speed, held = a web holds you.
 * Returns what to do now (the same object every call): air / tap = loudness 0..1 of a sound that starts
 * now (0 = none), skip = s into the air sound to start at, stop = let the air fade out.
 */
const _do = { air: 0, skip: 0, tap: 0, stop: false };
export function landingStep(s, grounded, vy, height, held, g, A) {
  _do.air = 0; _do.skip = 0; _do.tap = 0; _do.stop = false;
  if (grounded) {
    if (s.airborne && s.down > A.landFrom) _do.tap = loudness(s.down, A);
    s.airborne = false; s.down = 0; s.air = false;
    return _do;
  }
  s.airborne = true; s.down = -vy;
  const t = s.down > 0 && !held ? timeToGround(height, s.down, g) : Infinity;
  if (s.air) {
    if (t > A.landLead + 0.4) { s.air = false; _do.stop = true; }
  } else if (t <= A.landLead) {
    const hit = Math.sqrt(s.down * s.down + 2 * g * height);   // m/s when you arrive
    if (hit > A.landAirFrom) { s.air = true; _do.air = loudness(hit, A); _do.skip = Math.max(0, A.landLead - t); }
  }
  return _do;
}
const loudness = (speed, A) => Math.min(1, 0.4 + 0.6 * speed / A.landFull);
