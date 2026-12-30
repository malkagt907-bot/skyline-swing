import test from 'node:test';
import assert from 'node:assert/strict';
import { createMic } from '../src/voice/mic.js';

test('the microphone wakes up again by itself after the headset was taken off', async () => {
  let resumed = 0, ctx;
  const node = () => ({ connect() {}, disconnect() {}, fftSize: 1024, frequencyBinCount: 512, getFloatTimeDomainData() {}, getFloatFrequencyData() {} });
  globalThis.document = { createElement: () => ({ style: {} }), body: { appendChild() {} } };
  globalThis.AudioContext = class { constructor() { ctx = this; this.state = 'running'; this.sampleRate = 48000; } createAnalyser() { return node(); } createMediaStreamSource() { return node(); } resume() { resumed++; this.state = 'running'; return Promise.resolve(); } };
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { mediaDevices: { getUserMedia: async () => ({ getTracks: () => [{ stop() {} }] }) } } });
  const { CONFIG } = await import('../src/config.js'), cfg = CONFIG.voice, mic = createMic(cfg);
  await new Promise((r) => setTimeout(r, 5)); assert.equal(mic.state, 'on');
  for (let i = 0; i < 200; i++) mic.update(1 / 72);
  assert.equal(resumed, 0, 'left alone while it runs');
  for (const sleep of ['suspended', 'interrupted']) { ctx.state = sleep; const was = resumed; for (let i = 0; i < 36; i++) mic.update(1 / 72); assert.equal(resumed, was, 'not every picture'); for (let i = 0; i < 60; i++) mic.update(1 / 72); assert.equal(resumed, was + 1); assert.equal(ctx.state, 'running'); }
  mic.stop(); ctx.state = 'suspended'; for (let i = 0; i < 200; i++) mic.update(1 / 72); assert.equal(resumed, 2, 'off stays off');
});
