// v82: how the monkey's hand holds the 50 weapons (src/weapons/grips.js, written by tools/grips.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GRIPS } from '../src/weapons/grips.js';
import { WEAPONS } from '../src/weapons/specs.js';
import { CONFIG } from '../src/config.js';
import { createHandAnim, stepHandAnim, wallCurls } from '../src/render/handAnim.js';
import { readGlb, cloud, joints } from '../tools/grips.mjs';

const qrot = (q, v) => { const [x, y, z, w] = q, c = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], t = c([x, y, z], v).map((k) => 2 * k), u = c([x, y, z], t); return v.map((k, i) => k + w * t[i] + u[i]); };

test('all 50 weapons have a grip with sound numbers', () => {
  assert.deepEqual(Object.keys(GRIPS).sort(), Object.keys(WEAPONS).sort());
  for (const [n, g] of Object.entries(GRIPS)) {
    assert.equal(g.p.length, 3, n); assert.equal(g.c.length, 12, n); assert.equal(g.s.length, 4, n);
    assert.ok([...g.p, ...g.q, ...g.c, ...g.s].every(Number.isFinite), n);
    assert.ok(Math.abs(Math.hypot(...g.q) - 1) < 1e-3, n);
    assert.ok(g.c.every((a) => a >= -0.8 && a <= 1.6), n + ' joint bends');
  }
});

test('barrels and blades keep pointing the right way in the hand', () => {
  for (const [n, g] of Object.entries(GRIPS)) {
    assert.ok(qrot(g.q, [0, 1, 0])[2] > 0.9, n + ': top of the weapon on the thumb side');
    assert.ok(qrot(g.q, [0, 0, -1])[1] < -0.7, n + ': front where the fingers point');
  }
});

test('the fingers really touch the weapon: at least two of the three lie on it', () => {
  const models = readGlb(new URL('../assets/weapons/weapons.glb', import.meta.url));
  for (const [n, g] of Object.entries(GRIPS)) {
    const pts = cloud(models[n], 0.12, 0.005).map((p) => qrot(g.q, p.map((x) => x * (g.size || 1))).map((x, i) => (x + g.p[i]) / 0.9)); let on = 0;
    ['index', 'middle', 'pinky', 'thumb'].forEach((f, i) => { const J = joints(f, g.c.slice(i * 3, i * 3 + 3), g.s[i]); let d = 9; for (let k = 1; k < 4; k++) for (let t = 0; t <= 1; t += 0.5) { const a = J[k - 1].map((v, m) => v + (J[k][m] - v) * t); for (const p of pts) d = Math.min(d, Math.hypot(p[0] - a[0], p[1] - a[1], p[2] - a[2])); } if (d < 0.024) on++; });
    assert.ok(on >= 3, `${n}: only ${on} fingers on it`);
  }
});

test('a hand that holds a weapon takes its finger pose, and the pointer squeezes', () => {
  const wall = wallCurls(CONFIG.handAnim.wallBend, CONFIG.handAnim.wallTilt), a = createHandAnim(1), inp = { trigger: 0, grip: 1, web: false, tension: 0, grab: false, pose: GRIPS.glock, squeeze: 0 };
  for (let i = 0; i < 60; i++) stepHandAnim(a, inp, CONFIG, wall, 1 / 72);
  for (let k = 0; k < 12; k++) assert.ok(Math.abs(a.c[k] - GRIPS.glock.c[k]) < 0.02, 'joint ' + k);
  inp.squeeze = 0.16; for (let i = 0; i < 40; i++) stepHandAnim(a, inp, CONFIG, wall, 1 / 72);
  assert.ok(a.c[1] - GRIPS.glock.c[1] > 0.12);
  inp.pose = null; inp.grip = 0; inp.trigger = 1; let kick = 0; for (let i = 0; i < 20; i++) { stepHandAnim(a, inp, CONFIG, wall, 1 / 72); kick = Math.max(kick, Math.abs(a.kick)); }
  assert.ok(kick < 0.01, 'letting go with Trigger held plays no web shot');
});
