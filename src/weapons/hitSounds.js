// Plays the sounds of hitPick.js: bodies and things on the ground, bullets in bodies, blades, grabbing. Used by sounds.js when the switch hitSounds is on.
// The recordings stay as they are: only volume, pitch and (on grass) a muffling filter.
import { HITS, takesOf, createHits } from './hitPick.js';

/** Too many at once: the oldest one fades away. voices = [{ n: source, g: its gain }]. Cut off at once it would click; and it leaves the list now, else the same one is stopped again and again and the others stay. */
export function thin(ctx, voices, most) { while (voices.length > most) { const { n, g } = voices.shift(), t = ctx.currentTime; g.gain.setTargetAtTime(0, t, 0.015); n.stop(t + 0.08); } }
export const gone = (voices, n) => { const i = voices.findIndex((v) => v.n === n); if (i >= 0) voices.splice(i, 1); };

/** out = where the sound goes, far(at) = how much of it is left at that place, 0..1. */
export function createHitSounds(ctx, out, far, C, pulls = false, ear = () => null) {
  const hits = createHits(C, Math.random, pulls), bufs = {}, voices = [];
  for (const id in HITS) for (let i = 1; i <= takesOf(id); i++) {
    fetch(new URL(`../../sounds/hits/${id}_${i}.mp3`, import.meta.url)).then((r) => { if (!r.ok) throw new Error(id); return r.arrayBuffer(); }).then((b) => ctx.decodeAudioData(b)).then((b) => { bufs[`${id}_${i}`] = b; }).catch(() => {});
  }
  const ready = (id) => { for (let i = 1; i <= takesOf(id); i++) if (!bufs[`${id}_${i}`]) return false; return true; };
  function play({ id, k, at, rate = 1, low }) {
    if (!ready(id)) return; const n = ctx.createBufferSource(), g = ctx.createGain(), f = low ? ctx.createBiquadFilter() : null;
    n.buffer = bufs[`${id}_${hits.take(id)}`]; n.playbackRate.value = rate * (1 + (Math.random() * 2 - 1) * C.pitch); g.gain.value = k * far(at);
    if (f) { f.type = 'lowpass'; f.frequency.value = low; n.connect(f); f.connect(g); } else n.connect(g);
    g.connect(out); n.start(); voices.push({ n, g }); n.onended = () => { g.disconnect(); gone(voices, n); }; thin(ctx, voices, C.most);
  }
  return {
    /** true = this moment is ours; false = the older sound may play. */
    on(e) { const l = hits.on(e, ctx.currentTime); if (!l || l.length && !ready(l[0].id)) return false; for (const s of l) play(s); return true; },
    update(npcs) { for (const s of hits.step(ctx.currentTime, npcs, ear())) play(s); },
  };
}
