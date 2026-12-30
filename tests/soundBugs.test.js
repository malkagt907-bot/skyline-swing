// One test for every sound bug that was found before the big release (2026-12-29).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCitySounds } from '../src/citySounds.js';
import { createWeaponSounds } from '../src/weapons/sounds.js';
import { createAudio } from '../src/audio.js';
import { makeSoundscape } from '../src/city/soundscape.js';
import { seamless } from '../src/loopSeam.js';
import { watch, beat, look } from '../src/soundSleep.js';

// ---- a stand-in for the browser's sound card ----
class Param { constructor(v) { this.value = v; this.steps = 0; this._v = v; }
  get value() { return this._v; } set value(v) { if (this._v !== undefined && v !== this._v) this.steps = (this.steps || 0) + 1; this._v = v; }
  setValueAtTime(v) { this._v = v; } linearRampToValueAtTime(v) { this._v = v; } exponentialRampToValueAtTime() {} setTargetAtTime(v) { this._v = v; } cancelScheduledValues() {} }
const wait = async (n = 30) => { for (let i = 0; i < n; i++) await new Promise((r) => setImmediate(r)); };
class Ctx {
  constructor() { Ctx.last = this; this.currentTime = 0; this.sampleRate = 1000; this.state = 'running'; this.destination = this.node({}); this.sources = []; }
  node(x) { return { to: [], connect(n) { this.to.push(n); return n; }, disconnect() { this.to = []; }, ...x }; }
  createGain() { return this.node({ gain: new Param(1) }); } createBiquadFilter() { return this.node({ Q: new Param(1), frequency: new Param(1) }); } createStereoPanner() { return this.node({ pan: new Param(0) }); }
  createDynamicsCompressor() { return this.node({ threshold: new Param(0), knee: new Param(0), ratio: new Param(1), attack: new Param(0), release: new Param(0) }); }
  createDelay() { return this.node({ delayTime: new Param(0) }); }
  createOscillator() { return this.node({ frequency: new Param(1), start() {}, stop() {} }); }
  createBufferSource() { const c = this, s = this.node({ playbackRate: new Param(1), stops: [], start(t = 0, at = 0) { this.began = c.currentTime; this.at = at; c.sources.push(this); }, stop(t = 0) { this.stops.push(t); } }); return s; }
  createBuffer(ch, n, rate) { const d = Array.from({ length: ch }, () => new Float32Array(n)); return { length: n, sampleRate: rate, numberOfChannels: ch, duration: n / rate, getChannelData: (i) => d[i] }; }
  async decodeAudioData(name) { const b = this.createBuffer(1, 1000, 1000); b.name = String(name); return b; }
  suspend() { this.state = 'suspended'; return Promise.resolve(); } resume() { this.state = 'running'; return Promise.resolve(); }
  named(part) { return this.sources.filter((s) => s.buffer?.name?.includes(part)); }
}
globalThis.AudioContext = Ctx;
/** fetch that answers with the address; hold(part) keeps those files back until let go. */
function net() { let held = null, open = null, fail = 0; const real = globalThis.fetch; const N = { asked: [], hold(part) { held = part; open = new Promise((r) => { N.release = r; }); }, failNext(n) { fail = n; }, end() { globalThis.fetch = real; } };
  globalThis.fetch = async (u) => { u = String(u); N.asked.push(u); if (fail > 0) { fail--; throw new Error('offline'); } if (held && u.includes(held)) await open; return { ok: true, arrayBuffer: async () => u }; }; return N; }
const using = async (f) => { const n = net(); try { await f(n); } finally { n.end(); } };

test('a loop has no gap and no jump where it starts again', () => {
  const c = new Ctx(), b = c.createBuffer(2, 6000, 1000); for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 10; i < 6000; i++) d[i] = 0.4 * Math.sin(i / 7 + ch); }   // 10 ms of silence first, like every .ogg of the game
  const l = seamless(c, b), d = l.getChannelData(0), n = d.length; let most = 0; for (let i = 1; i < n; i++) most = Math.max(most, Math.abs(d[i] - d[i - 1]));
  assert.equal(l.numberOfChannels, 2); assert.ok(n < 6000 && n > 5700); assert.ok(Math.abs(d[0] - d[n - 1]) <= most * 1.05, `jump ${Math.abs(d[0] - d[n - 1])}, else at most ${most}`);
  let quiet = 0, run = 0; for (let i = 0; i < 2 * n; i++) { run = Math.abs(d[i % n]) < 0.004 ? run + 1 : 0; quiet = Math.max(quiet, run); } assert.ok(quiet < 5, 'silent samples in a row: ' + quiet);
  assert.equal(seamless(c, b), l, 'made once per sound'); const clean = c.createBuffer(1, 6000, 1000); clean.getChannelData(0).fill(0.2); assert.equal(seamless(c, clean), clean, 'a loop that is fine stays as it is'); const tiny = c.createBuffer(1, 40, 1000); assert.equal(seamless(c, tiny), tiny);
});

test('everything sleeps when no picture has come for a while (headset off), and wakes with the next one', () => {
  const a = new Ctx(), b = new Ctx(); watch(a); watch(b); for (let i = 0; i < 9; i++) look(); assert.equal(a.state, 'running', 'pages without pictures are left alone');
  beat(); for (let i = 0; i < 2; i++) look(); assert.equal(a.state, 'running', 'a short hitch is no pause'); for (let i = 0; i < 3; i++) look(); assert.equal(a.state, 'suspended'); assert.equal(b.state, 'suspended');
  beat(); assert.equal(a.state, 'running'); assert.equal(b.state, 'running');
  const shut = new Ctx(); shut.state = 'suspended'; watch(shut); beat(); assert.equal(shut.state, 'suspended', 'only what slept here is woken');
});
test('the game and the weapons both go to sleep', () => using(async () => {
  const g = createAudio(); g.start(); const A = Ctx.last, w = createWeaponSounds({ files: {} }); w.start(); const B = Ctx.last; await wait(); g.update(0, [0, 0]); for (let i = 0; i < 6; i++) look(); assert.deepEqual([A.state, B.state], ['suspended', 'suspended']); g.update(0, [0, 0]); assert.deepEqual([A.state, B.state], ['running', 'running']);
}));

test('the slider Everything slides, it does not jump (crackling)', () => using(async () => {
  const g = createAudio(); g.start(); const m = g.bus().out.gain, was = m.steps; g.setVolume('all', 0.4); g.update(5, [0, 0]); g.setVolume('all', 0.3); g.update(5, [0, 0]); assert.equal(m.steps, was); assert.ok(m.value > 0 && m.value < 1);
  const w = createWeaponSounds({ files: {} }); w.start(); w.loud(0.5); const outs = []; const seen = new Set(), walk = (n) => { if (seen.has(n)) return; seen.add(n); if (n.gain) outs.push(n.gain); n.to.forEach(walk); }; Ctx.last.sources.forEach(walk); for (const p of outs) assert.ok((p.steps || 0) <= 1);
}));

test('a car keeps its pitch while it fades away', () => {
  const log = [], cars = [{ id: 1, type: 'taxi', x: 3, y: 0, z: 0, v: 9 }], c = { loop: (id, n, d, v, far, rate) => log.push(rate), stopLoop() {}, once() {} }, S = makeSoundscape({ data: { traffic: { cars } }, boxes: [], cells: new Map(), items: new Map(), prefabs: new Map() }, c), p = { x: 0, y: 1.6, z: 0 };
  for (let i = 0; i < 30; i++) S.update(1 / 60, p); const before = log.at(-1); cars.length = 0; log.length = 0; for (let i = 0; i < 20; i++) S.update(1 / 60, p); assert.ok(log.length > 0); assert.ok(log.every((r) => r === before), log.join(' '));
});
test('two cars do not run in step', () => using(async () => { const c = new Ctx(), s = createCitySounds(c, c.destination); for (const id of [1, 2, 3]) s.loop(id, 'car', 3); await wait(); const at = c.named('car.ogg').length ? c.named('car.ogg').map((q) => q.at) : c.sources.map((q) => q.at); assert.equal(new Set(at).size, 3); }));

test('a hand sound that is still loading does not come late', () => using(async (n) => {
  const c = new Ctx(), s = createCitySounds(c, c.destination); n.hold('tap_wood'); s.hit('wood', 3); await wait(); c.currentTime = 0.9; n.release(); await wait(); assert.equal(c.sources.length, 0); s.hit('wood', 3); s.hit('wood', 3); await wait(); assert.ok(c.sources.length >= 1);
}));
test('hand, water and landing sounds are loaded before you need them', () => using(async (n) => { const c = new Ctx(), s = createCitySounds(c, c.destination); s.ready(); await wait(); for (const f of ['tap_stone_1', 'tap_stone_3', 'tap_metal_2', 'tap_water_1', 'land-air2', 'land-tap1', 'splash']) assert.ok(n.asked.some((u) => u.includes(f)), f); }));
test('a file that did not arrive is asked for again', () => using(async (n) => { const c = new Ctx(), s = createCitySounds(c, c.destination); n.failNext(1); await s.once('horn', 0.5); assert.equal(c.sources.length, 0); await s.once('horn', 0.5); assert.equal(c.sources.length, 1); }));

const files = (...l) => Object.fromEntries(l.map((f) => [f, () => fetch('w/' + f).then((r) => r.arrayBuffer())]));
test('a weapon taken for the first time is heard, a moment later when it still loads', () => using(async (n) => {
  const w = createWeaponSounds({ files: files('combat_knife_draw_1.mp3') }); w.start(); await wait(); const c = Ctx.last, H = [{ name: null }, { name: null }]; H[0].name = 'combat_knife'; w.update(H, { items: [], shots: [] }); await wait(); c.currentTime = 0.1; w.update(H, { items: [], shots: [] }); assert.equal(c.named('combat_knife_draw').length, 1);
  for (let i = 0; i < 5; i++) { c.currentTime += 0.1; w.update(H, { items: [], shots: [] }); } assert.equal(c.named('combat_knife_draw').length, 1, 'once');
}));
test('the sounds of a weapon load when it lies there, not when you take it', () => using(async (n) => { const w = createWeaponSounds({ files: files('combat_knife_draw_1.mp3') }); w.start(); await wait(); assert.ok(!n.asked.some((u) => u.includes('combat_knife'))); w.update([{ name: null }, { name: null }], { items: [{ name: 'combat_knife' }], shots: [] }); assert.ok(n.asked.some((u) => u.includes('combat_knife'))); }));

test('too many sounds at once: the oldest ones fade out, each only once', () => using(async () => {
  const w = createWeaponSounds({ files: {} }); w.start(); await wait(60); const c = Ctx.last; c.sources.length = 0;
  for (let i = 0; i < 60; i++) { c.currentTime += 0.3; w.on({ type: 'thud', npc: { i }, at: { x: 0, y: 0, z: 0 }, speed: 6 }); } const cut = c.sources.filter((s) => s.stops.length); assert.ok(c.sources.length > 60); assert.ok(c.sources.length - cut.length <= 32, `still running ${c.sources.length - cut.length}`); assert.ok(cut.every((s) => s.stops.length === 1 && s.stops[0] > s.began), 'faded, not cut');
}));

test('what lies on grass does not sound like stone: sounds.js asks the map', () => using(async () => {
  const w = createWeaponSounds({ files: {}, ground: () => 'grass' }); w.start(); await wait(60); const c = Ctx.last; c.sources.length = 0; w.on({ type: 'thud', npc: {}, at: { x: 0, y: 0, z: 0 }, speed: 6 }); assert.equal(c.named('floor_grass').length, 1); assert.equal(c.named('floor_stone').length, 0);
}));
test('a hand on metal or grass sounds like it when the game says what it touched; without that, as before', () => using(async () => {
  const g = createAudio(); g.start(); await wait(60); const c = Ctx.last; c.sources.length = 0; g.slap(3); assert.equal(c.named('fx/').length, 1); c.sources.length = 0; g.slap(3, 'metal'); await wait(); assert.equal(c.named('tap_metal_').length, 1); assert.equal(c.named('fx/').length, 0);
}));

test('in the real game the city itself does not speak for the monkeys and does not play your landing twice', () => {
  const said = [], c = { loop() {}, stopLoop() {}, once() {}, hit() {}, monkey: (...a) => said.push(a), landAir: () => said.push('air'), landTap: () => said.push('tap') }, o = { id: 1, name: 'kid_cap', x: 1, y: 0, z: 0, clip: 'wave', T: { clips: {} } };
  const S = makeSoundscape({ data: { npcs: { list: [o], workers: [] } }, boxes: [], cells: new Map(), items: new Map(), prefabs: new Map() }, c, Math.random, { game: true }), at = { x: 0, y: 1.6, z: 0 }; for (let i = 0; i < 60; i++) S.update(1 / 60, { ...at, z: i * 0.08 }); assert.equal(S.touch(1, 0.7, 0, 0, 0, 1, { tag: 'npc' }, 5), 'monkey'); assert.deepEqual(said, []);
});

test('through a portal: no respawn sound on top of the portal, and no landing left over from the fall before', () => using(async () => {
  const g = createAudio(); g.start(); await wait(60); const c = Ctx.last; for (let h = 30; h > 2; h--) g.update(20, [0, 0], false, -20, h); c.sources.length = 0; g.respawn(true); g.update(0, [0, 0], true, 0, 0); assert.equal(c.sources.length, 0); g.respawn(); assert.equal(c.named('respawn').length, 1);
}));
