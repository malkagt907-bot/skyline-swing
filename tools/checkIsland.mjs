// MAP PLANNER CHECK: builds the whole island without graphics and looks for things in the wrong place.
//   node tools/checkIsland.mjs                 everything (8 lines per module and problem kind)
//   node tools/checkIsland.mjs stadium         only problems where module "stadium" is involved
//   node tools/checkIsland.mjs stadium --all   no line limit
//   node tools/checkIsland.mjs --map out.svg   also draws a labelled top-down plan (solids coloured by module)
//   node tools/checkIsland.mjs --json out.json all problems as data
//   node tools/checkIsland.mjs --md out.md     problem list sorted by module (src/island/PLACEMENT.md is made this way)
// Exit code 1 when there are ERROR lines. "warn" lines are worth a look, not always wrong. Positions are x, y, z (north = -z).
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL, fileURLToPath } from 'node:url';
const T0 = Date.now(), HERE = path.dirname(fileURLToPath(import.meta.url)), ISL = path.join(HERE, '../src/island');
const argv = process.argv.slice(2), opt = (k) => { const i = argv.indexOf(k); return i < 0 ? null : argv.splice(i, 2)[1]; }, flag = (k) => { const i = argv.indexOf(k); if (i < 0) return false; argv.splice(i, 1); return true; };
const svgOut = opt('--map'), jsonOut = opt('--json'), mdOut = opt('--md'), ALL = flag('--all'), ONLY = argv[0] || null;
const imp = (f) => import(pathToFileURL(path.join(ISL, f)).href);
const { beachY } = await imp('mods/coast/shape.js'), L = await imp('layout.js'), { World, CELL, NEAR } = await imp('world.js'), { Builder } = await imp('kit.js'), { TILE } = await imp('tiles.js');

// ------------------------------------------------------------------ problems
const issues = [], r1 = (v) => Math.round(v * 10) / 10, at = (x, y, z) => `(${r1(x)}, ${r1(y)}, ${r1(z)})`;
/** kind = short id, mods = modules involved (the first one should fix it) */
const add = (sev, kind, mods, p, text) => issues.push({ sev, kind, mods: [].concat(mods), x: r1(p ? p[0] : 0), y: r1(p ? p[1] : 0), z: r1(p ? p[2] : 0), pos: !!p, text });
const err = (...a) => add('ERROR', ...a), warn = (...a) => add('warn', ...a);

// ------------------------------------------------------------------ build (each module imported alone, so one broken file does not stop the check)
const src = fs.readFileSync(path.join(ISL, 'modules.js'), 'utf8'), NAMES = (/MODS\s*=\s*\{([^}]*)\}/.exec(src)[1]).split(',').map((s) => s.trim()).filter(Boolean), MODS = {};
for (const n of NAMES) { try { MODS[n] = await imp(`mods/${n}.js`); } catch (e) { err('broken', n, null, 'file does not load: ' + String(e.message).split('\n')[0]); } }
const steps = []; for (const k of ['prefabs', 'build', 'dress']) for (const n of NAMES) if (MODS[n] && MODS[n][k]) steps.push([`${n}:${k}`, MODS[n][k]]);
const w = new World(), puts = [], slices = [];                // slices = which vertices of which map cell came from which module
const modOf = (s) => String(s || '').split(':')[0];
{
  const put = w.put, solid = w.solid; let inPut = null;
  w.solid = function (...a) { const r = solid.apply(this, a), b = this.boxes[this.boxes.length - 1]; b.mod = modOf(this.mod); b.put = inPut; return r; };
  w.put = function (name, x, y, z, ry = 0, s = 1, o = {}) {
    const rec = { name, x, y, z, ry, s, mod: modOf(this.mod), known: this.prefabs.has(name), b0: this.boxes.length }, was = inPut; inPut = rec;
    try { return put.call(this, name, x, y, z, ry, s, o); } finally { inPut = was; rec.b1 = this.boxes.length; puts.push(rec); }
  };
}
for (const st of steps) {
  const before = new Map([...w.cells].map(([k, c]) => [k, [c.b.vertexCount, c.b.idx.length]])); w.run([st]); const mod = modOf(st[0]);
  for (const [k, c] of w.cells) { const [v0, i0] = before.get(k) || [0, 0]; if (c.b.vertexCount > v0) slices.push({ mod, k, c, v0, v1: c.b.vertexCount, i0, i1: c.b.idx.length }); }
}
for (const e of w.errors || []) err('broken', modOf(e.split(':')[0]), null, 'crashed while building: ' + e.split('\n').slice(0, 3).join(' ').slice(0, 400));
for (const n of w.missing) { const l = puts.filter((q) => q.name === n), p = l[0]; err('missing prefab', p.mod, [p.x, p.y, p.z], `prefab "${n}" does not exist (placed ${l.length}x by ${[...new Set(l.map((q) => q.mod))].join(', ')})`); }
const built = Object.fromEntries(NAMES.map((n) => [n, slices.some((s) => s.mod === n) || w.boxes.some((b) => b.mod === n)]));
const PREFAB_ONLY = new Set(['foliage', 'vehicles', 'props', 'traffic']);

// ------------------------------------------------------------------ helpers
const B = w.boxes, S = (b) => [b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z], C = (b) => [(b.min.x + b.max.x) / 2, (b.min.y + b.max.y) / 2, (b.min.z + b.max.z) / 2];
const label = (b) => (b.tag && modOf(b.tag) !== b.mod ? `${b.mod}/${b.tag}` : b.mod) + ` ${S(b).map(r1).join('x')} m`;
const G = 16, grid = new Map(), key = (i, j) => i * 4096 + j, good = [];
const cellsOf = (x0, z0, x1, z1, f) => { for (let i = Math.floor(x0 / G); i <= Math.floor(x1 / G); i++) for (let j = Math.floor(z0 / G); j <= Math.floor(z1 / G); j++) f(key(i, j)); };
for (const b of B) {
  const v = [b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z];
  if (v.some((q) => !Number.isFinite(q))) { err('bad box', b.mod, null, `solid with NaN size (${b.tag})`); continue; }
  if (S(b).some((q) => q < 0.005)) { err('bad box', b.mod, C(b), `solid with zero size: ${label(b)}`); continue; }
  b.id = good.length; good.push(b); if (S(b)[0] < 1500 && S(b)[2] < 1500) cellsOf(b.min.x, b.min.z, b.max.x, b.max.z, (k) => { let a = grid.get(k); if (!a) grid.set(k, (a = [])); a.push(b); });
}
/** Solids whose footprint touches a rectangle. */
const near = (x0, z0, x1, z1) => { const s = new Set(); cellsOf(x0, z0, x1, z1, (k) => { for (const b of grid.get(k) || []) if (b.max.x >= x0 && b.min.x <= x1 && b.max.z >= z0 && b.min.z <= z1) s.add(b); }); return [...s]; };
const inR = (x, z, r, m = 0) => x >= r[0] - m && x <= r[1] + m && z >= r[2] - m && z <= r[3] + m;
const rectOf = (a, m = 0) => [a.x - a.w / 2 - m, a.x + a.w / 2 + m, a.z - a.d / 2 - m, a.z + a.d / 2 + m];
const A = L.ANCHOR, PAD = rectOf(A.airfield), CL = A.cliffs, isl = (x, z) => Math.hypot(x - A.islet.x, z - A.islet.z) / A.islet.r;
/** Height of the walkable ground without solids: street, beach slope, sea (boats float at -2). */
const ground = (x, z) => { const e = L.edge(x, z); if (inR(x, z, PAD)) return 0; if (isl(x, z) < 1) return A.islet.y * (1 - isl(x, z) ** 2) - 0.2; const g = e <= 0 && w.data.groundY ? w.data.groundY(x, z) : 0; return e <= 0 ? g : Math.max(-2, beachY(x, z)); };
const edgeRange = (b) => { let lo = 1e9, hi = -1e9; const n = (a) => Math.max(1, Math.ceil(a / 2)), [sx, , sz] = S(b), nx = n(sx), nz = n(sz); for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { const e = L.edge(b.min.x + (sx * i) / nx, b.min.z + (sz * j) / nz); lo = Math.min(lo, e); hi = Math.max(hi, e); } return [lo, hi]; };
// things that hang, stick to a wall or lie on water: no "stands on something" test
const HANG = new Set(['vine', 'tire_swing', 'ac_window', 'rope_bridge', 'clothes_line', 'lifebuoy', 'lantern', 'rope_coil', 'reeds', 'piling']), BOATS = /^boat_/, LEAFY = /^(tree|palm|pine|willow|bush|fern|banana|flower|vine|reeds|lily|rock)/;
const bodyOf = (mod) => mod === 'buildings' || mod === 'towers', whoBuilds = (x) => (L.district(x) === 'low' || L.district(x) === 'mid' ? 'buildings' : 'towers');
const isBoat = (b) => b.put && BOATS.test(b.put.name);

// moving things (wheel, trains, cars): size from their model, place from calling update() with a stand-in object
const fakeObj = () => {
  const V = () => ({ x: 0, y: 0, z: 0, order: 'XYZ', set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }, copy(o) { this.x = o.x; this.y = o.y; this.z = o.z; return this; }, setScalar(s) { return this.set(s, s, s); } });
  return { position: V(), rotation: V(), scale: V().set(1, 1, 1), quaternion: { set() {}, setFromEuler() {}, setFromAxisAngle() {}, copy() {} }, matrix: {}, userData: {}, visible: true, lookAt() {}, updateMatrix() {}, rotateY(a) { this.rotation.y += a; }, rotateX(a) { this.rotation.x += a; }, rotateZ(a) { this.rotation.z += a; } };
};
const geo = new Map(), movers = w.movers.map((m) => {
  const mod = modOf(m.mod);
  if (!geo.has(m.key)) {
    const b = new Builder(); try { m.build(b); } catch (e) { err('broken', mod, null, `mover ${m.key}: ${e.message}`); }
    const q = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9]; for (let i = 0; i < b.pos.length; i += 3) for (let k = 0; k < 3; k++) { q[k * 2] = Math.min(q[k * 2], b.pos[i + k]); q[k * 2 + 1] = Math.max(q[k * 2 + 1], b.pos[i + k]); } geo.set(m.key, { q, tris: b.triangles });
  }
  const o = fakeObj(); let ok = true; try { m.update(o, 1, 1 / 60); } catch (e) { ok = false; warn('mover', mod, null, `update of ${m.key} could not run headless: ${e.message}`); }
  return { m, mod, o, ok, ...geo.get(m.key) };
});

// ------------------------------------------------------------------ 1 landmarks
const info = [], bbox = (l) => l.reduce((q, b) => [Math.min(q[0], b.min.x), Math.max(q[1], b.max.x), Math.min(q[2], b.min.z), Math.max(q[3], b.max.z), Math.max(q[4], b.max.y)], [1e9, -1e9, 1e9, -1e9, -1e9]);
/** Highest visible point inside a rectangle. */
const visTop = (r, mods) => { let m = -1e9; for (const s of slices) { if (mods && !mods.includes(s.mod)) continue; const p = s.c.b.pos; for (let i = s.v0 * 3; i < s.v1 * 3; i += 3) if (p[i + 1] > m && inR(p[i], p[i + 2], r)) m = p[i + 1]; } return m; };
const size = (name, mod, l, cx, cz, wx, wz, tol = 4) => {
  if (!l.length) { err('landmark', mod, [cx, 0, cz], `${name}: nothing solid is built here yet`); return null; }
  const q = bbox(l), X = (q[0] + q[1]) / 2, Z = (q[2] + q[3]) / 2, W = q[1] - q[0], D = q[3] - q[2];
  if (wx && (Math.abs(W - wx) > tol * 2 || Math.abs(D - wz) > tol * 2)) warn('landmark', mod, [X, 0, Z], `${name}: solids are ${r1(W)} x ${r1(D)} m, plan says ${wx} x ${wz}`);
  if (Math.hypot(X - cx, Z - cz) > tol) warn('landmark', mod, [X, 0, Z], `${name}: centre is ${r1(Math.hypot(X - cx, Z - cz))} m away from the plan (${cx}, ${cz})`);
  info.push(`${name}: centre (${r1(X)}, ${r1(Z)}), ${r1(W)} x ${r1(D)} m, top ${r1(q[4])} m`); return q;
};
const hgt = (name, mod, p, got, want, tol) => { if (Math.abs(got - want) > tol) err('landmark', mod, [p.x, want, p.z], `${name}: is ${r1(got)} m, plan says ${want} m`); };
const here = (r, f = () => true) => good.filter((b) => { const c = C(b); return inR(c[0], c[2], r) && f(b); });
{
  const gt = here(rectOf(A.giantTower), (b) => S(b)[1] > 4 && b.max.y > 25 && b.mod !== 'props' && b.mod !== 'plaza'), q = size('Giant tower', 'towers', gt, 360, 0, 60, 60, 6);
  if (q) hgt('Giant tower top with spire', 'towers', A.giantTower, Math.max(q[4], visTop(rectOf(A.giantTower))), 203, 3);
  size('Fountain plaza', 'plaza', good.filter((b) => b.mod === 'plaza'), 265, 0, 0, 0, 25);
  const st = size('Stadium', 'stadium', good.filter((b) => b.mod === 'stadium' && !b.put && b.max.y > 6), 165, 95, 100, 65, 4); if (st) hgt('Stadium height', 'stadium', A.stadium, st[4], 14, 3);
  const si = good.filter((b) => b.mod === 'site' && !b.put), slabs = si.filter((b) => S(b)[0] * S(b)[2] > 120 && S(b)[1] < 1.2 && b.min.y > 1);
  if (size('Construction site', 'site', si.filter((b) => b.max.y < 30 && b.max.y > 2), 60, -90, 65, 50, 8)) {
    const lev = []; for (const b of slabs) if (!lev.some((y) => Math.abs(y - b.max.y) < 1)) lev.push(b.max.y); lev.sort((a, b) => a - b); info.push(`Construction floors at y = ${lev.map(r1).join(', ')}`);
    if (lev.length < 6) err('landmark', 'site', [60, 0, -90], `construction: ${lev.length} open floors found above the ground, plan says 7 floors`);
    const roof = lev.length ? lev[lev.length - 1] : 22, hi = si.filter((b) => b.min.y > roof + 10), t = Math.max(...si.map((b) => b.max.y), visTop([0, 130, -160, -30], ['site']));
    if (Math.abs(t - roof - 20) > 6) warn('landmark', 'site', [60, t, -90], `crane top is ${r1(t - roof)} m above the roof, plan says about 20 m`);
    if (!hi.length) err('landmark', 'site', [60, roof + 15, -90], 'crane arm has no solids (players want to web and climb it)');
    else { const h = bbox(hi), arm = Math.hypot(h[1] - h[0], h[3] - h[2]); info.push(`Crane: top ${r1(t)} m (roof ${r1(roof)}), arm solids span ${r1(arm)} m`); if (arm < 34) warn('landmark', 'site', [60, roof + 15, -90], `crane arm solids span only ${r1(arm)} m, plan says 38 m`); }
  }
  size('Arrival roof', 'arrival', here(rectOf(A.arrival), (b) => Math.abs(b.max.y - 24) < 0.35 && S(b)[0] * S(b)[2] > 4), -35, 90, 48, 38, 3);
  size('Lagoon', 'park', here(rectOf(A.lagoon)), -110, 0, 0, 0, 25);
  size('Fair', 'fair', good.filter((b) => b.mod === 'fair'), -270, 0, 0, 0, 25);
  if (built.fair) { let t = visTop(rectOf(A.fair, 5), ['fair']); for (const m of movers) if (m.mod === 'fair') t = Math.max(t, m.o.position.y + m.q[3]); info.push(`Ferris wheel top ${r1(t)} m`); hgt('Ferris wheel', 'fair', A.fair, t, 34, 4); }
  const lq = size('Lighthouse', 'west', good.filter((b) => b.mod === 'west' && !b.put && Math.hypot(C(b)[0] - A.lighthouse.x, C(b)[2] - A.lighthouse.z) < 4), A.lighthouse.x, A.lighthouse.z, 0, 0, 6); if (lq && lq[4] < 14) warn('landmark', 'west', [-490, lq[4], 10], `lighthouse is only ${r1(lq[4])} m high`);
  size('Airfield pad', 'coast', here(PAD, (b) => Math.abs(b.max.y) < 0.3 && S(b)[0] * S(b)[2] > 50 && (b.mod === 'coast' || b.mod === 'west')), -310, 242, 190, 80, 4);
  if (!puts.some((p) => p.name === 'plane') && !w.movers.some((m) => /plane/.test(m.key))) err('landmark', 'west', [-310, 0, 242], 'airfield: no plane placed');
  if (built.west && !here(PAD, (b) => b.mod === 'west' && b.max.y > 4).length) err('landmark', 'west', [-310, 0, 242], 'airfield: no hangar / control tower solids');
  for (const x of A.docks.xs) { const l = good.filter((b) => b.mod === 'docks' && Math.abs(C(b)[0] - x) < 25 && b.max.y < 2.5 && S(b)[0] * S(b)[2] > 6), k = size(`Dock ${x}`, 'docks', l, x, -220, 0, 0, 14); if (k && (k[2] > -240 || k[3] < -198)) err('landmark', 'docks', [x, 0, -220], `dock runs from z ${r1(k[3])} to ${r1(k[2])}, plan says -195 to -245`); }
  const boats = puts.filter((p) => BOATS.test(p.name)), n = (k) => boats.filter((p) => p.name === k).length; info.push(`Boats: ${n('boat_fishing')} fishing, ${n('boat_speed')} speed, ${n('boat_yacht')} yacht`);
  for (const k of ['boat_fishing', 'boat_speed', 'boat_yacht']) if (n(k) < 2) warn('landmark', 'docks', [-90, -2, -220], `${k}: ${n(k)} placed, plan says 2 tied at the docks`);
  size('Sand islet', 'coast', good.filter((b) => b.mod === 'coast' && isl(C(b)[0], C(b)[2]) < 1.1 && b.max.y > -1), -135, 265, 48, 48, 8);
  const cq = size('East cliffs', 'coast', here([CL.x0, CL.x1 + 20, CL.z0 - 10, CL.z1 + 10], (b) => b.mod === 'coast' && b.max.y > 4), 478, 0, 0, 0, 18); if (cq) hgt('Cliffs height', 'coast', { x: 478, z: 0 }, cq[4], 16, 2.5);
  const dk = good.filter((b) => b.mod === 'monorail' && b.max.y > 17 && b.max.y < 19.5), per = new Set(); for (const b of dk) { const c = C(b); per.add(Math.round((Math.atan2(c[2], c[0] / 2) * 18) / Math.PI)); }
  if (!dk.length) err('landmark', 'monorail', [0, 18, 168], 'no deck solids at y = 18'); else { if (per.size < 30) warn('landmark', 'monorail', null, 'the deck solids do not go all the way round'); const ys = dk.map((b) => b.max.y); info.push(`Monorail deck top y ${r1(Math.min(...ys))} to ${r1(Math.max(...ys))}, ${dk.length} solids`); }
  if (!good.some((b) => b.mod === 'coast' && b.max.y > 2.5 && b.max.y < 3.7 && Math.abs(L.edge(C(b)[0], C(b)[2])) < 2)) err('landmark', 'coast', null, 'no sea wall solids (3 m high on the city edge)');
}

// ------------------------------------------------------------------ 2 buildings
{
  const cs = L.LOTS.filter((l) => l.comingSoon), ramp = {}, soon = [], ti = (TILE.soon || {}).i; let made = 0;
  if (L.LOTS.length < 200) err('buildings', 'layout', null, `${L.LOTS.length} lots, plan says 200+`); if (cs.length < 12 || cs.length > 18) err('buildings', 'layout', null, `${cs.length} COMING SOON lots, plan says 12-18`);
  for (const s of slices) { const b = s.c.b; for (let v = s.v0; v < s.v1; v++) if (b.fx[v * 4] === ti) { soon.push([b.pos[v * 3], b.pos[v * 3 + 1], b.pos[v * 3 + 2], s.mod]); v += 3; } }
  for (const l of L.LOTS) {
    const mod = whoBuilds(l.x), own = near(l.x0 + 1, l.z0 + 1, l.x1 - 1, l.z1 - 1).filter((b) => bodyOf(b.mod) && !b.put && S(b)[0] > 2 && S(b)[2] > 2 && S(b)[1] > 1.5);
    if (!own.length) { err('buildings', mod, [l.x, 0, l.z], `lot ${l.id} is empty: no building solids`); continue; }
    const t = Math.max(...own.map((b) => b.max.y)), [lo, hi] = L.heightRange(l.x), gy = Math.min(...own.map((b) => b.min.y)); made++; (ramp[l.district] = ramp[l.district] || []).push(t);
    if ((t < lo - 3 || t > hi + 12) && l.h >= lo - 3 && l.h <= hi + 4) err('buildings', mod, [l.x, t, l.z], `lot ${l.id} is ${r1(t)} m high, zone range is ${lo}-${hi} (lot plan ${r1(l.h)})`);
    if (!w.roofs.some((r) => r.x1 > l.x0 + 1 && r.x0 < l.x1 - 1 && r.z1 > l.z0 + 1 && r.z0 < l.z1 - 1)) warn('buildings', mod, [l.x, l.h, l.z], `lot ${l.id} (${l.family}) registers no w.roof()`);
    if (gy > 0.5) err('buildings', mod, [l.x, gy, l.z], `lot ${l.id}: walls start ${r1(gy)} m above the ground`);
    if (l.comingSoon && !soon.some((p) => inR(p[0], p[2], [l.x0, l.x1, l.z0, l.z1], 2.5))) warn('buildings', mod, [l.x, 4, l.z], `lot ${l.id} should carry a COMING SOON sign (tile soon), none found`);
  }
  info.push(`Buildings ${made} of ${L.LOTS.length} lots; heights ${Object.entries(ramp).map(([k, v]) => `${k} ${r1(Math.min(...v))}-${r1(Math.max(...v))}`).join(', ')}; COMING SOON lots ${cs.length}, sign faces ${soon.length}`);
  for (const r of w.roofs) {
    const c = [(r.x0 + r.x1) / 2, r.y, (r.z0 + r.z1) / 2]; if (!c.every(Number.isFinite) || r.x1 - r.x0 < 0.5 || r.z1 - r.z0 < 0.5) { err('roof', 'buildings', [r.x0 || 0, r.y || 0, r.z0 || 0], 'w.roof() with bad size'); continue; }
    if (!near(c[0] - 0.1, c[2] - 0.1, c[0] + 0.1, c[2] + 0.1).some((b) => Math.abs(b.max.y - r.y) < 0.3)) warn('roof', whoBuilds(c[0]), c, `w.roof() at y ${r1(r.y)} has no solid at that height under its middle`);
  }
}

// ------------------------------------------------------------------ 3 overlaps between modules
// pairs that may touch or share space, with the reason
const OK_PAIR = {
  'coast|monorail': 'pillars stand in the sand and next to the wall', 'coast|roads': 'stairs, ramps and the causeway meet the wall', 'coast|docks': 'piers start in the sand', 'park|roads': 'paths meet the sidewalk', 'plaza|roads': 'paving', 'roads|stadium': 'paving', 'roads|site': 'kerbs',
};
const SURF = (b) => S(b)[1] < 0.6 && b.max.y < 0.6;            // flat ground plates
const dups = new Map(), seenPair = new Set();
for (const b of good) { const k = [b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z].map((v) => Math.round(v * 50)).join(); if (dups.has(k)) { const o = dups.get(k); err('duplicate', [b.mod, o.mod], C(b), `same box twice: ${label(b)} and ${label(o)}`); } else dups.set(k, b); }
for (const a of good) for (const b of near(a.min.x, a.min.z, a.max.x, a.max.z)) {
  if (b.id <= a.id || a.mod === b.mod) continue;
  const ox = Math.min(a.max.x, b.max.x) - Math.max(a.min.x, b.min.x), oy = Math.min(a.max.y, b.max.y) - Math.max(a.min.y, b.min.y), oz = Math.min(a.max.z, b.max.z) - Math.max(a.min.z, b.min.z), m = Math.min(ox, oy, oz);
  if (m <= 0.3 || OK_PAIR[[a.mod, b.mod].sort().join('|')] || SURF(a) || SURF(b)) continue;
  const nm = [a, b].map((q) => q.put && q.put.name); if ((nm.some((n) => n && HANG.has(n)) && m < 1) || (nm.some((n) => n && LEAFY.test(n)) && m < 0.5)) continue;
  const vol = (q) => S(q)[0] * S(q)[1] * S(q)[2], small = vol(a) < vol(b) ? a : b, big = small === a ? b : a, pk = `${small.put ? puts.indexOf(small.put) : small.mod + Math.round(C(small)[0] / 8) + ',' + Math.round(C(small)[2] / 8)}|${big.mod}`; if (seenPair.has(pk)) continue; seenPair.add(pk);
  (m > 0.6 ? err : warn)('overlap', [small.mod, big.mod], [(Math.max(a.min.x, b.min.x) + Math.min(a.max.x, b.max.x)) / 2, Math.max(a.min.y, b.min.y), (Math.max(a.min.z, b.min.z) + Math.min(a.max.z, b.max.z)) / 2], `${label(small)} is ${r1(m)} m inside ${label(big)}`);
}

// ------------------------------------------------------------------ 4 streets, swing corridor, monorail path, sight line
const SW = L.SIDEWALK, lanes = [], RINGROAD = [-11, -3.5], inCity = (x, z) => L.edge(x, z) < L.RING.d0;      // asphalt rectangles; the ring street is tested with edge()
for (const s of [...L.AVENUES, ...L.STREETS]) {
  const h = s.w / 2 - SW, v = s.dir === 'x'; let parts = v ? [[-470, 470]] : [[-160, 160]]; if (s.skipBand) parts = [[-160, -41], [41, 160]]; if (s.skip) parts = [[-470, s.skip[0] - 7], [s.skip[1] + 7, 470]];
  for (const [p, q] of parts) lanes.push({ name: `${s.w === 22 ? 'avenue' : 'street'} ${v ? 'z' : 'x'}=${s.c}`, dir: s.dir, c: s.c, x0: v ? p : s.c - h, x1: v ? q : s.c + h, z0: v ? s.c - h : p, z1: v ? s.c + h : q });
}
for (const b of good) {
  const [cx, , cz] = C(b);
  if (b.min.y < 4.5 && b.max.y > 0.3 && !SURF(b)) {
    let hit = null; for (const r of lanes) { const x0 = Math.max(b.min.x, r.x0), x1 = Math.min(b.max.x, r.x1), z0 = Math.max(b.min.z, r.z0), z1 = Math.min(b.max.z, r.z1); if (x1 - x0 > 0.15 && z1 - z0 > 0.15 && inCity((x0 + x1) / 2, (z0 + z1) / 2)) { hit = [r, r.dir === 'x' ? z1 - z0 : x1 - x0, (x0 + x1) / 2, (z0 + z1) / 2]; break; } }
    if (hit && b.min.y > 1.9 && hit[1] < 0.7) { /* leaves or an awning just over the gutter: cars keep further out */ } else if (hit) err('blocks traffic', b.mod, [hit[2], b.min.y, hit[3]], `${label(b)} stands ${r1(hit[1])} m into the asphalt of ${hit[0].name}`);
    else { const [lo, hi] = edgeRange(b); if (lo < RINGROAD[1] - 0.15 && hi > RINGROAD[0] + (b.min.y > 1.9 ? 0.7 : 0.15) && !(b.min.y > 1.9 && lo > RINGROAD[1] - 0.7)) err('blocks traffic', b.mod, [cx, b.min.y, cz], `${label(b)} stands on the ring street asphalt`); }
  }
  if (b.max.y > 5 && b.min.y < 60 && b.mod !== 'monorail' && inCity(cx, cz)) for (const a of L.AVENUES) {
    const v = a.dir === 'x', lo = v ? b.min.z : b.min.x, hi = v ? b.max.z : b.max.x; if (hi < a.c - 7.9 || lo > a.c + 7.9) continue; const low = b.max.y < 8.5; if (low && (b.tag === 'traffic_light' || hi < a.c - 6 || lo > a.c + 6)) continue;   // lamp arms, signals and street trees at the kerb are fine
    (low ? warn : err)('swing corridor', b.mod, [cx, b.min.y, cz], `${label(b)} (y ${r1(b.min.y)}-${r1(b.max.y)}) is within 8 m of the centre of avenue ${v ? 'z' : 'x'}=${a.c}${low ? ' (low, fine if it is only a lamp arm)' : ''}`); break;
  }
  if (b.mod !== 'monorail' && b.max.y > 14 && b.min.y < 23) { const [lo, hi] = edgeRange(b); if (lo < 10.5 && hi > 5.5) err('monorail path', b.mod, [cx, b.min.y, cz], `${label(b)} (y ${r1(b.min.y)}-${r1(b.max.y)}) is in the way of the trains (keep edge() 5.5-10.5 free from y 14 to 23)`); }
}
for (const l of L.LOTS) for (const r of lanes) if (Math.min(l.x1, r.x1) - Math.max(l.x0, r.x0) > 0 && Math.min(l.z1, r.z1) - Math.max(l.z0, r.z0) > 0) err('plan', 'layout', [l.x, 0, l.z], `lot ${l.id} lies on ${r.name}`);
{ // crosswalk ends: the places on both sidewalks where people step off at every crossing
  const E = [...L.AVENUES, ...L.STREETS], xs = E.filter((s) => s.dir === 'z'), zs = E.filter((s) => s.dir === 'x');
  for (const a of xs) for (const b of zs) {
    if (b.skip && a.c > b.skip[0] - 8 && a.c < b.skip[1] + 8) continue; const ha = a.w / 2 - SW, hb = b.w / 2 - SW, pads = [];
    for (const i of [-1, 1]) for (const j of [-1, 1]) { pads.push([a.c + i * (ha + 1), b.c + j * (b.w / 2 - 1.2)], [a.c + i * (a.w / 2 - 1.2), b.c + j * (hb + 1)]); }
    for (const [x, z] of pads) if (inCity(x, z)) { const q = near(x - 0.5, z - 0.5, x + 0.5, z + 0.5).find((k) => k.min.y < 1.8 && k.max.y > 0.5 && S(k)[0] > 0.5 && S(k)[2] > 0.5); if (q) warn('crosswalk', q.mod, [x, 0, z], `${label(q)} stands where people step off the crosswalk`); }
  }
}
/** First solid on the line o → o + d. */
const ray = (o, d, skip) => { let best = null; for (const b of good) { if (skip(b)) continue; let t0 = 0, t1 = 1; for (const k of ['x', 'y', 'z']) { if (Math.abs(d[k]) < 1e-9) { if (o[k] < b.min[k] || o[k] > b.max[k]) { t0 = 2; break; } continue; } let p = (b.min[k] - o[k]) / d[k], q = (b.max[k] - o[k]) / d[k]; if (p > q) [p, q] = [q, p]; t0 = Math.max(t0, p); t1 = Math.min(t1, q); } if (t0 < t1 && (!best || t0 < best.t)) best = { t: t0, b }; } return best; };
{
  const s = L.SPAWN, o = { x: s.x, y: s.y + 0.8, z: s.z }, res = [60, 90, 120, 150, 170].map((y) => [y, ray(o, { x: 345 - o.x, y: y - o.y, z: -o.z }, (b) => inR(C(b)[0], C(b)[2], rectOf(A.giantTower, 2)))]);
  info.push('Sight line start roof to giant tower: ' + res.map(([y, h]) => `y ${y} ${h ? 'hidden by ' + label(h.b) : 'free'}`).join(', '));
  for (const [y, h] of res) if (h && y >= 120) (y >= 150 ? err : warn)('sight line', h.b.mod, C(h.b), `${label(h.b)} (top ${r1(h.b.max.y)}) hides the giant tower at y ${y} from the start roof`);
  for (const b of near(s.x - 2, s.z - 2, s.x + 2, s.z + 2)) if (b.max.y > s.y + 0.3 && b.min.y < s.y + 3) err('spawn', b.mod, C(b), `${label(b)} is within 2 m of the start point`);
  if (!near(s.x, s.z, s.x, s.z).some((b) => Math.abs(b.max.y - s.y) < 0.3)) err('spawn', 'arrival', [s.x, s.y, s.z], 'no floor under the start point');
}

// ------------------------------------------------------------------ 5 everybody in their own area
const bl = (q) => [q.x0, q.x1, q.z0, q.z1], onLot = (x, z) => L.LOTS.some((l) => inR(x, z, bl(l), 1.8));
const ALLOWED = {
  stadium: (x, z) => inR(x, z, bl(L.STADIUM_BLOCK), 1.5), site: (x, z, b) => b.min.y > 20 || inR(x, z, bl(L.SITE_BLOCK), 1.5), plaza: (x, z) => inR(x, z, [216, 330, -31, 31]), arrival: (x, z, b) => inR(x, z, [-79.5, -10.5, 69, 116], b.min.y > 2.4 ? 1.5 : 0),
  park: (x, z) => L.edge(x, z) < 0, fair: (x, z) => inR(x, z, rectOf(A.fair, 8)), west: (x, z) => x < -380 || inR(x, z, PAD, 3) || L.edge(x, z) > 0, docks: (x, z) => z < -150, monorail: (x, z) => { const e = L.edge(x, z); return (e > -2 && e < 16) || Math.hypot(x + 476, z) < 35; },
  buildings: (x, z, b) => onLot(x, z) || b.min.y > 4, towers: (x, z, b) => inR(x, z, rectOf(A.giantTower, 2)) || onLot(x, z) || b.min.y > 4,
};
for (const b of good) {
  const [x, , z] = C(b), f = ALLOWED[b.mod], e = L.edge(x, z); if (b.mod === 'lobby') continue;
  if (f && !f(x, z, b)) err('wrong area', b.mod, C(b), `${label(b)} stands outside the area of "${b.mod}" (zone here: ${L.zoneAt(x, z)})`);
  if (e > 42 && !['coast', 'docks'].includes(b.mod) && !isBoat(b) && !inR(x, z, PAD, 2) && isl(x, z) > 1.05 && !inR(x, z, [CL.x0, CL.x1 + 15, CL.z0 - 12, CL.z1 + 12]) && !near(b.min.x, b.min.z, b.max.x, b.max.z).some((q) => ['docks', 'coast'].includes(q.mod) && q.max.y > b.min.y - 0.6)) err('in the sea', b.mod, C(b), `${label(b)} stands in the sea`);
  if (b.max.y < (e > 0 ? -1.6 : -0.02) && !['coast', 'docks', 'park'].includes(b.mod) && !isBoat(b)) err('below ground', b.mod, C(b), `${label(b)} is completely under the ground (top y ${r1(b.max.y)})`);
}

// ------------------------------------------------------------------ 6 floating solids (must be connected to the ground through touching boxes)
{
  const ok = new Uint8Array(good.length), q = [], AIR = /sign|cable|rope|jib|flag|wire|lantern|balloon|swing|bird|cloud/, seen = new Set();
  for (const b of good) { const c = C(b), pts = [[c[0], c[2]], [b.min.x, b.min.z], [b.max.x, b.max.z], [b.min.x, b.max.z], [b.max.x, b.min.z]]; if (isBoat(b) || pts.some(([x, z]) => b.min.y <= ground(x, z) + 0.5)) { ok[b.id] = 1; q.push(b); } }
  while (q.length) { const b = q.pop(); for (const o of near(b.min.x - 0.5, b.min.z - 0.5, b.max.x + 0.5, b.max.z + 0.5)) if (!ok[o.id] && o.min.y <= b.max.y + 0.8 && o.max.y >= b.min.y - 0.8) { ok[o.id] = 1; q.push(o); } }
  for (const b of good) if (!ok[b.id] && b.mod !== 'lobby' && !AIR.test(b.tag || '')) { if (b.put) { if (seen.has(b.put)) continue; seen.add(b.put); } err('floating', b.mod, C(b), `${label(b)} touches nothing that stands on the ground (bottom y ${r1(b.min.y)})`); }
}

// ------------------------------------------------------------------ 7 every placed model: standing on something, not inside something, not twice
{
  const twice = new Map();
  for (const p of puts) {
    const P = [p.x, p.y, p.z]; if (![...P, p.ry, p.s].every(Number.isFinite)) { err('bad place', p.mod, null, `${p.name} placed at NaN`); continue; } if (!p.known || p.mod === 'lobby') continue;
    const k = `${p.name}|${Math.round(p.x * 5)}|${Math.round(p.y * 5)}|${Math.round(p.z * 5)}`; if (twice.has(k)) err('duplicate', [p.mod, twice.get(k).mod], P, `${p.name} placed twice on the same spot`); else twice.set(k, p);
    const mine = B.slice(p.b0, p.b1), own = new Set(mine), other = (x, z, r) => near(x - r, z - r, x + r, z + r).filter((b) => !own.has(b)), under = other(p.x, p.z, 0.05), fx = Math.sin(p.ry), fz = Math.cos(p.ry);
    if (p.name === 'vine') { if (!other(p.x - fx * 0.5, p.z - fz * 0.5, 0.35).some((b) => b.max.y > p.y - 2 * p.s && b.min.y < p.y)) warn('hanging', p.mod, P, 'vine hangs in the air: no wall behind it'); else if (under.some((b) => b.min.y < p.y - 1 && b.max.y > p.y - 1 && Math.min(p.x - b.min.x, b.max.x - p.x, p.z - b.min.z, b.max.z - p.z) > 0.35)) warn('hanging', p.mod, P, 'vine is hidden inside a wall'); continue; }
    if (p.name === 'ac_window') { if (!other(p.x - fx * 0.3, p.z - fz * 0.3, 0.25).some((b) => b.max.y > p.y && b.min.y < p.y + 0.5)) warn('hanging', p.mod, P, 'window AC has no wall behind it'); continue; }
    if (p.name === 'rope_bridge') {
      for (const s of [-1, 1]) { const ex = p.x + Math.cos(p.ry) * 2.9 * p.s * s, ez = p.z - Math.sin(p.ry) * 2.9 * p.s * s, n = other(ex, ez, 0.5); if (!n.some((b) => b.max.y >= p.y - 1 && b.min.y < p.y)) warn('hanging', p.mod, [ex, p.y, ez], 'rope bridge end has no building next to it'); else if (!n.some((b) => Math.abs(b.max.y - p.y) < 1.2)) warn('hanging', p.mod, [ex, p.y, ez], 'rope bridge ends at a blank wall, not at a roof edge or ledge'); } continue;
    }
    if (HANG.has(p.name) || p.name === 'lily') continue;
    if (BOATS.test(p.name)) { if (L.edge(p.x, p.z) < 35) warn('height', p.mod, P, `${p.name} lies on the beach`); else if (Math.abs(p.y - L.DIM.oceanY) > 0.5) err('height', p.mod, P, `${p.name}: waterline at y ${r1(p.y)}, sea is at ${L.DIM.oceanY}`); continue; }
    const best = [ground(p.x, p.z), ...under.map((b) => b.max.y)].reduce((a, b) => (Math.abs(b - p.y) < Math.abs(a - p.y) ? b : a)), tol = L.edge(p.x, p.z) > 0 ? 0.6 : 0.3, deep = under.find((b) => b.min.y < p.y - 0.4 && b.max.y > p.y + 0.5 && S(b)[0] > 1 && S(b)[2] > 1);
    if (deep) err('inside', [p.mod, deep.mod], P, `${p.name} stands inside ${label(deep)} (top y ${r1(deep.max.y)})`);
    else if (p.y - best > tol) err('floating', p.mod, P, `${p.name} floats ${r1(p.y - best)} m above what is under it`);
    else if (best - p.y > tol) warn('sunk', p.mod, P, `${p.name} is sunk ${r1(best - p.y)} m`);
    const foot = mine.filter((b) => b.min.y < p.y + 0.5); if (p.y > 3 && foot.length && !/^(tree_big|crate)/.test(p.name)) { const q = bbox(foot), bad = [[q[0], q[2]], [q[1], q[2]], [q[0], q[3]], [q[1], q[3]]].filter(([x, z]) => !other(x + Math.sign(p.x - x) * 0.2, z + Math.sign(p.z - z) * 0.2, 0).some((b) => Math.abs(b.max.y - p.y) < 0.6)); if (bad.length) err('over the edge', p.mod, P, `${p.name} hangs over the roof edge (${bad.length} of 4 corners without roof)`); }
    if (p.y < 1.5 && LEAFY.test(p.name)) { const hit = lanes.find((r) => inR(p.x, p.z, bl(r), -0.1)); if (hit && inCity(p.x, p.z)) err('blocks traffic', p.mod, P, `${p.name} grows on the asphalt of ${hit.name}`); }
  }
}

// ------------------------------------------------------------------ 8 solid but nothing to see = invisible wall
{
  const V = new Set(), q = (i, j, k) => ((i + 512) * 256 + j + 64) * 512 + k + 256, D = (p, a, b) => Math.hypot(p[a] - p[b], p[a + 1] - p[b + 1], p[a + 2] - p[b + 2]);
  for (const s of slices) { const { pos: p, idx } = s.c.b; for (let i = s.i0; i < s.i1; i += 3) { const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3, n = Math.min(30, Math.ceil(Math.max(D(p, a, b), D(p, b, c), D(p, a, c)) / 2.8)) || 1; for (let u = 0; u <= n; u++) for (let v = 0; v <= n - u; v++) { const t = n - u - v; V.add(q(Math.floor((p[a] * t + p[b] * u + p[c] * v) / n / 3), Math.floor((p[a + 1] * t + p[b + 1] * u + p[c + 1] * v) / n / 3), Math.floor((p[a + 2] * t + p[b + 2] * u + p[c + 2] * v) / n / 3))); } } }
  const vis = (x, y, z) => { const i = Math.floor(x / 3), j = Math.floor(y / 3), k = Math.floor(z / 3); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) if (V.has(q(i + a, j + b, k + c))) return true; return false; };
  for (const b of good) { const c = C(b); if (b.mod !== 'lobby' && b.max.y > 1 && !vis(c[0], b.max.y, c[2]) && !vis(b.min.x, b.max.y, b.min.z)) warn('invisible', b.mod, [c[0], b.max.y, c[2]], `${label(b)}: nothing visible within 3 m of its top`); }
}

// ------------------------------------------------------------------ 9 triangles
const cellT = new Map(); for (const c of w.cells.values()) { const k = `${c.i},${c.j}`, o = cellT.get(k) || { i: c.i, j: c.j, base: 0, near: 0, far: 0 }; o[c.layer] += c.b.triangles; cellT.set(k, o); }
for (const o of cellT.values()) if (o.near > 45000) {
  const who = {}; for (const s of slices) if (s.c.layer === 'near' && s.c.i === o.i && s.c.j === o.j) who[s.mod] = (who[s.mod] || 0) + (s.i1 - s.i0) / 3; const l = Object.entries(who).sort((a, b) => b[1] - a[1]);
  warn('triangles', l.slice(0, 2).map((q) => q[0]), [(o.i + 0.5) * CELL, 0, (o.j + 0.5) * CELL], `map cell has ${Math.round(o.near / 1000)}k near triangles (limit 45k): ${l.slice(0, 5).map(([n, v]) => `${n} ${Math.round(v / 1000)}k`).join(', ')}`);
}
const VIEWS = [['start roof', -35, 90, 25], ['avenue south', 0, 41, 2], ['avenue north', 0, -41, 20], ['stadium', 165, 48, 10], ['plaza', 265, 25, 2], ['giant tower', 320, 41, 60], ['lagoon', -110, 20, 2], ['fair', -270, 20, 2], ['west beach', -470, 20, 2], ['docks', -90, -200, 1], ['downtown', 223, -100, 40], ['west streets', -282, 80, 8], ['airfield', -310, 230, 2], ['tower top', 360, 0, 175]], viewRes = [];
for (const [name, x, z, y] of VIEWS) {
  let best = { t: 0, d: 0 };
  for (let a = 0; a < 12; a++) {
    const fx = Math.cos((a / 6) * Math.PI), fz = Math.sin((a / 6) * Math.PI); let t = 0, d = 0;
    for (const o of cellT.values()) {
      const cx = (o.i + 0.5) * CELL - x, cz = (o.j + 0.5) * CELL - z, r = Math.hypot(cx, cz), R = CELL * 0.75, f = cx * fx + cz * fz, s = Math.abs(cz * fx - cx * fz); if (!(r < R || (f > -R && s * Math.cos(0.87) - f * Math.sin(0.87) < R))) continue;
      const dx = Math.max(o.i * CELL - x, 0, x - (o.i + 1) * CELL), dz = Math.max(o.j * CELL - z, 0, z - (o.j + 1) * CELL), n = Math.hypot(dx, dz, Math.max(0, y - 90)) < NEAR; t += o.base + (n ? o.near : o.far); d += (o.base ? 1 : 0) + ((n ? o.near : o.far) ? 1 : 0);
    }
    if (t > best.t) best = { t, d };
  }
  viewRes.push([name, best.t, best.d]); if (best.t > 450000) warn('triangles', 'all', [x, y, z], `view "${name}" draws ${Math.round(best.t / 1000)}k triangles (limit 450k)`);
}
{ const bad = new Map(); for (const s of slices) { const p = s.c.b.pos; for (let i = s.v0 * 3; i < s.v1 * 3; i++) if (!Number.isFinite(p[i])) { bad.set(s.mod, (bad.get(s.mod) || 0) + 1); break; } } for (const [m, n] of bad) err('bad shape', m, null, `triangles with NaN corners in ${n} map cells`); }
if (good.length > 14000) warn('solids', 'all', null, `${good.length} solids in total; many more than needed makes the game physics slow`);
for (const n of NAMES) if (MODS[n] && !built[n] && !PREFAB_ONLY.has(n)) warn('not built', n, null, 'module builds nothing yet');

// more checks (cars driving, openings) live in their own file
try { const ex = path.join(HERE, 'checkIslandExtra.mjs'); if (fs.existsSync(ex)) await (await import(pathToFileURL(ex).href)).default({ w, L, good, near, puts, movers, slices, MODS, err, warn, info, C, S, label, lanes, inR, ground, built, fakeObj, r1, inCity, edgeRange }); } catch (e) { err('broken', 'checkIsland', null, 'extra checks: ' + String(e.stack).split('\n').slice(0, 3).join(' ')); }

// ------------------------------------------------------------------ report
const mine = issues.filter((q) => !ONLY || q.mods.includes(ONLY) || q.mods.includes('all')), shown = {}, kindKey = (q) => q.sev + q.mods[0] + q.kind;
mine.sort((a, b) => (a.sev < b.sev ? -1 : a.sev > b.sev ? 1 : 0) || a.mods[0].localeCompare(b.mods[0]) || a.kind.localeCompare(b.kind));
for (const q of mine) {
  const k = kindKey(q), head = `${q.sev.padEnd(5)} ${q.mods.join('+').padEnd(10)} ${q.kind.padEnd(14)} `; shown[k] = (shown[k] || 0) + 1;
  if (ALL || shown[k] <= 8) console.log(`${head}${q.pos ? at(q.x, q.y, q.z) + ' ' : ''}${q.text}`); else if (shown[k] === 9) console.log(`${head}... and ${mine.filter((z) => kindKey(z) === k).length - 8} more (--all shows them)`);
}
if (!ONLY) { console.log('\nLandmarks and buildings'); for (const i of info) console.log('  ' + i); }
console.log('\nTriangles (base / near / far) and solids'); const tot = { base: 0, near: 0, far: 0 };
for (const n of NAMES) { const o = { base: 0, near: 0, far: 0 }, bx = good.filter((b) => b.mod === n).length; for (const s of slices) if (s.mod === n) o[s.c.layer] += (s.i1 - s.i0) / 3; for (const k of ['base', 'near', 'far']) tot[k] += o[k]; if ((!ONLY || n === ONLY) && o.base + o.near + o.far + bx) console.log(`  ${n.padEnd(10)} ${o.base} / ${o.near} / ${o.far}   ${bx} solids`); }
if (!ONLY) { console.log(`  total      ${tot.base} / ${tot.near} / ${tot.far}   ${good.length} solids, ${w.movers.length} movers, ${puts.length} placed models`); console.log('Heaviest direction from 14 viewpoints (triangles/map pieces, moving things not counted): ' + viewRes.map(([n, t, d]) => `${n} ${Math.round(t / 1000)}k/${d}`).join(', ')); }
const ne = mine.filter((q) => q.sev === 'ERROR').length; console.log(`\n${ne} errors, ${mine.length - ne} warnings${ONLY ? ' for ' + ONLY : ''}. ${Date.now() - T0} ms`);
if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify({ issues, info, viewRes }, null, 1));

if (mdOut) {
  const o = ['# Placement problems by module', '', `Made by "node tools/checkIsland.mjs --md src/island/PLACEMENT.md" on ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC. Do not edit; "node tools/checkIsland.mjs yourmodule --all" gives a fresh, full list.`, `Positions are x, y, z in metres (north = -z). ${ne} errors, ${mine.length - ne} warnings.`];
  for (const m of [...new Set(mine.map((q) => q.mods[0]))].sort()) { o.push('', '## ' + m); const n = {}; for (const q of mine.filter((z) => z.mods[0] === m)) { n[q.kind] = (n[q.kind] || 0) + 1; if (n[q.kind] <= 12) o.push(`- ${q.sev === 'ERROR' ? '**error**' : 'warn'} ${q.kind} ${q.pos ? at(q.x, q.y, q.z) + ' ' : ''}${q.text}`); } for (const [k, c] of Object.entries(n)) if (c > 12) o.push(`- ${k}: ${c - 12} more not listed`); }
  o.push('', '## Measured', ...info.map((i) => '- ' + i)); fs.writeFileSync(mdOut, o.join('\n') + '\n');
}

// ------------------------------------------------------------------ plan drawing
if (svgOut) {
  const COL = { roads: '#9aa', coast: '#b9975b', monorail: '#24456f', buildings: '#f2994a', towers: '#8e3fa8', stadium: '#d6336c', site: '#f2c230', park: '#2f9e44', plaza: '#12b8a6', fair: '#e64980', arrival: '#e8372c', west: '#c2255c', docks: '#7a4a1e', props: '#1c7ed6', traffic: '#111', lobby: '#555', foliage: '#2b8a3e', vehicles: '#000' };
  const o = [], R = (x0, z0, x1, z1, a) => o.push(`<rect x="${r1(x0)}" y="${r1(z0)}" width="${r1(x1 - x0)}" height="${r1(z1 - z0)}" ${a}/>`), poly = (d, a) => o.push(`<polygon points="${L.outline(d, 8).map((p) => `${r1(p.x)},${r1(p.z)}`).join(' ')}" ${a}/>`), T = (x, z, s, t, a = '') => o.push(`<text x="${r1(x)}" y="${r1(z)}" font-size="${s}" text-anchor="middle" font-family="Arial" font-weight="bold" stroke="#fff" stroke-width="${s / 6}" paint-order="stroke" ${a}>${t}</text>`);
  R(-560, -300, 560, 320, 'fill="#36b3e6"'); poly(42, 'fill="#f3dba0"'); R(PAD[0], PAD[2], PAD[1], PAD[3], 'fill="#b9bec6"'); o.push(`<circle cx="${A.islet.x}" cy="${A.islet.z}" r="24" fill="#f3dba0"/>`); poly(0, 'fill="#d3d0c8"'); poly(-6, 'fill="none" stroke="#8c929b" stroke-width="10"');
  for (const r of lanes) { const v = r.dir === 'x', s = v ? Math.sqrt(Math.max(0, 146 ** 2 - r.c ** 2)) + 310 : Math.sqrt(146 ** 2 - Math.max(0, Math.abs(r.c) - 310) ** 2), a = Math.max(v ? r.x0 : r.z0, -s), b = Math.min(v ? r.x1 : r.z1, s); if (v) R(a, r.z0, b, r.z1, 'fill="#8c929b"'); else R(r.x0, a, r.x1, b, 'fill="#8c929b"'); o.push(`<path d="M${v ? `${r1(a)} ${r.c}H${r1(b)}` : `${r.c} ${r1(a)}V${r1(b)}`}" stroke="#ffd84d" stroke-width=".5" stroke-dasharray="3 3"/>`); }
  R(-410, -30, 410, 30, 'fill="#8fd16a"');
  for (const b of good.filter((q) => S(q)[0] < 600 && q.mod !== 'lobby').sort((a, b) => a.max.y - b.max.y)) R(b.min.x, b.min.z, b.max.x, b.max.z, `fill="${COL[b.mod] || '#f0f'}" fill-opacity="${b.max.y < 0.5 ? 0.15 : 0.75}" stroke="#222" stroke-width=".15"`);
  poly(8, 'fill="none" stroke="#24456f" stroke-width="1" stroke-dasharray="6 3"');
  for (const p of puts) if (/tree|palm|pine|willow/.test(p.name) && p.mod !== 'lobby') o.push(`<circle cx="${r1(p.x)}" cy="${r1(p.z)}" r="2.2" fill="#2b8a3e" fill-opacity=".6"/>`);
  for (const m of movers) if (m.ok) o.push(`<circle cx="${r1(m.o.position.x)}" cy="${r1(m.o.position.z)}" r="1.5" fill="#fff" stroke="#000" stroke-width=".4"/>`);
  for (const l of L.LOTS) T(l.x, l.z + 1.5, 4, l.id, `fill="${l.comingSoon ? '#d00' : '#333'}"`);
  for (const [n, a] of Object.entries(A)) if (a.x !== undefined) T(a.x, a.z, 11, n); for (const x of A.docks.xs) T(x, -248, 9, 'dock'); T(478, 0, 9, 'cliffs');
  for (const q of issues) if (q.sev === 'ERROR' && q.pos) o.push(`<circle cx="${q.x}" cy="${q.z}" r="2.5" fill="none" stroke="#f00" stroke-width="1"><title>${q.mods.join('+')} ${q.kind}: ${q.text.replace(/[<&"]/g, '')}</title></circle>`);
  T(0, -275, 14, 'Jungle City Island plan: north up, west left. Red rings = errors, red numbers = COMING SOON lots'); Object.entries(COL).filter(([k]) => built[k]).forEach(([k, c], i) => { const x = -540 + (i % 8) * 90, y = 292 + Math.floor(i / 8) * 11; R(x, y, x + 8, y + 7, `fill="${c}"`); o.push(`<text x="${x + 11}" y="${y + 6}" font-size="8" font-family="Arial">${k}</text>`); });
  fs.writeFileSync(svgOut, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-560 -300 1120 620" width="2240" height="1240">${o.join('')}</svg>`); console.log('plan drawn: ' + svgOut);
}
process.exitCode = ne ? 1 : 0;
