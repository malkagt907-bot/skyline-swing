// v51 (user, Quest video 2026-12-20 15:58): hanging dead still in mid-air on a sideways web; hard to stay in the middle; the pull is late.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { runFrame } from '../src/physics/step.js';
import { hangStats } from './v51cases.mjs';
import { start, shootWeb, chestOf, holdStats } from './v50cases.mjs';

const F = 1 / 72, OFF = { ...CONFIG, features: { ...CONFIG.features, hangSwing: false, middleLook: false, pullQuick: false, swingCarry: false } };
const OFF51 = { ...OFF, features: { ...OFF.features, pullReal: false } };

test('hangSwing: holding a web 10 s you no longer hang still in mid-air, looking ahead or at the web (v50: 240 of 276)', () => {
  const before = hangStats(OFF);
  assert.ok(before.fake1 > 200, JSON.stringify(before));
  for (const eyes of [false, true]) {
    const now = hangStats(CONFIG, 10, 3, eyes), t = JSON.stringify({ eyes, now });
    assert.ok(now.fake1 <= 20 && now.street === 0 && now.jump === 0 && now.g8 <= before.g8 && now.speed > before.speed + 0.8, t);
    if (eyes) assert.ok(now.toWeb < 10, 'looking at it swings you back over to the web: ' + t);
  }
});

test('hangSwing: looking ahead, a held web still never drags you back or drops you (the v50 promise)', () => {
  const r = holdStats(CONFIG);
  assert.ok(r.back5 === 0 && r.street === 0, JSON.stringify(r));
});

test('middleLook: drifting at a wall, look down the street + web that wall = you swing down the street, not into the wall', () => {
  const run = (cfg) => { let n = 0, wall = 0; const fwd = [];
    for (const side of [1, -1]) for (const sp of [4, 7]) for (const yaw of [20, 40]) for (const pitch of [20, 35, 50]) for (const x of [-4, 0]) {
      const s = start(cfg, { map: 'arena', x: x * side, y: 18, z: -20, sp: 0 }); s.rig.velocity.x = sp * side; s.rig.velocity.z = 0;
      if (!shootWeb(s, side > 0 ? 1 : 0, yaw * side, pitch)) continue;
      n++; let hit = false; for (let t = 0; t < 2; t += F) { runFrame(s, F); if (s.wallTouch) hit = true; } if (hit) wall++; fwd.push(-20 - s.rig.position.z); }
    return { n, wall, fwd: fwd.sort((a, b) => a - b)[fwd.length >> 1] }; };
  const now = run(CONFIG), before = run(OFF), t = JSON.stringify({ now, before });
  assert.ok(before.wall > before.n * 0.6 && now.wall < now.n * 0.25 && now.fwd > before.fwd, t);
});

test('pullQuick: in the air a pull starts ≥ 25 ms sooner; two hands up to 40 ms apart still count as one two-hand pull', () => {
  const fire = (cfg, lag) => { const s = start(cfg, { map: 'arena', x: 0, y: 24, z: -20, sp: 12 }), on = lag == null ? [1] : [0, 1];
    for (const i of on) assert.ok(shootWeb(s, i, i ? 35 : -35, 25)); for (let t = 0; t < 0.4; t += F) runFrame(s, F);
    for (let k = 0; k < 30; k++) { for (const i of on) { const j = k - (i ? 0 : lag || 0); if (j >= 0 && j < 18) { const c = chestOf(s), a = s.webs[i].visualAnchor, l = Math.hypot(a.x - c.x, a.y - c.y, a.z - c.z), m = Math.sin(Math.PI * (j + 0.5) / 18) * 3 * F / l, g = s.hands[i].gripPos; if (s.webs[i].active) { g.x -= (a.x - c.x) * m; g.y -= (a.y - c.y) * m; g.z -= (a.z - c.z) * m; } } }
      runFrame(s, F); if (s.zipEvent >= 0) return { ms: k * F * 1000, ev: s.zipEvent }; } return { ms: 999 }; };
  const now = fire(CONFIG), before = fire(OFF);
  assert.ok(now.ms <= before.ms - 25, `${now.ms} ms (v50 ${before.ms})`);
  for (const lag of [0, 1, 2, 3]) assert.equal(fire(CONFIG, lag).ev, 2, `hands ${lag} frames apart`);
});

test('pullReal: turning your body fast with a web on is not a pull (v50: it let your web go and jolted you); an arm pull while turning still is', () => {
  const turn = (cfg, { rate, arm = 0, dir = 1 }) => { const s = start(cfg, { map: 'arena', x: 0, y: 24, z: -20, sp: 12 });
    assert.ok(shootWeb(s, 1, 30, 30)); for (let t = 0; t < 0.4; t += F) runFrame(s, F);
    const g = s.hands[1].gripPos, b = { ...g }; let pulled = 0;
    for (let k = 0; k < 22; k++) { const a = dir * rate * Math.PI / 180 * (k + 1) * F, c = Math.cos(a), q = Math.sin(a), r = 1 - (arm && k > 4 ? Math.min(0.8, arm * (k - 4) * F / Math.hypot(b.x, b.z)) : 0);
      g.x = (b.x * c - b.z * q) * r; g.z = (b.x * q + b.z * c) * r; s.headFwd.x = q; s.headFwd.z = -c; runFrame(s, F); if (s.zipEvent >= 0) pulled = 1; } return pulled; };
  let before = 0; for (const rate of [150, 250, 350]) for (const dir of [1, -1]) { before += turn(OFF51, { rate, dir }); assert.equal(turn(CONFIG, { rate, dir }), 0, `turning ${rate * dir}°/s pulled`); }
  assert.ok(before >= 2, `before: ${before} of 6 turns pulled`);
  assert.equal(turn(CONFIG, { rate: 150, arm: 3 }), 1, 'a real arm pull while turning');
});
