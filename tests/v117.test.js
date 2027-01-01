// v117: circles on the long webs of the big city, no bungee under a low roof, the mark glides.
import test from 'node:test'; import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js'; import { featureOn } from '../src/physics/features.js'; import { PACE } from '../src/city/pace.js';
import { createGrid } from '../src/physics/collision.js'; import { createRig, createHand } from '../src/rig.js'; import { createWeb, attachWeb } from '../src/physics/web.js'; import { createSimState, runFrame } from '../src/physics/step.js';
const off = (k) => ({ ...CONFIG, features: { ...CONFIG.features, [k]: false } }), F = 1 / 72, B = (a, b, c, d, e, f) => ({ min: { x: a, y: b, z: c }, max: { x: d, y: e, z: f } });
function hold(cfg, { boxes, at, v, web, normal, sec }) {
  const grid = createGrid(boxes), rig = createRig({ x: at[0], y: at[1], z: at[2] }), hands = ['left', 'right'].map((s) => createHand(s, 3)), webs = [createWeb('left'), createWeb('right')], s = createSimState(rig, hands, webs, { grid, webs: grid, groundY: 0 }, cfg); s.headLocal.y = cfg.playerEyeHeight; Object.assign(rig.velocity, { x: v[0], y: v[1], z: v[2] }); s.webMode = true; Object.assign(s.headFwd, { x: 0, y: 0, z: -1 });
  const c = { x: at[0], y: at[1] + s.headLocal.y - cfg.chestOffset, z: at[2] }; attachWeb(webs[1], { x: web[0], y: web[1], z: web[2] }, c, s.cfg, 0, s.headLocal.y - cfg.chestOffset, { x: normal[0], y: normal[1], z: normal[2] }, rig.velocity, false, s.headFwd, grid);
  let around = 0, was = null, flips = 0, sign = 0; for (let t = 0; t < sec; t += F) { hands.forEach((h, i) => { h.connected = true; h.triggerDown = i === 1; Object.assign(h.gripPos, { x: i ? 0.25 : -0.25, y: i ? 0.8 : 0.4, z: -0.3 }); }); runFrame(s, F); const a = webs[1].anchor, q = Math.atan2(-(rig.position.z - a.z), -(rig.position.y + 0.4 - a.y)); if (was !== null) { const e = q - was; around += Math.atan2(Math.sin(e), Math.cos(e)); } was = q; const y = rig.velocity.y, k = y > 0.6 ? 1 : y < -0.6 ? -1 : 0; if (t > 1 && k && k !== sign) { if (sign) flips++; sign = k; } }
  return { around: Math.abs(around) * 57.3, flips };
}
test('switches: on, off in the old game', () => { for (const k of ['circleLong', 'smallPlace']) { assert.ok(featureOn(CONFIG, k), k); assert.ok(!featureOn({ ...CONFIG, v27Mode: true }, k), k); } });
test('a 50 m web in a street of towers, held: clearly further round than before', () => {
  const walls = [B(-40, 0, -400, -12, 120, 400), B(12, 0, -400, 40, 120, 400)], q = { boxes: walls, at: [0, 24, 0], v: [0, 0, -18], web: [12, 62, -28], normal: [-1, 0, 0], sec: 6 }, a = hold(CONFIG, q), b = hold(off('circleLong'), q); assert.ok(a.around > 200 && a.around > b.around + 30, JSON.stringify({ a, b }));
});
test('under a low roof (the mall) a held web does not throw you up and down', () => {
  const hall = [B(-30, 15, -30, 30, 18, 30), B(-32, 0, -32, -30, 18, 32), B(30, 0, -32, 32, 18, 32)]; let now = 0, before = 0; for (const [x, z] of [[4, -6], [-6, -3], [8, 2], [0, -9]]) { const q = { boxes: hall, at: [0, 2, 0], v: [0, 5, -5], web: [x, 15, z], normal: [0, -1, 0], sec: 6 }; now += hold(CONFIG, q).flips; before += hold(off('smallPlace'), q).flips; } assert.ok(now <= 8 && now < before * 0.6, `${before} -> ${now}`);
});
test('details never shrink below 72 % of their distance (things looked unfinished until you came close)', () => assert.ok(PACE.levels.every(([d]) => d >= 0.7)));
