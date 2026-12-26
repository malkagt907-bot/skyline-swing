import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { SOUND_GROUPS, citySoundGroup } from '../src/soundGroups.js';
import { createAudio } from '../src/audio.js';
import { CONFIG } from '../src/config.js';

// A stand-in for the browser's sound card: remembers what is connected to what, so a test can ask how loud
// a playing sound arrives at the speaker (all volumes on its way multiplied).
class Param {
  constructor(v) { this.value = v; }
  setValueAtTime(v) { this.value = v; }
  linearRampToValueAtTime(v, t) { if (t <= 0.1) this.value = v; }   // a later fade has not happened yet
  exponentialRampToValueAtTime() {}
  setTargetAtTime(v) { this.value = v; }
  cancelScheduledValues() {}
}
const node = (extra) => ({ to: [], connect(n) { this.to.push(n); return n; }, disconnect() { this.to = []; }, ...extra });
let ctx;
class FakeContext {
  constructor() { ctx = this; this.currentTime = 0; this.sampleRate = 100; this.state = 'running'; this.destination = node({}); this.playing = []; }
  createGain() { return node({ gain: new Param(1) }); }
  createBiquadFilter() { return node({ Q: new Param(1), frequency: new Param(1) }); }
  createOscillator() { return this.source({ frequency: new Param(1) }); }
  createBufferSource() { return this.source({ playbackRate: new Param(1) }); }
  createBuffer(_, n) { return { name: 'noise', duration: 2, getChannelData: () => new Float32Array(n) }; }
  async decodeAudioData(name) { return { name, duration: 2 }; }
  source(extra) { const ctx = this; return node({ ...extra, start() { ctx.playing.push(this); }, stop(when = 0) { if (when <= ctx.currentTime) ctx.playing = ctx.playing.filter((s) => s !== this); } }); }
}
/** The volumes between a node and the speaker; null = not connected to it. */
function path(from) {
  if (from === ctx.destination) return [];
  for (const n of from.to) { const p = path(n); if (p) return n.gain ? [n.gain.value, ...p] : p; }
  return null;
}
const loudness = (s) => path(s).reduce((a, b) => a * b, 1);
const find = (part) => ctx.playing.find((s) => s.buffer && s.buffer.name.includes(part));

async function game(setUp = () => {}, files = true) {
  globalThis.AudioContext = FakeContext;
  const real = globalThis.fetch;
  globalThis.fetch = async (url) => ({ ok: files, arrayBuffer: async () => String(url) });
  const audio = createAudio();
  setUp(audio);
  audio.start();
  for (let i = 0; i < 20; i++) await new Promise((r) => setImmediate(r));   // files "load"
  globalThis.fetch = real;
  audio.update(12, [60, 60]);   // flying fast on two tight webs: wind and rope can be heard
  return audio;
}

/** One sound of every group in the game: how to make it, and a part of its file name. */
const EXAMPLES = {
  web: [['web-shot', (a) => a.shoot()], ['stick', (a) => a.attach()], ['release', (a) => a.release()], ['pull', (a) => a.pull()], ['drop', (a) => a.drop()], ['jump', (a) => a.jump()], ['respawn', (a) => a.respawn()], ['rope', () => {}]],
  wind: [['wind-soft', () => {}], ['wind-rush', () => {}]],
  touch: [['fx/tap', (a) => a.slap(0.5)], ['fx/slap', (a) => a.slap(9)]],
  city: [['fx/city', () => {}]],
};

test('every sound arrives as loud as before when no volume was changed', async () => {
  const audio = await game();
  audio.jump();
  assert.ok(Math.abs(loudness(find('jump')) - CONFIG.audio.fx.jump * CONFIG.audio.volume) < 1e-9);
  assert.ok(Math.abs(loudness(find('fx/city')) - CONFIG.audio.cityVolume * CONFIG.audio.volume) < 1e-9);
});

for (const [group, sounds] of Object.entries(EXAMPLES)) for (const [name, make] of sounds) {
  test(`${name} goes silent with group ${group}, also when it already plays, and with no other group`, async () => {
    const audio = await game();
    make(audio);
    const s = find(name), full = loudness(s);
    assert.ok(full > 0, 'can be heard first');
    for (const other of SOUND_GROUPS) if (other !== group && other !== 'all') audio.setVolume(other, 0);
    assert.equal(loudness(s), full);
    audio.setVolume(group, 0.5); assert.ok(Math.abs(loudness(s) - full / 2) < 1e-9);
    audio.setVolume(group, 0); assert.equal(loudness(s), 0);
    audio.setVolume(group, 1); assert.equal(loudness(s), full);
  });
}

test('the made-up web sounds (files missing) also follow group web', async () => {
  const audio = await game(() => {}, false); ctx.playing = [];
  audio.shoot(); audio.miss(); audio.attach(); audio.release(); audio.pull();
  assert.ok(ctx.playing.length >= 7 && ctx.playing.every((s) => loudness(s) > 0));
  audio.setVolume('web', 0);
  assert.ok(ctx.playing.every((s) => loudness(s) === 0));
});

test('the landing belongs to touch', async () => {
  const audio = await game(), A = CONFIG.audio;
  for (let i = 0, h = 40; h > 0; i++, h -= 0.4) audio.update(20, [0, 0], false, -20, h);
  audio.update(0, [0, 0], true, 0, 0);
  const s = find('land-tap'); assert.ok(s && loudness(s) > 0 && A.fx.landTap > 0);
  audio.setVolume('touch', 0); assert.equal(loudness(s), 0);
});

test('all turns everything, stays set while flying, and does not fight sound on/off', async () => {
  const audio = await game(), s = find('wind-rush'), full = loudness(s);
  audio.setVolume('all', 0.5); audio.update(12, [60, 60]);
  assert.ok(Math.abs(loudness(s) - full / 2) < 1e-9);
  audio.setVolume('all', 0); audio.update(12, [60, 60]); assert.equal(loudness(s), 0);
  audio.setVolume('all', 1); audio.setOn(false); audio.update(12, [60, 60]); assert.equal(loudness(s), 0);
  audio.setOn(true); audio.update(12, [60, 60]); assert.ok(loudness(s) > 0);
});

test('a volume set before the sound starts (saved settings) is used', async () => {
  const audio = await game((a) => { a.setVolume('wind', 0); a.setVolume('city', 0.25); });
  assert.equal(loudness(find('wind-rush')), 0);
  assert.equal(audio.getVolume('city'), 0.25);
  assert.ok(Math.abs(loudness(find('fx/city')) - CONFIG.audio.cityVolume * CONFIG.audio.volume * 0.25) < 1e-9);
});

test('volumes stay between 0 and 1; an unknown group or a broken number changes nothing', async () => {
  const audio = await game();
  audio.setVolume('web', 7); assert.equal(audio.getVolume('web'), 1);
  audio.setVolume('web', -1); assert.equal(audio.getVolume('web'), 0);
  audio.setVolume('web', NaN); assert.equal(audio.getVolume('web'), 0);
  assert.equal(audio.setVolume('nothing', 0.5), false);
});

test('other sound players (city, weapons) get the node of a group', async () => {
  const audio = await game(), bus = audio.bus();
  for (const [group, out] of [['weapons', bus.group('weapons')], ['people', bus.city('voice_lulu_hi')], ['cars', bus.city('bus')]]) {
    const s = ctx.createBufferSource(); s.connect(out);
    assert.ok(loudness(s) > 0);
    audio.setVolume(group, 0); assert.equal(loudness(s), 0, group);
  }
});

test('every city sound file has the right group', () => {
  const files = readdirSync(new URL('../sounds/city/', import.meta.url)).map((f) => f.replace(/\.\w+$/, ''));
  const of = (g) => files.filter((f) => citySoundGroup(f) === g && !f.startsWith('voice_')).sort();
  assert.deepEqual(of('cars'), ['bus', 'car', 'horn', 'icecream', 'train', 'trainstop']);
  assert.deepEqual(of('people'), ['monkeyhi', 'monkeyhoot', 'monkeyoi', 'monkeys']);
  assert.deepEqual(of('city'), ['boat', 'brick', 'building', 'excavator', 'fountain', 'hammer', 'jackhammer', 'portal', 'portalhum', 'shiphorn', 'waterfall', 'waves', 'welder']);
  assert.ok(files.filter((f) => f.startsWith('voice_')).every((f) => citySoundGroup(f) === 'people'));
  for (const f of ['splash', 'tap_stone_1', 'land-air1', 'carbody', 'trampoline', 'grass']) assert.equal(citySoundGroup(f), 'touch', f);
});

test('the city sounds follow the volume of their group when they play into the game', async () => {
  const { createCitySounds } = await import('../src/citySounds.js');
  const audio = await game(), bus = audio.bus(), real = globalThis.fetch;
  globalThis.fetch = async (url) => ({ ok: true, arrayBuffer: async () => String(url) });
  try {
    const city = createCitySounds(bus.ctx, bus.city);
    city.hit('grass', 5); city.once('horn', 0.5); city.once('portal', 0.5); city.once('monkeyhoot', 0.5); city.loop('a', 'bus', 2); city.landTap();
    for (let i = 0; i < 20; i++) await new Promise((r) => setImmediate(r));
    for (const [name, group] of [['tap_grass', 'touch'], ['horn', 'cars'], ['portal', 'city'], ['monkeyhoot', 'people'], ['city/bus', 'cars'], ['city/land-tap', 'touch']]) {
      const s = find(name); assert.ok(loudness(s) > 0, name);
      audio.setVolume(group, 0); assert.equal(loudness(s), 0, name); audio.setVolume(group, 1); assert.ok(loudness(s) > 0, name);
    }
  } finally { globalThis.fetch = real; }
});
