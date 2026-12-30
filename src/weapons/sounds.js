// All weapon sounds. Feed it the events of combat.js: snd.on(event), and snd.update(hands, combat) every frame. start() on the first press.
// Real files (soundList.js) are used as soon as they are there: files = { 'ak47_shot_1.mp3': ArrayBuffer or () => Promise<ArrayBuffer>, ... }. What is missing is made in code (S below).
import { WEAPONS } from './specs.js';
import { SOUNDS } from './soundList.js';
import { CONFIG } from '../config.js';
import { featureOn } from '../physics/features.js';
import { createHitSounds, thin, gone } from './hitSounds.js';
import { seamless } from '../loopSeam.js';
import { watch } from '../soundSleep.js';
import { pick, pickTake, loops, ticking, tickGap, BORROWED } from './soundPick.js';

/** Plays the real files. on(event) says whether it had the file for the main sound of that moment. */
function createFiles(ctx, out, files, ear) {
  const byId = Object.fromEntries(SOUNDS.map((s) => [s.id, s])), bufs = {}, asked = new Set(), last = {}, lastTake = {}, run = {}, mutes = {}, voices = [], held = [], known = new Set(); let fireT = -9, tickT = 0, taking = [];
  const load = (weapon) => { if (known.has(weapon)) return; known.add(weapon); for (const s of SOUNDS) if ((s.weapon === weapon || !weapon && BORROWED.has(s.id)) && !asked.has(s.id)) { asked.add(s.id); for (const f of s.files) if (files[f]) Promise.resolve(typeof files[f] === 'function' ? files[f]() : files[f].slice(0)).then((b) => ctx.decodeAudioData(b)).then((b) => (bufs[s.id] ??= []).push(b)).catch(() => {}); } };
  const far = (at) => { const e = ear(); return e && at ? 1 / (1 + Math.hypot(at.x - e.x, at.y - e.y, at.z - e.z) * 0.09) : 1; };
  load(null);
  function play(s) {
    const list = bufs[s.id], t = ctx.currentTime; if (!list) return false; if (s.k <= 0 || t < (mutes[s.id] ?? 0) || t - (last[s.id] ?? -9) < 0.03) return true; last[s.id] = t;
    let i = Math.floor(Math.random() * list.length); if (list.length > 1 && i === lastTake[s.id]) i = (i + 1) % list.length; lastTake[s.id] = i;      // never the same take twice in a row
    const n = ctx.createBufferSource(), g = ctx.createGain(); n.buffer = list[i]; n.playbackRate.value = (s.rate || 1) * (0.98 + Math.random() * 0.04); g.gain.value = s.k * far(s.at); n.connect(g); g.connect(out); n.start(t + (s.wait || 0));
    voices.push({ n, g }); n.onended = () => { g.disconnect(); gone(voices, n); }; thin(ctx, voices, 28); return true;
  }
  return {
    far, has: (id) => !!bufs[id],
    on(e) {
      if (e.weapon) load(e.weapon); const l = pick(e); if (!l.length) return false; if (l[0].loop) { if (!bufs[l[0].id]) return false; fireT = ctx.currentTime; return true; }
      const main = l[0].k <= 0 || !!bufs[l[0].id]; if (main && l[0].instead) mutes[l[0].instead] = ctx.currentTime + 0.1; for (const s of l) play(s); return main;
    },
    update(hands, combat) {
      const t = ctx.currentTime; hands.forEach((H, i) => { if (H.name === held[i]) return; held[i] = H.name; if (H.name) { load(H.name); for (const s of pickTake(H.name)) if (!play(s)) taking.push({ s, H, name: H.name, until: t + 0.5 }); } });
      for (const i of combat?.items || []) if (i.name) load(i.name);      // it lies there: ready before you take it
      if (taking.length) taking = taking.filter((k) => k.H.name === k.name && t < k.until && !play(k.s));      // still loading: heard a moment later
      const firing = t - fireT < 0.09, now = loops(hands, combat, firing);
      if (!firing && fireT > 0) { fireT = -9; play({ id: 'minigun_tail', k: 0.5 }); }
      for (const id in now) { if (!bufs[id]) continue; const w = now[id]; let r = run[id]; if (!r) { const n = ctx.createBufferSource(), g = ctx.createGain(); n.buffer = seamless(ctx, bufs[id][0]); n.loop = true; g.gain.value = 0; n.connect(g); g.connect(out); n.start(); r = run[id] = { n, g }; } r.g.gain.setTargetAtTime(w.k * far(w.at), t, 0.015); r.n.playbackRate.setTargetAtTime(w.rate, t, 0.04); }
      for (const id in run) if (!now[id]) { run[id].g.gain.setTargetAtTime(0, t, 0.03); run[id].n.stop(t + 0.2); delete run[id]; }
      const g = ticking(hands, combat); if (!g) tickT = 0; else if (t > tickT) { tickT = t + tickGap(g.left); play({ id: 'grenade_tick', k: 0.35, at: g.at }); }
    },
  };
}

export function createWeaponSounds({ volume = 0.5, ear = () => null, files = null, ground = null } = {}) {   // ground(at) = what the floor there is made of (city/materials.js), null = stone
  let real = null, hits = null, realOut = null, ctx = null, out = null, noise = null, spin = null, vol = 1; const last = {};
  function start() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; } const A = globalThis.AudioContext || globalThis.webkitAudioContext; if (!A) return; try { ctx = new A(); } catch { return; }
    watch(ctx); const c = ctx.createDynamicsCompressor(); c.threshold.value = -16; c.ratio.value = 7; c.attack.value = 0.002; c.release.value = 0.12; out = ctx.createGain(); out.gain.value = volume; out.connect(c); c.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = 40; f.type = 'bandpass'; f.frequency.value = 500; f.Q.value = 1.4; g.gain.value = 0; o.connect(f); f.connect(g); g.connect(out); o.start(); spin = { o, f, g }; if (files) { const l = ctx.createDynamicsCompressor(); l.threshold.value = -3; l.knee.value = 0; l.ratio.value = 20; l.attack.value = 0.001; l.release.value = 0.08; realOut = ctx.createGain(); realOut.gain.value = volume * 1.3; realOut.connect(l); l.connect(ctx.destination); real = createFiles(ctx, realOut, files, ear); if (featureOn(CONFIG, 'hitSounds')) hits = createHitSounds(ctx, realOut, real.far, CONFIG.audio.hits, featureOn(CONFIG, 'pullSounds'), ear); }      // real files are not squashed, only caught when too many come at once
  }
  const env = (g, t, v, d, a = 0.002) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v * vol), t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
  function hiss(f0, f1, d, v, type = 'lowpass', q = 0.8, wait = 0, a) { const t = ctx.currentTime + wait, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); env(g, t, v, d, a); s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + d + 0.1); }
  function tone(f0, f1, d, v, type = 'sine', wait = 0, a) { const t = ctx.currentTime + wait, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d); env(g, t, v, d, a); o.connect(g); g.connect(out); o.start(t); o.stop(t + d + 0.1); }
  const S = {
    shot: (p) => { hiss(5200 * p, 420, 0.13, 0.75); tone(190 * p, 52, 0.11, 0.8, 'triangle'); hiss(1500, 300, 0.32, 0.12); },
    shotgun: (p) => { hiss(3800 * p, 180, 0.34, 1); tone(130 * p, 36, 0.26, 1, 'triangle'); if (p >= 1) { hiss(2200, 1300, 0.06, 0.3, 'bandpass', 4, 0.36); hiss(1500, 2600, 0.06, 0.34, 'bandpass', 4, 0.52); } },
    sniper: () => { hiss(7500, 260, 0.5, 1); tone(230, 34, 0.3, 1, 'triangle'); hiss(1300, 180, 1.1, 0.22, 'lowpass', 1, 0.05); }, rocket: () => { hiss(500, 2600, 0.5, 0.8, 'bandpass', 0.8); hiss(1800, 250, 0.9, 0.45, 'lowpass', 1, 0.15); tone(110, 40, 0.25, 0.8); },
    thunk: () => { tone(300, 85, 0.13, 0.9); hiss(900, 260, 0.1, 0.4); }, pop: (p) => { tone(240 * p, 760 * p, 0.075, 0.65, 'sine'); hiss(1400, 500, 0.07, 0.25, 'bandpass', 2); }, twang: (p) => { tone(210 * p, 135 * p, 0.28, 0.45, 'triangle'); hiss(2600, 900, 0.09, 0.4, 'bandpass', 2); },
    slice: (p) => { hiss(6800 * p, 2300, 0.13, 0.5, 'bandpass', 1.6); hiss(700, 240, 0.12, 0.4); }, chop: (p) => { hiss(2400, 260, 0.14, 0.7); tone(170 * p, 60, 0.13, 0.7, 'triangle'); }, snip: () => { for (const w of [0, 0.07]) hiss(7400, 4200, 0.045, 0.5, 'bandpass', 5, w); },
    thump: (p) => { tone(165 * p, 48, 0.17, 0.95); hiss(900, 200, 0.09, 0.5); }, bonk: (p) => { tone(430 * p, 215 * p, 0.17, 0.75, 'triangle'); tone(130 * p, 50, 0.14, 0.7); }, bat: () => { hiss(3800, 700, 0.06, 0.95); tone(760, 330, 0.09, 0.6, 'triangle'); tone(150, 50, 0.16, 0.8); },
    clang: (p) => { for (const [k, v] of [[1, 0.35], [2.76, 0.22], [5.4, 0.12]]) tone(520 * p * k, 508 * p * k, 0.55, v); hiss(5000, 1500, 0.05, 0.5); }, gong: () => { for (const [k, v, d] of [[1, 0.6, 1.7], [1.52, 0.32, 1.3], [2.37, 0.26, 0.9], [3.9, 0.14, 0.5]]) tone(228 * k, 222 * k, d, v); hiss(3000, 600, 0.05, 0.6); },
    slap: () => { hiss(4600, 900, 0.07, 0.95, 'bandpass', 0.7); hiss(900, 300, 0.12, 0.35); }, splat: () => { hiss(1500, 260, 0.17, 0.8, 'bandpass', 1.2); tone(330, 90, 0.12, 0.4); }, plop: () => { tone(190, 620, 0.09, 0.8); }, clack: () => { for (let i = 0; i < 6; i++) hiss(4200, 2500, 0.025, 0.5, 'bandpass', 3, i * 0.022 + Math.random() * 0.02); tone(210, 90, 0.08, 0.5, 'triangle'); },
    chord: () => { for (const k of [82, 123, 165, 247]) tone(k * 1.01, k * 0.99, 1.1, 0.2, 'sawtooth'); tone(150, 50, 0.15, 0.7); }, zing: () => { hiss(5200, 7800, 0.24, 0.32, 'bandpass', 7); }, whoosh: (p) => hiss(500 * p, 1500 * p, 0.17, 0.3, 'bandpass', 1.2, 0, 0.05),
    boom: (p) => { hiss(2600, 60, 1.1 * p, 1.2); tone(110, 24, 0.8 * p, 1.3); hiss(500, 90, 1.7 * p, 0.5, 'lowpass', 1, 0.08); }, click: () => { hiss(3600, 2400, 0.03, 0.4, 'bandpass', 5); }, thud: (p) => { tone(120, 42, 0.13, 0.55 * p); hiss(500, 150, 0.09, 0.3 * p); }, bird: (w) => { for (let i = 0; i < 5; i++) tone(1900 + (i % 2) * 500, 2300, 0.09, 0.09, 'sine', w + i * 0.13); }, stick: () => { tone(300, 120, 0.05, 0.6, 'triangle'); tone(620, 560, 0.2, 0.12, 'triangle', 0.02); },
  };
  function say(name, at, p = 1, gap = 0.02, k = 1) { if (!ctx || !S[name]) return; const t = ctx.currentTime; if (t - (last[name] ?? -9) < gap) return; last[name] = t; const e = ear(), d = e && at ? Math.hypot(at.x - e.x, at.y - e.y, at.z - e.z) : 0; vol = k / (1 + d * 0.09); S[name](p * (0.96 + Math.random() * 0.08)); }
  const act = {
    shoot: (e) => say(e.W.sound, null, e.W.pitch * (e.boss ? 0.5 : 1), 0.015, e.W.rate > 14 ? 0.62 : 0.85), hit: (e) => { const W = WEAPONS[e.weapon]; if (e.mess === 'banana' && W?.use === 'gun') say('splat', e.at, 1, 0.04); else if (W?.use === 'gun' || !W) say(e.bonk ? 'bonk' : 'thud', e.at, 1.3, 0.05); else if (W.use === 'throw') say('stick', e.at); else say(W.use === 'melee' ? W.sound : 'bonk', e.at, W.pitch || 1, 0.03); }, boom: (e) => say('boom', e.at, 0.6 + e.R / 9, 0.05, 1.3), whoosh: (e) => say('whoosh', null, Math.min(1.7, 0.6 + e.speed / 12), 0.1), throw: (e) => say(e.item.how === 'star' ? 'zing' : 'whoosh', null, 1.2), thud: (e) => say('thud', e.at, 1, 0.06, Math.min(1.2, e.speed / 5)), clash: (e) => say(e.W.hit === 'cut' ? 'stick' : e.W.sound, e.at, e.W.pitch, 0.08), stick: (e) => say('stick', e.at), splat: (e) => say('splat', e.at, 1, 0.05), bounce: (e) => say(e.kind === 'bat' ? 'bat' : 'stick', e.at, 1, 0.07, 0.6), plop: (e) => say('plop', e.npc.p), suck: (e) => say('slap', e.at), quake: (e) => say('boom', e.at, 0.7, 0.1, 0.8), break: (e) => { say('chop', null, 0.8); say('clack', null); }, ko: (e) => ctx && (vol = 1, S.bird(0.7)), slip: (e) => ctx && (vol = 1, tone(500, 1500, 0.3, 0.35)), homerun: () => ctx && (vol = 1, tone(1700, 500, 0.9, 0.16)), stop: () => ctx && (vol = 1, tone(1900, 1850, 0.25, 0.25, 'square')), squash: () => ctx && (vol = 1, tone(800, 180, 0.2, 0.4)), arm: (e) => say('click', null), reload: () => say('click', null), loaded: () => say('click', null, 1, 0.05, 1.4), poof: (e) => ctx && (vol = 0.6, hiss(700, 2200, 0.2, 0.35, 'bandpass', 0.8)), catch: () => say('slap', null, 1, 0.05, 0.4),
  };
  /** 0 (silent) … 1: the menu's volume. Call it again after start(). */
  function loud(k) { for (const [g, v] of [[out, volume], [realOut, volume * 1.3]]) if (g) { const t = ctx.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(v * k, t + 0.03); } }   // a short slide: no crackling
  return { start, loud, on(e) { if (ground && ctx && e.at && !e.ground && (e.type === 'thud' || e.type === 'bounce')) e = { ...e, ground: ground(e.at) }; if (ctx && !hits?.on(e) && !real?.on(e) && !(e.type === 'loaded' && real?.has(e.name + '_reload'))) act[e.type]?.(e); }, mute(m) { if (out) out.gain.value = m ? 0 : volume; if (realOut) realOut.gain.value = m ? 0 : volume * 1.3; },
    /** The minigun's motor and the hissing fuse. */
    update(hands, combat) { if (!ctx) return; real?.update(hands, combat); hits?.update(combat?.npcs); let s = 0, f = false; for (const H of hands) { if (H.W?.spinUp && !real?.has('minigun_motor')) s = Math.max(s, H.spin); if (H.armed !== undefined && H.name === 'dynamite' && !real?.has('dynamite_fuse')) f = true; } const t = ctx.currentTime; if (s !== spin.at) { spin.at = s; spin.g.gain.setTargetAtTime(s * 0.13, t, 0.04); spin.o.frequency.setTargetAtTime(35 + s * 150, t, 0.05); spin.f.frequency.setTargetAtTime(300 + s * 900, t, 0.05); } if (f && t - (last.fz ?? -9) > 0.07) { last.fz = t; vol = 1; hiss(6000, 5000, 0.09, 0.1, 'highpass', 0.7); } } };
}
