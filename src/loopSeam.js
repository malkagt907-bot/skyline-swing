// Makes a loop without a seam. PURE except for createBuffer. Our .ogg files start with 5-10 ms of silence and end in the middle of a wave
// (that is how the format is packed), so played with loop = true they had a tiny gap and a click every few seconds (tests/soundBugs.test.js).
// Here the silence is cut off and the last bit of the sound is blended into the first.
const FADE = 0.06, SILENT = 0.004, LONGEST = 0.05, made = new WeakMap();   // s of blending; what counts as silence; s of silence at most to cut

/** buffer = a decoded loop → the same sound without the seam (made once per sound). */
export function seamless(ctx, buffer) {
  if (!buffer || !buffer.getChannelData || made.has(buffer)) return made.get(buffer) || buffer;
  const rate = buffer.sampleRate, n = buffer.length, C = buffer.numberOfChannels || 1, f = Math.round(FADE * rate); if (!(n > f * 6)) return buffer;
  const from = Array.from({ length: C }, (_, c) => buffer.getChannelData(c)), first = (a, i0, step) => { let i = 0; const most = LONGEST * rate; while (i < most && Math.abs(a[i0 + i * step]) < SILENT) i++; return i; };
  const head = Math.min(...from.map((a) => first(a, 0, 1))), tail = Math.min(...from.map((a) => first(a, n - 1, -1))), size = n - head - tail - f; if (head + tail < rate * 0.001) return buffer;   // no silence: made without a seam already (wind, minigun, fuse, rocket)
  const out = ctx.createBuffer(C, size, rate);
  from.forEach((a, c) => {
    const d = out.getChannelData(c); d.set(a.subarray(head, head + size));
    for (let i = 0; i < f; i++) { const k = i / f * Math.PI / 2; d[i] = a[head + i] * Math.sin(k) + a[head + size + i] * Math.cos(k); }   // the piece after the end, fading out under the start
  });
  made.set(buffer, out); return out;
}
