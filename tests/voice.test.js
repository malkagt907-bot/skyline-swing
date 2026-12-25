import test from 'node:test';
import assert from 'node:assert/strict';
import { createVoice, stepVoice } from '../src/voice/voice.js';
import { createFace, stepFace } from '../src/render/faceAnim.js';
import { CONFIG } from '../src/config.js';

const V = CONFIG.voice, amp = (db) => 10 ** (db / 20);
// talking = syllables 4 per second, `db` loud at their peak, over room noise
function talk(v, f, db, s, { fps = 72, noise = -65, high = 0.1 } = {}) {
  const out = { jaw: 0, smile: 0, eyesMax: 0, eyesMin: 9, talked: 0, loud: 0 }, n = Math.round(s * fps);
  for (let i = 0; i < n; i++) {
    const syl = db === null ? 0 : amp(db) * Math.max(0, Math.sin(i / fps * 4 * Math.PI * 2)) ** 0.7;
    stepVoice(v, amp(noise) + syl, 1, high, V, 1 / fps); stepFace(f, v, CONFIG.face, 1 / fps);
    if (i > n / 2) { out.jaw = Math.max(out.jaw, f.jaw); out.smile = Math.max(out.smile, f.smile); out.eyesMax = Math.max(out.eyesMax, f.eyes); out.eyesMin = Math.min(out.eyesMin, f.eyes); out.talked += v.talking ? 2 / n : 0; out.loud = Math.max(out.loud, v.loud); }
  }
  return out;
}
test('silence and room noise: the mouth stays shut', () => {
  for (const noise of [-75, -60, -50, -42]) { const v = createVoice(), f = createFace(); talk(v, f, null, 4, { noise }); const o = talk(v, f, null, 2, { noise }); assert.ok(o.jaw < 0.02 && o.talked === 0, `noise ${noise}: ${o.jaw}`); }
});
test('talking moves the mouth, louder = wider, on a quiet and on a loud microphone, at any frame rate', () => {
  for (const base of [-40, -30, -20]) for (const fps of [36, 72, 120]) {
    const v = createVoice(), f = createFace(); talk(v, f, base, 6, { fps });
    const mid = talk(v, f, base, 3, { fps }), hush = talk(v, f, base - 11, 1.5, { fps }), shout = talk(v, f, base + 14, 1.5, { fps }), tag = ` mic ${base}, ${fps} fps`;
    assert.ok(mid.talked > 0.95, 'talking' + tag);
    assert.ok(hush.jaw > 0.05 && hush.jaw < mid.jaw - 0.1 && mid.jaw < shout.jaw - 0.15, `jaw ${hush.jaw} < ${mid.jaw} < ${shout.jaw}` + tag);
    assert.ok(mid.smile > 0.35, 'happy ' + mid.smile + tag);
    assert.ok(shout.eyesMax > 1.08 && mid.eyesMax < 1.05, 'big eyes only when shouting' + tag);
    talk(v, f, null, 0.5, { fps }); assert.ok(f.jaw < 0.03, 'shut after talking' + tag);
  }
});
test('the smile stays a moment after talking, then a calm face', () => {
  const v = createVoice(), f = createFace(); talk(v, f, -30, 5);
  talk(v, f, null, 0.5); assert.ok(f.smile > 0.2, 'still smiling ' + f.smile);
  talk(v, f, null, 8); assert.ok(Math.abs(f.smile) < 0.03 && Math.abs(f.eyes - 1) < 0.02);
});
test('one short knock (hand on a wall) is not talking', () => {
  const v = createVoice(), f = createFace(); talk(v, f, null, 2);
  stepVoice(v, 0.5, 1, 1, V, 1 / 72); assert.equal(v.talking, false);
  let max = 0; for (let i = 0; i < 30; i++) { stepVoice(v, amp(-65), 1, 1, V, 1 / 72); stepFace(f, v, CONFIG.face, 1 / 72); max = Math.max(max, f.jaw); } assert.ok(max < 0.02);
});
test('"oo" makes a round mouth, "ee" a wide one; nothing breaks without a microphone or after a long frame', () => {
  const v = createVoice(), f = createFace(), r = (high) => { const vv = createVoice(), ff = createFace(); talk(vv, ff, -30, 3.06, { high }); return ff; };
  assert.ok(r(0.0005).round > 0.4 && r(0.6).round < 0.05 && r(0.6).smile > r(0.0005).smile);
  stepFace(f, null, CONFIG.face, 0.5); stepVoice(v, 0, 0, 0, V, 0.1); assert.ok(Object.values(f).every((x) => typeof x === 'object' || Number.isFinite(x)) && f.jaw === 0);
});
