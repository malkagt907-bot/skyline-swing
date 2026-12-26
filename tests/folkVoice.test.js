// v88: a monkey's voice can be stopped at once, and a line that loads too late is never said (src/citySounds.js say / hush).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCitySounds } from '../src/citySounds.js';
import { monkeyVoice, VOICE_LINES } from '../src/citySoundMap.js';

const param = () => ({ value: 0, setValueAtTime(x) { this.value = x; }, setTargetAtTime(x) { this.value = x; }, cancelScheduledValues() {} });
function setup() {
  const node = (x = {}) => ({ connect() {}, disconnect() {}, ...x }), made = [];
  const ctx = { currentTime: 0, decodeAudioData: async () => ({ sampleRate: 24000, duration: 1, getChannelData: () => new Float32Array(2400).fill(0.5) }), createBufferSource: () => { const s = node({ playbackRate: param(), start() { s.on = true; }, stop(t) { s.off = t; } }); made.push(s); return s; }, createGain: () => node({ gain: param() }), createBiquadFilter: () => node({ frequency: param() }), createStereoPanner: () => node({ pan: param() }), createDelay: () => node({ delayTime: param() }) };
  return { ctx, made, city: createCitySounds(ctx, node()) };
}
const soon = () => new Promise((r) => setTimeout(r, 15));
async function quietly(f) { const real = globalThis.fetch, asked = []; globalThis.fetch = async (u) => { asked.push(String(u)); return { ok: true, arrayBuffer: async () => new ArrayBuffer(8) }; }; try { await f(asked); } finally { globalThis.fetch = real; } }

test('hush stops the voice and shuts the mouth; the next line starts at once, also when two others talk', () => quietly(async () => {
  const { made, city } = setup(), a = { id: 1, name: 'mom_red' }, b = { id: 2, name: 'baller' }, c = { id: 3, name: 'builder' };
  assert.equal(city.say(a, 'hi', 1), true); assert.equal(city.say(b, 'hey1', 1), true); assert.equal(city.say(c, 'hey1', 1), false); assert.equal(city.say(c, 'ouch1', 1, true), true); await soon(); assert.equal(made.length, 3); assert.equal(a.mouth, 0);
  city.hush(a); assert.ok(made[0].off > 0); assert.equal('mouth' in a, false); city.say(a, 'ouch1', 1, true); await soon(); made[0].onended(); assert.equal(a.mouth, 0, 'the end of the old line leaves the new mouth alone');
}));
test('hit while the line is still loading: it is never said', () => quietly(async () => { const { made, city } = setup(), a = { id: 1, name: 'mom_red' }; city.say(a, 'hi', 1); city.hush(a); await soon(); assert.equal(made.length, 0); assert.equal(city.say(a, 'hey1', 1), true); }));
test('a line that comes more than a second late is dropped', () => quietly(async () => { const { ctx, made, city } = setup(); city.say({ id: 1, name: 'mom_red' }, 'hi', 1); ctx.currentTime = 1.5; await soon(); assert.equal(made.length, 0); }));
test('its lines are loaded once, all twelve', () => quietly(async (asked) => { const { city } = setup(), a = { id: 1, name: 'grandpa' }; city.prepare(a); city.prepare(a); await soon(); assert.equal(asked.length, VOICE_LINES.length); assert.equal(monkeyVoice('grandpa', 'up2'), 'voice_gus_up2'); }));
