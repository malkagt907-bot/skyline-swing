// Game sounds (WebAudio).
//  shoot  = the user's web-shot recording (sounds/web-shot.mp3); a synth "thwip" if it can't load
//  attach, release, pull, drop (a let-go web), slap / tap (hands), jump, respawn = ElevenLabs
//           recordings in sounds/fx/ (a simple synth stands in if a file can't load)
//  landing = soft air that slows down just before you touch the ground, then a tiny tap (audioLanding.js)
//  city   = calm jungle-city background loop
//  miss   = the web shot, quieter and higher
//  rope   = a creaking rope per web that gets louder and higher with rope tension (pulls, catches)
//  wind   = soft air when slow, a full rush when fast (windReal.js, sounds/wind2/)
// Volume groups (soundGroups.js): every sound goes through the knob of its group, then the master:
//  web = everything above from shoot to rope, jump, respawn · touch = slap / tap, landing · wind · city = background
// Tunables: CONFIG.audio. The browser only allows sound after a click/press, so start() is called on
// the first press and on entering VR. Everything is created once; per frame only a few gain/frequency
// values move (no garbage).

import { CONFIG } from './config.js';
import { createRealWind } from './windReal.js';
import { SOUND_GROUPS, citySoundGroup } from './soundGroups.js';
import { createLanding, landingStep } from './audioLanding.js';
import { createCitySounds } from './citySounds.js';
import { seamless } from './loopSeam.js';
import { watch, beat } from './soundSleep.js';

export function createAudio() {
  let ctx = null, master = null, noise = null, wind = null;
  const rope = [];
  const level = Object.fromEntries(SOUND_GROUPS.map((g) => [g, 1])), knob = {};   // volume per group, and its gain node
  let shot = null;
  const A = CONFIG.audio;
  // download the files right away; they can only be decoded once sound is allowed (start)
  const load = (name) => (globalThis.fetch ? fetch(new URL(`../sounds/${name}`, import.meta.url))
    .then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null) : Promise.resolve(null));
  const shotFile = load('web-shot.mp3'), softFile = load('wind2/wind-soft.ogg'), rushFile = load('wind2/wind-rush.ogg');
  const FX = ['stick', 'release', 'pull', 'drop', 'tap', 'slap', 'jump', 'respawn', 'land-air1', 'land-air2', 'land-tap1', 'land-tap2'];
  const fxFiles = FX.map((n) => load(`fx/${n}.mp3`)), fx = {};
  const ropeFile = load('fx/rope.ogg'), cityFile = load('fx/city.ogg');
  let on = true, air = null, hand = null, wantHands = false;   // hand = the touch sounds of the big city (one per material)
  const landing = createLanding();
  const volume = () => (on ? A.volume * level.all : 0);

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
    watch(ctx);
    master = ctx.createGain(); master.gain.value = volume(); master.connect(ctx.destination);
    for (const id of SOUND_GROUPS) if (id !== 'all') { knob[id] = ctx.createGain(); knob[id].gain.value = level[id]; knob[id].connect(master); }
    noise = noiseBuffer(ctx);
    loadSounds(); if (wantHands) touch().ready();
    // rope hum, one per web
    for (let i = 0; i < 2; i++) {
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 9; f.frequency.value = 180;
      const g = ctx.createGain(); g.gain.value = 0;
      const src = loopNoise(); src.connect(f); f.connect(g); g.connect(knob.web);
      rope.push({ f, g, src, creak: null });
    }
  }

  async function loadSounds() {
    const decode = async (file) => { const data = await file; return data ? ctx.decodeAudioData(data) : null; };
    try { shot = await decode(shotFile); } catch { shot = null; }
    try {
      const soft = await decode(softFile), rush = await decode(rushFile);
      if (soft && rush) wind = createRealWind(ctx, knob.wind, soft, rush, A.wind);   // silent until you move
    } catch { /* no wind */ }
    FX.forEach(async (n, i) => { try { fx[n] = await decode(fxFiles[i]); } catch { /* synth stands in */ } });
    try {
      const b = await decode(cityFile);
      if (b) { const c = ctx.createBufferSource(), g = ctx.createGain(); c.buffer = seamless(ctx, b); c.loop = true; g.gain.value = A.cityVolume; c.connect(g); g.connect(knob.city); c.start(); }
    } catch { /* no background */ }
    try {
      const file = await decode(ropeFile), b = file && seamless(ctx, file);
      if (b) rope.forEach((r, i) => {   // the recording replaces the synth hum (the two webs start at different places)
        const c = ctx.createBufferSource(); c.buffer = b; c.loop = true;
        r.src.stop(); c.connect(r.g); c.start(0, (i * b.duration) / 2); r.creak = c;
      });
    } catch { /* synth hum stays */ }
  }

  /** One-shot recording from sounds/fx. false = not loaded (or sound off), so a synth can stand in. */
  function play(name, vol, rate = 1, delay = 0, group = 'web') {
    if (!ctx || volume() <= 0 || !fx[name]) return false;
    const s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = fx[name]; s.playbackRate.value = rate * (0.96 + Math.random() * 0.08);
    g.gain.value = vol; s.connect(g); g.connect(knob[group]); s.start(ctx.currentTime + delay);
    return true;
  }

  /** The air of a landing: starts `skip` s into the recording; stopAir lets it fade (a web caught you). */
  function playAir(vol, skip) {
    const b = fx[Math.random() < 0.5 ? 'land-air1' : 'land-air2'];
    if (!ctx || volume() <= 0 || !b) return;
    const s = ctx.createBufferSource(), g = ctx.createGain(), t = ctx.currentTime;
    s.buffer = b; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.06);
    s.connect(g); g.connect(knob.touch); s.start(t, skip); air = g;
  }
  function stopAir() {
    if (!air) return;
    air.gain.cancelScheduledValues(ctx.currentTime); air.gain.setTargetAtTime(0, ctx.currentTime, 0.08); air = null;
  }

  /** One-shot: the web-shot recording (only the part with sound in it), with a short fade out. */
  function playShot(vol, rate) {
    const t = ctx.currentTime, s = ctx.createBufferSource(), g = ctx.createGain();
    const dur = A.shotLength / rate;
    s.buffer = shot; s.playbackRate.value = rate * (1 + (Math.random() * 2 - 1) * A.shotPitchSpread);
    g.gain.setValueAtTime(vol, t); g.gain.setValueAtTime(vol, t + dur * 0.7);
    g.gain.linearRampToValueAtTime(0, t + dur);
    s.connect(g); g.connect(knob.web);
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
    s.connect(f); f.connect(g); g.connect(knob.web);
    s.start(t, Math.random()); s.stop(t + dur + 0.02);
  }
  /** One-shot low tone (thud). */
  function thud(freq, dur, vol) {
    if (!ctx || volume() <= 0) return;
    const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(freq * 0.5, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(knob.web); o.start(t); o.stop(t + dur + 0.02);
  }

  const shoot = () => { if (!ctx || volume() <= 0) return; if (shot) playShot(A.shotVolume, 1); else sweep(4200, 900, 0.16, 0.5, 3); };
  const miss = () => { if (!ctx || volume() <= 0) return; if (shot) playShot(A.shotVolume * 0.5, 1.15); else sweep(3800, 1400, 0.1, 0.25, 3); };
  const attach = () => { if (!play('stick', A.fx.stick, 1, A.stickDelay)) { thud(140, 0.12, 0.5); sweep(1500, 500, 0.06, 0.2, 1); } };
  const release = () => { if (!play('release', A.fx.release)) sweep(900, 2600, 0.12, 0.18, 1.5); };
  const drop = () => { play('drop', A.fx.drop); };
  /** A hand hits a surface: a light tap when gentle, a full slap when hard. speed = m/s. material = what it is made of (city/materials.js), then it sounds like that. */
  const slap = (speed, material = null) => {
    if (material) { if (ctx && volume() > 0) touch().hit(material, speed); return; }
    const k = Math.min(1, speed / A.slapFull);
    if (k < 0.5) play('tap', A.fx.tap * (0.5 + k), 1, 0, 'touch');
    else play('slap', A.fx.slap * k, 1, 0, 'touch');
  };
  const touch = () => (hand ||= createCitySounds(ctx, (name) => knob[citySoundGroup(name)]));
  /** Once, before start(): the game will say what your hands touch (slap(speed, material)), so those sounds are loaded from the beginning. */
  const materials = () => { wantHands = true; if (ctx) touch().ready(); };
  const jump = () => { play('jump', A.fx.jump); };
  const respawn = (quiet = false) => { landing.airborne = landing.air = false; landing.down = 0; stopAir(); if (!quiet) play('respawn', A.fx.respawn); };   // quiet = through a portal: that has its own sound
  /** Sound on/off for a listening page. The game uses the sliders of the menu. */
  function setOn(v) {
    on = !!v; slide();
  }

  /** The master goes to its volume in a very short slide, so that dragging the slider does not crackle. */
  function slide() { if (!master) return; const g = master.gain, t = ctx.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(volume(), t + 0.03); }

  /**
   * Volume of one group (soundGroups.js), 0 = silent .. 1 = as loud as the game was made. Also changes sounds
   * that already play, and may be called before the first press. false = no such group. Nothing is saved here.
   */
  function setVolume(group, v) {
    if (!SOUND_GROUPS.includes(group) || !Number.isFinite(v)) return false;
    level[group] = Math.min(1, Math.max(0, v));
    if (group === 'all') { slide(); return true; }
    if (knob[group]) {   // a very short slide, so dragging a slider does not crackle; it ends at exactly this volume
      const g = knob[group].gain, t = ctx.currentTime;
      g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(level[group], t + 0.03);
    }
    return true;
  }
  const getVolume = (group) => level[group];

  const pull = () => { if (!play('pull', A.fx.pull)) { sweep(260, 1500, 0.45, 0.9, 1); thud(90, 0.18, 0.5); } };   // v66: a haul: a rising whoosh you cannot miss

  /**
   * Per frame. speed = your speed (m/s). tensions[i] = how hard web i pulls on you (m/s², 0 = slack or
   * no web). height = m from your feet down to the ground.
   */
  let aimed = -1;
  function update(speed, tensions, grounded = false, vy = 0, height = Infinity) {
    const l = landingStep(landing, grounded, vy, height, tensions[0] > 0 || tensions[1] > 0, A.landGravity, A);
    if (l.stop) stopAir();
    if (l.air) playAir(A.fx.landAir * l.air, l.skip);
    if (l.tap) play(Math.random() < 0.5 ? 'land-tap1' : 'land-tap2', A.fx.landTap * l.tap, 1, 0, 'touch');
    if (!ctx) return;
    beat();
    const t = ctx.currentTime;
    if (t < aimed + 0.04 && t >= aimed) return; aimed = t;      // 25 times a second is enough for sounds that swell softly; telling the sound card in every picture took a tenth of the headset's time (v111)
    if (wind) wind(speed);
    for (let i = 0; i < 2; i++) {
      // just hanging (the rope holding your weight, ~14 m/s² with swing gravity) stays silent; pulls and catches sing
      const k = Math.min(1, Math.max(0, (tensions[i] - 16) / 44));
      const r = rope[i];
      r.g.gain.setTargetAtTime(k > 0 ? (r.creak ? A.ropeVolume * (0.2 + 0.8 * k) : 0.03 + 0.22 * k) : 0, t, 0.05);
      if (r.creak) r.creak.playbackRate.setTargetAtTime(0.85 + 0.45 * k, t, 0.1);
      else r.f.frequency.setTargetAtTime(160 + 420 * k, t, 0.05);
    }
  }

  /**
   * For other sound players. null before the first press. Connect to group('weapons'), or to city(fileName) for
   * a file in sounds/city/ (picks its group), so the volume sliders work. out = the master, no group.
   */
  const bus = () => (ctx ? { ctx, out: master, group: (id) => knob[id], city: (name) => knob[citySoundGroup(name)] } : null);

  return { start, update, shoot, miss, attach, release, pull, drop, slap, materials, jump, respawn, setOn, isOn: () => on, setVolume, getVolume, bus };
}
