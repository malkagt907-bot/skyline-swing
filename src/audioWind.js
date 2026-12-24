// The wind in your ears (used by audio.js). Three layers, so it changes CHARACTER with speed and not only loudness:
//   rumble = low buffeting against your ears (noise), comes in first and thumps unevenly
//   body   = the user's wind recording (a steady loop), played left and right from two different places
//   air    = a thin high rush that only appears when you are really fast
// Gusts are slow random drifts, not a repeating wobble. Tunables: CONFIG.audio.wind.

/** PURE: speed (m/s) → how loud (0–1) and how bright (Hz) each layer is. */
export function windLevels(speed, W) {
  const share = (from, full) => Math.min(1, Math.max(0, (speed - from) / (full - from)));
  const w = share(W.from, W.full), a = share(W.airFrom, W.full);
  return {
    w,
    rumble: W.rumble * w,
    body: W.body * Math.pow(w, W.curve),
    air: W.air * a * a,
    rumbleHz: W.rumbleHz[0] + (W.rumbleHz[1] - W.rumbleHz[0]) * w,
    bodyHz: W.bodyHz[0] * Math.pow(W.bodyHz[1] / W.bodyHz[0], w),   // even steps to the ear
    airHz: W.airHz[0] + (W.airHz[1] - W.airHz[0]) * a,
    rate: W.rate[0] + (W.rate[1] - W.rate[0]) * w,
  };
}

/** Build the layers once. loop = the steady wind loop (AudioBuffer), noise = white noise (AudioBuffer). */
export function createWind(ctx, out, loop, noise, W) {
  const chain = (type, hz, q) => {
    const f = ctx.createBiquadFilter(), g = ctx.createGain();
    f.type = type; f.frequency.value = hz; f.Q.value = q; g.gain.value = 0; f.connect(g);
    return { f, g };
  };
  const source = (buffer, into, offset) => {
    const s = ctx.createBufferSource(); s.buffer = buffer; s.loop = true; s.connect(into); s.start(0, offset % buffer.duration);
    return s;
  };
  const rumble = chain('lowpass', W.rumbleHz[0], 0.7), air = chain('bandpass', W.airHz[0], 0.8);
  rumble.g.connect(out); air.g.connect(out);
  source(noise, rumble.f, 0.3); source(noise, air.f, 1.1);
  const ears = [-1, 1].map((side, i) => {
    const c = chain('lowpass', W.bodyHz[0], 0.5);
    let end = c.g;
    if (ctx.createStereoPanner) { end = ctx.createStereoPanner(); end.pan.value = side * W.spread; c.g.connect(end); }
    end.connect(out);
    return { ...c, src: source(loop, c.f, (i * loop.duration) / 2), side };
  });
  // gusts: each drifts towards a new random value every so often (one per ear, one for the rumble)
  const gusts = [0, 1, 2].map(() => ({ v: 0, to: 0, next: 0 }));
  let last = 0;

  return function update(speed) {
    const t = ctx.currentTime, dt = Math.min(0.1, Math.max(0, t - last)); last = t;
    const L = windLevels(speed, W);
    gusts.forEach((g, i) => {
      if (t >= g.next) { g.to = Math.random() * 2 - 1; g.next = t + (i === 2 ? 0.05 + 0.1 * Math.random() : 0.25 + 0.7 * Math.random()) / (1 + L.w); }
      g.v += (g.to - g.v) * Math.min(1, dt * (i === 2 ? 18 : 5));
    });
    const set = (param, v) => param.setTargetAtTime(v, t, W.smooth);
    ears.forEach((e, i) => {
      const gust = 1 + W.gust * gusts[i].v;
      set(e.g.gain, L.body * gust);
      set(e.f.frequency, L.bodyHz * (1 + 0.5 * W.gust * gusts[i].v));
      set(e.src.playbackRate, L.rate * (1 + 0.01 * e.side));
    });
    set(rumble.g.gain, L.rumble * Math.max(0, 1 + 2 * W.gust * gusts[2].v));
    set(rumble.f.frequency, L.rumbleHz);
    set(air.g.gain, L.air * (1 + W.gust * gusts[0].v));
    set(air.f.frequency, L.airHz);
  };
}
