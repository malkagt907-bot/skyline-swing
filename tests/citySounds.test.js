import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { nearness, CITY_LEVELS } from '../src/citySounds.js';
import { MONKEY_NAMES, MATERIAL_SOUND, LOOPS, monkeyVoice, TAKES, VOICE_LINES } from '../src/citySoundMap.js';

const file = (n) => new URL(`../sounds/city/${n}.${LOOPS.includes(n) ? 'ogg' : 'mp3'}`, import.meta.url);

test('city sounds fade with distance and never go above 1', () => {
  assert.equal(nearness(0), 1);
  assert.equal(nearness(CITY_LEVELS.far), 0);
  assert.ok(nearness(8) > nearness(15));
});

test('every monkey line, material and loop has a file', () => {
  const names = [...Object.keys(MONKEY_NAMES).flatMap((t) => VOICE_LINES.map((k) => monkeyVoice(t, k))), ...Object.values(MATERIAL_SOUND), ...LOOPS, 'splash', ...Object.entries(TAKES).flatMap(([n, k]) => Array.from({ length: k }, (_, i) => n + (i + 1)))];
  for (const n of names) assert.ok(existsSync(file(n)), n);
});

test('a voice follows its monkey: quieter when you walk away, moves the mouth, ends clean', async () => {
  const param = (v) => ({ value: v, setValueAtTime(x) { this.value = x; }, setTargetAtTime(x) { this.value = x; } }), made = [];
  const node = (extra) => { const n = { connect() {}, disconnect() {}, ...extra }; made.push(n); return n; };
  const wave = Float32Array.from({ length: 24000 }, (_, i) => (i < 12000 ? Math.sin(i / 8) * 0.5 : 0));      // half a second of voice, then silence
  const ctx = { currentTime: 0, decodeAudioData: async () => ({ sampleRate: 24000, duration: 1, getChannelData: () => wave }), createBufferSource: () => node({ kind: 'source', playbackRate: param(1), start() {}, stop() {} }), createGain: () => node({ gain: param(1) }), createBiquadFilter: () => node({ frequency: param(350) }), createStereoPanner: () => node({ pan: param(0) }), createDelay: () => node({ delayTime: param(0) }) };
  const real = globalThis.fetch; globalThis.fetch = async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) });
  try {
    const { createCitySounds } = await import('../src/citySounds.js'), c = createCitySounds(ctx, node({})), npc = { id: 7, name: 'kid_cap' };
    assert.equal(c.monkey(npc, 'hi', 2), true); await new Promise((r) => setTimeout(r, 20)); assert.equal(c.voices.length, 1); const v = c.voices[0];
    const at = (d, t) => { ctx.currentTime = t; c.follow(() => ({ d, pan: 0.5 })); return [v.g.gain.value, v.lp.frequency.value, v.send.gain.value]; };
    const near = at(2, 0.2), mid = at(8, 0.3), far = at(18, 0.4), gone = at(40, 0.45);
    assert.ok(near[0] > mid[0] && mid[0] > far[0] && far[0] > gone[0] && gone[0] < 0.001, `loudness ${near[0]} ${mid[0]} ${far[0]} ${gone[0]}`); assert.ok(near[1] > far[1]); assert.ok(near[2] < far[2]); assert.equal(v.p.pan.value, 0.5);
    assert.ok(npc.mouth > 0.4, `mouth open while speaking: ${npc.mouth}`); for (let i = 0; i < 15; i++) at(3, 0.8); assert.ok(npc.mouth < 0.05, 'mouth shut in silence');
    v.s.onended(); assert.equal(c.voices.length, 0); assert.equal('mouth' in npc, false);
  } finally { globalThis.fetch = real; }
});

test('every sound goes to the node of its own group when out is a function, else all to the one node', async () => {
  const param = () => ({ value: 0, setValueAtTime() {}, setTargetAtTime() {}, linearRampToValueAtTime() {}, cancelScheduledValues() {} }), links = [];
  const node = (x = {}) => { const n = { ...x, connect(q) { links.push([n, q]); }, disconnect() { for (let i = links.length; i--;) if (links[i][0] === n) links.splice(i, 1); } }; return n; };
  const ctx = { currentTime: 0, decodeAudioData: async () => ({ sampleRate: 24000, duration: 1, getChannelData: () => new Float32Array(2400) }), createBufferSource: () => node({ playbackRate: param(), start() {}, stop() {} }), createGain: () => node({ gain: param() }), createBiquadFilter: () => node({ frequency: param() }), createStereoPanner: () => node({ pan: param() }), createDelay: () => node({ delayTime: param() }) };
  const real = globalThis.fetch, wait = () => new Promise((r) => setTimeout(r, 15)); globalThis.fetch = async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) });
  try {
    const { createCitySounds } = await import('../src/citySounds.js'), play = async (c) => { c.once('horn', 0.5); c.once('portal', 0.5, 0, 1, 0.4); c.hit('grass', 3); c.landAir(); c.landTap(); c.monkey({ id: 1, name: 'kid_cap' }, 'hi', 2); c.loop('a', 'car', 1); await wait(); };
    const outs = {}, asked = []; await play(createCitySounds(ctx, (name) => { asked.push(name); return (outs[name] ||= { out: name }); }));
    const got = links.filter(([, q]) => q.out).map(([, q]) => q.out.replace(/[1-3]$/, '')).sort(); assert.deepEqual(got, ['car', 'horn', 'land-air', 'land-tap', 'portal', 'tap_grass_', 'voice_benny_hi', 'voice_benny_hi']); assert.ok(asked.every(Boolean));
    links.length = 0; const one = { out: 'master' }; await play(createCitySounds(ctx, one)); assert.equal(links.filter(([, q]) => q === one).length, 8);
  } finally { globalThis.fetch = real; }
});
