import test from 'node:test';
import assert from 'node:assert/strict';
import { createHandAnim, stepHandAnim, wallCurls, fingerPoints, wallHeight } from '../src/render/handAnim.js';
import { FINGERS } from '../src/render/handSculpt.js';
import { CONFIG } from '../src/config.js';

const P = CONFIG.handAnim, wall = wallCurls(P.wallBend, P.wallTilt);
const idle = { trigger: 0, grip: 0, web: false, tension: 0, grab: false };
const run = (a, inp, s, fps = 72) => { for (let i = 0; i < Math.round(s * fps); i++) stepHandAnim(a, { ...idle, ...inp }, CONFIG, wall, 1 / fps); return a; };
const bend = (a, f) => a.c[f * 3] + a.c[f * 3 + 1] + a.c[f * 3 + 2];

test('trigger: web-shooting pose first, then the whole hand closes on the web, release opens it', () => {
  for (const fps of [36, 72, 120]) {
    const a = run(createHandAnim(), {}, 1, fps);
    run(a, { trigger: 1, web: true }, P.shootTime, fps);
    assert.ok(bend(a, 0) < 0.9 && bend(a, 1) > 1.8, `index out, middle in at ${fps}: ${bend(a, 0)} ${bend(a, 1)}`);
    assert.ok(a.hold < 0.2);
    run(a, { trigger: 1, web: true }, 0.35, fps);
    for (let f = 0; f < 3; f++) assert.ok(bend(a, f) > 2.4, 'closed on the web');
    assert.ok(a.hold > 0.95);
    run(a, {}, 0.12, fps);
    for (let f = 0; f < 3; f++) assert.ok(bend(a, f) < 0.8, 'open after letting go');
    run(a, {}, 0.6, fps); assert.ok(a.hold < 0.01 && Math.abs(a.kick) < 0.02);
  }
});
test('a web that lets go by itself opens the hand although the trigger is still held; a miss shows the shooting pose, then the pointer closes', () => {
  const a = run(createHandAnim(), { trigger: 1, web: true }, 0.6);
  run(a, { trigger: 1 }, 0.5); assert.ok(bend(a, 1) < 1.3);
  const b = run(createHandAnim(), { trigger: 1 }, 0.2); assert.ok(bend(b, 0) < 0.4 && bend(b, 1) > 2.5);
  run(b, { trigger: 1 }, 0.4); assert.ok(bend(b, 0) > 3 && bend(b, 1) < 1.3);
});
test('wall grab: fingertips on the wall, nothing else inside it, hand there within 0.15 s', () => {
  ['index', 'middle', 'pinky', 'thumb'].forEach((n, f) => {
    const p = fingerPoints(n, wall.slice(f * 3, f * 3 + 3)), r = FINGERS[n].r;
    assert.ok(Math.abs(wallHeight(p[3], P.wallTilt) - r[1]) < 0.005, n + ' tip ' + wallHeight(p[3], P.wallTilt));
    for (let j = 1; j < 3; j++) assert.ok(wallHeight(p[j], P.wallTilt) > r[1] - 0.004, n + ' joint ' + j);
  });
  const a = run(createHandAnim(), { grip: 1, grab: true }, 0.15); assert.ok(a.wall > 0.97);
  run(a, { grip: 1 }, 0.4); assert.ok(a.wall === 0 || a.wall < 0.01); assert.ok(bend(a, 1) > 3, 'fist again');
});
test('idle life is small, and never explodes after a long frame', () => {
  const a = run(createHandAnim(), {}, 1); let lo = 9, hi = -9;
  for (let i = 0; i < 2000; i++) { stepHandAnim(a, idle, CONFIG, wall, 1 / 72); lo = Math.min(lo, bend(a, 1)); hi = Math.max(hi, bend(a, 1)); }
  assert.ok(hi - lo > 0.05 && hi - lo < 1, 'range ' + (hi - lo));
  stepHandAnim(a, { ...idle, trigger: 1 }, CONFIG, wall, 0.1); assert.ok(a.c.every((x) => Math.abs(x) < 4));
});
test('finger controls: Grip = middle + pinky, Trigger = pointer, A / X = thumb, each on its own', () => {
  const shut = (inp) => { const a = run(createHandAnim(), inp, 0.6); return [0, 1, 2, 3].map((f) => bend(a, f) > (f === 3 ? 1.6 : 3)).join(); };
  assert.equal(shut({}), 'false,false,false,false', 'open');
  assert.equal(shut({ grip: 1 }), 'false,true,true,false', 'Grip');
  assert.equal(shut({ trigger: 0.45 }), 'true,false,false,false', 'Trigger, before a web fires');
  assert.equal(shut({ thumb: 1 }), 'false,false,false,true', 'A / X');
  assert.equal(shut({ grip: 1, thumb: 1 }), 'false,true,true,true', 'pointing');
  assert.equal(shut({ grip: 1, trigger: 1, thumb: 1 }), 'true,true,true,true', 'fist');
  for (const like of [{ grip: 1, indexTouch: 1 }, { grip: 1, trigger: 0.45 }, { grip: 1, trigger: 1 }]) assert.equal(shut(like), 'true,true,true,false', 'thumbs up');
  const a = run(createHandAnim(), { grip: 1, indexTouch: 1 }, 0.6); assert.ok(bend(a, 3) < -0.7, 'the thumb sticks up');
  run(a, { grip: 1, trigger: 1 }, 0.05); assert.ok(Math.abs(a.kick) < 0.02, 'a like has no recoil');
});
test('a web or a wall wins over the finger controls', () => {
  const a = run(createHandAnim(), { trigger: 1, web: true, grip: 1 }, 0.6); for (let f = 0; f < 4; f++) assert.ok(bend(a, f) > (f === 3 ? 1.8 : 3), 'holds the web ' + f);
  const b = run(createHandAnim(), { grip: 1, grab: true, thumb: 1, indexTouch: 1 }, 0.6); for (let k = 0; k < 12; k++) assert.ok(Math.abs(b.c[k] - wall[k]) < 0.02);
});
test('thumb resting on the button moves only a tiny bit, pressing it folds it (open hand and like)', () => {
  for (const base of [{}, { grip: 1, indexTouch: 1 }]) {
    const at = (thumb) => bend(run(createHandAnim(), { ...base, thumb }, 0.6), 3), off = at(0), rest = at(P.thumbRest), press = at(1);
    assert.ok(rest - off > 0.08 && rest - off < 0.25 * (press - off), `${off} ${rest} ${press}`); assert.ok(press > 2);
  }
});
