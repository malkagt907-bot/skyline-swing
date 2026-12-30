// The monkey people: 10 minutes of life on the real map.
import test from 'node:test'; import assert from 'node:assert/strict';
import { World } from '../src/island/world.js'; import { plan } from '../src/island/modules.js'; import { HOMES, WALKS, createNpcs, surfaces, TIGHT, SCALE, WORK_ROOM } from '../src/island/npcSim.js'; import { asphaltAt } from '../src/island/trafficSim.js'; import { TYPES, RANGE, FADE, lifeOf } from '../src/island/mods/npcs.js'; import { NPCS } from '../src/island/npcData.js';
import zlib from 'node:zlib'; import { SITE_BLOCK } from '../src/island/layout.js'; 
const w = new World().run(plan().slice(0, -2)), life = lifeOf(w), make = () => createNpcs(w.boxes, life);
test('everybody has a home, lives, and never enters a wall, a road or another monkey', () => {
  assert.ok(!w.errors, String(w.errors)); const sim = make(), L = sim.list; assert.equal(L.length, HOMES.reduce((s, h) => s + h[4].split(' ').length, 0) + WALKS.reduce((s, h) => s + h[3].replaceAll('|', ' ').split(/ +/).length, 0)); assert.ok(!L.some((o) => o.z > 500), 'nobody in the lobby');
  const way = L.map(() => 0), still = L.map(() => 0), worst = L.map(() => 0), did = {}, near = L.map((o) => w.boxes.filter((b) => b.min.x < o.hx + (o.G.walk ? 68 : 13) && b.max.x > o.hx - (o.G.walk ? 68 : 13) && b.min.z < o.hz + (o.G.walk ? 34 : 13) && b.max.z > o.hz - (o.G.walk ? 34 : 13) && b.max.y > o.y - 1 && b.min.y < o.y + 3)); const close = new Map(); let together = 0, moves = 0;
  for (let t = 0, f = 0; t < 600; t += 1 / 30, f++) {
    const old = L.map((o) => [o.x, o.y, o.z]); sim.update(1 / 30, null);
    L.forEach((o, i) => {
      const d = Math.hypot(o.x - old[i][0], o.z - old[i][2]); assert.ok(d < 0.055 && Math.abs(o.y - old[i][1]) < 0.06, o.name + ' jumped'); way[i] += d; still[i] = d > 0 ? 0 : still[i] + 1 / 30; worst[i] = Math.max(worst[i], still[i]); did[o.clip] = (did[o.clip] || 0) + 1 / 30; if (f % 5) return;
      if (o.y < 0.5 && Math.abs(o.z) < 158 && Math.abs(o.x) < 310) assert.ok(!asphaltAt(o.x, o.z), `${o.name} on the road at ${o.x}, ${o.z}`);
      for (const b of near[i]) assert.ok(!(b.min.x < o.x + 0.15 && b.max.x > o.x - 0.15 && b.min.z < o.z + 0.15 && b.max.z > o.z - 0.15 && b.min.y < o.y + 1 && b.max.y > o.y + 0.2), `${o.name} in a wall at ${o.x}, ${o.y}, ${o.z}`);
      for (let k = 0; k < i; k++) if (Math.abs(L[k].x - o.x) < 1.2 && Math.abs(L[k].z - o.z) < 1.2 && Math.abs(L[k].y - o.y) < 2) assert.ok(Math.hypot(L[k].x - o.x, L[k].z - o.z) > TIGHT * 0.95, (close.set(f, (close.get(f) || 0) + (Math.hypot(L[k].x - o.x, L[k].z - o.z) < 0.85 ? 1 : 0)), `${o.name} touches ${L[k].name}`));
    });
    if (f % 30 === 0) for (const G of sim.groups) if (G.m.length > 1) { moves++; if (Math.max(...G.m.map((o) => Math.hypot(o.x - G.c.x, o.z - G.c.z))) < 5) together++; }
  }
  console.log(`${L.length} monkeys in ${sim.groups.length} groups, walked ${Math.min(...way).toFixed(0)}..${Math.max(...way).toFixed(0)} m in 10 min, longest rest ${Math.max(...worst).toFixed(0)} s, groups together ${((100 * together) / moves).toFixed(0)}%, minutes: ${Object.entries(did).map(([k, v]) => k + ' ' + (v / 60).toFixed(0)).join(', ')}`);
  for (let i = 0; i < L.length; i++) if (worst[i] > 120 && !L[i].G.mode) console.log(`rests ${worst[i].toFixed(0)} s: ${L[i].name} of ${L[i].hx}, ${L[i].hz} (${L[i].G.walk ? "walker" : "home"}, ${L[i].G.m.length}) at ${L[i].x.toFixed(1)}, ${L[i].z.toFixed(1)}`);
  const tight = [...close.values()].reduce((a, b) => a + b, 0) / (600 * 6); console.log(`squeezing past each other: ${tight.toFixed(2)} pairs at any moment`); assert.ok(tight < 1.5, 'squeezing is rare');
  const street = L.map((o, i) => (o.G.walk ? way[i] : -1)).filter((v) => v >= 0), walking = L.reduce((n, o) => n + (o.G.walk ? 1 : 0), 0); console.log(`${walking} street walkers, walked ${Math.min(...street).toFixed(0)}..${Math.max(...street).toFixed(0)} m, average ${(street.reduce((a, b) => a + b, 0) / walking).toFixed(0)} m`); assert.ok(street.reduce((a, b) => a + b, 0) / walking > 220 && Math.min(...street) > 60, 'street walkers really walk');
  const free = L.map((o, i) => (o.G.mode ? -1 : i)).filter((i) => i >= 0); for (const G of sim.groups.filter((g) => g.mode === 'dance')) assert.ok(G.m.length > 2, 'a party needs guests'); for (const k of ['dance', 'party', 'snap', 'photo', 'flex']) assert.ok(did[k] > 20, k + ' is used');
  assert.ok(Math.min(...free.map((i) => way[i])) > 15 && Math.max(...free.map((i) => worst[i])) < 120); assert.ok(together / moves > 0.8, 'families stay together'); for (const k of ['walk', 'turn', 'idle', 'talk', 'hop', 'scratch']) assert.ok(did[k] > 20, k + ' is used'); assert.ok(did.wave > 300, 'they greet each other');
});
test('a monkey turns to a player who comes close, waves, and does not walk into them', () => {
  let waved = false; const sim = make(), o = sim.list[0], P = { x: o.x + Math.sin(o.a + 2) * 2, y: o.y, z: o.z + Math.cos(o.a + 2) * 2 };
  for (let i = 0; i < 240; i++) { sim.update(1 / 30, P); assert.ok(Math.hypot(o.x - P.x, o.z - P.z) > 0.8); if (o.clip === 'wave') { waved = true; const d = Math.atan2(P.x - o.x, P.z - o.z) - o.a; assert.ok(Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) < 0.45, 'waves at the player'); } } assert.ok(waved, 'says hello');
});
test('riders sit in their seats and turn with the rides', () => {
  const sim = make(); assert.ok(sim.riders.length > 25); for (const t of [0, 31, 77]) { sim.ride(t, 1 / 60, null); for (const o of sim.riders) { const p = o.ride.at(t); assert.ok(Math.hypot(o.x - p.x, o.z - p.z) < 1e-6 && Math.abs(o.y + o.T.seat * SCALE * o.size - p.y) < 1e-6 && o.x > -325 && o.x < -215 && Math.abs(o.z) < 30, o.name); } }
});
test('the building site: many builders at work, everyone on a floor with free room, tools move with the hands', () => {
  const W = make().workers, H = Object.fromEntries(NPCS.map((n) => [n.name, n])); assert.ok(W.length > 45); for (const j of Object.keys(WORK_ROOM)) { assert.ok(W.filter((o) => o.job === j).length >= 4, j); const a = H.builder.clips[j], b = H[j].clips[j]; assert.ok(a.sec === b.sec && a.n === b.n && H[j].tool && H[j].fx.length > 10, j + ' in step'); }
  for (const o of W) {
    assert.ok(o.x > SITE_BLOCK.x0 && o.x < SITE_BLOCK.x1 && o.z > SITE_BLOCK.z0 && o.z < SITE_BLOCK.z1); const r = WORK_ROOM[o.job] * SCALE * 0.9; let floor = 0;
    for (const b of w.boxes) { const d = Math.hypot(Math.max(b.min.x - o.x, 0, o.x - b.max.x), Math.max(b.min.z - o.z, 0, o.z - b.max.z)); if (d < r) assert.ok(b.max.y < o.y + 0.12 || b.min.y > o.y + 1.8, `${o.job} at ${o.x}, ${o.z} in a wall`); if (d === 0 && b.max.y < o.y + 0.12) floor = Math.max(floor, b.max.y); }
    assert.ok(o.y < 0.3 || Math.abs(floor - o.y) < 0.15, 'stands on a floor'); for (const p of W) if (p !== o && Math.abs(p.y - o.y) < 2) assert.ok(Math.hypot(p.x - o.x, p.z - o.z) > (WORK_ROOM[p.job] + WORK_ROOM[o.job]) * SCALE, 'room between workers');
  }
  const sim = make(); assert.ok(sim.list.filter((o) => o.name === 'builder').length >= 8, 'and some walk about'); for (const o of [...sim.list, ...sim.workers]) if (o.name === 'builder') assert.deepEqual([o.hue, o.light, o.coat || 0], [0, 1, 0], 'one colour for all builders'); for (const o of sim.list) if (o.name !== 'builder') for (const p of o.G.all) assert.ok(!(p.x > SITE_BLOCK.x0 + 1 && p.x < SITE_BLOCK.x1 - 1 && p.z > SITE_BLOCK.z0 + 1 && p.z < SITE_BLOCK.z1 - 1), 'visitors stay outside');
});
test('nobody pops up: far monkeys are light and fade in', () => { assert.ok(RANGE[4] >= 220 && RANGE[4] - FADE >= 25); for (const n of NPCS) { assert.equal(n.lods.length, 5); assert.ok(n.lods[4].tris < 800 && n.lods[3].tris < 2000, n.name + n.lods[4].tris); } });
test('the recorded poses are sound', () => { for (const n of NPCS.filter((n) => !n.tool)) { assert.ok(n.height * SCALE > 1.2 && n.height * SCALE < 1.6, n.name + n.height); assert.ok(n.lods[0].tris > 18000 && n.lods[0].tris < 24000 && n.lods[1].tris < 9000 && n.lods[2].tris < 4000); for (const k of ['idle', 'walk', 'turn', 'wave', 'talk', 'dance', 'party', 'ride', 'cheer', ...n.acts]) { const c = n.clips[k]; assert.ok(c && c.start + c.n < n.rows, n.name + k); } assert.ok(n.clips.walk.stride > 0.3 && n.clips.turn.rate > 1); } });
test('nobody stands in water, walkers keep to paths and sidewalks, lawn people stay on the grass', () => {
  const sim = make(), D = surfaces(life.floors, sim.groups.map((G) => [G.hx, G.hz, 70])), at = (v) => Math.round(v * 2); let lawn = 0, path = 0;
  assert.ok(D.wet(-130, 0, 0) && D.wet(-85, 0, 0), 'the lagoon is water'); assert.ok(!D.wet(-110, 27, 0), 'its path is not');
  for (const G of sim.groups) for (const p of G.all) {
    assert.ok(!D.wet(p.x, p.z, p.y), `${G.hx}, ${G.hz}: water at ${p.x}, ${p.z}`); const g = D.grass(p.x, p.z, p.y);
    if (G.walk || !G.mode) { path++; assert.ok(!g, `${G.hx}, ${G.hz}: a stroll over the grass at ${p.x}, ${p.z}`); } if (G.mode === 'lawn') { lawn++; assert.ok(g); }
  }
  for (const o of sim.list) if (o.name.startsWith('grand') && !o.G.mode && Math.abs(o.hz) <= 30) assert.ok(!D.grass(o.x, o.z, o.y), o.name + ' on the path');
  const did = {}; for (let t = 0; t < 120; t += 1 / 30) { sim.update(1 / 30, null); for (const o of sim.list) if (o.G.mode === 'lawn') did[o.clip] = (did[o.clip] || 0) + 1 / 30; }
  const all = Object.values(did).reduce((a, b) => a + b, 0), fun = ['dance', 'party', 'talk', 'hop', 'flex', 'rock'].reduce((a, k) => a + (did[k] || 0), 0); console.log(`${sim.groups.filter((G) => G.mode === 'lawn').length} groups on the grass, dancing or talking ${((100 * fun) / all).toFixed(0)}% of the time; walking ${((100 * (did.walk || 0)) / all).toFixed(0)}%`);
  assert.ok(lawn > 0 && path > 0 && fun / all > 0.45 && (did.walk || 0) / all < 0.1);
});
test('no pose makes a monkey vanish: body size stays the same in every recorded pose', () => {
  const h = (v) => { const e = (v >> 10) & 31, m = v & 1023, k = v & 0x8000 ? -1 : 1; return e ? k * 2 ** (e - 15) * (1 + m / 1024) : k * 2 ** -14 * (m / 1024); };
  for (const n of NPCS.filter((q) => !q.tool)) {
    const b = zlib.inflateSync(Buffer.from(n.pose, 'base64')), p = new Uint16Array(b.buffer, b.byteOffset, b.length / 2), B = n.cols / 3, len = (r, k) => { const o = (r * n.cols + k * 3) * 4; return Math.hypot(h(p[o + 1]), h(p[o + 5]), h(p[o + 9])); }; assert.equal(p.length, n.rows * n.cols * 4);
    for (let r = 0; r < n.rows; r++) { const k = Array.from({ length: B }, (_, i) => len(r, i) / (len(0, i) || 1)).sort((x, y) => x - y)[B >> 1]; assert.ok(k > 0.8 && k < 1.25, `${n.name} pose ${r}: size ${k}`); }
  }
});
