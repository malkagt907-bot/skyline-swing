// Understands your voice (PURE, no browser): from how loud the microphone is right now → are you talking,
// how open is the mouth, how loud are you FOR YOU (whisper … shout), and which sound shape ("ee" wide, "oo" round).
// It learns the noise of the room and your own normal talking volume, so it works with quiet and loud microphones.

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };

export function createVoice() {
  return { talking: false, level: 0, loud: 0, wide: 0.5, db: -90, floor: -60, normal: -30, env: -90, above: 0, quiet: 9, heard: 0, min0: 0, min1: 0, minT: 0 };
}

/** rms = microphone volume (0..1), low / high = sound power 250–1000 Hz / 1600–4000 Hz.
 *  Writes v.talking, v.level (0..1 mouth), v.loud (0 whisper, ~0.4 normal, 1 shout), v.wide (0 "oo" … 1 "ee"). */
export function stepVoice(v, rms, low, high, cfg, dt) {
  const db = rms > 1e-5 ? Math.max(-90, 20 * Math.log10(rms)) : -90;
  v.db = db;
  // room noise = the quietest moment of the last 1.2–2.4 s: talking has little gaps, a fan or wind has none
  v.minT += dt; v.min0 = Math.min(v.min0, db);
  if (v.minT > 1.2) { v.min1 = v.min0; v.min0 = db; v.minT = 0; }
  const room = Math.min(v.min0, v.min1);
  if (room < v.floor) v.floor += (room - v.floor) * (1 - Math.exp(-dt / 0.3));
  else if (v.min1 < 0) v.floor += Math.min(room - v.floor, 12 * dt);
  v.floor = Math.min(cfg.maxNoise, Math.max(-80, v.floor));
  const gate = Math.max(cfg.minDb, v.floor + cfg.overNoise);

  if (db > gate) { v.above += dt; v.quiet = 0; } else { v.quiet += dt; if (v.quiet > 0.04) v.above = 0; }
  if (v.above >= cfg.startTime) v.talking = true;           // a short knock (hand on a wall) is not talking
  if (v.quiet > cfg.holdTime) v.talking = false;

  v.env += (db - v.env) * (1 - Math.exp(-dt / (db > v.env ? 0.05 : 0.3)));
  if (v.talking && db > gate) {
    v.heard += dt;
    const tau = v.heard < 2 ? 0.8 : v.env > v.normal ? 25 : 8;   // learns your normal volume fast at first, then slowly
    v.normal += (v.env - v.normal) * (1 - Math.exp(-dt / tau));
    v.normal = Math.min(-14, Math.max(cfg.minDb + 6, v.normal));
  }
  const t = v.talking ? 1 : 0;
  const level = t * clamp01((db - gate) / Math.max(10, v.normal + 5 - gate));
  v.level += (level - v.level) * (1 - Math.exp(-dt / (level > v.level ? cfg.openTime : cfg.closeTime)));
  if (!t && v.level < 0.004) v.level = 0;
  const loud = t * smooth(v.normal - cfg.whisper, v.normal + cfg.shout, v.env);
  v.loud += (loud - v.loud) * (1 - Math.exp(-dt / (loud > v.loud ? 0.07 : 0.35)));
  if (t && low + high > 0) {
    const w = smooth(-22, -4, 10 * Math.log10((high + 1e-12) / (low + 1e-12)));
    v.wide += (w - v.wide) * (1 - Math.exp(-dt / 0.05));
  } else v.wide += (0.5 - v.wide) * (1 - Math.exp(-dt / 0.2));
  return v;
}
