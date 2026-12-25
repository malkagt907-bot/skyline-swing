// The map page: what you see, pushing it along, zooming, your mark.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cityBoxes } from '../src/world/testCity.js';
import { AREA, ZOOMS, createMap, rangeOf, lookAt, setZoom, toPoint, toWorld, inArea, dragStart, dragTo, dragEnd, farText } from '../src/ui/mapCore.js';
import { parts, partAt } from '../src/ui/menuPages.js';
const range = rangeOf(cityBoxes()), fresh = () => createMap(range), mid = { x: AREA.x + AREA.w / 2, y: AREA.y + AREA.h / 2 };
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} ${b}`);

test('north is up, right is right, and there and back is the same place', () => {
  const m = fresh(); setZoom(m, 2); lookAt(m, 0, -100); const a = toPoint(m, 0, -100); near(a.x, mid.x); near(a.y, mid.y);
  assert.ok(toPoint(m, 10, -100).x > a.x && toPoint(m, 0, -130).y < a.y); const w = toWorld(m, 300, 400), p = toPoint(m, w.x, w.z); near(p.x, 300); near(p.y, 400);
});
test('smallest: the whole world fits; every step is closer; never past the edge', () => {
  const m = fresh(); setZoom(m, -5); for (const x of [range.x0, range.x1]) for (const z of [range.z0, range.z1]) assert.ok(inArea(toPoint(m, x, z), -0.01));
  let last = m.view.zoom; for (let s = 1; s < ZOOMS; s++) { setZoom(m, s); assert.ok(m.view.zoom > last * 1.2); last = m.view.zoom; } setZoom(m, 99); assert.equal(m.step, ZOOMS - 1);
  lookAt(m, 1e5, -1e5); const c = toPoint(m, range.x1, range.z0); near(c.x, AREA.x + AREA.w); near(c.y, AREA.y);
});
test('a short press marks that place, a press on the pin takes it away, a new press moves it', () => {
  const m = fresh(); lookAt(m, 0, -100); const want = toWorld(m, 400, 420); dragStart(m, 400, 420); dragTo(m, 408, 414); assert.equal(dragEnd(m), 'mark'); near(m.mark.x, want.x); near(m.mark.z, want.z);
  dragStart(m, 700, 300); assert.equal(dragEnd(m), 'mark'); near(toPoint(m, m.mark.x, m.mark.z).x, 700);
  dragStart(m, 705, 260); assert.equal(dragEnd(m), 'clear'); assert.equal(m.mark, null);
});
test('hold and move pushes the map with your hand and marks nothing', () => {
  const m = fresh(); setZoom(m, 3); lookAt(m, 0, -150); const w = toWorld(m, 400, 400); dragStart(m, 400, 400); assert.ok(dragTo(m, 460, 350)); const p = toPoint(m, w.x, w.z); near(p.x, 460); near(p.y, 350);
  dragTo(m, 401, 401); assert.equal(dragEnd(m), ''); assert.equal(m.mark, null); assert.equal(dragTo(m, 1, 1), false); assert.equal(dragEnd(m), '');
});
test('beside the world there is nothing to mark', () => { const m = fresh(); setZoom(m, 0); const p = toPoint(m, range.x0 - 20, -100); assert.ok(inArea(p)); dragStart(m, p.x, p.y); assert.equal(dragEnd(m), ''); });
test('the buttons beside the map: on the board, none overlap; Remove only with a mark', () => {
  for (const marked of [false, true]) { const l = parts('map', marked); assert.equal(l.some((p) => p.id === 'unmark'), marked); for (const p of l) assert.equal(partAt(l, p.x + p.w / 2, p.y + p.h / 2), p);
    for (const a of l) for (const b of l) assert.ok(a === b || a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y, a.id + ' ' + b.id); }
});
test('distances read well', () => { assert.deepEqual([3, 83, 124, 996, 1234].map(farText), ['5 m', '85 m', '120 m', '1.0 km', '1.2 km']); });
