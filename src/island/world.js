// Collects what every module builds. PURE (no three.js): runs in Node for tests too.
//   base = drawn from everywhere (big shapes) | near = small detail, only within NEAR m | far = cheap stand-in, only beyond NEAR m
import { Builder } from './kit.js';
import * as L from './layout.js';
export const CELL = 128, NEAR = 130;

export class World {
  constructor() {
    this.L = L; this.cells = new Map(); this.boxes = []; this.roofs = []; this.prefabs = new Map(); this.movers = []; this.customs = []; this.missing = new Set(); this.stats = {}; this.mod = ''; this.data = {};
  }
  /** The builder for the map cell that holds (x, z). Always call it with the place you are building at. */
  chunk(layer, x, z) {
    const i = Math.floor(x / CELL), j = Math.floor(z / CELL), k = `${layer}|${i}|${j}`;
    let c = this.cells.get(k); if (!c) this.cells.set(k, (c = { layer, i, j, b: new Builder() }));
    const self = this; if (c.mod !== this.mod) { c.mod = this.mod; } void self;
    return c.b;
  }
  base(x, z) { return this.chunk('base', x, z); }
  near(x, z) { return this.chunk('near', x, z); }
  far(x, z) { return this.chunk('far', x, z); }
  /** Solid box for hands, feet and webs. ONLY axis-aligned boxes exist in the game physics. Round things = a few boxes. */
  solid(x0, y0, z0, x1, y1, z1, tag) { this.boxes.push({ min: { x: Math.min(x0, x1), y: Math.min(y0, y1), z: Math.min(z0, z1) }, max: { x: Math.max(x0, x1), y: Math.max(y0, y1), z: Math.max(z0, z1) }, tag: tag || this.mod }); }
  /** Flat roof area other modules may decorate. free = nothing on it yet. */
  roof(x0, x1, z0, z1, y, info = {}) { this.roofs.push({ x0, x1, z0, z1, y, free: true, ...info }); }
  /** Register a reusable model, built around the origin, standing on y = 0, front facing +Z (south).
   *  def = { base?:fn(b), near?:fn(b), far?:fn(b), solids?:[[x0,y0,z0,x1,y1,z1],...] }. White paint (0xffffff) takes the tint of put(). */
  prefab(name, def) {
    const p = { name, solids: def.solids || [] };
    for (const k of ['base', 'near', 'far']) if (def[k]) { p[k] = new Builder(); def[k](p[k]); }
    this.prefabs.set(name, p); return p;
  }
  /** Place a registered model. opts: { tint, solid:false (no collision), ghost:true (only the collision), s already separate }. */
  put(name, x, y, z, ry = 0, s = 1, opts = {}) {
    const p = this.prefabs.get(name);
    if (!p) { this.missing.add(name); this.base(x, z).box(x, y, z, 1, 1, 1, { c: 0xff00ff }); return; }
    if (!opts.ghost) for (const k of ['base', 'near', 'far']) if (p[k]) this.chunk(k, x, z).add(p[k], x, y, z, ry, s, opts.tint);
    if (opts.solid !== false) for (const q of p.solids) {
      const c = Math.cos(ry), n = Math.sin(ry), xs = [], zs = [];
      for (const X of [q[0], q[3]]) for (const Z of [q[2], q[5]]) { xs.push(c * X + n * Z); zs.push(-n * X + c * Z); }
      this.solid(x + Math.min(...xs) * s, y + q[1] * s, z + Math.min(...zs) * s, x + Math.max(...xs) * s, y + q[4] * s, z + Math.max(...zs) * s, name);
    }
  }
  /** A moving model (train, wheel, car): build(b) once, update(o, t, dt) every frame; o.position / o.rotation are three.js ones.
   *  range = only shown within that many metres. Keep movers few (each is a draw call); give the same `key` to share geometry. */
  mover(key, build, update, range = 1e9) { this.movers.push({ key, build, update, range, mod: this.mod }); }
  /** Anything that needs three.js itself (water, sky, particles): fn(THREE, scene, view). view.onFrame(fn(t, dt, camera)), view.material, view.sunDir, view.fog. */
  custom(fn) { this.customs.push({ fn, mod: this.mod }); }
  /** Build modules in order; a broken one is reported, the rest still builds. */
  run(mods) {
    for (const [name, fn] of mods) {
      const v0 = this.tris(), b0 = this.boxes.length, t0 = Date.now(); this.mod = name;
      try { fn(this); } catch (e) { (this.errors = this.errors || []).push(name + ': ' + (e.stack || e)); }
      const v1 = this.tris(); this.stats[name] = { base: v1.base - v0.base, near: v1.near - v0.near, far: v1.far - v0.far, boxes: this.boxes.length - b0, ms: Date.now() - t0 };
    }
    return this;
  }
  tris() { const o = { base: 0, near: 0, far: 0 }; for (const c of this.cells.values()) o[c.layer] += c.b.triangles; return o; }
}
