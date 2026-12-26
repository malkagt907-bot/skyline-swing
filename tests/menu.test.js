// The menu board: opens in front, stays when you turn, throw it away, settings.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createAudio } from '../src/audio.js';
import { createAudio as createSynth } from '../src/audioSynth.js';
import { CONFIG } from '../src/config.js';
import { effectiveConfig } from '../src/physics/features.js';
import { createMenu, openMenu, rayOnBoard, onBoard, onHandle, handAtHandle, handleY, grab, letGo, drop, stepMenu, turn, isOpen, roomFor, weaponSpot } from '../src/ui/menuCore.js';
import { parts, partAt, press, takes, SETS, toPicture, NOTE, W, H, TABS } from '../src/ui/menuPages.js';
import { clean, loadSettings, saveSettings, heard, DEFAULTS, SOUNDS } from '../src/ui/settings.js';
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
const haul = (v, body = O) => { const m = opened(), p = atHandle(m); grab(m, 1, { p, q: Q }, C); let q = p; for (let i = 0; i < 15; i++) { q = { x: q.x + v.x / 72, y: q.y + v.y / 72, z: q.z + v.z / 72 }; stepMenu(m, 1 / 72, { p: q, q: Q }, floor, C); } return { m, thrown: letGo(m, { x: 5, y: 10, z: 2 }, body, C) }; };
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

const ALL = SOUNDS.map(([id]) => id), pages = [...TABS.map(([page]) => [page]), ...SETS.flatMap(([group]) => [ALL, ['all', 'web', 'wind', 'weapons']].map((sounds) => ['settings', false, undefined, { group, sounds }]))];
test('every part is on the board, none overlap, all are big enough to hit', () => {
  for (const [page, ...more] of pages) { const list = parts(page, ...more); assert.ok(list.length > TABS.length || NOTE[page], page + ' is empty');
    for (const p of list) { assert.ok(p.x >= 0 && p.y >= 0 && p.x + p.w <= W && p.y + p.h <= H && p.h * C.height / H / C.distance > 0.045, p.id); assert.equal(partAt(list, p.x + p.w / 2, p.y + p.h / 2), p); }
    assert.ok(list.some((p) => p.type === 'close' && p.w * C.width / W > 0.08), 'every page can be closed');
    for (const a of list) for (const b of list) assert.ok(a === b || a.type === 'map' || b.type === 'map' || a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y, a.id + ' ' + b.id); }
});
test('presses change what they say', () => {
  const s = clean(null), set = parts('settings'), of = (l, id) => l.find((p) => p.id === id), all = of(set, 'all');
  press(all, all.x, s); assert.equal(s.all, 0); press(all, all.x + all.w, s); assert.equal(s.all, 1);
  const game = parts('settings', false, undefined, { group: 'game', sounds: ALL }), hand = of(game, 'hand'), left = hand.options[0], right = hand.options[1];
  press(of(game, 'numbers'), 700, s); assert.equal(s.numbers, false); press(of(game, 'buzz'), of(game, 'buzz').from, s); assert.equal(s.buzz, 0);
  assert.equal(s.hand, 'right'); press(hand, left.x + 5, s); assert.equal(s.hand, 'left'); press(hand, right.x + 5, s); assert.equal(s.hand, 'right');
  assert.deepEqual(press(of(set, 'set:game'), 0, s), { group: 'game' });
  assert.deepEqual(press(of(set, 'tab:quests'), 0, s), { page: 'quests' });
});
test('a press on the words of a row changes nothing (it must not switch the sound off)', () => {
  for (const [group] of SETS) for (const p of parts('settings', false, undefined, { group, sounds: ALL })) if (p.type === 'slider' || p.type === 'choice') { assert.equal(takes(p, p.x + 40), false, p.id); assert.equal(takes(p, p.type === 'slider' ? p.from : p.options[1].x + 9), true, p.id); }
});
test('back to normal: only the settings you see', () => {
  const s = clean({ all: 0.1, wind: 0, hand: 'left', numbers: false, buzz: 0.2 }), l = parts('settings', false, undefined, { group: 'sound', sounds: ALL }), g = parts('settings', false, undefined, { group: 'game', sounds: ALL }), of = (list) => list.find((p) => p.id === 'normal');
  press(of(l), 0, s, l); assert.deepEqual(s, { ...DEFAULTS, hand: 'left', numbers: false, buzz: 0.2 }); press(of(g), 0, s, g); assert.deepEqual(s, DEFAULTS);
});
test('only volumes that can be heard are shown: now, and with the sound chat\'s groups', () => {
  const shown = (a) => heard((id) => (id === 'weapons' ? true : a.setVolume(id, 1) !== false), C.noSoundYet);
  assert.deepEqual(shown(createAudio()), ['all', 'web', 'wind', 'touch', 'city', 'people', 'weapons']); assert.deepEqual(shown(createSynth()), ['all', 'web', 'wind', 'weapons']);
  assert.deepEqual(heard(() => true, C.noSoundYet), ['all', 'web', 'wind', 'touch', 'city', 'people', 'weapons']); assert.deepEqual(heard(() => true), ALL);
});
test('settings saved by v81 / v82 stay as loud as they were; a new save is read as it is', () => {
  const st = (o) => ({ getItem: () => JSON.stringify(o) }); assert.equal(loadSettings(st({ all: 0.8 })).all, 1); assert.equal(loadSettings(st({ all: 0.4, wind: 0.5 })).all, 0.5); assert.equal(loadSettings(st({ all: 0.4, wind: 0.5 })).wind, 0.5); assert.equal(loadSettings(st({ all: 1 })).all, 1); assert.equal(loadSettings(st({ all: 0 })).all, 0);
  const box = {}; saveSettings({ setItem: (k, v) => { box.v = v; } }, { ...DEFAULTS, all: 0.4, hand: 'left' }); const back = loadSettings({ getItem: () => box.v }); assert.equal(back.all, 0.4); assert.equal(back.hand, 'left'); assert.equal(clean({ hand: 'nose' }).hand, 'right');
});
test('it is a comfortable way off and looks as big as the first small board', () => { assert.ok(C.distance >= 0.75 && C.distance <= 0.9); assert.ok(C.width / C.distance >= 0.74 / 0.62 * 0.98); near(C.width / C.height, W / H, 0.003); });
test('the X closes, and nothing else changes', () => { const s = clean(null), l = parts('settings'); assert.deepEqual(press(l.find((p) => p.type === 'close'), 0, s, l), { close: true }); assert.deepEqual(s, DEFAULTS); });
test('the handle is where a real arm reaches it, standing still', () => {   // the shoulder is about 0.2 m under the eyes and 0.17 m to the side; shoulder to grip about 0.62 m
  for (const s of [-1, 1]) { const m = opened(), sh = { x: 0.17 * s, y: eye.y - 0.2, z: 0 }, o = turn(m.q, { x: C.handleLength / 2 * 0.6 * s, y: handleY(C), z: 0 }), d = { x: m.p.x + o.x - sh.x, y: m.p.y + o.y - sh.y, z: m.p.z + o.z - sh.z }, l = Math.hypot(d.x, d.y, d.z), k = Math.min(1, 0.62 / l); assert.ok(handAtHandle(m, { x: sh.x + d.x * k, y: sh.y + d.y * k, z: sh.z + d.z * k }, C), String(l)); }
});
test('near a wall it comes closer, smaller by the same share, and no corner is in the wall', () => {
  const look = { x: 0, y: 0, z: -1 };
  for (const wall of [0.3, 0.5, 0.8, 1.2, 9]) for (const side of [0.3, 0.8, 9]) {   // a wall ahead at z = -wall, one to the right at x = side
    const cast = (d, far) => { const t = Math.min(d.z < 0 ? wall / -d.z : 1e9, d.x > 0 ? side / d.x : 1e9); return t <= far ? t : Infinity; }, m = opened(look, roomFor(eye, look, C, cast)), far = Math.hypot(m.p.x - eye.x, m.p.z - eye.z);
    near(far / C.distance, m.fit); if (wall === 9 && side === 9) near(m.fit, 1);
    if (Math.min(wall, side) >= 0.5) for (const x of [-0.5, 0.5]) for (const y of [-0.5, 0.5]) { const o = turn(m.q, { x: x * C.width * m.fit, y: y * C.height * m.fit, z: 0 }); assert.ok(m.p.z + o.z > -wall && m.p.x + o.x < side, `${wall} ${side}`); }
    const o = turn(m.q, { x: C.width / 2 * m.fit * 0.99, y: 0, z: 0 }), h = rayOnBoard(m, eye, { x: m.p.x + o.x - eye.x, y: m.p.y + o.y - eye.y, z: m.p.z + o.z - eye.z }); near(h.x, C.width / 2 * 0.99, 1e-6);
    const k = turn(m.q, { x: 0, y: handleY(C) * m.fit, z: 0 }); assert.ok(handAtHandle(m, { x: m.p.x + k.x, y: m.p.y + k.y, z: m.p.z + k.z }, C));
  }
});
test('a weapon appears in reach on the side of your main hand, not in front of the board, and never in a wall', () => {
  for (const a of [0, 1.3, -2.4]) for (const side of ['left', 'right']) {
    const look = { x: Math.sin(a), y: 0, z: -Math.cos(a) }, m = opened(look), { p } = weaponSpot(m, eye, look, side, C), d = { x: p.x - eye.x, y: p.y - eye.y, z: p.z - eye.z }, out = d.x * Math.cos(a) + d.z * Math.sin(a);
    assert.ok(Math.hypot(d.x, d.y, d.z) < 0.7); assert.ok(side === 'left' ? out < -0.3 : out > 0.3, side); const h = rayOnBoard(m, eye, d); assert.ok(!onBoard(h, C));
    const near2 = weaponSpot(m, eye, look, side, C, () => 0.6).p; assert.ok(Math.hypot(near2.x - eye.x, near2.y - eye.y, near2.z - eye.z) <= 0.6 - C.weaponGap + 1e-9);
  }
});
test('held far out by pointing, a small turn of the wrist is no throw; a real swing is', () => {
  const swing = (rad) => { const m = opened(), hand = { x: 0.2, y: 0.4, z: -0.3 }; grab(m, 1, { p: hand, q: Q }, C); for (let i = 1; i <= 15; i++) { const a = rad * i / 72 / 2; stepMenu(m, 1 / 72, { p: hand, q: { x: 0, y: Math.sin(a), z: 0, w: Math.cos(a) } }, floor, C); } return letGo(m, O, O, C); };
  assert.equal(swing(1.5), false); assert.equal(swing(6), true);
});
test('settings are kept; a broken save or a blocked storage changes nothing', () => {
  const box = {}, st = { getItem: (k) => box[k] ?? null, setItem: (k, v) => { box[k] = v; } }; assert.deepEqual(loadSettings(st), DEFAULTS);
  saveSettings(st, { ...DEFAULTS, wind: 0.25, numbers: false }); assert.equal(loadSettings(st).wind, 0.25); assert.equal(loadSettings(st).numbers, false);
  assert.deepEqual(clean({ all: 'x', web: NaN, wind: 7, numbers: 1, evil: 2 }), { ...DEFAULTS, wind: 1 });
  const no = { getItem() { throw new Error(); }, setItem() { throw new Error(); } }; assert.deepEqual(loadSettings(no), DEFAULTS); assert.equal(saveSettings(no, DEFAULTS), false);
});
test('the untouched settings are the game as it was', () => { for (const id of ALL) assert.equal(DEFAULTS[id], 1); assert.equal(CONFIG.audioVolume, 0.8); assert.equal(DEFAULTS.buzz, CONFIG.hapticsStrength); assert.equal(DEFAULTS.numbers, CONFIG.hudVisibleByDefault); });
test('the menu changes no movement number', () => { assert.deepEqual(effectiveConfig(CONFIG), { ...effectiveConfig({ ...CONFIG, features: { ...CONFIG.features, menu: false } }), features: CONFIG.features }); });
