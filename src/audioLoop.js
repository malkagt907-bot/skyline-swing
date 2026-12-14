// PURE (no WebAudio/DOM, unit-tested): turns a gusty wind recording into a steady, seamless loop, so
// only your speed decides how loud the wind is (the recording's own whooshes don't come and go).
// Short overlapping pieces are taken from the windy parts of the recording, each set to the same
// loudness, and cross-faded round in a circle (the end flows into the start).

function rms(d, from, n) {
  let s = 0;
  for (let i = from; i < from + n; i++) s += d[i] * d[i];
  return Math.sqrt(s / n);
}

/** src = one channel of samples. o = { seconds, grain (s), level (target RMS), minShare }. */
export function makeSteadyLoop(src, rate, o) {
  const grain = Math.min(src.length, Math.round(o.grain * rate)), hop = grain >> 1;
  const count = Math.max(2, Math.round((o.seconds * rate) / hop)), out = new Float32Array(count * hop);
  const starts = [], levels = [];
  let loudest = 0;
  for (let at = 0; at + grain <= src.length; at += hop >> 1 || 1) {
    const l = rms(src, at, grain);
    starts.push(at); levels.push(l);
    loudest = Math.max(loudest, l);
  }
  const good = starts.map((_, i) => i).filter((i) => levels[i] > loudest * o.minShare);
  if (!good.length) return out;                       // silent recording
  let seed = 1;
  for (let k = 0; k < count; k++) {
    seed = (seed * 16807) % 2147483647;               // same loop every time
    const i = good[seed % good.length], gain = o.level / levels[i];
    for (let j = 0; j < grain; j++) {
      // sine window: two overlapping (unrelated) pieces add up to the same loudness everywhere
      out[(k * hop + j) % out.length] += src[starts[i] + j] * gain * Math.sin(Math.PI * (j + 0.5) / grain);
    }
  }
  for (let i = 0; i < out.length; i++) out[i] = Math.max(-1, Math.min(1, out[i]));
  return out;
}
