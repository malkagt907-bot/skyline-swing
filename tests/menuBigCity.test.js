// The menu's map in the big city: the right world, the right heights, drawn little by little; and the bugs that were found there.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AREA, SIDE, TILT, ZOOMS, createMap, setWorld, whereYouAre, nameSpot, placeAt, drawOrder, toPoint, setZoom, lookAt, inArea, dragStart, dragEnd } from '../src/ui/mapCore.js';
import { PLAN } from '../src/ui/bigCity.js';
import { WALK } from '../src/city/places.js';
import { edge } from '../src/city/layout.js';
import { ground } from '../src/city/ground.js';
import { createMenu, triggerIsOurs } from '../src/ui/menuCore.js';

const NAMES = ['Park meadow', 'Fountain square', 'South towers', 'Train station', 'Shopping street', 'Building site', 'Beach', 'Harbour'];
const box = (x0, y0, z0, x1, y1, z1) => ({ min: { x: x0, y: y0, z: z0 }, max: { x: x1, y: y1, z: z1 } });
function big() {   // as main.js makes it: first from the houses the game has, then the plan comes
  const m = createMap({ x0: -500, x1: 500, z0: -500, z1: 500 }, [box(0, 0, 0, 20, 30, 20)], [{ name: 'Start', x: 0, z: 40, start: true, big: true }, ...WALK.filter((w) => NAMES.includes(w[0])).map((w) => ({ name: w[0], x: w[1][0], z: w[1][2], big: true }))]);
  setWorld(m, PLAN); return m;
}

test('the plan: every house stands on land and on the picture, every name is there', () => {
  assert.ok(PLAN.boxes.length > 1000 && PLAN.houses.length === PLAN.boxes.length); const r = PLAN.range;
  for (const { min: a, max: b } of PLAN.boxes) assert.ok(edge((a.x + b.x) / 2, (a.z + b.z) / 2) < 0 && a.x > r.x0 && b.x < r.x1 && a.z - b.y * TILT > r.z0 && b.z < r.z1);
  for (const s of PLAN.shapes) assert.ok([s.x0, s.x1, s.z0, s.z1].every(Number.isFinite)); assert.equal(big().places.length, 9);
  for (const p of big().places) assert.ok(p.x > r.x0 && p.x < r.x1 && p.z > r.z0 && p.z < r.z1, p.name);
});
test('Start is the roof you come up to, not the spot above the lobby', () => { const s = big().places[0]; assert.equal(s.z, PLAN.start.z); assert.ok(PLAN.boxes.some(({ min: a, max: b }) => s.x > a.x && s.x < b.x && s.z > a.z && s.z < b.z)); });
test('in the lobby the map shows the start; out on a bridge you are at the edge; in the city where you are', () => {
  const m = big(); let w = whereYouAre(m, 0, -200, 40); assert.ok(w.away); assert.equal(w.x, PLAN.start.x); w = whereYouAre(m, -1200, 20, 200); assert.ok(!w.away && w.x === PLAN.range.x0 + 8);
  w = whereYouAre(m, 34, 12, 118); assert.deepEqual([w.x, w.y, w.z, w.away], [34, 12, 118, false]); w = whereYouAre(createMap({ x0: -9, x1: 9, z0: -9, z1: 9 }), 0, -900, 0); assert.equal(w.away, false, 'a city without a lobby');
});
test('a mark knows the height of the ground there', () => {
  const m = big(); for (const [x, z] of [[34, 118], [-620, 20], [114, -126], [-60, -60]]) { const p = placeAt(m, x, z - ground(x, z) * TILT); assert.ok(Math.abs(p.foot - ground(p.x, p.z)) < 0.2 && p.y === p.foot, `${x} ${z}`); }
  const h = PLAN.boxes[0], p = placeAt(m, (h.min.x + h.max.x) / 2, (h.min.z + h.max.z) / 2 - h.max.y * TILT); assert.equal(p.y, h.max.y); assert.ok(p.foot < 1);
  setZoom(m, 3); lookAt(m, 114, -126); const q = toPoint(m, 114, -126, {}, ground(114, -126)); dragStart(m, q.x, q.y); assert.equal(dragEnd(m), 'mark'); const back = toPoint(m, m.mark.x, m.mark.z, {}, m.mark.y); assert.ok(Math.hypot(back.x - q.x, back.y - q.y) < 1e-6);
});
test('names are written whole, inside the map and not under the buttons', () => {
  const m = big(), half = 130, R = AREA.x + AREA.w; let n = 0;
  for (let s = 0; s < ZOOMS; s++) for (const c of m.places) for (const dx of [-300, 0, 300]) { setZoom(m, s); lookAt(m, c.x + dx / m.view.zoom, c.z); for (const p of m.places) {
    const q = nameSpot(m, p, half); if (!q) { assert.ok(!inArea(toPoint(m, p.x, p.z), 4)); continue; } n++; assert.ok(q.at - half >= AREA.x && q.at + half <= R && q.top >= AREA.y + 20 && q.top <= AREA.y + AREA.h - 20); if (q.top < AREA.y + 354) assert.ok(q.at + half <= R - SIDE + 1);
  } } assert.ok(n > 100);
});
test('what covers what is worked out quickly, also for a thousand houses with things on their roofs', () => {
  const l = []; for (let i = 0; i < 1500; i++) { const x = (i % 50) * 30, z = Math.floor(i / 50) * 30, h = 20 + (i * 7) % 90; l.push(box(x, 0, z, x + 20, h, z + 20), box(x + 4, h, z + 4, x + 9, h + 5, z + 9)); }
  const t = performance.now(), o = drawOrder(l); assert.ok(performance.now() - t < 150); assert.equal(new Set(o).size, l.length); for (let k = 0; k < o.length; k++) if (o[k] % 2) assert.equal(o[k - 1], o[k] - 1);
});

test('the picture is drawn little by little, and sharp pieces when you look closely', async () => {
  let parts = 0, flushed = 0; const ctx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : k === 'measureText' ? () => ({ width: 100 }) : k === 'createPattern' ? () => ({}) : k === 'getImageData' ? () => { flushed++; } : k === 'fill' || k === 'stroke' ? () => { parts++; } : () => {}), set: (t, k, v) => { t[k] = v; return true; } });
  const was = globalThis.document; globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) };
  try {
    const { createWorldPicture, paintMap } = await import('../src/ui/mapPicture.js'), later = createWorldPicture([], {}, undefined); assert.equal(await later.plan, PLAN);
    const p = createWorldPicture(PLAN.boxes, PLAN.range, PLAN); assert.equal(p.done, false); let n = 0; while (!p.done && n < 3000) { parts = 0; flushed = 0; p.work(50, 16); assert.ok(flushed > 0, 'really painted now'); assert.ok(parts < 400, 'in one go: ' + parts); n++; } assert.ok(p.done && n > 100);
    const m = big(); setZoom(m, 3); lookAt(m, 0, -300); paintMap(ctx, m, p); for (let i = 0; i < 4000; i++) p.work(50, 16); const k = p.pieces.size; assert.ok(k >= 6 && k <= 20, String(k)); assert.equal(p.work(), false, 'then it rests');
    for (let i = 0; i < 6; i++) { lookAt(m, 0, i * 200); paintMap(ctx, m, p); for (let j = 0; j < 3000; j++) p.work(50, 16); } assert.ok(p.pieces.size <= 20, 'old pieces are given back'); setZoom(m, 1); paintMap(ctx, m, p); assert.equal(p.work(), false);
  } finally { globalThis.document = was; }
});
test('a Trigger pressed on the board stays the board\'s until it is let go (the gun in your hand does not fire when the board falls)', () => {
  createMenu(); const b = [false, false], h = { connected: true, triggerDown: true, triggerPressed: true }; assert.equal(triggerIsOurs(b, 1, h), false, 'pressed beside the board'); assert.equal(triggerIsOurs(b, 1, h, true), true);
  h.triggerPressed = false; assert.equal(triggerIsOurs(b, 1, h), true); h.triggerDown = false; assert.equal(triggerIsOurs(b, 1, h), false); h.triggerDown = true; assert.equal(triggerIsOurs(b, 1, h, true), false, 'only a new press on it'); b[0] = true; assert.equal(triggerIsOurs(b, 0, { connected: false, triggerDown: true }), false);
});
