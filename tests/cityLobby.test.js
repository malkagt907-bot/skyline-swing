// The lobby, the start roof and the portals of the big city: closed room, free arrivals, no bouncing. Pure, no browser.
import test from 'node:test'; import assert from 'node:assert/strict';
import { CityWorld } from '../src/city/world.js'; import { plan } from '../src/city/modules.js'; import * as L from '../src/city/layout.js';
import { ground, groundY } from '../src/city/ground.js'; import { WALK } from '../src/city/places.js'; import { makeWalker } from '../src/island/walker.js';
import { POOLS, LOBBY, MALL, PIE, SHOPS, SMALL, inShop, rho } from '../src/city/lobby/plan.js'; import { makeHolds, REACH } from '../src/city/lobby/grab.js'; import { WARES } from '../src/city/lobby/wares.js'; import { AGAIN, DUMMY, PLACES, SHOP_OF } from '../src/city/lobby/goods.js'; import { BAG, KEY, makeCloset } from '../src/city/lobby/closet.js'; import { readFar, readGlb } from '../src/city/lobby/cosmetics.js'; import fs from 'node:fs';
import { UPDATE, PLACES_IN_DROP, PICKED, dropOf } from '../src/city/lobby/drop.js';
import { CONFIG } from '../src/config.js'; import { v3, set } from '../src/physics/vec.js'; import { createRig, createHand } from '../src/rig.js'; import { createGrid, makeBox, raycast } from '../src/physics/collision.js'; import { createWeb, findWebTarget } from '../src/physics/web.js'; import { createSimState, runFrame } from '../src/physics/step.js'; import { makeTeleporter, twoLevels, inside, inLobby, lost } from '../src/city/lobby/teleport.js';
const w = new CityWorld(); w.run(plan('roads,houses,towers,rail,sites,trees,park,harbor,bridges,streets,lobby'.split(',')).filter(([n]) => !['unflicker', 'unsmear', 'finish', 'stand-ins', 'sky'].includes(n)));
const T = w.data.teleports, none = { x: 0, z: 0 }, W = () => twoLevels((g) => makeWalker(w.boxes, undefined, g), ground), run = (m, s, i) => { for (let k = 0; k < s * 60; k++) m.update(1 / 60, i); };

test('built without errors, every portal has its partner, within the budget', (t) => {
  assert.deepEqual(w.errors || [], []); assert.equal(T.length, 2 * (SMALL.length + 1)); assert.equal(new Set(T.map((q) => q.id)).size, T.length); assert.equal(T.filter((q) => inLobby(q.y)).length, SMALL.length + 1);
  const n = Object.values(w.data.lobby.triangles).reduce((a, b) => a + b); t.diagnostic(`${n} triangles, portal ${w.prefabs.get('portal').base.triangles}`); assert.ok(n < 290000, `lobby has ${n} triangles`); assert.ok(w.prefabs.get('portal').base.triangles < 1300);
});
test('city portals stand on free flat ground, not on a road, not in the water', () => {
  for (const p of T) {
    if (inLobby(p.y)) continue; const y = p.y - p.r - 0.12; if (p.id !== 'city-lobby') { assert.ok(Math.abs(groundY(p.x, p.z) - y) < 0.3, `${p.id} hangs in the air`); assert.ok(!['road', 'sea', 'median'].includes(L.zoneAt(p.x, p.z)) || p.id === 'beach-lobby', `${p.id} on ${L.zoneAt(p.x, p.z)}`); }
    const hit = w.boxes.filter((b) => b.tag !== 'portal' && b.min.x < p.x + 1 && b.max.x > p.x - 1 && b.min.z < p.z + 1 && b.max.z > p.z - 1 && b.max.y > y + 0.12 && b.min.y < y + 2.2); assert.deepEqual(hit.map((b) => b.tag), [], p.id);
  }
});
test('you arrive on free solid ground in front of the partner portal and are not sent back', () => {
  const tp = makeTeleporter(T);
  for (const p of T) {
    const [x, y, z, lx, , lz] = p.to, m = W(); assert.ok(m.place(x, y, z), `${p.id}: no room`); assert.ok(Math.hypot(m.p.x - x, m.p.z - z) < 0.1, `${p.id}: arrival spot is taken`); const y0 = m.p.y; run(m, 1, none); assert.ok(m.p.onGround && Math.abs(m.p.y - y0) < 0.05 && Math.abs(m.p.y - y) < 0.7, `${p.id}: not solid`);
    tp.arrived(); for (let k = 0; k < 300; k++) assert.equal(tp.step(1 / 60, m.p.x, m.p.y, m.p.z), null, `${p.id} bounces`);
    const back = T.reduce((a, q) => (Math.hypot(q.x - x, q.z - z) + Math.abs(q.y - y) < Math.hypot(a.x - x, a.z - z) + Math.abs(a.y - y) ? q : a)); assert.ok((lx - x) * (x - back.x) + (lz - z) * (z - back.z) > 0, `${p.id}: looks at the portal`);
    // turning round and walking into it works
    let hit = null; const d = Math.hypot(back.x - x, back.z - z); for (let k = 0; k < 120 && !hit; k++) { m.update(1 / 60, { x: (back.x - x) / d, z: (back.z - z) / d }); hit = tp.step(1 / 60, m.p.x, m.p.y, m.p.z); } assert.equal(hit && hit.id, back.id, `cannot walk back into ${back.id}`);
  }
});
test('after a jump: nothing for a second, and nothing before you have left the ring', () => {
  const p = T[0], y = p.y - p.r, tp = makeTeleporter(T); assert.equal(tp.step(0.01, p.x, y, p.z), p); for (let k = 0; k < 500; k++) assert.equal(tp.step(0.01, p.x, y, p.z), null); assert.equal(tp.step(0.01, p.x + 50, y, p.z), null); assert.equal(tp.step(0.01, p.x, y, p.z), p);
  tp.step(0.01, p.x + 50, y, p.z); assert.equal(tp.step(0.01, p.x, y, p.z), null, 'too early'); assert.ok(inside(p, p.x, y, p.z) && !inside(p, p.x + p.r, y, p.z));
});
test('the lobby is closed: running, jumping and flying against every wall, the floor and the roof', () => {
  const S = WALK[0][1], wet = (p) => POOLS.some((q) => p.x > q.x0 && p.x < q.x1 && p.z > q.z0 && p.z < q.z1), inIt = (p) => rho(p.x, p.z) < 1.08 && p.y > LOBBY.y - (wet(p) ? 1.6 : 0.1) && p.y < LOBBY.y + LOBBY.top + 0.4;
  for (let a = 0; a < 48; a++) for (const mode of [0, 1, 2]) { const m = W(); assert.ok(m.place(S[0], S[1], S[2])); const d = { x: Math.cos(a * 0.1309), z: Math.sin(a * 0.1309), run: true, jump: mode === 1, y: mode === 2 ? (a % 3) - 1 : 0 }; if (mode === 2) { m.p.flying = true; m.p.x = d.x * 60; m.p.z = d.z * 60; m.p.y = LOBBY.y + 40; } run(m, 4, d); assert.ok(inIt(m.p), `out at ${m.p.x.toFixed(1)}, ${m.p.y.toFixed(1)}, ${m.p.z.toFixed(1)} (${a}, ${mode})`); }
  assert.ok(!lost(LOBBY.y) && !lost(LOBBY.y + 9) && lost(-70) && lost(-300) && !lost(-3));
});
test('the climbing course can be climbed: stumps, crates, high deck, bridge, tree deck, bridge, slide', () => {
  const m = W(), Y = LOBBY.y; m.place(-4.9, Y, 7.9); const to = (x, z, h, jump = false) => { for (let k = 0; k < 240 && Math.hypot(x - m.p.x, z - m.p.z) > 0.12; k++) { const d = Math.hypot(x - m.p.x, z - m.p.z); m.update(1 / 60, { x: (x - m.p.x) / Math.max(d, 0.1), z: (z - m.p.z) / Math.max(d, 0.1), jump: jump && k < 20 }); } run(m, 0.5, none); assert.ok(Math.abs(m.p.y - Y - h) < 0.35 && Math.hypot(x - m.p.x, z - m.p.z) < 0.5, `wanted ${x}, ${h}, ${z}, got ${m.p.x.toFixed(2)}, ${(m.p.y - Y).toFixed(2)}, ${m.p.z.toFixed(2)}`); };
  to(-6.3, 7.0, 0.62, true); to(-7.6, 6.75, 1.25, true); to(-7.9, 5.4, 1.9, true); to(-9.75, 4.75, 1.9); to(-9.75, 4.2, 2.56, true); to(-9.75, 3.35, 3.2, true); to(-9.75, 2.0, 3.9, true); to(-8.3, 0.95, 3.9); to(-3.0, 0.95, 4.0); to(-2.2, 2.2, 4.0); to(2.2, 2.2, 4.0); to(3.0, 0.95, 4.0); to(8.6, 0.95, 4.4); to(9.3, 3.0, 4.4);
});
/** Walker with the holds of the page: to(x, z, height) walks there and checks the height. */
function walkerIn() {
  const m = W(), H = makeHolds(w.data.lobby.grabs, LOBBY.y), Y = LOBBY.y, step = (n, i) => { for (let k = 0; k < n; k++) H.step(1 / 60, m, i); };
  const go = (x, z, jump, n = 300, far = 0.12) => { for (let k = 0; k < n && Math.hypot(x - m.p.x, z - m.p.z) > far; k++) { const d = Math.hypot(x - m.p.x, z - m.p.z); H.step(1 / 60, m, { x: (x - m.p.x) / Math.max(d, 0.1), z: (z - m.p.z) / Math.max(d, 0.1), jump: jump && k < 20 }); } };
  const at = (x, z, h) => assert.ok(Math.abs(m.p.y - Y - h) < 0.35 && Math.hypot(x - m.p.x, z - m.p.z) < 0.6, `wanted ${x}, ${h}, ${z}, got ${m.p.x.toFixed(2)}, ${(m.p.y - Y).toFixed(2)}, ${m.p.z.toFixed(2)}`);
  return { m, H, step, go, at, to(x, z, h, jump = false) { go(x, z, jump); step(20, none); at(x, z, h); }, hang() { step(1, { ...none, jump: true }); for (let k = 0; k < 40 && !H.hanging; k++) step(1, none); assert.ok(H.hanging, `no bar reached at ${m.p.x.toFixed(1)}, ${(m.p.y - Y).toFixed(1)}, ${m.p.z.toFixed(1)}`); } };
}
test('the learning trail can be done from start to end: logs, stumps, climbing wall, bars, beam, slide', () => {
  const q = walkerIn(), { m, H } = q; assert.ok(m.place(-18, LOBBY.y, 46)); q.to(-22.2, 46, 0, true); q.to(-24.6, 46, 0, true); q.to(-27.5, 46, 0, true);
  q.to(-30.2, 46, 0.7, true); q.to(-32.7, 46, 1.4, true); q.to(-35.2, 46, 2.1, true); q.to(-37.7, 46, 2.8, true); q.to(-41, 46, 3.4, true); q.to(-46.5, 46, 6.4);
  q.to(-48.6, 46, 6.4); q.hang(); q.go(-58.5, 46, false, 600, 0.3); assert.ok(H.hanging && m.p.x < -57.5, `fell off the bars at ${m.p.x}`); q.step(1, { ...none, y: -1 }); q.step(40, none); q.at(-58.3, 46, 6.4);
  q.to(-59.3, 45.6, 6.4); q.to(-59.3, 43.4, 6.4); q.to(-56.6, 43.4, 6.4); q.to(-56.6, 26, 6.4); q.to(-57, 23.4, 6.4); q.go(-55.4, 23.4, false, 60); q.step(400, none); assert.ok(m.p.y < LOBBY.y + 0.6 && m.p.x > -44, `stuck on the slide at ${m.p.x.toFixed(1)}, ${(m.p.y - LOBBY.y).toFixed(1)}, ${m.p.z.toFixed(1)}`);
});
test('the playground: monkey bars from end to end, turning bars, slides, trampolines that throw you higher than a jump', () => {
  const q = walkerIn(), { m, H, step } = q, Y = LOBBY.y;
  for (const [x0, x1, z] of [[-29.6, -40.8, -12.1], [-40.4, -29.2, -16.5]]) { m.place(x0, Y, z); q.hang(); q.go(x1, z, false, 600, 0.3); assert.ok(H.hanging && Math.abs(m.p.x - x1) < 0.6, `bars end at ${m.p.x}`); step(1, { ...none, jump: false }); step(1, { ...none, jump: true }); assert.ok(!H.hanging, 'cannot let go'); step(90, none); assert.ok(m.p.onGround); q.hang(); step(2, none); step(70, { ...none, jump: true }); assert.ok(!H.hanging && m.p.onGround, 'holding Space grabs the bar again'); step(2, none); }
  m.place(-52.4, Y, -12.8); q.hang(); step(1, { ...none, y: -1 }); step(60, none);
  m.place(-52, Y, -4); q.to(-59, -4, 3.2); for (const [x, z, h, far] of [[-59, 6.2, 4.6, [-49, 7.9]], [-68, 0.2, 6.2, [-56, -16]]]) { assert.ok(m.place(x, Y + h, z)); q.go(x === -59 ? -57.4 : -68, x === -59 ? 6.3 : -1.8, false, 90); step(600, none); assert.ok(m.p.y < Y + 0.7 && Math.hypot(m.p.x - far[0], m.p.z - far[1]) < 4, `slide: ${m.p.x.toFixed(1)}, ${(m.p.y - Y).toFixed(1)}, ${m.p.z.toFixed(1)}`); }
  for (const [x, , z] of w.data.lobby.grabs.pads) { assert.ok(m.place(x, Y + 1.5, z)); step(30, none); step(2, { ...none, jump: true }); let top = 0; for (let k = 0; k < 400; k++) { step(1, none); if (k > 200) top = Math.max(top, m.p.y - Y); } assert.ok(top > 1 && top < 5, `trampoline ${top}`); }
});
test('swing canyon, pools and mall on foot: stairs to both decks, out of the water, once round the mall, every shop', () => {
  const q = walkerIn(), { m } = q, Y = LOBBY.y; for (const s of [-1, 1]) { if (s < 0) m.place(-40.5, Y, -20.6); else { m.place(27, Y, -20); q.to(40.5, -20.8, 0); } q.to(s * 40.5, -38, 7.5); } m.place(10, Y, -40); q.to(10, -31.5, 0);
  // in from the west, once round the tree on the street
  m.place(24, Y, 0); q.to(42, 0, 0); q.to(MALL.x - 9, 0, 0); for (let k = 0; k <= 12; k++) { const a = Math.PI + (k / 12) * 2 * Math.PI; q.to(MALL.x + Math.cos(a) * 9, MALL.z + Math.sin(a) * 9, 0); }
  // straight from the street to the back of every shop on two ways, nothing stands before the door
  for (const p of SHOPS.filter((p) => !p.soon)) for (const k of [-2.6, 2.6]) { const A = inShop(p, k * 0.8, MALL.front - 1.8), B = inShop(p, k, MALL.back - 1.4); assert.ok(m.place(A[0], Y, A[1])); q.go(B[0], B[1], false); assert.ok(Math.hypot(B[0] - m.p.x, B[1] - m.p.z) < 0.3, `${p.id}: blocked at ${m.p.x.toFixed(1)}, ${m.p.z.toFixed(1)}`); }
  // a shop that is not open yet is really shut, over its whole width (round the pillar into the shop next door is fine)
  for (const p of SHOPS.filter((p) => p.soon)) for (const k of [-5.9, -3, -1, 0, 1, 3, 5.9]) { const A = inShop(p, k, MALL.front - 2.6), B = inShop(p, k, MALL.back - 3); if (m.place(A[0], Y, A[1])) q.go(B[0], B[1], false, 300); const X = m.p.x - MALL.x, Z = m.p.z - MALL.z, d = X * Math.cos(p.a) + Z * Math.sin(p.a), u = Z * Math.cos(p.a) - X * Math.sin(p.a); assert.ok(d < MALL.front + 0.3 || Math.abs(u) > d * Math.tan(PIE), `${p.id} is open at ${k}: ${u}, ${d}`); }
  const L = w.data.lobby.stands, far = (x, z) => Math.hypot(x - MALL.x, z - MALL.z); assert.equal(SHOPS.length, 9); assert.equal(new Set(L.map((s) => s.id)).size, L.length);
  for (const s of L) { assert.ok(s.y > 0.3 && s.y < 2.4 && s.h < 1.7 && s.h > 0.15 && Number.isFinite(s.ry + s.tag.x + s.tag.y + s.tag.z + s.at.x + s.at.y + s.at.z + s.at.s), s.id); assert.ok(far(s.x, s.z) < MALL.r + (s.kind === 'window' ? 1.7 : -1), s.id); }
  // there is room for a body (0.6 m wide, 1.3 m high) within 1.2 m before every price plate
  const B = w.boxes.filter((b) => b.max.y > Y + 0.5 && b.min.y < Y + 1.9 && far((b.min.x + b.max.x) / 2, (b.min.z + b.max.z) / 2) < 50), room = (x, z) => !B.some((b) => b.min.x < x + 0.3 && b.max.x > x - 0.3 && b.min.z < z + 0.3 && b.max.z > z - 0.3);
  for (const s of L) assert.ok([0.5, 0.7, 0.9, 1.2].some((d) => room(s.tag.x + Math.sin(s.ry) * d, s.tag.z + Math.cos(s.ry) * d)), 'no room before ' + s.id);
  // the dome is closed: from everywhere inside something is over you
  for (let x = -33; x <= 33; x += 1.3) for (let z = -33; z <= 33; z += 1.3) { if (Math.hypot(x, z) > 33) continue; const X = MALL.x + x, Z = MALL.z + z; assert.ok(w.boxes.some((b) => b.min.x <= X && b.max.x >= X && b.min.z <= Z && b.max.z >= Z && b.max.y > Y + 6.5 && b.min.y > Y + 6), `open sky over ${X}, ${Z}`); }
});
test('cosmetics: the list is the one of the models, each of the 100 stands once in the shop of its place, a few again at the door and round the tree', () => {
  const J = JSON.parse(fs.readFileSync('assets/cosmetics/cosmetics.json', 'utf8')), S = w.data.lobby.stands, own = S.filter((s) => !['window', 'new', 'drop'].includes(s.shop)); assert.deepEqual(WARES.map((q) => [q.name, q.title, q.place, q.min.map(Number), q.max.map(Number)]), J.map((q) => [q.name, q.title, q.place, q.min.map((v) => v + 0), q.max.map((v) => v + 0)]));
  assert.equal(own.length, 100); assert.deepEqual(own.map((s) => s.item).sort(), WARES.map((q) => q.name).sort()); for (const s of own) assert.equal(s.shop, SHOP_OF[WARES.find((q) => q.name === s.item).place], s.item); assert.deepEqual(S.filter((s) => s.shop === 'new').map((s) => s.item), AGAIN.new); assert.deepEqual(S.filter((s) => s.shop === 'window').map((s) => s.item).sort(), [...AGAIN.window].sort());
  // the shop of the update: only the user's own things, other ones next time; free places have a sign and nothing to press
  const D = S.filter((s) => s.shop === 'drop').map((s) => s.item); assert.deepEqual([...D].sort(), [...dropOf(UPDATE)].sort()); for (let n = 1; n < 12; n++) { const a = dropOf(n), b = dropOf(n + 1); assert.equal(new Set(a).size, PLACES_IN_DROP); assert.ok(a.every((q) => WARES.some((v) => v.name === q)) && !a.some((q) => b.includes(q)), 'update ' + n); } for (const l of Object.values(PICKED)) for (const q of l) assert.ok(WARES.some((v) => v.name === q), q);
  const free = w.data.lobby.fit.soon; assert.ok(free.length > 20, free.length + ' free places'); assert.equal(free.filter((q) => q.shop).length, 2); for (const q of free) assert.ok(!S.some((s) => Math.hypot(s.x - q.x, s.z - q.z) < 0.35 && Math.abs(s.tag.y - q.y) < 0.5), 'sign on a cosmetic');
  // nothing stands in its neighbour
  for (const a of S) for (const b of S) if (a !== b && a.kind === 'wall' && b.kind === 'wall' && Math.abs(a.y - b.y) < 0.1) { const d = Math.hypot(a.x - b.x, a.z - b.z); if (d < 3) assert.ok(d > 1.2, a.id + ' ' + b.id); }
});
test('cosmetics: the files can be read, light copies fit the models and are much lighter', () => {
  const buf = (f) => { const b = fs.readFileSync('assets/cosmetics/' + f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); }, { models, picture } = readGlb(buf('cosmetics.glb')), far = readFar(buf('cosmetics-far.bin')), sum = (s) => Object.values(s).reduce((n, m) => n + m.idx.length / 3, 0); assert.ok(picture.size > 50000 && far.length === 2);
  for (const q of WARES) for (const s of [models, ...far]) { const m = s[q.name], n = m.pos.length / 3; assert.ok(m && m.nor.length === n * 4 && m.uv.length === n * 2 && m.col.length === n * 4, q.name); assert.ok(m.idx.every((i) => i < n), q.name); for (let c = 0; c < 3; c++) { let lo = 9, hi = -9; for (let i = c; i < m.pos.length; i += 3) { lo = Math.min(lo, m.pos[i]); hi = Math.max(hi, m.pos[i]); } const room = s === models ? 0.03 : 0.06; assert.ok(Math.abs(lo - q.min[c]) < room && Math.abs(hi - q.max[c]) < room, `${q.name} ${c}: ${lo} ${hi}`); } }
  assert.ok(sum(far[0]) < sum(models) * 0.35 && sum(far[1]) < sum(models) * 0.09);
});
test('the shop: button = into the bag, upstairs try on, check out = yours and on, wardrobe, all remembered, broken memories do no harm', () => {
  const mem = new Map(), store = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) }, make = (s = store) => makeCloset([], undefined, s, { slots: Array.from({ length: BAG }, (_, i) => ({ id: i, kind: 'slot', item: null })), buttons: [] }), c = make(); let told = 0; c.onChange.push(() => told++); assert.deepEqual(Object.keys(c.chosen), PLACES); assert.ok(Object.values(c.chosen).every((v) => v === null));
  c.take('crown'); c.take('sunglasses'); c.take('top_hat'); assert.equal(told, 3); assert.deepEqual(c.bag, ['crown', 'sunglasses', 'top_hat']); assert.equal(c.chosen.hat, null); assert.equal(c.state('crown'), 'bag'); assert.equal(c.take('no such thing'), null); assert.equal(c.tryOn('beanie'), null);
  c.tryOn('crown'); c.tryOn('top_hat'); assert.equal(c.look().hat, 'top_hat'); assert.equal(c.chosen.hat, null, 'trying on is not wearing for good'); c.leave(); assert.equal(c.look().hat, null); assert.equal(c.bag.length, 3); assert.deepEqual(make().bag, c.bag); c.tryOn('top_hat'); c.take('top_hat'); assert.equal(c.look().hat, null, 'put back, but still on'); c.take('top_hat'); c.tryOn('top_hat');
  // money later: not paid = nothing happens
  c.price = () => 5; c.pay = (sum, names) => { assert.equal(sum, 15); assert.equal(names.length, 3); return false; }; c.checkOut(); assert.equal(c.owned.length, 0); assert.equal(c.bag.length, 3); c.pay = () => true; c.checkOut();
  assert.deepEqual([...c.owned].sort(), ['crown', 'sunglasses', 'top_hat']); assert.equal(c.chosen.hat, 'top_hat'); assert.equal(c.chosen.face, null); assert.equal(c.bag.length, 0); assert.equal(c.state('top_hat'), 'worn'); assert.equal(c.state('crown'), 'mine'); const d = make(); assert.deepEqual([d.chosen, d.owned], [c.chosen, c.owned]);
  c.change('hat', 1); assert.equal(c.chosen.hat, null); c.change('hat', 1); assert.equal(c.chosen.hat, 'crown'); c.change('hat', -1); c.change('hat', -1); assert.equal(c.chosen.hat, 'top_hat'); c.change('tail', 1); assert.equal(c.chosen.tail, null); c.take('crown'); assert.equal(c.chosen.hat, 'crown'); c.take('crown'); assert.equal(c.chosen.hat, null); c.take('crown'); c.allOff(); assert.ok(Object.values(c.look()).every((v) => v === null));
  for (const q of WARES.filter((q) => !c.owned.includes(q.name)).slice(0, BAG + 3)) c.take(q.name); assert.equal(c.bag.length, BAG); c.putBack(); assert.equal(c.bag.length, 0); assert.equal(c.owned.length, 3);
  for (const bad of ['{', 'null', '7', '[]', '{"hat":"sunglasses","face":5,"x":"crown"}', '{"chosen":7,"owned":{"a":1},"bag":"crown"}', '{"owned":["nothing",4,null],"bag":["x"]}']) { mem.set(KEY, bad); const q = make(); assert.ok(Object.values(q.chosen).every((v) => v === null) && !q.owned.length && !q.bag.length, bad); }
  mem.set(KEY, '{"hat":"crown","face":null}'); assert.deepEqual([make().chosen.hat, make().owned], ['crown', ['crown']], 'what was chosen before the checkout came stays'); mem.set(KEY, '{"owned":["crown","crown"],"bag":["crown","beanie","beanie"]}'); assert.deepEqual([make().owned, make().bag], [['crown'], ['beanie']]);
  const shut = { getItem() { throw new Error('no'); }, setItem() { throw new Error('no'); } }, z = make(shut); z.take('crown'); assert.equal(z.bag.length, 1);
});
test('pointing: every thing and its button from the room before it, nothing through walls; a hand presses a button once', () => {
  const real = w.data.lobby.closet, to = (p, o) => { const v = [p.x - o.x, p.y + LOBBY.y - o.y, p.z - o.z], l = Math.hypot(...v); return real.aim(o, { x: v[0] / l, y: v[1] / l, z: v[2] / l }); }, aim = (s, o) => to({ x: s.x, y: s.y + s.h / 2, z: s.z }, o), B = w.boxes.filter((b) => b.tag === 'lobby'), free = (x, z) => !B.some((b) => b.max.y > LOBBY.y + 0.5 && b.min.y < LOBBY.y + 1.6 && b.min.x < x + 0.2 && b.max.x > x - 0.2 && b.min.z < z + 0.2 && b.max.z > z - 0.2);
  for (const s of w.data.lobby.stands) { const S = Math.sin(s.ry), C = Math.cos(s.ry), out = (s.tag.x - s.x) * S + (s.tag.z - s.z) * C, at = (q) => [s.x + S * (out + q), s.z + C * (out + q)], d = [0.8, 1, 1.3, 1.7].find((q) => free(...at(q))); assert.ok(d, 'no room before ' + s.item); const o = { x: at(d)[0], y: LOBBY.y + 1.25, z: at(d)[1] }; for (const hit of [aim(s, o), to(s.btn, o)]) assert.equal(hit && hit.id, s.id, 'cannot point at ' + s.item); assert.ok(s.btn.y > 0.2 && s.btn.y < 2.1, 'button too high or low: ' + s.item); }
  for (const s of w.data.lobby.stands) if (s.kind === 'wall') assert.equal(aim(s, { x: s.x - Math.sin(s.ry) * 4, y: LOBBY.y + 1.25, z: s.z - Math.cos(s.ry) * 4 }), null, 'chosen through the wall: ' + s.item);
  const s = w.data.lobby.stands[0], hand = { x: s.btn.x, y: s.btn.y + LOBBY.y, z: s.btn.z }; assert.equal(real.touch(hand, 'left'), s); assert.equal(real.touch(hand, 'left'), null); assert.deepEqual(real.bag, [s.item]); assert.equal(real.touch({ ...hand, y: hand.y + 1 }, 'left'), null); real.touch(hand, 'left'); assert.deepEqual(real.bag, []);
});
test('second floor: on foot up and down both stairs, before the mirror, every button can be reached, nobody falls through', () => {
  const q = walkerIn(), { m } = q, Y = LOBBY.y, up = 4.95, F = w.data.lobby.fit, H = PIE, P = (s, v, u) => { const a = Math.PI - s * H; return [MALL.x + Math.cos(a) * v + Math.sin(a) * u * s, MALL.z + Math.sin(a) * v - Math.cos(a) * u * s]; };
  for (const s of [-1, 1]) { const u = [1.2, -1.2].find((k) => { const [x, z] = P(s, MALL.back - 5, k); return Math.abs(Math.atan2(z - MALL.z, -(x - MALL.x))) < H; }), A = P(s, MALL.front + 1.2, u), B = P(s, MALL.back + 1, u), C = P(s, MALL.back + 1, u * 3); assert.ok(m.place(A[0], Y, A[1])); q.go(...B, false, 900); assert.ok(Math.abs(m.p.y - Y - up) < 0.1, `stairs ${s}: ${m.p.y - Y} at ${m.p.x}, ${m.p.z}`); q.go(...C, false, 200); q.go(F.middle[0], F.middle[2], false, 400); assert.ok(Math.hypot(m.p.x - F.middle[0], m.p.z - F.middle[2]) < 0.4 && Math.abs(m.p.y - Y - up) < 0.1, 'not before the mirror'); q.go(...C, false, 400); q.go(...B, false, 200); q.go(...A, false, 900); assert.ok(m.p.y - Y < 0.4, `not down again: ${m.p.x}, ${m.p.y - Y}, ${m.p.z}`); }
  assert.equal(F.slots.length, BAG); assert.equal(F.buttons.filter((b) => b.act === 'wear').length, 2 * PLACES.length); assert.deepEqual(F.buttons.filter((b) => b.act !== 'wear').map((b) => b.act).sort(), ['back', 'off', 'out']);
  const real = w.data.lobby.closet; for (const b of [...F.slots, ...F.buttons]) { const k = b.btn; assert.ok(k.y > up + 0.2 && k.y < up + 2.5, 'height ' + (k.y - up)); const o = { x: k.x + Math.sin(k.ry) * 1.1, y: Y + up + 1.4, z: k.z + Math.cos(k.ry) * 1.1 }; assert.ok(m.place(o.x, Y + up, o.z), 'no room'); step2(m); assert.ok(Math.abs(m.p.y - Y - up) < 0.1); const v = [k.x - o.x, k.y + Y - o.y, k.z - o.z], l = Math.hypot(...v); assert.equal(real.aim(o, { x: v[0] / l, y: v[1] / l, z: v[2] / l }), b); }
});
const step2 = (m) => run(m, 0.5, none);
test('the monkey of the mirror: all parts, a hand for everything it can hold, small enough', () => {
  const b = fs.readFileSync('assets/cosmetics/monkey-shop.bin'), [me, near, far] = readFar(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)), n = (s) => Object.values(s).reduce((a, m) => a + m.idx.length / 3, 0); for (const p of ['Body', 'Eye_L', 'Eye_R', 'UpperArm_L', 'UpperArm_R', 'Forearm_L', 'Forearm_R', 'Gauntlet_L', 'Gauntlet_R', 'hand_open', ...WARES.filter((q) => q.place === 'held').map((q) => 'hand_' + q.name)]) assert.ok(me[p], p);
  for (const s of [near, far]) for (const k of ['head', 'body']) for (let c = 0; c < 3; c++) for (let i = c; i < s[k].pos.length; i += 3) assert.ok(s[k].pos[i] > DUMMY[k][0][c] - 0.012 && s[k].pos[i] < DUMMY[k][1][c] + 0.012, k); assert.ok(n(near) < 3100 && n(far) < 600 && b.length < 1.3e6); for (const q of WARES) assert.ok(q.at.every(Number.isFinite) && q.turn.every(Number.isFinite), q.name);
});
// ---- the real movement of the game on the same boxes (moved up to y = 0)
const real = () => w.boxes.filter((b) => b.max.y < -100).map((b) => makeBox(b.min.x, b.min.y - LOBBY.y, b.min.z, b.max.x, b.max.y - LOBBY.y, b.max.z));
test('the REAL game physics: Grip near any bar holds you, without Grip you fall; webs reach the logs of the canyon and the beams of the mall', (t) => {
  const boxes = real(), grid = createGrid(boxes, 8); let held = 0, all = 0; const bad = [];
  for (const b of w.data.lobby.grabs.bars) { if (Math.abs(b[4] - b[1]) > 0.4 * Math.hypot(b[3] - b[0], b[5] - b[2])) continue; const x = (b[0] + b[3]) / 2, y = (b[1] + b[4]) / 2, z = (b[2] + b[5]) / 2; if (y < 1.8) continue; all++;
    const hang = (grip) => { const rig = createRig(v3(x, y - 1.35, z)), hands = ['left', 'right'].map((n) => createHand(n, CONFIG.handVelocitySmoothingFrames)), s = createSimState(rig, hands, [createWeb('left'), createWeb('right')], { grid, groundY: 0 }, CONFIG); s.headLocal.y = CONFIG.playerEyeHeight; hands[0].connected = false; const h = hands[1]; h.connected = true; const X = 0, L = 1.35 - CONFIG.handRadius - 0.1; set(h.gripPos, X, L, 0); h.gripDown = grip; for (let k = 0; k < 50; k++) runFrame(s, 1 / 72); return { d: y - 1.35 - rig.position.y, g: h.grabbing }; };
    const r = hang(true); if (r.g && Math.abs(r.d) < 0.3) held++; else bad.push([x, y, z, r.d].map((v) => +v.toFixed(2)).join(' ')); if (all % 12 === 1) assert.ok(hang(false).d > 0.35, `hangs without Grip at ${x}, ${y}, ${z}`); }
  t.diagnostic(`${held} of ${all} bars hold`); assert.ok(all > 40); assert.deepEqual(bad, []);
  for (const [from, to] of [[[-40, 9, -38], [-28, 16, -38]], [[0, 1.6, -28], [0, 20, -36]], [[58, 1.6, MALL.z - 3.5], [61.88, 6.2, MALL.z - 7.68]], [[-60, 8, 44], [-60, 16.5, 34.4]]]) { const d = v3(to[0] - from[0], to[1] - from[1], to[2] - from[2]), l = Math.hypot(d.x, d.y, d.z); set(d, d.x / l, d.y / l, d.z / l); const hit = { point: v3(), normal: v3(), t: 0, boxIndex: -1 }; assert.ok(findWebTarget((o, u, max, out) => raycast(grid, o, u, max, null, out), v3(...from), d, CONFIG.webMaxRange, CONFIG.aimAssistAngle, hit), `no web target from ${from}`); }
});
test('hands of the page reach as high as the bars need', () => { assert.ok(REACH > 1.9 && REACH < 2.2); });
