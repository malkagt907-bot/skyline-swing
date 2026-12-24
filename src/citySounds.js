// Plays the big-city sounds (sounds/city/). Give it the game's AudioContext and a node to play into (the master
// gain, so volume and sound on/off work), then call hit / monkey / loop / once. Every file is already at the same
// loudness; CITY_LEVELS only sets how loud each KIND is in the world.
import { materialSound, monkeyVoice, LOOPS } from './citySoundMap.js';

const VEHICLES = ['car', 'bus', 'train', 'boat'];

export const CITY_LEVELS = {
  voice: 0.75,          // monkeys talking: clear, never shouting
  hit: 0.6,             // hand on a surface
  vehicle: 0.8,         // engines (loops): car, bus, train, boat are picked out by name
  vehicleFar: 40,       // m: engines carry further than other things
  place: 0.3,           // building site, fountain, waves (loops)
  horn: 0.4,
  near: 2, far: 22,     // m: full volume up to `near`, silent from `far`
  hiGap: 25, bumpGap: 3, // s before the same monkey says it again
  maxVoices: 2,         // monkeys talking at once
};

/** 1 next to you, fading smoothly to 0 at `far`. PURE. */
export function nearness(d, near = CITY_LEVELS.near, far = CITY_LEVELS.far) {
  const k = Math.min(1, Math.max(0, (far - d) / (far - near)));
  return k * k;
}

export function createCitySounds(ctx, out, L = CITY_LEVELS) {
  const buffers = new Map(), loops = new Map(), said = new Map();
  let talking = 0;
  const load = (name) => {
    if (!buffers.has(name)) {
      const url = new URL(`../sounds/city/${name}.${LOOPS.includes(name) ? 'ogg' : 'mp3'}`, import.meta.url);
      buffers.set(name, fetch(url).then((r) => (r.ok ? r.arrayBuffer() : null)).then((d) => (d ? ctx.decodeAudioData(d) : null)).catch(() => null));
    }
    return buffers.get(name);
  };
  const source = (buffer, volume, rate, loop) => {
    const s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = buffer; s.loop = loop; s.playbackRate.value = rate; g.gain.value = volume;
    s.connect(g); g.connect(out); s.start();
    return { s, g };
  };
  /** One-shot by file name. */
  async function once(name, volume = L.hit, distance = 0, rate = 1) {
    const v = volume * nearness(distance, L.near, L.far);
    if (v <= 0.001) return null;
    const b = await load(name);
    return b ? source(b, v, rate, false).s : null;
  }
  /** A hand hits something made of `material` (the map's materialAt()). speed = hand speed in m/s. */
  const hit = (material, speed = 2, distance = 0) =>
    once(materialSound(material), L.hit * Math.min(1, 0.35 + speed / 5), distance, 0.95 + Math.random() * 0.1);
  /** A monkey speaks. npc = { id, name (its type) }, kind = 'hi' | 'bump'. false = stayed quiet. */
  function monkey(npc, kind = 'hi', distance = 0) {
    const now = ctx.currentTime, key = `${npc.id}:${kind}`;
    if (talking >= L.maxVoices || nearness(distance, L.near, L.far) <= 0.001) return false;
    if (now < (said.get(key) || 0)) return false;
    said.set(key, now + (kind === 'bump' ? L.bumpGap : L.hiGap));
    talking++;
    once(monkeyVoice(npc.name, kind), L.voice, distance).then((s) => {
      if (s) s.onended = () => { talking--; }; else talking--;
    });
    return true;
  }
  /** A sound that keeps going (car, fountain...). Call every frame or so with its distance; id = that one object. */
  function loop(id, name, distance, volume, far) {
    const engine = VEHICLES.includes(name);
    const v = (volume ?? (engine ? L.vehicle : L.place)) * nearness(distance, L.near, far ?? (engine ? L.vehicleFar : L.far));
    let l = loops.get(id);
    if (!l && v > 0.001) {
      l = {}; loops.set(id, l);
      load(name).then((b) => { if (b && loops.get(id) === l) Object.assign(l, source(b, v, 1, true)); });
    } else if (l && v <= 0.001) stopLoop(id);
    else if (l && l.g) l.g.gain.setTargetAtTime(v, ctx.currentTime, 0.1);
  }
  function stopLoop(id) { const l = loops.get(id); if (l) { loops.delete(id); l.s?.stop(); } }

  return { once, hit, monkey, loop, stopLoop };
}
