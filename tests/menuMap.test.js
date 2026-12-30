// The map page: what you see, pushing it along, zooming, your mark.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cityBoxes } from '../src/world/testCity.js';
import { TILT, SIDE, drawOrder, placeAt, AREA, ZOOMS, createMap, rangeOf, lookAt, setZoom, toPoint, toWorld, inArea, dragStart, dragTo, dragEnd, farText } from '../src/ui/mapCore.js';
import { parts, partAt } from '../src/ui/menuPages.js';
import { readCity } from '../src/ui/mapFromScene.js';
import { cityPlaces } from '../src/ui/cityPlaces.js';
const range = rangeOf(cityBoxes()), fresh = () => createMap(range), mid = { x: AREA.x + AREA.w / 2, y: AREA.y + AREA.h / 2 };
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} ${b}`);

test('north is up, right is right, and there and back is the same place', () => {
  const m = fresh(); setZoom(m, 3); lookAt(m, 0, -100); const a = toPoint(m, 0, -100); near(a.x, mid.x); near(a.y, mid.y);
  assert.ok(toPoint(m, 10, -100).x > a.x && toPoint(m, 0, -130).y < a.y); const w = toWorld(m, 300, 400), p = toPoint(m, w.x, w.z); near(p.x, 300); near(p.y, 400);
});
test('smallest: the whole world fits; every step is closer; never past the edge', () => {
  const m = fresh(); setZoom(m, -5); for (const x of [range.x0, range.x1]) for (const z of [range.z0, range.z1]) assert.ok(inArea(toPoint(m, x, z), -0.01));
  let last = m.view.zoom; for (let s = 1; s < ZOOMS; s++) { setZoom(m, s); assert.ok(m.view.zoom > last * 1.2); last = m.view.zoom; } setZoom(m, 99); assert.equal(m.step, ZOOMS - 1);
  lookAt(m, 1e5, -1e5); const c = toPoint(m, range.x1, range.z0); near(c.x, AREA.x + AREA.w - SIDE); near(c.y, AREA.y);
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
    for (const a of l) for (const b of l) assert.ok(a === b || a.type === 'map' || b.type === 'map' || a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y, a.id + ' ' + b.id); }
});
test('distances read well', () => { assert.deepEqual([3, 83, 124, 996, 1234].map(farText), ['5 m', '85 m', '120 m', '1.0 km', '1.2 km']); });

const box = (x0, y0, z0, x1, y1, z1) => ({ min: { x: x0, y: y0, z: z0 }, max: { x: x1, y: y1, z: z1 } });
test('houses in front cover those behind; what stands on a roof comes right after its house', () => {
  const l = [box(0, 0, 0, 10, 20, 10), box(0, 0, -30, 10, 50, -20), box(3, 20, 3, 6, 25, 6), box(3, 25, 3, 5, 28, 5)]; assert.deepEqual(drawOrder(l), [1, 0, 2, 3]);
  const all = cityBoxes(); assert.deepEqual([...drawOrder(all)].sort((a, b) => a - b), all.map((_, i) => i), 'every building once');
});
test('a press on a roof or a front marks that house, a press on the street the street', () => {
  const all = [box(0, 0, 0, 20, 50, 20)], m = createMap(rangeOf(all), all), up = 50 * TILT;
  assert.deepEqual(placeAt(m, 10, 10 - up), { x: 10, y: 50, z: 10, foot: 0 }); const f = placeAt(m, 10, 19); assert.equal(f.y, 50); assert.ok(f.z > 15 && f.z <= 20); assert.deepEqual(placeAt(m, 10, 25), { x: 10, y: 0, z: 25, foot: 0 }); assert.deepEqual(placeAt(m, 30, 5), { x: 30, y: 0, z: 5, foot: 0 });
  setZoom(m, 3); lookAt(m, 10, 10); const p = toPoint(m, 10, 8, {}, 50); dragStart(m, p.x, p.y); assert.equal(dragEnd(m), 'mark'); near(m.mark.z, 8); near(m.mark.y, 50); const q = toPoint(m, m.mark.x, m.mark.z, {}, m.mark.y); near(q.x, p.x); near(q.y, p.y); dragStart(m, q.x, q.y - 40); assert.equal(dragEnd(m), 'clear');
});
test('the city can be pushed out from under the buttons', () => { const m = fresh(); setZoom(m, 2); lookAt(m, 1e5, 0); assert.ok(toPoint(m, range.x1 - 22, 0).x <= AREA.x + AREA.w - SIDE); });
test('the colours and the lines on the ground come from what is drawn', () => {
  const inst = (list, colour = true) => ({ isInstancedMesh: true, count: list.length, instanceMatrix: { array: list.flatMap(([w, h, l, x, y, z]) => [w, 0, 0, 0, 0, h, 0, 0, 0, 0, l, 0, x, y, z, 1]) }, instanceColor: colour ? { array: list.flatMap((q) => q[6]) } : null });
  const scene = { traverse(f) { [{}, inst([[20, 50, 20, 10, 0, 10, [1, 0, 0]]]), inst([[1, 0.02, 3, 40, 0, 0, [1, 1, 1]], [50, 0.02, 50, 10, 0, 10, [0, 0, 1]]]), inst([[20, 50, 20, 10, 0, 10]], false)].forEach(f); } }, r = readCity(scene, [box(0, 0, 0, 20, 50, 20), box(90, 0, 0, 95, 9, 5)]);
  assert.deepEqual(r.houses, [0xff0000, null]); assert.equal(r.ground.length, 2); assert.deepEqual(r.ground[1], [39.5, -1.5, 40.5, 1.5, 0xffffff], 'lines after pavements');
});
test('the names are inside the city, the start is where you start', () => { const l = cityPlaces({ x: 1, z: 2 }); assert.ok(l.length >= 5); for (const p of l) assert.ok(p.x > range.x0 && p.x < range.x1 && p.z > range.z0 && p.z < range.z1, p.name); assert.deepEqual([l[0].start, l[0].x, l[0].z], [true, 1, 2]); });
