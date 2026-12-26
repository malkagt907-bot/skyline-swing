// The sounds of the game up to v82 (feature realSound off, ?mode=v27). Web sounds, all made in code with WebAudio (no sound files to load). v17.
//  shoot  = quick "thwip" (a noise burst swept from high to low)
//  attach = short soft thud where the web sticks
//  release= light airy flick
//  miss   = thinner, shorter thwip
//  rope   = a quiet creaky hum per web that gets louder and higher with rope tension (pulls, catches)
//  wind   = rushing air that grows with speed
// Volumes: CONFIG.audioVolume (master, 0 = silent). The browser only allows sound after a click/press,
// so start() is called on the first press and on entering VR. Everything is created once; per frame
// only a few gain/frequency values move (no garbage).

import { CONFIG } from './config.js';

export function createAudio() {
  let ctx = null, master = null, webOut = null, windOut = null, noise = null, windGain = null, windFilter = null;
  const rope = [], level = { all: 1, web: 1, wind: 1 };
  const volume = () => CONFIG.audioVolume * level.all;

  function noiseBuffer(c) {
    const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }
  function loopNoise() {
    const s = ctx.createBufferSource();
    s.buffer = noise; s.loop = true; s.start();
    return s;
  }

  function start() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AC) return;
    try { ctx = new AC(); } catch { ctx = null; return; }
    master = ctx.createGain(); master.gain.value = volume(); master.connect(ctx.destination);
    webOut = ctx.createGain(); webOut.gain.value = level.web; webOut.connect(master); windOut = ctx.createGain(); windOut.gain.value = level.wind; windOut.connect(master);   // the menu's volume groups
    noise = noiseBuffer(ctx);
    // wind
    windFilter = ctx.createBiquadFilter(); windFilter.type = 'bandpass'; windFilter.Q.value = 0.7; windFilter.frequency.value = 300;
    windGain = ctx.createGain(); windGain.gain.value = 0;
    loopNoise().connect(windFilter); windFilter.connect(windGain); windGain.connect(windOut);
    // rope hum, one per web
    for (let i = 0; i < 2; i++) {
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 9; f.frequency.value = 180;
      const g = ctx.createGain(); g.gain.value = 0;
      loopNoise().connect(f); f.connect(g); g.connect(webOut);
      rope.push({ f, g });
    }
  }

  /** One-shot: band-passed noise swept from f0 to f1 Hz over `dur` s, peak volume `vol`. */
  function sweep(f0, f1, dur, vol, q = 2, out = webOut) {
    if (!ctx || volume() <= 0) return;
    const t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise; f.type = 'bandpass'; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(out);
    s.start(t, Math.random()); s.stop(t + dur + 0.02);
  }
  /** One-shot low tone (thud). */
  function thud(freq, dur, vol, out = webOut) {
    if (!ctx || volume() <= 0) return;
    const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(freq * 0.5, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.02);
  }

  const shoot = () => sweep(4200, 900, 0.16, 0.5, 3);
  const miss = () => sweep(3800, 1400, 0.1, 0.25, 3);
  const attach = () => { thud(140, 0.12, 0.5); sweep(1500, 500, 0.06, 0.2, 1); };
  const release = () => sweep(900, 2600, 0.12, 0.18, 1.5);

  const pull = () => { const q = CONFIG.features?.windCalm ? 0.45 : 1; sweep(260, 1500, 0.45, 0.9 * q, 1); thud(90, 0.18, 0.5 * q); };   // v66: a haul: a rising whoosh you cannot miss

  /**
   * Per frame. speed = your speed (m/s). tensions[i] = how hard web i pulls on you (m/s², 0 = slack or
   * no web).
   */
  function update(speed, tensions) {
    if (!ctx) return;
    master.gain.value = volume();
    const t = ctx.currentTime;
    const w = Math.min(1, Math.max(0, (speed - 3) / 25));
    // v71 windFlow: it starts softly at a jog, rises steadily with your speed and flutters in gusts, faster the faster you are
    const flow = CONFIG.features?.windFlow && !CONFIG.v27Mode, gust = flow ? 1 + 0.22 * Math.sin(t * (3 + 5 * w)) * Math.sin(t * 1.7) + 0.1 * Math.sin(t * 13) * w : 1;
    windGain.gain.setTargetAtTime(flow ? (CONFIG.features.windCalm ? CONFIG.featureValues.windCalm.windLoud : 0.5) * w ** 1.5 * gust : 0.35 * w * w, t, 0.1);
    windFilter.frequency.setTargetAtTime((250 + (flow ? 1900 : 1500) * w) * (flow ? 0.9 + 0.1 * gust : 1), t, 0.1);
    for (let i = 0; i < 2; i++) {
      // just hanging (the rope holding your weight, ~14 m/s² with swing gravity) stays silent; pulls and catches sing
      const k = Math.min(1, Math.max(0, (tensions[i] - 16) / 44));
      rope[i].g.gain.setTargetAtTime(k > 0 ? 0.03 + 0.22 * k : 0, t, 0.05);
      rope[i].f.frequency.setTargetAtTime(160 + 420 * k, t, 0.05);
    }
  }

  /** Volume of a group: 'all', 'web' or 'wind', 0 = silent … 1 = as loud as the game was made. Works on sounds that are already playing. false = no such group. */
  function setVolume(group, v) {
    if (!(group in level) || !Number.isFinite(v)) return false;
    level[group] = Math.min(1, Math.max(0, v));
    if (group === 'all') { if (master) master.gain.value = volume(); return true; }
    const g = group === 'web' ? webOut : windOut; if (g) g.gain.setTargetAtTime(level[group], ctx.currentTime, 0.02);
    return true;
  }
  /** For other sound players (the menu). null before the first press. out = the master. */
  const bus = () => (ctx ? { ctx, out: master, group: (id) => ({ web: webOut, wind: windOut })[id] } : null);

  return { start, setVolume, bus, update, shoot, miss, attach, release, pull };
}
