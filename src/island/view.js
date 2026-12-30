// Turns a World into three.js meshes. buildIslandView(scene, world, opts) → { update(t, dt, camera), material, stats }
import * as THREE from 'three';
import { CELL, NEAR } from './world.js';
import { Builder } from './kit.js';
import { TILE_NAMES } from './tiles.js';
import { paintTiles } from './textures.js';
import { makeMaterial, bakeShade, SUN, FOG, LIGHT_GLSL } from './material.js';

const small = (n) => { const o = new Int8Array(n.length); for (let i = 0; i < o.length; i++) o[i] = Math.round(n[i] * 127); return o; };
export function toGeometry(b) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(b.pos instanceof Float32Array ? b.pos : new Float32Array(b.pos), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(b.nor instanceof Int8Array ? b.nor : small(b.nor), 3, true));
  g.setAttribute('uv', new THREE.BufferAttribute(b.uvs instanceof Float32Array ? b.uvs : new Float32Array(b.uvs), 2));
  g.setAttribute('aCol', new THREE.BufferAttribute(b.col instanceof Uint8Array ? b.col : new Uint8Array(b.col), 4, true));
  g.setAttribute('aFx', new THREE.BufferAttribute(b.fx instanceof Uint8Array ? b.fx : new Uint8Array(b.fx), 4, false));
  g.setIndex(b.vertexCount > 65535 ? new THREE.BufferAttribute(b.idx instanceof Uint32Array ? b.idx : new Uint32Array(b.idx), 1) : new THREE.BufferAttribute(b.idx instanceof Uint16Array ? b.idx : new Uint16Array(b.idx), 1));
  g.computeBoundingSphere(); return g;
}
export function buildIslandView(scene, world, opts = {}) {
  const t0 = performance.now(), { size, data } = paintTiles(opts.texSize || 512), tPaint = performance.now() - t0;
  const tex = new THREE.DataArrayTexture(data, size, size, TILE_NAMES.length);
  tex.format = THREE.RGBAFormat; tex.type = THREE.UnsignedByteType; tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.anisotropy = opts.aniso || 4; tex.needsUpdate = true;
  const material = makeMaterial(tex), group = new THREE.Group(), cells = [], frames = []; scene.add(group);
  const t1 = performance.now();
  const shade = bakeShade([...world.cells.values()].filter((c) => c.layer !== 'far').map((c) => c.b), opts.shadeStep || 0.5);
  material.uniforms.shadeMap.value = shade; material.uniforms.shadeOn.value = opts.noShade ? 0 : 1; const tShade = performance.now() - t1;
  for (const c of world.cells.values()) {
    if (!c.b.triangles) continue;
    const m = new THREE.Mesh(toGeometry(c.b), material); m.matrixAutoUpdate = false; m.name = `${c.layer} ${c.i},${c.j}`; group.add(m);
    cells.push({ m, layer: c.layer, x: c.i * CELL, z: c.j * CELL }); c.b = null;
  }
  const geos = new Map(), movers = world.movers.map((v) => {
    if (!geos.has(v.key)) { const b = new Builder(); v.build(b); geos.set(v.key, toGeometry(b)); }
    const o = new THREE.Mesh(geos.get(v.key), material); group.add(o); return { o, v };
  });
  let rideMaterial = null; const view = { group, material, sunDir: SUN, fog: FOG, shadeMap: shade, lightGLSL: LIGHT_GLSL, world,
    /** Many moving copies of one prefab in ONE draw call: returns a THREE.InstancedMesh (set matrices yourself each frame). */
    instanced(name, count, ride) { const p = world.prefabs.get(name), b = new Builder(); if (p) for (const k of ['base', 'near']) if (p[k]) b.add(p[k]); const g = toGeometry(b);
      if (ride) {      // cars: wheels that turn and steer, a body that sways. m.ride = Float32Array, 4 numbers per car
        const H = new Float32Array(b.vertexCount * 4); for (const [s, e, x, y, z] of b.spin || []) for (let i = s; i < e; i++) H.set([x, y, z, z > 0 ? 2 : 1], i * 4); g.setAttribute('aHub', new THREE.BufferAttribute(H, 4));
        const R = new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4); R.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aRide', R);
        if (!rideMaterial) { rideMaterial = material.clone(); rideMaterial.uniforms = material.uniforms; rideMaterial.defines = { RIDE: 1 }; }
      }
      const m = new THREE.InstancedMesh(g, ride ? rideMaterial : material, count); if (ride) m.ride = g.attributes.aRide; m.frustumCulled = false; group.add(m); return m; }, onFrame: (f) => frames.push(f), timing: { tPaint, tShade } };
  for (const c of world.customs) { try { c.fn(THREE, group, view); } catch (e) { (world.errors = world.errors || []).push(c.mod + ' custom: ' + (e.stack || e)); } }
  view.update = (t, dt, camera) => {
    material.uniforms.time.value = t; const p = camera.getWorldPosition(new THREE.Vector3());
    for (const c of cells) { const dx = Math.max(c.x - p.x, 0, p.x - c.x - CELL), dz = Math.max(c.z - p.z, 0, p.z - c.z - CELL), d = Math.hypot(dx, dz, Math.max(0, p.y - 90)); if (c.layer !== 'base') c.m.visible = (d < NEAR * (opts.nearScale || 1)) === (c.layer === 'near'); }
    for (const { o, v } of movers) { v.update(o, t, dt); o.visible = o.position.distanceTo(p) < v.range; }
    for (const f of frames) f(t, dt, camera);
  };
  return view;
}
