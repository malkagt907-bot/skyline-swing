// City map + lobby (map session): pure layout checks. Movement tests keep using the old arena.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { generateCity, onIsland } from '../src/world/cityGen.js';
import { lobbyLayout, inPortal, pressedButton } from '../src/world/lobbyLayout.js';
import { createGrid, sphereVsWorld, raycast } from '../src/physics/collision.js';
import { v3, normalize } from '../src/physics/vec.js';

const city = generateCity(CONFIG.city);
const lobby = lobbyLayout(CONFIG.city.lobby);
const world = { grid: createGrid([...city.boxes, ...lobby.boxes], 8), groundY: 0 };

test('city: same seed = same city, other seed = different city', () => {
  const again = generateCity(CONFIG.city);
  assert.deepEqual(again.boxes, city.boxes);
  const other = generateCity({ ...CONFIG.city, seed: CONFIG.city.seed + 1 });
  assert.notDeepEqual(other.boxes, city.boxes);
});

test('city: every collision box is a valid AABB on the island', () => {
  assert.ok(city.boxes.length > 300);
  for (const b of city.boxes) {
    for (const a of ['x', 'y', 'z']) assert.ok(b.max[a] > b.min[a], 'box has size');
    const x = (b.min.x + b.max.x) / 2, z = (b.min.z + b.max.z) / 2;
    assert.ok(b.min.y >= 0 && (onIsland(city.shape, x, z, 45) || city.islets.some((it) => Math.hypot(x - it.x, z - it.z) < it.r)
      || city.pads.some((p) => x >= p.x0 && x <= p.x1 && z >= p.z0 && z <= p.z1)), 'on the island, the islet or the airfield (docks reach a bit into the sea)');
  }
});

test('city: has all districts and landmarks', () => {
  const d = new Set(city.blocks.map((b) => b.district));
  for (const k of ['downtown', 'midrise', 'low', 'park', 'lagoon', 'plaza', 'tower', 'spawn']) assert.ok(d.has(k), k);
  assert.ok(city.landmarks.tower.x > 200, 'tower core at the east end');
  assert.ok(city.islets.length >= 1 && city.landmarks.docks >= 2);
  assert.ok(city.landmarks.tower.h >= 150 && city.landmarks.lighthouse);
  assert.ok(city.landmarks.bridges >= 20, 'rope bridges');
  assert.ok(city.trees.length > 200 && city.vines.length > 100 && city.tires.length > 10);
});

test('city: landmarks from the target picture (monorail, stadium, fair, site, airfield, cliffs, roof toys)', () => {
  const L = city.landmarks;
  for (const k of ['stadium', 'fair', 'site', 'airfield', 'cliffs']) assert.ok(L[k], k);
  const track = city.sweeps.find((s) => s.kind === 'track');
  assert.ok(track && track.closed && track.pts.length > 400, 'monorail loop');
  assert.ok(city.sweeps.filter((s) => s.kind === 'wall').length > 10, 'sea wall pieces');
  assert.ok(city.trains.length >= 1 && city.wheels.length === 1 && city.stadiums.length === 1 && city.falls.length === 1);
  assert.ok(L.roofToys.heli >= 5 && L.roofToys.tramp >= 5 && L.roofToys.bars >= 5);
  // the monorail deck is solid: you can land on it and web it
  const [x, z] = track.pts[Math.floor(track.pts.length / 3)];
  const hit = raycast(world.grid, v3(x, CONFIG.city.landmarks.monorail.height + 5, z), v3(0, -1, 0), 10, 0, {});
  assert.ok(hit && Math.abs(hit.point.y - CONFIG.city.landmarks.monorail.height - 0.6) < 1e-6, 'track top under you');
  // the crane jib is solid (something to web high up)
  const s = L.site, M = CONFIG.city.landmarks.site;
  assert.ok(city.boxes.some((b) => b.min.y > M.floors * 4 + M.craneAbove - 1 && b.max.x - b.min.x > M.jib - 1), 'crane jib');
});

test('city: arrival rooftop is wide, flat and free, standing on the roof', () => {
  const s = city.spawn, n = v3();
  assert.equal(s.y, CONFIG.city.spawnRoofHeight);
  for (const [dx, dz] of [[0, 0], [8, 0], [-8, 0], [0, -8], [0, 8]]) {
    const feet = v3(s.x + dx, s.y + 0.26, s.z + dz), head = v3(s.x + dx, s.y + 0.7, s.z + dz);
    assert.equal(sphereVsWorld(world, feet, 0.25, n), 0, 'feet free');
    assert.equal(sphereVsWorld(world, head, 0.25, n), 0, 'head free');
    const hit = raycast(world.grid, v3(feet.x, feet.y, feet.z), v3(0, -1, 0), 2, 0, {});
    assert.ok(hit && Math.abs(hit.point.y - s.y) < 1e-6, 'roof under you');
  }
});

test('city: main avenues are open streets (long swing lines along the island + one across)', () => {
  const n = v3(), c = CONFIG.city, zA = c.parkBand + c.mainStreet / 2;
  for (let x = -c.island.halfLength + 30; x <= c.island.halfLength - 30; x += 2) for (const z of [-zA, zA])
    assert.equal(sphereVsWorld(world, v3(x, 3, z), 2.5, n), 0, `avenue z ${z} blocked at x ${x}`);
  for (let z = -c.island.halfWidth + 20; z <= c.island.halfWidth - 20; z += 2)
    assert.equal(sphereVsWorld(world, v3(0, 3, z), 2.5, n), 0, `x = 0 avenue blocked at z ${z}`);
});

test('city: webs reach buildings from the arrival rooftop', () => {
  const s = city.spawn, eye = v3(s.x, s.y + 0.62, s.z);
  let hits = 0;
  for (let a = 0; a < 16; a++) {
    const dir = normalize(v3(), v3(Math.cos(a / 16 * Math.PI * 2), 0, Math.sin(a / 16 * Math.PI * 2)));
    if (raycast(world.grid, eye, dir, CONFIG.webMaxRange, null, {})) hits++;
  }
  assert.ok(hits >= 8, `only ${hits}/16 directions have a web target`);   // north is kept open (view to the tower)
});

test('lobby: closed room, spawn free, portal reachable and only fires inside the ring', () => {
  const s = lobby.spawn, n = v3();
  assert.equal(sphereVsWorld(world, v3(s.x, 0.26, s.z), 0.25, n), 0);
  for (let a = 0; a < 12; a++) {
    const dir = normalize(v3(), v3(Math.cos(a / 12 * Math.PI * 2), 0.2, Math.sin(a / 12 * Math.PI * 2)));
    const hit = raycast(world.grid, v3(s.x, 1, s.z), dir, 80, null, {});
    assert.ok(hit && hit.t < 60, 'walls all around');
  }
  const p = lobby.portal;
  assert.ok(inPortal(v3(p.x, 0, p.z + 0.4), p));
  assert.ok(!inPortal(v3(p.x, 0, p.z + 3), p));
  assert.ok(!inPortal(v3(s.x, 0, s.z), p));
  assert.ok(!inPortal(v3(city.spawn.x, city.spawn.y, city.spawn.z), city.portal));
  assert.ok(inPortal(v3(city.portal.x, city.portal.y, city.portal.z - 0.4), city.portal));
  // lobby and city never overlap
  const L = lobby.bounds;
  for (const b of city.boxes) assert.ok(b.max.z < L.z0 - 100);
});

test('city: rope bridges join two roofs of the same height (walkable deck at roof level)', () => {
  const n = v3();
  // every bridge deck box (thin, 0.2 m) has a roof at its height on both ends
  const decks = city.boxes.filter((b) => Math.abs(b.max.y - b.min.y - 0.2) < 1e-6 && b.max.y > 5);
  assert.ok(decks.length >= 20);
  for (const d of decks) {
    const cx = (d.min.x + d.max.x) / 2, cz = (d.min.z + d.max.z) / 2, y = d.max.y;
    assert.equal(sphereVsWorld(world, v3(cx, y + 0.3, cz), 0.25, n), 0, 'free above the deck middle');
    const hit = raycast(world.grid, v3(cx, y + 0.3, cz), v3(0, -1, 0), 1, 0, {});
    assert.ok(hit && Math.abs(hit.point.y - y) < 1e-6, 'deck under you');
  }
});

test('lobby: course works — steps climbable, branch webbable from platform A, buttons press only on top', () => {
  const n = v3(), A = lobby.platforms.A;
  // each crate step rises at most 0.5 m
  const tops = lobby.parts.filter((p) => p.min.x >= A.x0 + 2.9 && p.min.y === 0 && p.max.y <= 2.5 && p.max.z > A.z1).map((p) => p.max.y).sort((a, b) => a - b);
  assert.ok(tops.length >= 5);
  tops.forEach((h, i) => assert.ok(h - (i ? tops[i - 1] : 0) <= 0.51, 'step too high'));
  // from platform A, a web aimed at the branch hits it
  const eye = v3((A.x0 + A.x1) / 2, A.h + 1.6, A.z0 + 1), b = lobby.branch;
  const to = v3((b.min.x + b.max.x) / 2 - eye.x, (b.min.y + b.max.y) / 2 - eye.y, (b.min.z + b.max.z) / 2 - eye.z);
  const hit = raycast(world.grid, eye, normalize(v3(), to), CONFIG.webMaxRange, null, {});
  assert.ok(hit && Math.abs(hit.point.y - b.min.y) < 1.2, 'branch hit');
  assert.equal(sphereVsWorld(world, v3(eye.x, A.h + 0.3, eye.z), 0.25, n), 0, 'free on platform A');
  const btn = lobby.buttons[0];
  assert.equal(pressedButton(lobby.buttons, v3(btn.x, btn.y + 0.1, btn.z)), btn.id);
  assert.equal(pressedButton(lobby.buttons, v3(btn.x, btn.y + 0.8, btn.z)), null);
  assert.equal(pressedButton(lobby.buttons, v3(btn.x + 1, btn.y + 0.1, btn.z)), null);
});

test('city detail: signs, tree mix and street furniture exist, all signs are known pictures', async () => {
  const kinds = new Set(city.trees.map((t) => t.kind));
  for (const k of ['oak', 'pine', 'blossom', 'fern', 'palm']) assert.ok(kinds.has(k), k);
  assert.ok(city.signs.length > 200);
  for (const s of city.signs) {
    assert.ok(Number.isFinite(s.x + s.y + s.z + s.yaw + s.w + s.h), 'finite sign');
    assert.ok(/^(SHOP|CAFE|PIZZA|BAKERY|BANANAS|TOYS|BOOKS|DONUTS|SURF|ARCADE|FLOWERS|GYM|HOTEL|OPEN|STOP|STOP_BACK|WALK|BUS|G_[A-Z]+|P_[A-Z]+)$/.test(s.design), s.design);
  }
});

test('city art (Blender model): drawing-only, collision boxes untouched, every hidden solid prop is in the zone', async () => {
  const { artZoneSplit, withoutArtZones } = await import('../src/world/artZones.js');
  const zones = CONFIG.city.art;
  assert.ok(zones && zones.length, 'at least one art zone');
  const drawn = withoutArtZones(city, zones);
  assert.equal(drawn.boxes, city.boxes, 'collision list is the same array');
  assert.equal(generateCity(CONFIG.city).boxes.length, city.boxes.length);
  for (const z of zones) {
    const [x0, z0, x1, z1] = z.rect;
    const { replaced, dropped } = artZoneSplit(city, z);
    assert.ok(replaced.buildings.length >= 3, z.name + ': buildings re-drawn by the model');
    for (const p of replaced.props) {
      const cx = (p.min.x + p.max.x) / 2, cz = (p.min.z + p.max.z) / 2;
      assert.ok(cx >= x0 && cx <= x1 && cz >= z0 && cz <= z1, 'replaced prop inside the zone');
    }
    // nothing solid is dropped without being re-drawn: dropped lists are drawn-only kinds
    assert.ok(!('props' in dropped) && !('buildings' in dropped));
    // the arrival roof (spawn) is still solid where the player starts
    const s = city.spawn;
    assert.ok(city.boxes.some((b) => s.x > b.min.x && s.x < b.max.x && s.z > b.min.z && s.z < b.max.z && Math.abs(b.max.y - s.y) < 0.01));
  }
});
