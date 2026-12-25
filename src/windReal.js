// The wind in your ears from two real recordings (seamless stereo loops, sounds/wind2/):
//   soft = calm low air, what you hear when you glide slowly
//   rush = the full airy rush, takes over as you get fast
// Your speed fades one into the other and opens the sound up (muffled when slow, airy when fast). Only
// turned up or down, never squashed. NOT in the game yet: the user listens first (sounds/wind-test.html).

export const WIND = {
  from: 3, full: 26,        // m/s: silent below the first, fullest from the second
  loud: 0.5,                // loudness at full speed
  curve: 1.5,               // above 1 = stays calm at middle speed
  rushFrom: 0.15, rushFull: 0.8,   // where on the way from slow to fast the rush comes in and has taken over
  open: [500, 5200],        // Hz: how muffled when slow, how airy when fast
  gust: 0.12,               // slow, uneven swells (0 = perfectly steady)
  smooth: 0.15,             // s: how quickly the wind follows your speed
};

/** PURE: speed (m/s) → loudness of the two layers and how open the sound is (Hz). */
export function windMix(speed, W = WIND) {
  const share = (v, a, b) => Math.min(1, Math.max(0, (v - a) / (b - a)));
  const w = share(speed, W.from, W.full), r = share(w, W.rushFrom, W.rushFull), k = r * r * (3 - 2 * r);
  const loud = W.loud * w ** W.curve;
  return { soft: loud * Math.cos(k * Math.PI / 2), rush: loud * Math.sin(k * Math.PI / 2), hz: W.open[0] * (W.open[1] / W.open[0]) ** w };
}

/** Build once. soft, rush = decoded AudioBuffers. Returns update(speed), call it every frame. */
export function createRealWind(ctx, out, soft, rush, W = WIND) {
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 0.3; f.frequency.value = W.open[0]; f.connect(out);
  const layer = (buffer, at) => {
    const s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = buffer; s.loop = true; g.gain.value = 0; s.connect(g); g.connect(f); s.start(0, at);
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
