// Plays the big-city sounds (sounds/city/). Give it the game's AudioContext and a node to play into (the master
// gain, so volume and sound on/off work) or a function file name => node (one volume per group of sounds), then call hit / monkey / loop / once. Every file is already at the same
// loudness; CITY_LEVELS only sets how loud each KIND is in the world.
import { tapOf, monkeyVoice, VOICE_LINES, LOOPS, TAKES } from './citySoundMap.js';
import { seamless } from './loopSeam.js';

const VEHICLES = ['car', 'bus', 'train', 'boat'];

export const CITY_LEVELS = {
  voice: 0.45,          // monkeys talking: clear, never shouting
  hit: 0.5,             // hand or foot on a surface: soft, never a bang
  water: 0.45,          // your whole body falls into water
  landAir: 0.5, landTap: 0.8,
  vehicle: 0.42,        // engines (loops): car, bus, train, boat are picked out by name
  vehicleFar: 34,       // m: engines carry further than other things
  place: 0.15,           // building site, fountain, waves (loops)
  horn: 0.14,
  near: 2, far: 22,     // m: full volume up to `near`, silent from `far`
  hiGap: 25, bumpGap: 3, // s before the same monkey says it again
  maxVoices: 2,         // monkeys talking at once
  late: 0.25,           // s: a sound that is still loading after this is not played any more, its moment is over
};

/** 1 next to you, fading smoothly to 0 at `far`. PURE. */
export function nearness(d, near = CITY_LEVELS.near, far = CITY_LEVELS.far) {
  const k = Math.min(1, Math.max(0, (far - d) / (far - near)));
  return k * k;
}

export function createCitySounds(ctx, out, L = CITY_LEVELS) {
  const voices = [], buffers = new Map(), loops = new Map(), said = new Map();
  let talking = 0;
  const to = (name) => (typeof out === 'function' ? out(name) : out);
  const load = (name) => {
    if (!buffers.has(name)) {
      const url = new URL(`../sounds/city/${name}.${LOOPS.includes(name) ? 'ogg' : 'mp3'}`, import.meta.url);
      buffers.set(name, fetch(url).then((r) => (r.ok ? r.arrayBuffer() : null)).then((d) => (d ? ctx.decodeAudioData(d) : null)).catch(() => null).then((b) => { if (!b) buffers.delete(name); return b; }));   // did not arrive: asked for again the next time
    }
    return buffers.get(name);
  };
  const source = (name, buffer, volume, rate, loop) => {
    const s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = buffer; s.loop = loop; s.playbackRate.value = rate; g.gain.value = volume;
    s.connect(g); g.connect(to(name)); s.start(ctx.currentTime, loop ? Math.random() * (buffer.duration || 0) : 0);      // two cars never run in step
    return { s, g };
  };
  /** One-shot by file name. pan = -1 left .. 1 right. */
  async function once(name, volume = L.hit, distance = 0, rate = 1, pan = 0) {
    const v = volume * nearness(distance, L.near, L.far);
    if (v <= 0.001) return null;
    const asked = ctx.currentTime, b = await load(name);
    if (!b || ctx.currentTime - asked > L.late) return null; const q = source(name, b, v, rate, false); if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); q.g.disconnect(); q.g.connect(p); p.connect(to(name)); } return q.s;
  }
  /** One of the recordings of a sound, never the same one twice in a row. */
  const last = new Map(), take = (name) => { const n = TAKES[name]; if (!n) return name; let i = 1 + Math.floor(Math.random() * n); if (i === last.get(name)) i = 1 + (i % n); last.set(name, i); return name + i; };
  /** A hand or foot hits something made of `material` (the map's materialAt()). speed in m/s. The recordings stay as they are: no filter. */
  const hit = (material, speed = 2, distance = 0, pan = 0, rate = 1) => { const [family, pitch] = tapOf(material), k = Math.min(1, speed / 6); return once(take('tap_' + family + '_'), L.hit * (0.22 + 0.78 * k), distance, pitch * rate, pan); };
  /** Landing (audioLanding.js decides when): the tiny tap on the touch, the soft air before it. */
  const landTap = (k = 1) => once(take('land-tap'), L.landTap * k);
  let air = null;
  async function landAir(k = 1, skip = 0) { const me = (air = {}), t = ctx.currentTime, name = take('land-air'), b = await load(name), from = skip + ctx.currentTime - t; if (!b || air !== me || from >= b.duration) return; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; g.gain.setValueAtTime(0.0001, ctx.currentTime); g.gain.linearRampToValueAtTime(L.landAir * k, ctx.currentTime + 0.06); s.connect(g); g.connect(to(name)); s.start(ctx.currentTime, from); me.g = g; }
  function stopAir() { if (air && air.g) { air.g.gain.cancelScheduledValues(ctx.currentTime); air.g.gain.setTargetAtTime(0, ctx.currentTime, 0.08); } air = null; }
  /** Water: a hand = the water touch, your whole body = the splash. */
  const splash = (speed = 2, big = false, distance = 0, pan = 0) => (big ? once('splash', L.water * Math.min(1, 0.3 + speed / 16), distance, 1, pan) : hit('water', speed, distance, pan));
  /** A monkey speaks. npc = { id, name (its type) }, kind = 'hi' | 'bump'. false = stayed quiet. */
  function monkey(npc, kind = 'hi', distance = 0) {
    const now = ctx.currentTime, key = `${npc.id}:${kind}`;
    if (talking >= L.maxVoices || nearness(distance, L.near, L.far) <= 0.001) return false;
    if (now < (said.get(key) || 0)) return false;
    said.set(key, now + (kind === 'bump' ? L.bumpGap : L.hiGap));
    return start(npc, kind, distance);
  }
  /** v88 (weapons/mind.js decides who and when): this monkey says this line now, instead of what it was saying. urgent = also when others talk. */
  function say(npc, line, distance = 0, urgent = false) {
    if ((!urgent && talking >= L.maxVoices) || nearness(distance, L.near, L.far) <= 0.001) return false;
    hush(npc); return start(npc, line, distance);
  }
  /** Its voice stops now, also a line that is still loading. */
  function hush(npc) {
    npc.line = (npc.line || 0) + 1; delete npc.mouth;
    for (const v of voices) if (v.npc === npc && !v.cut) { v.cut = true; v.g.gain.cancelScheduledValues?.(ctx.currentTime); v.g.gain.setTargetAtTime(0, ctx.currentTime, 0.02); v.s.stop(ctx.currentTime + 0.12); }
  }
  /** Loads what you cause yourself (hands, water, landing), so that the first touch is not late. */
  function ready() { for (const [name, n] of Object.entries(TAKES)) for (let i = 1; i <= n; i++) load(name + i); load('splash'); }
  /** Its lines are loaded before it needs them. */
  function prepare(npc) { for (const k of VOICE_LINES) load(monkeyVoice(npc.name, k)); return true; }
  function start(npc, kind, distance) {
    talking++; const mine = npc.line, asked = ctx.currentTime;
    const name = monkeyVoice(npc.name, kind); load(name).then((b) => {
      if (!b || npc.line !== mine || ctx.currentTime - asked > 1) { talking--; return; }   // too late: the moment is over
      // voice -> muffle -> loudness -> side -> out, and a soft echo that is heard more from further away
      const s = ctx.createBufferSource(), lp = ctx.createBiquadFilter(), g = ctx.createGain(), p = ctx.createStereoPanner(), send = ctx.createGain(), wait = ctx.createDelay(0.5), back = ctx.createGain(), end = to(name);
      s.buffer = b; lp.type = 'lowpass'; wait.delayTime.value = 0.16; back.gain.value = 0.32;
      s.connect(lp); lp.connect(g); g.connect(p); p.connect(end); p.connect(send); send.connect(wait); wait.connect(back); back.connect(wait); wait.connect(end);
      const v = { npc, s, lp, g, p, send, env: envelope(b), start: ctx.currentTime, d: distance }; voices.push(v); place(v, distance, 0, true); npc.mouth = 0; s.start();
      s.onended = () => { talking--; voices.splice(voices.indexOf(v), 1); if (!v.cut) delete npc.mouth; setTimeout(() => { for (const q of [p, send, wait, back]) q.disconnect(); }, 1500); };
    });
    return true;
  }
  /** Loudness of a voice file, 30 steps a second, 0..1: the mouth follows it. */
  function envelope(b) {
    if (b.env) return b.env; const a = b.getChannelData(0), n = Math.floor(b.sampleRate / 30), e = []; let top = 1e-6;
    for (let i = 0; i < a.length; i += n) { let q = 0; for (let k = i; k < Math.min(a.length, i + n); k += 4) q += a[k] * a[k]; const r = Math.sqrt(q * 4 / n); e.push(r); top = Math.max(top, r); }
    return (b.env = e.map((r) => Math.min(1, Math.max(0, r / top * 1.7 - 0.12))));
  }
  function place(v, d, pan, now) {
    const t = ctx.currentTime, set = (q, x) => (now ? q.setValueAtTime(x, t) : q.setTargetAtTime(x, t, 0.08)), k = nearness(d, L.near, L.far);
    set(v.g.gain, L.voice * k); set(v.lp.frequency, 1200 + 16000 * k); set(v.p.pan, Math.max(-0.8, Math.min(0.8, pan))); set(v.send.gain, 0.10 + 0.35 * (1 - k)); v.d = d;
  }
  /** Every picture: voices follow their monkey. where(npc) = { d: metres, pan: -1..1 }. Also opens and closes the mouth (npc.mouth 0..1). */
  function follow(where) {
    for (const v of voices) { if (v.cut) continue; const w = where(v.npc); place(v, w.d, w.pan); const i = Math.floor((ctx.currentTime - v.start) * 30), a = v.env[i] || 0; v.npc.mouth += (a - v.npc.mouth) * (a > v.npc.mouth ? 0.6 : 0.35); }
  }
  /** A sound that keeps going (car, fountain...). Call every frame or so with its distance; id = that one object. */
  function loop(id, name, distance, volume, far, rate = 1) {
    const engine = VEHICLES.includes(name);
    const v = (name === 'bus' ? 0.4 : 1) * (volume ?? (engine ? L.vehicle : L.place)) * nearness(distance, L.near, far ?? (engine ? L.vehicleFar : L.far));
    let l = loops.get(id);
    if (!l && v > 0.001) {
      l = {}; loops.set(id, l);
      load(name).then((b) => { if (b && loops.get(id) === l) Object.assign(l, source(name, seamless(ctx, b), 0, rate, true)), l.g.gain.setTargetAtTime(l.want, ctx.currentTime, 0.25); });      // comes up softly
    } else if (l && v <= 0.001) stopLoop(id);
    else if (l && l.g && (Math.abs(v - l.want) > 0.004 || Math.abs(rate - (l.rate || 1)) > 0.01)) { l.rate = rate; l.g.gain.setTargetAtTime(v, ctx.currentTime, 0.12); if (l.s.playbackRate.setTargetAtTime) l.s.playbackRate.setTargetAtTime(rate, ctx.currentTime, 0.3); }
    if (l && !(l.g && Math.abs(v - l.want) <= 0.004)) l.want = v;
  }
  function stopLoop(id) { const l = loops.get(id); if (!l) return; loops.delete(id); if (!l.s) return; l.g.gain.setTargetAtTime(0, ctx.currentTime, 0.06); l.s.stop(ctx.currentTime + 0.35); }

  return { once, hit, landTap, landAir, stopAir, splash, monkey, say, hush, ready, prepare, follow, loop, stopLoop, voices };
}
