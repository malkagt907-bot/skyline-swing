// Turns a CityWorld into three.js meshes and keeps only what you can see in detail around you.
import * as THREE from 'three';
import { CELL, SMALL, NEAR, MID, ITEM, ITEM_NEAR, SHADE, SHADE_STEP, throwsShade } from './world.js';
import { makeNearCells } from './nearCells.js';
import { markedWorker } from '../markedWorker.js';
import { SPAWN } from './layout.js';
import { Builder } from '../island/kit.js';
import { TILE_NAMES } from '../island/tiles.js';
import { paintTiles } from '../island/textures.js';
import { toGeometry } from '../island/view.js';
import { makeMaterial, bakeShade, setLight, SUN, FOG } from '../island/material.js';
import { PAINTERS } from './paint/index.js';
import { paintGrain, grainTable } from './grain.js';
import * as M from '../island/material.js';
import { makeDaylight, tileGlow } from './daylight.js';

/** One prefab layer as plain number arrays, ready to be copied quickly. */
function pack(p, layers) { const b = new Builder(); for (const k of layers) if (p[k]) b.add(p[k]); return b.triangles ? { pos: new Float32Array(b.pos), nor: new Float32Array(b.nor), uvs: new Float32Array(b.uvs), col: new Uint8Array(b.col), fx: new Uint8Array(b.fx), idx: new Uint32Array(b.idx), n: b.vertexCount } : null; }
function merge(list, get) {
  let nv = 0, ni = 0; for (const q of list) { const s = get(q); if (s) { nv += s.n; ni += s.idx.length; } } if (!nv) return null;
  const pos = new Float32Array(nv * 3), nor = new Int8Array(nv * 3), uv = new Float32Array(nv * 2), col = new Uint8Array(nv * 4), fx = new Uint8Array(nv * 4), idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let v = 0, e = 0;
  for (const q of list) {
    const g = get(q); if (!g) continue; const c = Math.cos(q.ry), n = Math.sin(q.ry), s = q.s, P = g.pos, N = g.nor, C = g.col, T = q.tint;
    for (let i = 0; i < g.n; i++) { const a = i * 3, o = (v + i) * 3, x = P[a] * s, z = P[a + 2] * s, X = N[a], Z = N[a + 2]; pos[o] = q.x + c * x + n * z; pos[o + 1] = q.y + P[a + 1] * s; pos[o + 2] = q.z - n * x + c * z; nor[o] = Math.round((c * X + n * Z) * 127); nor[o + 1] = Math.round(N[a + 1] * 127); nor[o + 2] = Math.round((c * Z - n * X) * 127); }
    uv.set(g.uvs, v * 2); col.set(C, v * 4); fx.set(g.fx, v * 4);
    if (T !== undefined) for (let i = 0; i < g.n; i++) { const o = (v + i) * 4; if (col[o] === 255 && col[o + 1] === 255 && col[o + 2] === 255) { col[o] = (T >> 16) & 255; col[o + 1] = (T >> 8) & 255; col[o + 2] = T & 255; } }
    for (let i = 0; i < g.idx.length; i++) idx[e++] = g.idx[i] + v; v += g.n;
  }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.BufferAttribute(nor, 3, true)); G.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); G.setAttribute('aCol', new THREE.BufferAttribute(col, 4, true)); G.setAttribute('aFx', new THREE.BufferAttribute(fx, 4, false)); G.setIndex(new THREE.BufferAttribute(idx, 1)); G.computeBoundingSphere(); return G;
}

/** Paints in a worker, at the same time as the city is built. Gives null when that does not work here: buildCityView then paints by itself. */
export function startPaint(size = 512) {
  return new Promise((done) => {
    markedWorker(new URL('./paintWorker.js', import.meta.url)).then((w) => { const end = (r) => { done(r); w.terminate(); };
    w.onerror = () => end(null); w.onmessage = ({ data }) => end(data.names === TILE_NAMES.join() ? data : null); w.postMessage({ size }); }).catch(() => done(null));
  });
}

export function buildCityView(scene, world, opts = {}) {
  setLight(SHADE, [-0.66, 0.86, 0.40], [520, 3400], true);
  const t0 = performance.now(), { size, data } = opts.paint || paintTiles(opts.texSize || 512, PAINTERS), tPaint = performance.now() - t0, tex = new THREE.DataArrayTexture(data, size, size, TILE_NAMES.length);
  tex.format = THREE.RGBAFormat; tex.type = THREE.UnsignedByteType; tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.anisotropy = opts.aniso || 4; tex.needsUpdate = true;
  const g = opts.paint?.grain || paintGrain(), fine = new THREE.DataTexture(g.data, g.size, g.size, THREE.RGBAFormat); fine.wrapS = fine.wrapT = THREE.RepeatWrapping; fine.magFilter = THREE.LinearFilter; fine.minFilter = THREE.LinearMipmapLinearFilter; fine.generateMipmaps = true; fine.anisotropy = 4; fine.needsUpdate = true;
  const material = makeMaterial(tex, { bias: opts.bias ?? -0.6, mirror: true, decals: ['curb', 'roadlines', 'roadmarks', 'zebra', 'mural', 'icons', 'soon', 'vsign', 'bill_a', 'bill_b', 'graffiti_a', 'graffiti_b', 'dial'].map((n) => TILE_NAMES.indexOf(n)), tileGlow: tileGlow(), grain: opts.noGrain ? null : { tex: fine, table: grainTable() } }); if (opts.holes) { material.side = THREE.DoubleSide; material.fragmentShader = material.fragmentShader.replace('outColor = vec4(col, 1.0);', 'outColor = vec4(gl_FrontFacing ? col * 0.5 : vec3(1.0, 0.0, 1.0), 1.0);'); }      // holes=1: the back of a surface is pink = a hole in a model
  const both = material.clone(); both.uniforms = material.uniforms; both.defines = { ...material.defines, TWO: 1 }; both.side = THREE.DoubleSide; if (opts.holes) both.fragmentShader = both.fragmentShader.replace('gl_FrontFacing ? col * 0.5 : vec3(1.0, 0.0, 1.0)', 'col * 0.5');      // models close by: a leaf never disappears when you look at its back
  // trims (mid) and details (near) lie on the big walls: a hair in front of them for the depth, so nothing dips in and out of a wall
  const front = (m, units) => { const c = m.clone(); c.uniforms = m.uniforms; c.defines = { ...m.defines }; c.polygonOffset = true; c.polygonOffsetFactor = 0; c.polygonOffsetUnits = -units; c.uniforms = { ...m.uniforms, rise: { value: 1 } }; c.defines.RISE = 1; return c; }, trim = front(material, 2), detail = front(both, 4), many = both.clone(); many.uniforms = material.uniforms; many.defines = { ...both.defines };      // many = both for InstancedMesh: one material for two kinds of mesh makes three.js look its program up again in every picture
  // the group never moves: nothing below it is worked out again in every picture
  const group = new THREE.Group(), cells = [], frames = [], lobbyFrames = []; let deep = false; scene.add(group); group.matrixAutoUpdate = false; const still = new THREE.Group(); still.updateMatrixWorld = () => {}; still.matrixAutoUpdate = false; group.add(still); let all = still.children; const t1 = performance.now();
  const parts = (!opts.shadeStep && world.data.stored?.shade) || bakeShade(throwsShade(world), opts.shadeStep || SHADE_STEP, true);
  material.uniforms.shadeOn.value = opts.noShade ? 0 : 1; const day = makeDaylight({ world, group, material, parts, step: opts.shadeStep || SHADE_STEP, opts, frames }), tShade = performance.now() - t1;
  const mesh = (g, name, mat = material) => { const m = new THREE.Mesh(g, mat); m.matrixAutoUpdate = m.matrixWorldAutoUpdate = false; m.name = name; m.userData.still = true; all.push(m); return m; };
  let busy = false; const enter = (c) => { if (!c.b || !c.b.triangles) return null; cells.push({ m: mesh(toGeometry(c.b), `${c.layer} ${c.i},${c.j}`, c.layer === 'near' ? detail : c.layer === 'mid' ? trim : material), layer: c.layer, x: c.i * (c.layer === 'near' ? SMALL : CELL), z: c.j * (c.layer === 'near' ? SMALL : CELL), size: c.layer === 'near' ? SMALL : CELL, on: false }); const G = cells[cells.length - 1].m.geometry, A = (n) => G.attributes[n].array; c.b = { pos: A('position'), nor: A('normal'), nk: 1 / 127, uvs: A('uv'), fx: A('aFx'), idx: G.index.array, triangles: G.index.count / 3, vertexCount: G.attributes.position.count }; return cells[cells.length - 1]; }; for (const c of world.cells.values()) enter(c);      // the numbers the graphics chip got serve for touching and sounds too (no second copy)
  // the small details of the stored city come and go around you (nearCells.js, readyWorker.js); in the lobby those round the start roof wait for you
  const trimsOf = (s, to) => { if (s.layer === 'mid') for (const c of bases) if (c.x === s.x && c.z === s.z) c.mid = to; };
  const nearBy = opts.askCell ? makeNearCells([...world.cells.values()], opts.askCell, {
    come: (c, d) => { c.seen = enter(c); if (c.seen) { c.seen.m.visible = false; trimsOf(c.seen, c.seen); } if (d) Object.assign(d, { P: c.b.pos, I: c.b.idx }); view.cellCame?.(c.b, d); busy = true; },
    go: (c) => { view.cellGone?.(c.b); if (!c.seen) return; const m = c.seen.m; trimsOf(c.seen, null); cells.splice(cells.indexOf(c.seen), 1); all.splice(all.indexOf(m), 1); m.geometry.dispose(); c.seen = null; busy = true; },
  }) : null;
  const bases = cells.filter((c) => c.layer === 'base'); { const at = (c) => c.x + '|' + c.z, mids = new Map(cells.filter((c) => c.layer === 'mid').map((c) => [at(c), c])); for (const c of bases) { c.mid = mids.get(at(c)) || null; c.trims = !!world.cells.get(`mid|${c.x / CELL}|${c.z / CELL}`); } }
  // placed models: far stand-ins are ready from the start, the rest is copied when you come near
  const packs = new Map(), get = (kind) => (q) => { const k = kind + '|' + q.name; if (!packs.has(k)) { const p = world.prefabs.get(q.name); packs.set(k, pack(p, [kind])); } return packs.get(k); };
  // far copies hang together per big cell; when you are close that cell is drawn in four quarters, so a quarter can change to the real models alone
  const sets = [], fars = [], sub = (q) => [Math.floor(q.x / SMALL), Math.floor(q.z / SMALL)];
  for (const c of world.items.values()) {
    const parts = new Map(); for (const q of c.list) { const [i, j] = sub(q), k = i + '|' + j; if (!parts.has(k)) parts.set(k, { i, j, list: [] }); parts.get(k).list.push(q); }
    const all = [...parts.values()], f = merge(all.flatMap((p) => p.list), get('far')), F = { x: c.i * CELL, z: c.j * CELL, size: CELL, near: false, all: f && mesh(f, 'far items', both), quarters: [], sets: [] }; let at = 0; fars.push(F);
    for (const p of all) {
      const n = p.list.reduce((t, q) => t + (get('far')(q) ? get('far')(q).idx.length : 0), 0), box = { x: p.i * SMALL, z: p.j * SMALL, size: SMALL, m: null, on: false }; let part = null;
      if (n) { const g = new THREE.BufferGeometry(); for (const k in f.attributes) g.setAttribute(k, f.attributes[k]); g.setIndex(f.index); g.setDrawRange(at, n); g.boundingSphere = f.boundingSphere; part = mesh(g, 'far items', both); part.visible = false; at += n; }
      const s = { ...box, list: p.list, kind: 'base' }; sets.push(s); F.sets.push(s); F.quarters.push(part); if (p.list.some((q) => world.prefabs.get(q.name).near)) sets.push({ ...box, list: p.list.filter((q) => world.prefabs.get(q.name).near), kind: 'near' });
    }
  }
  const drop = (s) => { const k = all.indexOf(s.m); if (k >= 0) all.splice(k, 1); s.m.geometry.dispose(); s.m = null; }, none = { dispose() {} };
  const make = (s) => { const g = merge(s.list, get(s.kind)); if (g) s.m = mesh(g, s.kind + ' items', both); else { s.m = new THREE.Object3D(); s.m.geometry = none; } s.m.visible = false; };
  const geos = new Map(), movers = world.movers.map((v) => { if (!geos.has(v.key)) { const b = new Builder(); v.build(b); geos.set(v.key, toGeometry(b)); } const o = new THREE.Mesh(geos.get(v.key), material); group.add(o); return { o, v }; });
  let rideMaterial = null; const eye = new THREE.Vector3();
  const view = { group, material, sunDir: SUN, fog: FOG, day, lightGLSL: M.LIGHT_GLSL, world, nearBy, onFrame: (f) => { (deep ? lobbyFrames : frames).push(f); }, timing: { tPaint, tShade },
    /** Many moving copies of one prefab in ONE draw call. ride = cars: wheels that turn and steer, a body that sways (m.ride: 4 numbers per car). */
    instanced(name, count, ride) {
      const p = world.prefabs.get(name), b = new Builder(); if (p) for (const k of ['base', 'near']) if (p[k]) b.add(p[k]); const g = toGeometry(b);
      if (ride) {
        const H = new Float32Array(b.vertexCount * 4); for (const [s, e, x, y, z] of b.spin || []) for (let i = s; i < e; i++) H.set([x, y, z, z > 0 ? 2 : 1], i * 4); g.setAttribute('aHub', new THREE.BufferAttribute(H, 4));
        const R = new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4); R.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aRide', R); if (!rideMaterial) { rideMaterial = both.clone(); rideMaterial.uniforms = material.uniforms; rideMaterial.defines = { ...both.defines, RIDE: 1 }; }
      }
      const m = new THREE.InstancedMesh(g, ride ? rideMaterial : many, count); if (ride) m.ride = g.attributes.aRide; m.frustumCulled = false; group.add(m); return m;
    } };
  for (const c of world.customs) { deep = String(c.mod).startsWith('lobby'); try { c.fn(THREE, group, view); } catch (e) { (world.errors = world.errors || []).push(c.mod + ' custom: ' + (e.stack || e)); } }
  deep = true;      // what comes later belongs to the lobby (its mirror waits for a file)
  /** v117: what comes near does not pop up: ledges, frames and small things grow out of the walls and the ground within half a second. */
  function appear(m) {
    const t0 = performance.now(), u = m.material.uniforms.rise; if (!u) return; m.onBeforeRender = () => { const k = Math.min(1, (performance.now() - t0) / 500); u.value = k * k * (3 - 2 * k); m.material.uniformsNeedUpdate = true; if (k >= 1) m.onBeforeRender = () => {}; };
    m.onAfterRender = () => { if (u.value !== 1) { u.value = 1; m.material.uniformsNeedUpdate = true; } else if (performance.now() - t0 > 700) m.onAfterRender = () => {}; };
  }
  let first = true; const last = { x: 1e9, y: 0, z: 0 }; all = still.children.slice(); view.still = () => all;
  view.update = (t, dt, camera) => {
    material.uniforms.time.value = t; day.update(dt, view.renderer); const p = camera.getWorldPosition(eye); if (nearBy) nearBy.step(p.y > -100 ? p.x : SPAWN.x, p.y > -100 ? p.z : SPAWN.z); const N = NEAR * (opts.nearScale || 1), F = MID * Math.max(0.85, opts.nearScale || 1);
    const far = (c) => Math.hypot(Math.max(c.x - p.x, 0, p.x - c.x - c.size), Math.max(c.z - p.z, 0, p.z - c.z - c.size), Math.max(0, p.y - 60) * 0.8);
    // what you see of the city changes only when you have moved half a metre (or a model has just been made)
    const moved = first || busy || Math.abs(p.x - last.x) + Math.abs(p.y - last.y) + Math.abs(p.z - last.z) > 0.5; busy = false; if (moved) { last.x = p.x; last.y = p.y; last.z = p.z;
    for (const c of cells) { if (c.layer === 'base') continue; const lim = c.layer === 'near' ? N : F, d = far(c), inside = d < (c.on ? lim * 1.06 : lim); if (c.on && !inside && c.layer !== 'far') c.m.geometry.dispose(); if (inside && !c.on && !first) appear(c.m); c.on = inside; c.m.visible = c.layer === 'far' ? !inside : inside; }
    const sort = () => { const list = []; for (const m of all) { if (!m.visible) continue; if (m.isMesh) list.push(m); const q = m.geometry.boundingSphere; if (q) m.renderOrder = -0.9 + Math.min(0.8, Math.max(0, Math.hypot(q.center.x - p.x, q.center.y - p.y, q.center.z - p.z) - q.radius * 0.5) / 4000); } still.children = list; };      // only what is visible hangs in the scene; the nearest first: what stands behind a house is not painted at all (three.js sorts by a mesh's own place, and these all have the same)
    let best = null, bd = 1e9; const t0 = performance.now();
    for (const c of bases) c.m.material = c.trims && !(c.mid && c.mid.on) ? both : material;      // v105: far away the thin strips of a wall (ledges, belts) are not drawn: there you see the back of the opposite wall, never through the house
    for (const s of sets) {
      const d = far(s), lim = (s.kind === 'near' ? ITEM_NEAR : ITEM) * (opts.nearScale || 1), on = d < (s.on ? lim * 1.06 : lim); s.on = on;
      if (!s.m && d < lim + 40) { if (first) make(s); else if (d - (s.kind === 'base' ? 60 : 0) < bd) { bd = d - (s.kind === 'base' ? 60 : 0); best = s; } }
      if (s.m) { s.m.visible = on; if (d > lim * 1.2 + 40) drop(s); }
    }
    for (const c of fars) { if (!c.all) continue; c.near = far(c) < (c.near ? 490 : 460); if (!c.near) { c.all.visible = false; for (const m of c.quarters) if (m) m.visible = false; continue; } const some = c.sets.some((q) => q.m && q.on); c.all.visible = !some; c.quarters.forEach((m, i) => { if (m) m.visible = some && !(c.sets[i].m && c.sets[i].on); }); }      // the far copy stays until the real one is ready
    if (best && performance.now() - t0 < 6) { make(best); busy = true; }      // at most one cell per picture
    first = false; sort(); }
    const below = p.y < -100;      // in the lobby, 200 m under the city: nobody sees its cars, trains, boats and monkeys, so they wait (v111)
    for (const f of lobbyFrames) f(t, dt, camera); if (below) return;
    for (const { o, v } of movers) { v.update(o, t, dt); o.visible = o.position.distanceTo(p) < v.range; }
    for (const f of frames) f(t, dt, camera);
  };
  return view;
}
