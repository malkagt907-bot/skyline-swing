// The big city for the real game's physics (PURE, no three.js): the same grid the game always uses (physics/collision.js), but it also holds
// the uneven ground (streets, kerbs, hills, beach, water you float on) as small solid boxes, and the things that move (cars, trains, boats).
// The ground boxes are made when something comes near for the first time, and forgotten when there are too many. Nothing in src/physics knows about it.
//   const g = createGameGrid(world.boxes, ground); world.grid = g.grid; webs use g.webs; every picture: g.move(boxes), world.groundY = g.floorAt(x, y, z)
const STEP = 0.5, FINE = 0.25, DEEP = 3, SINK = 0.004;   // m of one ground box, near a kerb, how thick; the flat floor right under you is world.groundY itself, the boxes lie 4 mm lower

export function createGameGrid(boxes, ground, { wet = null, size = 8, movers = 1200, room = 120000, below = -100, lobbyFloor = -200.17, air = ['lobby_air', 'lobby_shape'] } = {}) {
  const fixed = boxes.length, all = boxes.slice(), idle = { min: { x: 0, y: -9000, z: 0 }, max: { x: 0, y: -8999, z: 0 }, tag: 'none' }; for (let i = 0; i < movers; i++) all.push(idle);
  const first = fixed + movers, key = (cx, cz) => (cx + 4096) * 8192 + cz + 4096, solid = new Map(), web = new Map(), made = new Map(), moving = new Map(), lists = [];
  const each = (b, f) => { const x1 = Math.floor(b.max.x / size), z1 = Math.floor(b.max.z / size); for (let cx = Math.floor(b.min.x / size); cx <= x1; cx++) for (let cz = Math.floor(b.min.z / size); cz <= z1; cz++) f(key(cx, cz)); };
  const add = (m, k, i) => { const l = m.get(k); if (l) l.push(i); else m.set(k, [i]); };
  boxes.forEach((b, i) => each(b, (k) => { add(solid, k, i); if (!air.includes(b.tag)) add(web, k, i); }));

  /** The ground of one cell as few boxes as possible: same height = one box. */
  function lay(cx, cz, out) {
    const X = cx * size, Z = cz * size, n = size / STEP, h = new Float32Array((n + 1) * (n + 1)); let lo = Infinity, hi = -Infinity, jump = 0;
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const y = h[j * (n + 1) + i] = ground(X + Math.min(i * STEP, size - 0.001), Z + Math.min(j * STEP, size - 0.001)); if (y < lo) lo = y; if (y > hi) hi = y; if (i) jump = Math.max(jump, Math.abs(y - h[j * (n + 1) + i - 1])); if (j) jump = Math.max(jump, Math.abs(y - h[(j - 1) * (n + 1) + i])); }
    const put = (x0, z0, x1, z1, y) => { out.push(all.length); all.push({ min: { x: x0, y: y - DEEP, z: z0 }, max: { x: x1, y: y - SINK, z: z1 }, tag: wet && wet((x0 + x1) / 2, (z0 + z1) / 2) ? 'water' : 'ground' }); };
    if (hi - lo < 0.004) return put(X, Z, X + size, Z + size, lo);
    const s = jump > 0.08 ? FINE : STEP, m = size / s, q = new Float64Array(m * m), used = new Uint8Array(m * m);
    for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) q[j * m + i] = Math.round(ground(X + (i + 0.5) * s, Z + (j + 0.5) * s) * 100) / 100;
    for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) {
      if (used[j * m + i]) continue; const y = q[j * m + i]; let w = 1, d = 1; while (i + w < m && !used[j * m + i + w] && q[j * m + i + w] === y) w++;
      grow: while (j + d < m) { for (let k = 0; k < w; k++) if (used[(j + d) * m + i + k] || q[(j + d) * m + i + k] !== y) break grow; d++; }
      for (let b = 0; b < d; b++) for (let a = 0; a < w; a++) used[(j + b) * m + i + a] = 1; put(X + i * s, Z + j * s, X + (i + w) * s, Z + (j + d) * s, y);
    }
  }
  function cell(k) { let l = made.get(k); if (l) return l; l = (solid.get(k) || []).slice(); lay(Math.floor(k / 8192) - 4096, k % 8192 - 4096, l); made.set(k, l); return l; }
  const grid = { boxes: all, cellSize: size, key, cells: { get(k) { const l = cell(k), m = moving.get(k); return m && m.length ? m.all || (m.all = l.concat(m)) : l; } }, stamp: new Uint32Array(first + room), stampId: 0 };
  const webs = { boxes: all, cellSize: size, key, cells: web, stamp: new Uint32Array(first), stampId: 0 };
  let used = 0, near = 0, ring = 0;
  return { grid, webs, first, fixed, cells: () => made.size,
    /** The boxes of what moves near you, new every picture. */
    move(list) {
      for (const l of lists) { l.length = 0; l.all = null; } lists.length = 0; const n = Math.min(movers, list.length);
      for (let i = 0; i < n; i++) { all[fixed + i] = list[i]; each(list[i], (k) => { let l = moving.get(k); if (!l) moving.set(k, (l = [])); if (!l.length) lists.push(l); l.push(fixed + i); }); }
      for (let i = n; i < used; i++) all[fixed + i] = idle; used = n;
    },
    /** Call once a picture, never inside a question to the grid: makes a few ground cells around you before you get there; starts over when there are too many. */
    tend(x, z, most = 2, far = 7) {
      if (all.length > first + room * 0.8) { made.clear(); all.length = first; }
      const cx = Math.floor(x / size), cz = Math.floor(z / size), k = key(cx, cz); if (k !== near) { near = k; ring = 0; }
      for (; ring <= far; ring++) for (let j = -ring; j <= ring; j++) for (let i = -ring; i <= ring; i++) { if (Math.max(Math.abs(i), Math.abs(j)) !== ring) continue; const c = key(cx + i, cz + j); if (!made.has(c)) { cell(c); if (--most <= 0) return; } }
    },
    /** The flat floor for the game right where you are: the lowest ground within reach (so on a street or a lawn it IS the ground). */
    floorAt(x, y, z, r = 2.5) {
      if (y < below) return lobbyFloor; let lo = Infinity; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) lo = Math.min(lo, ground(x + i * r / 2, z + j * r / 2)); return lo;
    } };
}
