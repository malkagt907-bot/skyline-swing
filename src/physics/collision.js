// Collision primitives + spatial grid (PURE, no Three.js).
// World = axis-aligned boxes {min:{x,y,z}, max:{x,y,z}} plus a ground plane at y = groundY.
// The grid is 2D on XZ because a city is mostly vertical extrusions.

import { v3, set } from './vec.js';

export const makeBox = (minX, minY, minZ, maxX, maxY, maxZ) =>
  ({ min: v3(minX, minY, minZ), max: v3(maxX, maxY, maxZ) });

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

export function closestPointOnBox(p, box, out) {
  return set(out,
    clamp(p.x, box.min.x, box.max.x),
    clamp(p.y, box.min.y, box.max.y),
    clamp(p.z, box.min.z, box.max.z));
}

/**
 * Sphere vs box. Returns penetration depth (> 0 when overlapping, else 0) and writes the
 * push-out direction (unit, pointing from box toward sphere) into outNormal.
 * Handles the sphere center being inside the box (exits through the nearest face).
 */
const _cp = v3();
export function sphereVsBox(center, r, box, outNormal) {
  closestPointOnBox(center, box, _cp);
  const dx = center.x - _cp.x, dy = center.y - _cp.y, dz = center.z - _cp.z;
  const d2 = dx * dx + dy * dy + dz * dz;
  if (d2 > 1e-12) {
    if (d2 >= r * r) return 0;
    const d = Math.sqrt(d2);
    set(outNormal, dx / d, dy / d, dz / d);
    return r - d;
  }
  // Center inside: find the face with the smallest exit distance.
  const exits = [
    center.x - box.min.x, box.max.x - center.x,
    center.y - box.min.y, box.max.y - center.y,
    center.z - box.min.z, box.max.z - center.z,
  ];
  let best = 0;
  for (let i = 1; i < 6; i++) if (exits[i] < exits[best]) best = i;
  const s = best % 2 === 0 ? -1 : 1;
  const axis = best >> 1;
  set(outNormal, axis === 0 ? s : 0, axis === 1 ? s : 0, axis === 2 ? s : 0);
  return exits[best] + r;
}

/** Ray vs box (slab test). dir must be normalized. Returns hit distance t in [0, maxDist] or -1. */
export function rayVsBox(origin, dir, box, maxDist) {
  let tMin = 0, tMax = maxDist;
  for (const a of ['x', 'y', 'z']) {
    const o = origin[a], d = dir[a], lo = box.min[a], hi = box.max[a];
    if (Math.abs(d) < 1e-12) {
      if (o < lo || o > hi) return -1;
    } else {
      let t1 = (lo - o) / d, t2 = (hi - o) / d;
      if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
      if (t1 > tMin) tMin = t1;
      if (t2 < tMax) tMax = t2;
      if (tMin > tMax) return -1;
    }
  }
  return tMin;
}

// ---------------------------------------------------------------------------
// Spatial grid (XZ). Each cell stores indices of boxes overlapping it.

export function createGrid(boxes, cellSize = 8) {
  const cells = new Map();
  const key = (cx, cz) => cx * 73856093 ^ cz * 19349663;
  boxes.forEach((b, i) => {
    const x0 = Math.floor(b.min.x / cellSize), x1 = Math.floor(b.max.x / cellSize);
    const z0 = Math.floor(b.min.z / cellSize), z1 = Math.floor(b.max.z / cellSize);
    for (let cx = x0; cx <= x1; cx++) for (let cz = z0; cz <= z1; cz++) {
      const k = key(cx, cz);
      let list = cells.get(k);
      if (!list) cells.set(k, list = []);
      list.push(i);
    }
  });
  return { boxes, cellSize, cells, key, stamp: new Uint32Array(boxes.length), stampId: 0 };
}

/** Collect indices of boxes whose cells overlap the XZ rectangle. Deduplicated. Writes into `out`. */
export function queryGrid(grid, minX, minZ, maxX, maxZ, out) {
  out.length = 0;
  const id = ++grid.stampId;
  const cs = grid.cellSize;
  const x0 = Math.floor(minX / cs), x1 = Math.floor(maxX / cs);
  const z0 = Math.floor(minZ / cs), z1 = Math.floor(maxZ / cs);
  for (let cx = x0; cx <= x1; cx++) for (let cz = z0; cz <= z1; cz++) {
    const list = grid.cells.get(grid.key(cx, cz));
    if (!list) continue;
    for (const i of list) if (grid.stamp[i] !== id) { grid.stamp[i] = id; out.push(i); }
  }
  return out;
}

/** Boxes near a sphere (broad phase). */
export function querySphere(grid, c, r, out) {
  return queryGrid(grid, c.x - r, c.z - r, c.x + r, c.z + r, out);
}

/**
 * Raycast against grid boxes and an optional ground plane. Walks the XZ cells along the ray
 * (2D DDA) and stops at the first cell that contains a hit.
 * Returns { t, boxIndex, normal } via `outHit` (boxIndex -1 = ground) or null if nothing hit.
 */
export function raycast(grid, origin, dir, maxDist, groundY, outHit) {
  let bestT = Infinity, bestIdx = -2;
  // Ground plane
  if (groundY !== null && dir.y < -1e-9) {
    const t = (groundY - origin.y) / dir.y;
    if (t >= 0 && t <= maxDist) { bestT = t; bestIdx = -1; }
  }
  const cs = grid.cellSize;
  let cx = Math.floor(origin.x / cs), cz = Math.floor(origin.z / cs);
  const stepX = dir.x > 0 ? 1 : -1, stepZ = dir.z > 0 ? 1 : -1;
  const tDeltaX = Math.abs(dir.x) > 1e-12 ? cs / Math.abs(dir.x) : Infinity;
  const tDeltaZ = Math.abs(dir.z) > 1e-12 ? cs / Math.abs(dir.z) : Infinity;
  const nextX = (cx + (stepX > 0 ? 1 : 0)) * cs, nextZ = (cz + (stepZ > 0 ? 1 : 0)) * cs;
  let tMaxX = Math.abs(dir.x) > 1e-12 ? (nextX - origin.x) / dir.x : Infinity;
  let tMaxZ = Math.abs(dir.z) > 1e-12 ? (nextZ - origin.z) / dir.z : Infinity;
  const id = ++grid.stampId;
  let tCellStart = 0;
  while (tCellStart <= Math.min(maxDist, bestT)) {
    const list = grid.cells.get(grid.key(cx, cz));
    if (list) for (const i of list) {
      if (grid.stamp[i] === id) continue;
      grid.stamp[i] = id;
      const t = rayVsBox(origin, dir, grid.boxes[i], maxDist);
      if (t >= 0 && t < bestT) { bestT = t; bestIdx = i; }
    }
    if (tMaxX < tMaxZ) { tCellStart = tMaxX; tMaxX += tDeltaX; cx += stepX; }
    else { tCellStart = tMaxZ; tMaxZ += tDeltaZ; cz += stepZ; }
  }
  if (bestIdx === -2) return null;
  outHit.t = bestT;
  outHit.boxIndex = bestIdx;
  const px = origin.x + dir.x * bestT, py = origin.y + dir.y * bestT, pz = origin.z + dir.z * bestT;
  if (!outHit.point) outHit.point = v3();
  if (!outHit.normal) outHit.normal = v3();
  set(outHit.point, px, py, pz);
  if (bestIdx === -1) set(outHit.normal, 0, 1, 0);
  else boxFaceNormal(grid.boxes[bestIdx], outHit.point, outHit.normal);
  return outHit;
}

/** Normal of the box face nearest to point p (p assumed on the surface). */
export function boxFaceNormal(box, p, out) {
  const d = [
    Math.abs(p.x - box.min.x), Math.abs(p.x - box.max.x),
    Math.abs(p.y - box.min.y), Math.abs(p.y - box.max.y),
    Math.abs(p.z - box.min.z), Math.abs(p.z - box.max.z),
  ];
  let best = 0;
  for (let i = 1; i < 6; i++) if (d[i] < d[best]) best = i;
  const s = best % 2 === 0 ? -1 : 1, axis = best >> 1;
  return set(out, axis === 0 ? s : 0, axis === 1 ? s : 0, axis === 2 ? s : 0);
}

// ---------------------------------------------------------------------------
// World queries. world = { grid, groundY } (groundY null = no ground).

const _n = v3();
const _near = [];
/**
 * Deepest overlap of a sphere with the world (ground plane + boxes).
 * Returns depth (0 = free) and writes the push-out normal into outNormal.
 */
export function sphereVsWorld(world, c, r, outNormal) {
  let best = 0;
  if (world.groundY !== null && world.groundY !== undefined) {
    const d = world.groundY - (c.y - r);
    if (d > 0) { best = d; set(outNormal, 0, 1, 0); }
  }
  querySphere(world.grid, c, r, _near);
  for (const i of _near) {
    const d = sphereVsBox(c, r, world.grid.boxes[i], _n);
    if (d > best) { best = d; set(outNormal, _n.x, _n.y, _n.z); }
  }
  return best;
}

// --- Sphere sweep (like Unity's SphereCast, used by the Gorilla-style hands) -------------------
// Sweeps a sphere of radius r from `start` along unit `dir` for `dist` meters against the ground
// plane and every box (box expanded by r; edges are treated as square, which is fine for hands).
// A sweep that STARTS inside something is ignored (no hit): a hand that is already inside
// geometry (tracking glitch, or hanging below the floor) never turns into a push.
// Returns true on a hit and fills out = { t, normal, center } (center = sphere center at contact).
const _sweepNear = [];
export function sphereCast(world, start, dir, dist, r, out) {
  let best = Infinity, nx = 0, ny = 0, nz = 0;
  const g = world.groundY;
  if (g !== null && g !== undefined && dir.y < -1e-9 && start.y - r >= g - 1e-6) {
    const t = Math.max(0, (start.y - r - g) / -dir.y);
    if (t <= dist) { best = t; nx = 0; ny = 1; nz = 0; }
  }
  const ex = start.x + dir.x * dist, ez = start.z + dir.z * dist;
  queryGrid(world.grid, Math.min(start.x, ex) - r, Math.min(start.z, ez) - r, Math.max(start.x, ex) + r, Math.max(start.z, ez) + r, _sweepNear);
  for (const i of _sweepNear) {
    const b = world.grid.boxes[i];
    let tMin = -Infinity, tMax = Infinity, axis = -1, sign = 0, inside = true, miss = false;
    for (let a = 0; a < 3; a++) {
      const k = a === 0 ? 'x' : a === 1 ? 'y' : 'z';
      const o = start[k], d = dir[k], lo = b.min[k] - r, hi = b.max[k] + r;
      if (o < lo || o > hi) inside = false;
      if (Math.abs(d) < 1e-12) { if (o < lo || o > hi) { miss = true; break; } continue; }
      let t1 = (lo - o) / d, t2 = (hi - o) / d, s = -1;
      if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; s = 1; }
      if (t1 > tMin) { tMin = t1; axis = a; sign = s; }
      if (t2 < tMax) tMax = t2;
    }
    if (miss || inside || tMin > tMax || tMin < 0 || tMin > dist || axis < 0) continue;
    if (tMin < best) { best = tMin; nx = axis === 0 ? sign : 0; ny = axis === 1 ? sign : 0; nz = axis === 2 ? sign : 0; }
  }
  if (best === Infinity) return false;
  out.t = best;
  set(out.normal, nx, ny, nz);
  set(out.center, start.x + dir.x * best, start.y + dir.y * best, start.z + dir.z * best);
  return true;
}
