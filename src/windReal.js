// The wind in your ears (used by audio.js) from two ElevenLabs sounds (seamless stereo loops, sounds/wind2/):
//   soft = calm low air, what you hear when you glide slowly
//   rush = the full airy rush, takes over as you get fast
// Your speed fades one into the other and opens the sound up (muffled when slow, airy when fast). Only
// turned up or down, never squashed. Tunables: CONFIG.audio.wind.

import { seamless } from './loopSeam.js';

/** PURE: speed (m/s) → loudness of the two layers and how open the sound is (Hz). */
export function windMix(speed, W) {
  const share = (v, a, b) => Math.min(1, Math.max(0, (v - a) / (b - a)));
  const w = share(speed, W.from, W.full), r = share(w, W.rushFrom, W.rushFull), k = r * r * (3 - 2 * r);
  const loud = W.loud * w ** W.curve;
  return { soft: loud * Math.cos(k * Math.PI / 2), rush: loud * Math.sin(k * Math.PI / 2), hz: W.open[0] * (W.open[1] / W.open[0]) ** w };
}

/** Build once. soft, rush = decoded AudioBuffers. Returns update(speed), call it every frame. */
export function createRealWind(ctx, out, soft, rush, W) {
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 0.3; f.frequency.value = W.open[0]; f.connect(out);
  const layer = (buffer, at) => {
    const s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = seamless(ctx, buffer); s.loop = true; g.gain.value = 0; s.connect(g); g.connect(f); s.start(0, at);
    return g.gain;
  };
  const a = layer(soft, 0), b = layer(rush, 0);
  let v = 0, to = 0, next = 0, last = ctx.currentTime;
  return function update(speed) {
    const t = ctx.currentTime, dt = Math.min(0.1, Math.max(0, t - last)), m = windMix(speed, W); last = t;
    if (t >= next) { to = Math.random() * 2 - 1; next = t + 0.6 + 1.2 * Math.random(); }
    v += (to - v) * Math.min(1, dt * 2.5);
    const gust = 1 + W.gust * v;
    a.setTargetAtTime(m.soft * gust, t, W.smooth); b.setTargetAtTime(m.rush * gust, t, W.smooth);
    f.frequency.setTargetAtTime(m.hz * gust, t, W.smooth);
  };
}
