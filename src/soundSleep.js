// All sound pauses when the game draws no more pictures: headset off, the Quest's own menu, another tab. Before, the wind, the ropes and the city
// went on for ever at their last loudness, because nobody was there to turn them down. The next picture wakes everything.
const MISSED = 3, EVERY = 500, all = new Set();   // looks without a picture before it is a pause; ms between two looks
let pictures = 0, seen = false, missed = 0, timer = null;

/** This sound card sleeps and wakes with the game. */
export function watch(ctx) { all.add({ ctx, asleep: false }); if (!timer && globalThis.setInterval) { timer = setInterval(look, EVERY); timer.unref?.(); } }
/** Every picture (audio.js update). */
export function beat() { pictures++; seen = true; missed = 0; for (const a of all) if (a.asleep) { a.asleep = false; a.ctx.resume?.()?.catch?.(() => {}); } }
/** Twice a second, by itself: has there been a picture? Pages that never say beat() are left alone. */
export function look() {
  if (!seen) return; if (pictures) { pictures = 0; missed = 0; return; } if (++missed < MISSED) return;
  for (const a of all) if (a.ctx.state === 'running') { a.asleep = true; a.ctx.suspend?.()?.catch?.(() => {}); }
}
