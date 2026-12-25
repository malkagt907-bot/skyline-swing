// The menu board: opens in front, stays when you turn, throw it away, settings.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { effectiveConfig } from '../src/physics/features.js';
import { createMenu, openMenu, rayOnBoard, onBoard, onHandle, handAtHandle, handleY, grab, letGo, drop, stepMenu, turn, isOpen } from '../src/ui/menuCore.js';
import { parts, partAt, press, toPicture, NOTE, W, H, TABS } from '../src/ui/menuPages.js';
import { clean, loadSettings, saveSettings, DEFAULTS } from '../src/ui/settings.js';
const C = CONFIG.menu, eye = { x: 0, y: 0.7, z: 0 }, O = { x: 0, y: 0, z: 0 }, Q = { x: 0, y: 0, z: 0, w: 1 }, floor = () => 0;
const opened = (look = { x: 0, y: 0, z: -1 }, room) => { const m = createMenu(); openMenu(m, eye, look, C, room); for (let i = 0; i < 40; i++) stepMenu(m, 1 / 72, null, floor, C); return m; };
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} ${b}`);

test('it opens in front of you, facing you, wherever you look', () => {
  for (const a of [0, 1, 2.5, -2]) {
    const look = { x: Math.sin(a), y: 0, z: -Math.cos(a) }, m = opened(look), d = { x: m.p.x - eye.x, y: m.p.y - eye.y, z: m.p.z - eye.z }, l = Math.hypot(d.x, d.y, d.z);
    near(Math.hypot(d.x, d.z), C.distance, 1e-9); assert.ok((d.x * look.x + d.z * look.z) / Math.hypot(d.x, d.z) > 0.999);
    const n = turn(m.q, { x: 0, y: 0, z: 1 }); near((n.x * d.x + n.y * d.y + n.z * d.z) / l, -1);
    const up = turn(m.q, { x: 0, y: 1, z: 0 }); assert.ok(up.y > 0.9); near(m.size, 1);
    const h = rayOnBoard(m, eye, d); near(h.x, 0); near(h.y, 0);
  }
  assert.ok(Math.abs(opened({ x: 0, y: 0, z: -1 }, 0.5).p.z) <= 0.5 - C.wallGap + 1e-9, 'a wall in front: closer');
  assert.ok(opened({ x: 0, y: -1, z: 0 }).p.z < 0, 'looking straight down still opens ahead');
});
test('it stays where it is while nobody holds it', () => { const m = opened(), p = { ...m.p }, q = { ...m.q }; for (let i = 0; i < 200; i++) stepMenu(m, 1 / 72, null, floor, C); assert.deepEqual(m.p, p); assert.deepEqual(m.q, q); });
test('pointing: left, right, up and down are where you see them; from behind it does nothing', () => {
  const m = opened(), right = rayOnBoard(m, eye, { x: 0.2, y: 0, z: -1 }), high = rayOnBoard(m, eye, { x: 0, y: 0.1, z: -1 });
  assert.ok(right.x > 0.1 && high.y > 0.1 && onBoard(right, C)); assert.ok(!onBoard(rayOnBoard(m, eye, { x: 1.5, y: 0, z: -1 }), C));
  assert.equal(rayOnBoard(m, { x: 0, y: 0.7, z: -3 }, { x: 0, y: 0, z: 1 }), null); assert.equal(rayOnBoard(m, eye, { x: 0, y: 0, z: 1 }), null);
  const p = toPicture({ x: -C.width / 2, y: C.height / 2 }, C); near(p.x, 0); near(p.y, 0);
});
const atHandle = (m) => { const o = turn(m.q, { x: 0, y: handleY(C), z: 0 }); return { x: m.p.x + o.x, y: m.p.y + o.y, z: m.p.z + o.z }; };
test('the handle: taken with the hand or by pointing at it, above the floor', () => {
  const m = opened(), p = atHandle(m); assert.ok(p.y > 0.05); assert.ok(handAtHandle(m, p, C)); assert.ok(!handAtHandle(m, { x: p.x, y: p.y, z: p.z + 0.4 }, C));
  const h = rayOnBoard(m, eye, { x: p.x - eye.x, y: p.y - eye.y, z: p.z - eye.z }); assert.ok(onHandle(h, C) && !onBoard(h, C));
});
/** Moves the hand at v (m/s) for 0.2 s with the board in it, then opens the hand. */
const haul = (v, body = O) => { const m = opened(), p = atHandle(m); grab(m, 1, { p, q: Q }); let q = p; for (let i = 0; i < 15; i++) { q = { x: q.x + v.x / 72, y: q.y + v.y / 72, z: q.z + v.z / 72 }; stepMenu(m, 1 / 72, { p: q, q: Q }, floor, C); } return { m, thrown: letGo(m, { x: 5, y: 10, z: 2 }, body, C) }; };
test('held it follows the hand; let go calmly it stays there', () => {
  const { m, thrown } = haul({ x: 0.3, y: 0.1, z: 0 }); assert.equal(thrown, false); assert.ok(isOpen(m) && m.hand === -1);
  near(m.p.x, opened().p.x + 0.3 * 15 / 72, 1e-9);
});
test('thrown it flies the way you threw it, lands once, lies flat and is gone', () => {
  const { m, thrown } = haul({ x: 0, y: 0.5, z: -3 }, { x: 1, y: 0, z: 0 }); assert.equal(thrown, true); assert.equal(m.mode, 'falling'); near(m.v.x, 1, 1e-6); assert.ok(m.v.z < -2.5);
  const z = m.p.z; let landed = 0, gone = 0, t = 0, flat = null;
  while (m.mode === 'falling' && t < 6) { const e = stepMenu(m, 1 / 72, null, () => 9, C); landed += e === 'landed'; if (m.landed) flat = turn(m.q, { x: 0, y: 0, z: 1 }); gone += e === 'gone'; t += 1 / 72; }
  assert.equal(landed, 1); assert.equal(gone, 1); assert.ok(m.p.z < z - 0.5 && m.p.y >= 9 && t < 3, `${t}`); assert.ok(flat.y > 0.95, `${flat.y}`);
});
test('thrown from a roof (far to fall) it is still gone soon', () => { const m = opened(); drop(m, { x: 0, y: 1, z: 0 }, { x: 0, y: 200, z: 0 }, C); let t = 0; while (m.mode !== 'closed' && t < 9) { stepMenu(m, 1 / 72, null, floor, C); t += 1 / 72; } assert.ok(t < C.fallMost + C.goneTime + 0.1); });

test('every part is on the board, none overlap, all are big enough to hit', () => {
  for (const [page] of TABS) { const list = parts(page); assert.ok(list.length > TABS.length || NOTE[page], page + ' is empty');
    for (const p of list) { assert.ok(p.x >= 0 && p.y >= 0 && p.x + p.w <= W && p.y + p.h <= H && p.h * C.height / H > 0.05, p.id); assert.equal(partAt(list, p.x + p.w / 2, p.y + p.h / 2), p); }
    for (const a of list) for (const b of list) assert.ok(a === b || a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y, a.id + ' ' + b.id); }
});
test('presses change what they say', () => {
  const s = clean(null), set = parts('settings'), of = (l, id) => l.find((p) => p.id === id), all = of(set, 'all');
  press(all, all.x, s); assert.equal(s.all, 0); press(all, all.x + all.w, s); assert.equal(s.all, 1);
  press(of(set, 'numbers'), 100, s); assert.equal(s.numbers, false);
  assert.deepEqual(press(of(set, 'tab:quests'), 0, s), { page: 'quests' });
});
test('settings are kept; a broken save or a blocked storage changes nothing', () => {
  const box = {}, st = { getItem: (k) => box[k] ?? null, setItem: (k, v) => { box[k] = v; } }; assert.deepEqual(loadSettings(st), DEFAULTS);
  saveSettings(st, { ...DEFAULTS, wind: 0.25, numbers: false }); assert.equal(loadSettings(st).wind, 0.25); assert.equal(loadSettings(st).numbers, false);
  assert.deepEqual(clean({ all: 'x', web: NaN, wind: 7, numbers: 1, evil: 2 }), { ...DEFAULTS, wind: 1 });
  const no = { getItem() { throw new Error(); }, setItem() { throw new Error(); } }; assert.deepEqual(loadSettings(no), DEFAULTS); assert.equal(saveSettings(no, DEFAULTS), false);
});
test('the untouched settings are the game as it was', () => { assert.equal(DEFAULTS.all, CONFIG.audioVolume); assert.equal(DEFAULTS.web, 1); assert.equal(DEFAULTS.wind, 1); });
test('the menu changes no movement number', () => { assert.deepEqual(effectiveConfig(CONFIG), { ...effectiveConfig({ ...CONFIG, features: { ...CONFIG.features, menu: false } }), features: CONFIG.features }); });
