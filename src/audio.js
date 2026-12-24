// Game sounds (WebAudio).
//  shoot  = the user's web-shot recording (sounds/web-shot.mp3); a synth "thwip" if it can't load
//  attach, release, pull, drop (a let-go web), slap / tap (hands), land, jump, respawn = ElevenLabs
//           recordings in sounds/fx/ (a simple synth stands in if a file can't load)
//  city   = calm jungle-city background loop
//  miss   = the web shot, quieter and higher
//  rope   = a creaking rope per web that gets louder and higher with rope tension (pulls, catches)
//  wind   = the user's wind recording (sounds/wind.mp3) made into a steady loop (audioLoop.js);
//           your speed sets how loud and how bright it is
// Tunables: CONFIG.audio. The browser only allows sound after a click/press, so start() is called on
// the first press and on entering VR. Everything is created once; per frame only a few gain/frequency
// values move (no garbage).

import { CONFIG } from './config.js';
import { makeSteadyLoop } from './audioLoop.js';

export function createAudio() {
  let ctx = null, master = null, noise = null, windGain = null, windFilter = null;
  const rope = [];
  let shot = null, windReady = false;
  const A = CONFIG.audio;
  // download the files right away; they can only be decoded once sound is allowed (start)
  const load = (name) => (globalThis.fetch ? fetch(new URL(`../sounds/${name}`, import.meta.url))
    .then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null) : Promise.resolve(null));
  const shotFile = load('web-shot.mp3'), windFile = load('wind.mp3');
  const FX = ['stick', 'release', 'pull', 'drop', 'tap', 'slap', 'land', 'jump', 'respawn'];
  const fxFiles = FX.map((n) => load(`fx/${n}.mp3`)), fx = {};
  const ropeFile = load('fx/rope.ogg'), cityFile = load('fx/city.ogg');
  let on = true, wasGrounded = true, lastVy = 0;
  try { on = globalThis.localStorage?.getItem('skyline.sound') !== 'off'; } catch { /* storage blocked: stay on */ }
  const volume = () => (on ? A.volume : 0);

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
    noise = noiseBuffer(ctx);
    // wind (silent until the recording is ready; if it can't load, filtered noise instead)
    windFilter = ctx.createBiquadFilter(); windFilter.type = 'lowpass'; windFilter.Q.value = 0.5; windFilter.frequency.value = A.windDullHz;
    windGain = ctx.createGain(); windGain.gain.value = 0;
    windFilter.connect(windGain); windGain.connect(master);
    loadSounds();
    // rope hum, one per web
    for (let i = 0; i < 2; i++) {
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 9; f.frequency.value = 180;
      const g = ctx.createGain(); g.gain.value = 0;
      const src = loopNoise(); src.connect(f); f.connect(g); g.connect(master);
      rope.push({ f, g, src, creak: null });
    }
  }

  async function loadSounds() {
    const decode = async (file) => { const data = await file; return data ? ctx.decodeAudioData(data) : null; };
    try { shot = await decode(shotFile); } catch { shot = null; }
    let loop = null;
    try {
      const w = await decode(windFile);
      if (w) {
        const d = makeSteadyLoop(w.getChannelData(0), w.sampleRate, A.windLoop);
        loop = ctx.createBuffer(1, d.length, w.sampleRate); loop.getChannelData(0).set(d);
      }
    } catch { loop = null; }
    const s = ctx.createBufferSource();
    s.buffer = loop || noise; s.loop = true; s.connect(windFilter); s.start();
    windReady = true;
    FX.forEach(async (n, i) => { try { fx[n] = await decode(fxFiles[i]); } catch { /* synth stands in */ } });
    try {
      const b = await decode(cityFile);
      if (b) { const c = ctx.createBufferSource(), g = ctx.createGain(); c.buffer = b; c.loop = true; g.gain.value = A.cityVolume; c.connect(g); g.connect(master); c.start(); }
    } catch { /* no background */ }
    try {
      const b = await decode(ropeFile);
      if (b) rope.forEach((r, i) => {   // the recording replaces the synth hum (the two webs start at different places)
        const c = ctx.createBufferSource(); c.buffer = b; c.loop = true;
        r.src.stop(); c.connect(r.g); c.start(0, (i * b.duration) / 2); r.creak = c;
      });
    } catch { /* synth hum stays */ }
  }

  /** One-shot recording from sounds/fx. false = not loaded (or sound off), so a synth can stand in. */
  function play(name, vol, rate = 1, delay = 0) {
    if (!ctx || volume() <= 0 || !fx[name]) return false;
    const s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = fx[name]; s.playbackRate.value = rate * (0.96 + Math.random() * 0.08);
    g.gain.value = vol; s.connect(g); g.connect(master); s.start(ctx.currentTime + delay);
    return true;
  }

  /** One-shot: the web-shot recording (only the part with sound in it), with a short fade out. */
  function playShot(vol, rate) {
    const t = ctx.currentTime, s = ctx.createBufferSource(), g = ctx.createGain();
    const dur = A.shotLength / rate;
    s.buffer = shot; s.playbackRate.value = rate * (1 + (Math.random() * 2 - 1) * A.shotPitchSpread);
    g.gain.setValueAtTime(vol, t); g.gain.setValueAtTime(vol, t + dur * 0.7);
    g.gain.linearRampToValueAtTime(0, t + dur);
    s.connect(g); g.connect(master);
    s.start(t, A.shotStart); s.stop(t + dur + 0.02);
  }

  /** One-shot: band-passed noise swept from f0 to f1 Hz over `dur` s, peak volume `vol`. */
  function sweep(f0, f1, dur, vol, q = 2) {
    if (!ctx || volume() <= 0) return;
    const t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise; f.type = 'bandpass'; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(master);
    s.start(t, Math.random()); s.stop(t + dur + 0.02);
  }
  /** One-shot low tone (thud). */
  function thud(freq, dur, vol) {
    if (!ctx || volume() <= 0) return;
    const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(freq * 0.5, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
  }

  const shoot = () => { if (!ctx || volume() <= 0) return; if (shot) playShot(A.shotVolume, 1); else sweep(4200, 900, 0.16, 0.5, 3); };
  const miss = () => { if (!ctx || volume() <= 0) return; if (shot) playShot(A.shotVolume * 0.5, 1.15); else sweep(3800, 1400, 0.1, 0.25, 3); };
  const attach = () => { if (!play('stick', A.fx.stick, 1, A.stickDelay)) { thud(140, 0.12, 0.5); sweep(1500, 500, 0.06, 0.2, 1); } };
  const release = () => { if (!play('release', A.fx.release)) sweep(900, 2600, 0.12, 0.18, 1.5); };
  const drop = () => { play('drop', A.fx.drop); };
  /** A hand hits a surface: a light tap when gentle, a full slap when hard. speed = m/s. */
  const slap = (speed) => {
    const k = Math.min(1, speed / A.slapFull);
    if (k < 0.5) play('tap', A.fx.tap * (0.5 + k), 1);
    else play('slap', A.fx.slap * k, 1);
  };
  const jump = () => { play('jump', A.fx.jump); };
  const respawn = () => { wasGrounded = true; lastVy = 0; play('respawn', A.fx.respawn); };
  /** Sound on/off, remembered on this device. */
  function setOn(v) {
    on = !!v;
    try { globalThis.localStorage?.setItem('skyline.sound', on ? 'on' : 'off'); } catch { /* not remembered */ }
    if (master) master.gain.value = volume();
  }

  const pull = () => { if (!play('pull', A.fx.pull)) { sweep(260, 1500, 0.45, 0.9, 1); thud(90, 0.18, 0.5); } };   // v66: a haul: a rising whoosh you cannot miss

  /**
   * Per frame. speed = your speed (m/s). tensions[i] = how hard web i pulls on you (m/s², 0 = slack or
   * no web).
   */
  function update(speed, tensions, grounded = false, vy = 0) {
    // landing: you were falling fast and now stand on something
    if (grounded && !wasGrounded && -lastVy > A.landFrom) play('land', A.fx.land * Math.min(1, -lastVy / A.landFull));
    wasGrounded = grounded; lastVy = vy;
    if (!ctx) return;
    master.gain.value = volume();
    const t = ctx.currentTime;
    const w = Math.min(1, Math.max(0, (speed - A.windFromSpeed) / (A.windFullSpeed - A.windFromSpeed)));
    // v71 windFlow: it flutters in gusts, faster the faster you are
    const flow = CONFIG.features?.windFlow && !CONFIG.v27Mode, gust = flow ? 1 + 0.22 * Math.sin(t * (3 + 5 * w)) * Math.sin(t * 1.7) + 0.1 * Math.sin(t * 13) * w : 1;
    windGain.gain.setTargetAtTime(windReady ? A.windVolume * w * Math.sqrt(w) * gust : 0, t, A.windSmooth);
    windFilter.frequency.setTargetAtTime((A.windDullHz + (A.windBrightHz - A.windDullHz) * w) * (flow ? 0.9 + 0.1 * gust : 1), t, A.windSmooth);
    for (let i = 0; i < 2; i++) {
      // just hanging (the rope holding your weight, ~14 m/s² with swing gravity) stays silent; pulls and catches sing
      const k = Math.min(1, Math.max(0, (tensions[i] - 16) / 44));
      const r = rope[i];
      r.g.gain.setTargetAtTime(k > 0 ? (r.creak ? A.ropeVolume * (0.2 + 0.8 * k) : 0.03 + 0.22 * k) : 0, t, 0.05);
      if (r.creak) r.creak.playbackRate.setTargetAtTime(0.85 + 0.45 * k, t, 0.1);
      else r.f.frequency.setTargetAtTime(160 + 420 * k, t, 0.05);
    }
  }

  return { start, update, shoot, miss, attach, release, pull, drop, slap, jump, respawn, setOn, isOn: () => on };
}
