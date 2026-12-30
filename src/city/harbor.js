// The west beach with its two piers, the east harbour (container quay, small-boat piers, lighthouse) and jetties in the south bays.
import { BEACH, edge, rng } from './layout.js';
import { PIERS, LIGHTHOUSE, PROFILE, sandY, beachWidth } from './harborPlan.js';
import { shipShape, BOXCOL, SEA_Y } from './boats.js';

const WOOD = { t: 'wood', c: 0xc19463 }, DARK = { t: 'wood', c: 0x8a6440 }, STONE = { t: 'stone', c: 0xd8cbb0 }, CONC = { t: 'concrete', c: 0xc9c2b2 }, WHITE = { t: 'plain', c: 0xf5efdf }, RED = { t: 'plain', c: 0xd35a3f };
const boxS = (w, b, cx, y0, cz, sx, h, sz, o, tag = 'harbor') => { b.box(cx, y0, cz, sx, h, sz, o); w.solid(cx - sx / 2, y0, cz - sz / 2, cx + sx / 2, y0 + h, cz + sz / 2, tag); };
const TINT = [0xd35a3f, 0x3f9c96, 0xe9b63c, 0x4a77b0, 0x8fb457, 0xe98aa0];

// ---------------------------------------------------------------- beach
function sand(w) {
  const zs = [BEACH.z0]; for (let z = BEACH.z0; z < BEACH.z1 - 0.01;) { const a = Math.abs(z + 0.01), step = a > 155 ? 1.25 : a > 130 ? 3 : 10; z = Math.min(BEACH.z1, z + step); zs.push(z); }
  const ds = PROFILE.map((p) => p[0]), H = (d) => (d > 44 ? 0xc9b184 : d > 25 ? 0xd9be8b : d > 17 ? 0xeed59e : 0xf7e0ab);
  for (let i = 0; i + 1 < zs.length; i++) {
    const za = zs[i], zb = zs[i + 1], b = w.base(BEACH.x - 20, (za + zb) / 2);
    const P = (d, z) => { const k = beachWidth(z), dd = d * k; return [BEACH.x - dd, k > 0 ? sandY(dd * 0.99999, z) : sandY(0, z * 0.9999), z, d]; };
    for (let j = 0; j + 1 < ds.length; j++) {
      const q = [P(ds[j], za), P(ds[j], zb), P(ds[j + 1], zb), P(ds[j + 1], za)];
      const ids = q.map((p) => b.vert([p[0], p[1], p[2]], [0, 1, 0], p[0] / 8, -p[2] / 8, { t: 'sand', c: H(p[3]) }));
      // seen from above the corners run: wall/za, wall/zb, sea/zb, sea/za
      b.tri(ids[0], ids[2], ids[1]).tri(ids[0], ids[3], ids[2]);
    }
  }
}
function stairs(w) {
  for (const [z0, z1] of [[-154.9, -131.2], [-107.2, -83.5], [59.7, 83.4]]) { const b = w.base(BEACH.x, (z0 + z1) / 2); boxS(w, b, BEACH.x - 0.42, -1.2, (z0 + z1) / 2, 0.84, 1.08, z1 - z0, STONE); }
}
function towel(b, x, z, ry, c) {
  const C = Math.cos(ry), S = Math.sin(ry), P = (u, v) => { const X = x + C * u + S * v, Z = z - S * u + C * v; return [X, sandY(BEACH.x - X, Z) + 0.04, Z]; };
  for (let i = 0; i < 4; i++) { const u0 = -0.6 + i * 0.3, u1 = u0 + 0.3; b.quad(P(u0, 1), P(u1, 1), P(u1, -1), P(u0, -1), { c: i % 2 ? 0xf5efdf : c, shadow: false }); }
}
function beach(w) {
  sand(w); stairs(w);
  const r = rng(77), Y = (x, z) => sandY(BEACH.x - x, z);
  for (const [d, z] of [[3, -122], [5, -117], [2.5, -66], [4, -24], [6, -18], [3, 30], [2.5, 46], [5, 98], [3, 104], [4, 152], [3, -163], [7, -47]]) w.put(r() < 0.3 ? 'palm_small' : 'palm', BEACH.x - d, Y(BEACH.x - d, z) - 0.1, z, r() * 6.28);
  for (const [d, z] of [[9, -144], [14, -128], [10, -113], [13, -74], [9, -58], [15, -40], [8, -8], [13, 6], [9, 36], [15, 52], [10, 92], [13, 110], [9, 140]]) {
    const x = BEACH.x - d, c = TINT[Math.floor(r() * TINT.length)];
    w.put('umbrella_beach', x, Y(x, z) - 0.05, z, r() * 6.28, 1, { tint: c });
    for (const s of [-1.5, 1.5]) { if (r() < 0.55) w.put('sunbed', x - 0.3, Y(x - 0.3, z + s), z + s, -Math.PI / 2, 1, { tint: c }); else towel(w.near(x, z), x - 0.6, z + s * 1.25, Math.PI / 2 + (r() - 0.5) * 0.4, TINT[Math.floor(r() * TINT.length)]); }
  }
  // lifeguard tower
  {
    const x = BEACH.x - 17, z = -20, y = Y(x, z), b = w.base(x, z);
    for (const [a, c] of [[-1.3, -1.3], [1.3, -1.3], [-1.3, 1.3], [1.3, 1.3]]) boxS(w, b, x + a, y - 0.3, z + c, 0.24, 2.7, 0.24, WHITE);
    boxS(w, b, x, y + 2.4, z, 3.4, 0.22, 3.4, WOOD);
    boxS(w, b, x + 0.35, y + 2.62, z, 2, 1.9, 2.4, { t: 'wood', c: 0xf5efdf }); b.box(x - 0.66, y + 3.3, z, 0.06, 0.8, 1.6, { c: 0x5b87a6 });
    boxS(w, b, x, y + 4.52, z, 3.6, 0.3, 3.6, { ...RED, bevel: 0.12 });
    for (let i = 0; i < 6; i++) boxS(w, b, x + 1.75 + (5 - i) * 0.34, y - 0.2, z, 0.34, 0.2 + (i + 1) * 0.43, 1.1, WOOD);
    b.box(x - 1.4, y + 4.8, z + 1.4, 0.1, 1.8, 0.1, { c: 0xf5efdf }); b.box(x - 1.4, y + 6, z + 1.95, 0.06, 0.6, 1, { c: 0xe9b63c, sway: 0.4 });
    w.put('lifebuoy', x - 0.63, y + 2.8, z + 0.85, -Math.PI / 2);
  }
  // beach volleyball
  {
    const x = BEACH.x - 13, z = 122, b = w.base(x, z), y = Y(x, z);
    for (const s of [-1, 1]) boxS(w, b, x + s * 4.5, Y(x + s * 4.5, z) - 0.2, z, 0.18, y - Y(x + s * 4.5, z) + 2.75, 0.18, DARK);
    for (const [h, t] of [[1.55, 0.05], [2.45, 0.12]]) b.box(x, y + h, z, 9, t, 0.05, { c: 0xf5efdf, shadow: false });
    const n = w.near(x, z); for (let i = 1; i < 18; i++) n.box(x - 4.5 + i * 0.5, y + 1.55, z, 0.025, 0.9, 0.025, { c: 0xeae3d0, no: 'tb' }); for (let i = 1; i < 4; i++) n.box(x, y + 1.55 + i * 0.22, z, 9, 0.025, 0.02, { c: 0xeae3d0 });
    w.solid(x - 4.5, y + 1.55, z - 0.05, x + 4.5, y + 2.57, z + 0.05, 'harbor');
    for (const s of [-8, 8]) { const P = (a, c) => [x + a, Y(x + a, z + c) + 0.05, z + c]; b.quad(P(-4.5, s + 0.09), P(4.5, s + 0.09), P(4.5, s - 0.09), P(-4.5, s - 0.09), { c: 0x4a77b0, shadow: false }); }
    n.blob(x + 2, Y(x + 2, z + 3) + 0.16, z + 3, 0.16, 0.16, 0.16, { c: 0xf7f0e1, seg: 7, rings: 5 });
  }
}

// ---------------------------------------------------------------- wooden piers
/** Plank deck on posts, with mooring posts and rope along the edges. */
function pier(w, p, o = {}) {
  const lx = p.x1 - p.x0, lz = p.z1 - p.z0, alongX = lx >= lz, len = alongX ? lx : lz, n = Math.max(1, Math.ceil(len / 24));
  for (let i = 0; i < n; i++) {
    const a = i / n, e = (i + 1) / n, x0 = alongX ? p.x0 + lx * a : p.x0, x1 = alongX ? p.x0 + lx * e : p.x1, z0 = alongX ? p.z0 : p.z0 + lz * a, z1 = alongX ? p.z1 : p.z0 + lz * e;
    boxS(w, w.base((x0 + x1) / 2, (z0 + z1) / 2), (x0 + x1) / 2, p.y - 0.25, (z0 + z1) / 2, x1 - x0, 0.25, z1 - z0, { ...WOOD, side: DARK });
  }
  const wide = alongX ? lz : lx;
  for (let s = 1.5; s < len; s += 6) for (const side of [0, 1]) {
    const x = alongX ? p.x0 + s : side ? p.x1 - 0.25 : p.x0 + 0.25, z = alongX ? (side ? p.z1 - 0.25 : p.z0 + 0.25) : p.z0 + s;
    if (o.open && o.open(x, z)) continue;
    w.base(x, z).cyl(x, -5, z, 0.22, 0.22, p.y + 5 - 0.25, { t: 'bark', c: 0x8a6848, seg: 5, cap: '' });
    if (side && wide < 4.5 && s % 12 > 6) continue;
    const nb = w.near(x, z); nb.cyl(x, p.y, z, 0.15, 0.13, 0.65, { t: 'bark', c: 0x9a7650, seg: 6 }); nb.cyl(x, p.y + 0.65, z, 0.18, 0.18, 0.09, { c: 0xf5efdf, seg: 6 });
    w.solid(x - 0.16, p.y, z - 0.16, x + 0.16, p.y + 0.74, z + 0.16, 'harbor');
  }
}
function pavilion(w, p) {
  const x = (p.x0 + p.x1) / 2, z = (p.z0 + p.z1) / 2, y = p.y, b = w.base(x, z), R = 5.2;
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + Math.PI / 6, px = x + Math.cos(a) * R, pz = z + Math.sin(a) * R; boxS(w, b, px, y, pz, 0.34, 3.4, 0.34, WHITE); }
  b.lathe(x, y + 3.4, z, [[6.6, 0], [6.6, 0.3]], { c: 0xf5efdf, seg: 6 }); b.disc(x, y + 3.4, z, 6.6, { c: 0xe0cfa8, t: 'wood', down: true, seg: 6 });
  b.lathe(x, y + 3.7, z, [[6.9, 0], [3.6, 1.7], [0.3, 2.7]], { t: 'stripe', c: 0xd35a3f, seg: 6, bays: 12, flat: true });
  b.box(x, y + 6.3, z, 0.18, 1.4, 0.18, { c: 0xe9b63c }); b.blob(x, y + 7.9, z, 0.35, 0.35, 0.35, { c: 0xe9b63c, seg: 7, rings: 4 });
  w.solid(x - 6, y + 3.4, z - 6, x + 6, y + 4.3, z + 6, 'harbor'); w.solid(x - 4, y + 4.3, z - 4, x + 4, y + 5.4, z + 4, 'harbor'); w.solid(x - 1.8, y + 5.4, z - 1.8, x + 1.8, y + 6.3, z + 1.8, 'harbor');
  for (const a of [0, 2.1, 4.2]) w.put('bench', x + Math.cos(a) * 3.2, y, z + Math.sin(a) * 3.2, -a - Math.PI / 2);
}
const boat = (w, kind, x, z, ry, tint) => w.put(kind, x, SEA_Y, z, ry, 1, { tint });
function woodPiers(w) {
  const by = Object.fromEntries(PIERS.map((p) => [p.id, p])), inside = (q) => (x, z) => x > q.x0 - 0.3 && x < q.x1 + 0.3 && z > q.z0 - 0.3 && z < q.z1 + 0.3;
  for (const p of PIERS) if (p.kind === 'wood') pier(w, p, { open: p.id === 'boardwalk' ? (x, z) => x > 598 && PIERS.some((q) => q.id.startsWith('finger') && z > q.z0 - 0.3 && z < q.z1 + 0.3) : p.id === 'beach-north' ? inside(by.pavilion) : p.id === 'pavilion' ? inside(by['beach-north']) : null });
  pavilion(w, by.pavilion);
  for (const [x, z, ry] of [[-640, -98.3, 0], [-625, 75.3, Math.PI], [612, 6.3, 0]]) w.put('lifebuoy', x, 0.2, z, ry);
  boat(w, 'boat_speed', -640, 79, Math.PI / 2, 0xe9b63c); boat(w, 'boat_fishing', -636, -104, -Math.PI / 2);
  // small-boat harbour: berths on both sides of the fingers
  const berth = [['boat_fishing', 612, 21], ['boat_speed', 636, 20.5], ['boat_speed', 614, 11.3], ['boat_yacht', 633, 43], ['boat_fishing', 613, 53.2], ['boat_speed', 638, 52.8], ['boat_speed', 612, 43.4], ['boat_fishing', 634, 77], ['boat_speed', 614, 87],
    ['boat_fishing', 638, 87.4], ['boat_speed', 612, 111.2], ['boat_yacht', 632, 121.4], ['boat_speed', 613, 121], ['boat_fishing', 636, 110.5], ['boat_speed', 615, 145], ['boat_fishing', 640, 144.4]];
  berth.forEach(([k, x, z], i) => boat(w, k, x, z, i % 3 ? Math.PI / 2 : -Math.PI / 2, k === 'boat_speed' ? TINT[i % TINT.length] : undefined));
  for (const [x, z] of [[596, 24], [596.2, 60], [595.8, 100], [596, 130], [650, 16], [650, 82]]) w.put(x % 2 ? 'rope_coil' : 'barrel', x, 0.15, z, x);
  // south jetties
  boat(w, 'boat_fishing', -431.5, 1052, 0); boat(w, 'boat_speed', -442.6, 1048, Math.PI, 0x3f9c96); boat(w, 'boat_fishing', -114, 1464, Math.PI); boat(w, 'boat_yacht', -103.5, 1461, 0); boat(w, 'boat_speed', 114, 1458, 0, 0xd35a3f); boat(w, 'boat_speed', 103.8, 1452, Math.PI, 0x4a77b0);
  for (const id of ['jetty-west', 'jetty-mid', 'jetty-east']) {
    const p = by[id], x = (p.x0 + p.x1) / 2, b = w.base(x, p.z0);
    for (let i = 0; i < 4; i++) boxS(w, b, x, p.y, p.z0 + 0.3 + (3 - i) * 0.55 + 0.03, 2, (i + 1) * 0.3, 0.55, WOOD);      // steps up to the top of the sea wall
    w.put('barrel', p.x0 + 0.8, p.y, p.z1 - 1.2); w.put('crate', p.x1 - 0.8, p.y, p.z1 - 6, 0.3, 0.8);
  }
}

// ---------------------------------------------------------------- container quay, cranes, ships
function container(w, x, y, z, c, alongX, solid = true) {
  const sx = alongX ? 6.1 : 2.5, sz = alongX ? 2.5 : 6.1, b = w.base(x, z);
  b.box(x, y, z, sx, 2.55, sz, { t: 'corrugated', c, top: { t: 'metal', c } }); if (solid) w.solid(x - sx / 2, y, z - sz / 2, x + sx / 2, y + 2.55, z + sz / 2, 'harbor');
  const n = w.near(x, z); for (const s of [-1, 1]) for (const v of [-0.5, 0.5]) alongX ? n.box(x + s * 3.08, y + 0.15, z + v, 0.05, 2.25, 0.09, { c: 0xd8d4c8 }) : n.box(x + v, y + 0.15, z + s * 3.08, 0.09, 2.25, 0.05, { c: 0xd8d4c8 });
}
function crane(w, z) {
  const Y = { t: 'metal', c: 0xf0b232 }, b = w.base(652, z), y0 = 0.155;
  for (const x of [644, 659]) for (const s of [-7, 7]) { boxS(w, b, x, y0, z + s, 1.4, 27, 1.4, Y); boxS(w, b, x, y0, z + s, 2.4, 1.1, 3.4, { c: 0x33383d, t: 'metal' }); }
  for (const x of [644, 659]) { boxS(w, b, x, 12, z, 1, 1.2, 12.6, Y); boxS(w, b, x, 25.8, z, 1.4, 1.4, 12.6, Y); }
  for (const s of [-7, 7]) boxS(w, b, 651.5, 25.8, z + s, 13.6, 1.4, 1.2, Y);
  for (const s of [-2.4, 2.4]) boxS(w, b, 661, 28.4, z + s, 56, 1.6, 0.9, Y);      // the long arm
  for (const x of [635, 644, 659, 674, 688]) boxS(w, b, x, 29.2, z, 0.9, 0.8, 3.9, Y);
  for (const x of [644, 659]) for (const s of [-2.4, 2.4]) boxS(w, b, x, 27.2, z + s, 1, 1.2, 1, Y);
  for (const s of [-2.4, 2.4]) { b.bar([651, 30, z + s], [651, 40, z + s], 1.3, { ...Y, shadow: false }); b.bar([651, 40, z + s], [688, 30, z + s], 0.35, { c: 0x444b52, shadow: false }); b.bar([651, 40, z + s], [634, 30, z + s], 0.35, { c: 0x444b52, shadow: false }); w.solid(650.3, 30, z + s - 0.7, 651.7, 40, z + s + 0.7, 'harbor'); }
  boxS(w, b, 651, 39.6, z, 1.3, 0.9, 6, Y);
  boxS(w, b, 636.5, 25.6, z, 6, 2.8, 5.6, { t: 'metal', c: 0xf5efdf, bevel: 0.2 });      // machine house
  boxS(w, b, 673, 26, z, 3, 2.4, 3, { t: 'metal', c: 0xf5efdf }); b.box(673, 26.6, z, 3.1, 1, 2.4, { c: 0x5b87a6 });      // driver's cab
  for (const s of [-1.1, 1.1]) b.box(675, 14, z + s, 0.12, 14.4, 0.12, { c: 0x33383d, shadow: false });
  container(w, 675, 11.4, z, BOXCOL[z > -90 ? 1 : 0], false);
}
function quay(w) {
  const q = PIERS.find((p) => p.id === 'quay'), r = rng(12);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
    const sx = (q.x1 - q.x0) / 2, sz = (q.z1 - q.z0) / 4, x = q.x0 + sx * (j + 0.5), z = q.z0 + sz * (i + 0.5);
    boxS(w, w.base(x, z), x, -6, z, sx, 6 + q.y, sz, { ...CONC, ao0: 0.55 });
  }
  for (let z = q.z0 + 5; z < q.z1; z += 10) {
    w.base(662, z).box(662.25, -1.6, z, 0.5, 1.2, 2.4, { c: 0x33383d });
    const n = w.near(661, z); n.cyl(661.2, q.y, z, 0.28, 0.22, 0.45, { c: 0x33383d, seg: 7 }); n.cyl(661.2, q.y + 0.45, z, 0.4, 0.4, 0.14, { c: 0xe9b63c, seg: 7 }); w.solid(660.8, q.y, z - 0.4, 661.6, q.y + 0.59, z + 0.4, 'harbor');
  }
  for (const x of [644, 659]) for (let i = 0; i < 4; i++) { const z = q.z0 + 17.5 + i * 35; w.base(x, z).box(x, q.y - 0.05, z, 0.35, 0.08, 34.9, { t: 'metal', c: 0x6b7178, no: 'b' }); }
  // stacks
  for (const x of [607, 617, 628]) for (let z = -152; z < -28; z += 7) {
    if (z > -86 && z < -56 && x < 620) continue;      // way in from the promenade
    for (const dx of [0, 2.7]) { const h = Math.floor(r() * 3.6); for (let k = 0; k < h; k++) container(w, x + dx, q.y + k * 2.55, z, BOXCOL[Math.floor(r() * BOXCOL.length)], false, false); if (h) w.solid(x + dx - 1.25, q.y, z - 3.05, x + dx + 1.25, q.y + h * 2.55, z + 3.05, 'harbor'); }
  }
  for (const [x, z] of [[600, -30], [600, -150], [603, -40]]) w.put('crate_stack', x, q.y, z, x);
  crane(w, -118); crane(w, -74);
  // moored container ship and barge, alongside the quay
  const ship = (x, z, len, beam, hull, cargo) => {
    const b = w.base(x, z); b.at(x, SEA_Y, z, 0, () => shipShape(b, len, beam, hull, cargo));
    const h = beam / 2; w.solid(x - h, -4, z - len / 2, x + h, SEA_Y + 3, z + len / 2 - len * 0.2, 'harbor'); w.solid(x - h * 0.6, -4, z + len / 2 - len * 0.2, x + h * 0.6, SEA_Y + 3, z + len / 2 - 2, 'harbor');
    const s = z - len / 2 + 8; w.solid(x - beam * 0.36, SEA_Y + 3, s - 3.5, x + beam * 0.36, SEA_Y + 9, s + 3.5, 'harbor'); w.solid(x - beam * 0.43, SEA_Y + 9, s - 2.2, x + beam * 0.43, SEA_Y + 11.2, s + 2.8, 'harbor'); w.solid(x - 1.5, SEA_Y + 11.2, s - 2.3, x + 1.5, SEA_Y + 14.8, s + 0.3, 'harbor');
    if (cargo) {      // one box for each run of equally tall containers across the deck
      let n = 0; for (let zz = -len / 2 + 17; zz < len / 2 - len * 0.2; zz += 6.5) { let run = null; const end = () => run && w.solid(x + run[0] - 1.3, SEA_Y + 3, z + zz - 3.05, x + run[1] + 1.3, SEA_Y + 3 + run[2] * 2.55, z + zz + 3.05, 'harbor'); for (let xx = -h + 2.2; xx < h - 1.5; xx += 2.8) { const k = 1 + ((n * 7) % 3 === 0 ? 1 : 0) + (n % 5 === 0 ? 1 : 0); if (run && run[2] === k) run[1] = xx; else { end(); run = [xx, xx, k]; } n++; } end(); }
    }
  };
  ship(673, -98, 74, 16, 0x2f4a63, true);
  const x = 672, z = -40, b = w.base(x, z);      // barge
  boxS(w, b, x, -3, z, 11, 2, 28, { t: 'metal', c: 0x7a5a4a }); b.box(x, -1.02, z, 9.6, 0.12, 26.6, { t: 'wood', c: 0xa88a64 });
  for (const [dx, dz, c] of [[-2.2, -8, 2], [0.6, -8, 0], [-0.8, -0.5, 4]]) container(w, x + dx, -0.88, z + dz, BOXCOL[c], false);
  boxS(w, b, x, -0.9, z + 10, 4, 2.6, 3.6, { t: 'metal', c: 0xf5efdf, bevel: 0.2 });
}
function lighthouse(w) {
  const { x, z, r, y } = LIGHTHOUSE, b = w.base(x, z);
  b.cyl(x, -6, z, r + 1.2, r, 6 + y, { t: 'rock', c: 0xc9bca2, seg: 10, cap: '' }); b.disc(x, y, z, r, { ...STONE, seg: 10 });
  const k = r * 0.707; w.solid(x - r + 0.3, -6, z - k + 0.6, x + r - 0.3, y, z + k - 0.6, 'harbor'); w.solid(x - k + 0.6, -6, z - r + 0.3, x + k - 0.6, y, z + r - 0.3, 'harbor');
  const n = w.near(x, z); for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283 + 0.3; n.blob(x + Math.cos(a) * (r + 1.1), -1.8, z + Math.sin(a) * (r + 1.1), 1.4, 1, 1.3, { t: 'rock', c: 0xa99c86, lump: 0.25, seed: i, seg: 6, rings: 4 }); }
  let h = y, R = 3.4; [0xf5efdf, 0xd35a3f, 0xf5efdf, 0xd35a3f, 0xf5efdf].forEach((c) => { b.cyl(x, h, z, R, R - 0.22, 4, { c, t: 'plaster', seg: 12, cap: '' }); w.solid(x - R + 0.35, h, z - R + 0.35, x + R - 0.35, h + 4, z + R - 0.35, 'harbor'); h += 4; R -= 0.22; });
  b.cyl(x, h, z, 3.4, 3.4, 0.35, { ...STONE, seg: 12, cap: 'tb' }); w.solid(x - 2.9, h, z - 2.9, x + 2.9, h + 0.35, z + 2.9, 'harbor');
  (w.data.lights = w.data.lights || []).push({ x, y: h + 1.4, z, floor: y, reach: 0, power: 0, color: [1, 0.85, 0.5], halo: 12 }); b.cyl(x, h + 0.35, z, 1.6, 1.6, 2.2, { c: 0xffe7a3, glow: 0.8, seg: 8, cap: '' }); w.solid(x - 1.45, h + 0.35, z - 1.45, x + 1.45, h + 2.55, z + 1.45, 'harbor');
  b.lathe(x, h + 2.55, z, [[2.2, 0], [1.2, 1.2], [0.15, 1.7]], { c: 0xd35a3f, seg: 10 }); b.disc(x, h + 2.55, z, 2.2, { c: 0x8a3a2a, down: true, seg: 10 }); w.solid(x - 1.6, h + 2.55, z - 1.6, x + 1.6, h + 3.6, z + 1.6, 'harbor');
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; n.box(x + Math.cos(a) * 3.2, h + 0.35, z + Math.sin(a) * 3.2, 0.1, 1, 0.1, { c: 0x33383d }); } n.tube(Array.from({ length: 12 }, (_, i) => [x + Math.cos((i / 12) * 6.283) * 3.2, h + 1.35, z + Math.sin((i / 12) * 6.283) * 3.2]), 0.06, { c: 0x33383d, seg: 4, closed: true });
  b.box(x - 3.3, y, z, 0.25, 2.4, 1.3, { t: 'wood', c: 0x8a5a33 });
}
export function build(w) { beach(w); woodPiers(w); quay(w); lighthouse(w); }
