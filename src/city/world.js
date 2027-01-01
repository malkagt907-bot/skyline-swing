// The big city's World. PURE (no three.js). Same calls as src/island/world.js (read its comments), made for a map 4 times bigger:
//   base  drawn from everywhere. finish() moves its small triangles (trims, rims, handles) to 'mid' by itself, so far towers stay cheap and never change shape
//   near  details, only within NEAR m          far  cheap stand-in, only beyond MID m
//   put() does not copy a model into the map: it notes the place; view.js builds the copies around you while you move (so 10,000 props cost no memory)
import { World } from '../island/world.js';
import { Builder } from '../island/kit.js';
import * as L from './layout.js';
import { unsmear } from '../island/unflicker.js';
import './paint/index.js';
export const CELL = 160, SMALL = 80, NEAR = 70, MID = 170, ITEM = 60, ITEM_NEAR = 22;      // placed models: base within ITEM (else the far stand-in), near within ITEM_NEAR

export const SHADE = { x0: -700, z0: -700, w: 1400, d: 2200 }, SHADE_STEP = 0.8;      // the part of the map with sun shade, metres per point of its picture
/** What throws shade: everything drawn from afar, and the tall models. */
export const throwsShade = (w) => [...[...w.cells.values()].filter((c) => c.layer === 'base' || c.layer === 'mid').map((c) => c.b), w.itemGeometry((n, p) => p.shade !== false && p.tall > 2.4)];
/** A builder that draws nothing (ready.js). */
export class Mute extends Builder { vert() { return 0; } tri() { return this; } add() { return this; } }
const FULL = 24000;
/** Drawn surfaces in compact number lists (a quarter of the memory of plain ones): { pos, nor, uvs, col, fx, idx }. Nothing can be added any more. */
export class Packed {
  constructor(nv, ni) { this.pos = new Float32Array(nv * 3); this.nor = new Float32Array(nv * 3); this.uvs = new Float32Array(nv * 2); this.col = new Uint8Array(nv * 4); this.fx = new Uint8Array(nv * 4); this.idx = new Uint32Array(ni); this.v = this.i = 0; }
  get vertexCount() { return this.pos.length / 3; }
  get triangles() { return this.idx.length / 3; }
  add(b) { const v = this.v; this.pos.set(b.pos, v * 3); this.nor.set(b.nor, v * 3); this.uvs.set(b.uvs, v * 2); this.col.set(b.col, v * 4); this.fx.set(b.fx, v * 4); for (let k = 0; k < b.idx.length; k++) this.idx[this.i + k] = b.idx[k] + v; this.v += b.pos.length / 3; this.i += b.idx.length; return this; }
}
export class CityWorld extends World {
  constructor() { super(); this.L = L; this.items = new Map(); this.count = 0; }
  chunk(layer, x, z) {
    const C = layer === 'near' ? SMALL : CELL, i = Math.floor(x / C), j = Math.floor(z / C), k = `${layer}|${i}|${j}`;
    let c = this.cells.get(k); if (!c) this.cells.set(k, (c = { layer, i, j, b: new Builder(), parts: [] })); else if (c.b.pos.length > FULL * 3) this.seal(c); return c.b;
  }
  /** Packs every cell that has grown big, at a moment when nobody is building (houses and towers call it after a few buildings): plain lists take three times the memory of packed ones. */
  tidy(least = 3000) { for (const c of this.cells.values()) if (c.parts && c.b.pos.length > least * 3) this.seal(c); }
  /** Packs what a cell holds so far; the builder goes on empty. Smeared pictures are laid flat first. */
  seal(c) { const b = c.b; if (!b.pos.length) return; const o = { cells: new Map([[0, c]]), data: {} }; unsmear(o); this.data.unsmear = (this.data.unsmear || 0) + o.data.unsmear; c.parts.push(new Packed(b.pos.length / 3, b.idx.length).add(b)); b.pos = []; b.nor = []; b.uvs = []; b.col = []; b.fx = []; b.idx = []; }
  /** After the last building step: one packed list per cell. */
  join() { for (const c of this.cells.values()) { if (!c.parts) continue; this.seal(c); const P = c.parts, o = P.length === 1 ? P[0] : new Packed(P.reduce((t, p) => t + p.vertexCount, 0), P.reduce((t, p) => t + p.idx.length, 0)); if (P.length > 1) while (P.length) o.add(P.shift()); c.b = o; c.parts = null; } }
  /** opts: { tint, solid:false, ghost:true }. Prefab layers: base (within MID), near (added within NEAR), far (instead of base beyond MID; big things only). */
  put(name, x, y, z, ry = 0, s = 1, opts = {}) {
    const p = this.prefabs.get(name); if (!p) { this.missing.add(name); this.base(x, z).box(x, y, z, 1, 1, 1, { c: 0xff00ff }); return; }
    if (!opts.ghost) { const i = Math.floor(x / CELL), j = Math.floor(z / CELL), k = `${i}|${j}`; let c = this.items.get(k); if (!c) this.items.set(k, (c = { i, j, list: [] })); c.list.push({ name, x, y, z, ry, s, tint: opts.tint }); this.count++; }
    if (opts.solid === false) return;
    for (const q of p.solids) {
      const c = Math.cos(ry), n = Math.sin(ry), xs = [], zs = []; for (const X of [q[0], q[3]]) for (const Z of [q[2], q[5]]) { xs.push(c * X + n * Z); zs.push(-n * X + c * Z); }
      this.solid(x + Math.min(...xs) * s, y + q[1] * s, z + Math.min(...zs) * s, x + Math.max(...xs) * s, y + q[4] * s, z + Math.max(...zs) * s, name);
    }
  }
  /** Real geometry of the placed models of one cell (for shadows and tests). want(name, prefab) picks them. */
  /** Keeps how many boxes stood there before every step (for the stored city, ready.js). */
  run(mods) { this.data.marks ||= {}; for (const m of mods) { this.data.marks[m[0]] = this.boxes.length; super.run([m]); } return this; }
  /** A solid without thickness is no solid. */
  solid(x0, y0, z0, x1, y1, z1, tag) { if (Math.min(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)) > 0.002) super.solid(x0, y0, z0, x1, y1, z1, tag); }
  itemGeometry(want, layers = ['base']) { const b = new Builder(); for (const c of this.items.values()) for (const q of c.list) { const p = this.prefabs.get(q.name); if (want(q.name, p)) for (const k of layers) if (p[k]) b.add(p[k], q.x, q.y, q.z, q.ry, q.s, q.tint); } return b; }
  /** Last step: small triangles of the base layer go to 'mid'. A triangle is small when it is narrow or has little surface. */
  finish(narrow = 1.3, area = 5) {
    for (const c of [...this.cells.values()]) {
      if (c.layer !== 'base') continue; const s = c.b, big = [], small = [], P = s.pos, I = s.idx;
      for (let t = 0; t < I.length; t += 3) {
        const a = I[t] * 3, b = I[t + 1] * 3, d = I[t + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[d] - P[a], vy = P[d + 1] - P[a + 1], vz = P[d + 2] - P[a + 2];
        const A = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx), l = Math.max(Math.hypot(ux, uy, uz), Math.hypot(vx, vy, vz), Math.hypot(ux - vx, uy - vy, uz - vz)); const frame = l > 9 && A / l > 0.3 && (Math.max(Math.abs(uy), Math.abs(vy)) > 9 || (P[a + 1] > 10 && L.SITES.some((q) => P[a] > q.x0 && P[a] < q.x1 && P[a + 2] > q.z0 && P[a + 2] < q.z1)));      // columns and beams of buildings that are being built stay
        const belt = l > 5 && A / l >= 0.5 && Math.abs(uz * vx - ux * vz) < 0.15 * A;      // v117: a long strip of a wall (a belt between two rows of windows): without it you see into the house from afar
        (!frame && !belt && (A / l < narrow || A < area) ? small : big).push(I[t], I[t + 1], I[t + 2]);
      }
      const part = (idx) => { const m = new Int32Array(s.vertexCount).fill(-1), from = []; for (const v of idx) if (m[v] < 0) { m[v] = from.length; from.push(v); } const o = new Packed(from.length, idx.length); from.forEach((v, n) => { for (let q = 0; q < 3; q++) { o.pos[n * 3 + q] = P[v * 3 + q]; o.nor[n * 3 + q] = s.nor[v * 3 + q]; } o.uvs[n * 2] = s.uvs[v * 2]; o.uvs[n * 2 + 1] = s.uvs[v * 2 + 1]; for (let q = 0; q < 4; q++) { o.col[n * 4 + q] = s.col[v * 4 + q]; o.fx[n * 4 + q] = s.fx[v * 4 + q]; } }); for (let k = 0; k < idx.length; k++) o.idx[k] = m[idx[k]]; return o; };
      if (!small.length) continue; c.b = part(big); const k = `mid|${c.i}|${c.j}`; this.cells.set(k, { layer: 'mid', i: c.i, j: c.j, b: part(small) });
    }
  }
  tris() { const o = { base: 0, mid: 0, near: 0, far: 0 }; for (const c of this.cells.values()) o[c.layer] += c.b ? c.b.triangles : 0; return o; }
}
