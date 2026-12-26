// The menu's own three small sounds: a soft wooden tap, the board opening, the board on the ground. Made in code, only follow 'Everything'.
// They play into audio.bus() and nothing else of audio.js, so that file can be exchanged without losing them.
export function createMenuSounds(audio) {
  let noise = null, of = null;
  const bus = () => { const b = audio.bus?.(); if (b && of !== b.ctx) { of = b.ctx; noise = of.createBuffer(1, Math.ceil(of.sampleRate / 2), of.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } return b; };
  function thud(freq, dur, vol) {
    const b = bus(); if (!b) return; const t = b.ctx.currentTime, o = b.ctx.createOscillator(), g = b.ctx.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(freq * 0.5, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(b.out); o.start(t); o.stop(t + dur + 0.02);
  }
  function sweep(f0, f1, dur, vol, q) {
    const b = bus(); if (!b) return; const t = b.ctx.currentTime, s = b.ctx.createBufferSource(), f = b.ctx.createBiquadFilter(), g = b.ctx.createGain();
    s.buffer = noise; f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(b.out); s.start(t); s.stop(t + dur + 0.02);
  }
  return { click: () => thud(420, 0.05, 0.25), open: () => sweep(500, 1400, 0.12, 0.12, 1.5), land: () => { thud(150, 0.14, 0.5); sweep(900, 300, 0.07, 0.25, 1); } };
}
