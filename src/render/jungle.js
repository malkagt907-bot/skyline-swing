// Jungle + nature drawing: chunky low-poly trees (round, palm, bush), rocks, hanging vines with
// leaves, ropes, tire swings, clouds. Each kind is ONE instanced mesh (few draw calls), flat shaded.

import * as THREE from 'three';
import { mulberry32 } from '../world/cityGen.js';
import { softLook } from './softLook.js';

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _c = new THREE.Color();
const LEAF = [0x4fae3a, 0x63c043, 0x3f9a34, 0x7acb4a, 0x58b83d];
const PALM = [0x4caf3c, 0x5fbf45, 0x3f9f35];
const OAK = [0x4e9e32, 0x5cae3a, 0x6cbf44, 0x449030];
const PINE = [0x2f7a3e, 0x3a8a48, 0x286b36];
const BLOSSOM = [0xff9ecb, 0xffb3d6, 0xf57fb5, 0xffc4e1, 0xf06ea9];

/** Collects instances, then makes one InstancedMesh. */
function batch(geo, mat) {
  const list = [];
  return {
    add(px, py, pz, sx, sy, sz, rx, ry, rz, color) { list.push([px, py, pz, sx, sy, sz, rx, ry, rz, color]); },
    build(parent) {
      if (!list.length) return null;
      const mesh = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach((d, i) => {
        _e.set(d[6], d[7], d[8], 'YXZ'); _q.setFromEuler(_e);
        _m.compose(_p.set(d[0], d[1], d[2]), _q, _s.set(d[3], d[4], d[5]));
        mesh.setMatrixAt(i, _m);
        if (d[9] !== undefined) mesh.setColorAt(i, _c.setHex(d[9]));
      });
      mesh.computeBoundingSphere();
      parent.add(mesh);
      return mesh;
    },
  };
}

/** Soft volume like the character: darker underneath, lighter on top (vertex colors, y in -1..1 → 0.62..1). */
function gradient(geo, lo = 0.62, y0 = -1, y1 = 1) {
  const p = geo.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const t = Math.min(1, Math.max(0, (p.getY(i) - y0) / (y1 - y0))); c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = lo + (1 - lo) * t * (2 - t); }
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return geo;
}

/** 20-triangle ball with smooth (round) shading. */
function smoothIco() {
  const g = new THREE.IcosahedronGeometry(1, 0), p = g.attributes.position, n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) { const l = Math.hypot(p.getX(i), p.getY(i), p.getZ(i)); n.setXYZ(i, p.getX(i) / l, p.getY(i) / l, p.getZ(i) / l); }
  return g;
}

let _res = null;
function res() {   // shared geometry + materials (smooth shaded, soft rim light)
  if (_res) return _res;
  const soft = (key, opts = {}, rim = 0.3) => softLook(new THREE.MeshLambertMaterial({ color: 0xffffff, ...opts }), { key, rim });
  const frondGeo = new THREE.BufferGeometry();   // one palm leaf: long drooping leaf with a fold, pointing +z
  frondGeo.setAttribute('position', new THREE.Float32BufferAttribute([
    0, 0, 0, 0.42, 0.02, 1.1, 0, 0.12, 1.2, 0, 0, 0, 0, 0.12, 1.2, -0.42, 0.02, 1.1,
    0.42, 0.02, 1.1, 0, -0.45, 2.7, 0, 0.12, 1.2, -0.42, 0.02, 1.1, 0, 0.12, 1.2, 0, -0.45, 2.7,
  ], 3));
  frondGeo.computeVertexNormals();
  gradient(frondGeo, 0.7, -0.45, 0.12);
  _res = {
    trunkGeo: gradient(new THREE.CylinderGeometry(0.65, 1, 1, 7, 1, true).translate(0, 0.5, 0), 0.75, 0, 1),
    blobGeo: gradient(new THREE.IcosahedronGeometry(1, 1)),
    coneGeo: gradient(new THREE.ConeGeometry(1, 1, 9, 1).translate(0, 0.5, 0), 0.6, 0, 1),
    smallGeo: gradient(smoothIco()),   // 20 triangles, smooth normals: bushes, coconuts, rocks
    frondGeo,
    bark: soft('bark', { vertexColors: true }, 0.25),
    leaf: soft('leaf', { vertexColors: true }, 0.35),
    frond: soft('frond', { vertexColors: true, side: THREE.DoubleSide }, 0.3),
  };
  return _res;
}

/** Trees, palms, bushes, rocks of one chunk → a few instanced meshes. */
export function buildTrees(parent, trees) {
  const R = res();
  const trunks = batch(R.trunkGeo, R.bark);
  const blobs = batch(R.blobGeo, R.leaf);
  const fronds = batch(R.frondGeo, R.frond);
  const small = batch(R.smallGeo, R.leaf);
  const cones = batch(R.coneGeo, R.leaf);
  // bumpy leaf clumps on a crown surface (the sheet's trees read as many little leaf balls)
  const clumps = (r, x, y, z, rad, n, pal, s) => {
    for (let i = 0; i < n; i++) {
      const a = r() * 6.28, up = 0.15 + r() * 0.75, ca = Math.sqrt(1 - up * up);
      small.add(x + Math.cos(a) * ca * rad, y + up * rad * 0.8, z + Math.sin(a) * ca * rad, 0.55 * s, 0.5 * s, 0.55 * s, r(), r() * 6, 0, pal[Math.floor(r() * pal.length)]);
    }
  };
  for (const t of trees) {
    const r = mulberry32(t.seed), s = t.s;
    if (t.kind === 'round' || t.kind === 'blossom') {
      const pal = t.kind === 'blossom' ? BLOSSOM : LEAF, th = 3.2 * s;
      trunks.add(t.x, t.y, t.z, 0.32 * s, th, 0.32 * s, 0, 0, 0, t.kind === 'blossom' ? 0x7a4a34 : 0x8a5a3a);
      const cy = t.y + th + 0.9 * s, base = r() * 6;
      blobs.add(t.x, cy + 0.5 * s, t.z, 1.7 * s, 1.35 * s, 1.7 * s, r(), r() * 6, 0, pal[Math.floor(r() * pal.length)]);
      for (let i = 0; i < 3; i++) {
        const a = base + i * 2.09 + r() * 0.5, d = 1.2 * s;
        small.add(t.x + Math.cos(a) * d, cy - 0.1 * s + r() * 0.5 * s, t.z + Math.sin(a) * d, 1.15 * s, 0.95 * s, 1.15 * s, r(), r() * 6, 0, pal[Math.floor(r() * pal.length)]);
      }
      clumps(r, t.x, cy + 0.2 * s, t.z, 1.9 * s, 3, pal, s);
    } else if (t.kind === 'oak') {   // big oak: thick trunk with root flares, two branches, wide crown
      const th = 3.4 * s, bark = 0x7e5233;
      trunks.add(t.x, t.y, t.z, 0.5 * s, th, 0.5 * s, 0, 0, 0, bark);
      for (let i = 0; i < 3; i++) trunks.add(t.x, t.y, t.z, 0.28 * s, 1.1 * s, 0.28 * s, 1.1, i * 2.09 + r(), 0, bark);   // roots
      const b1 = r() * 6;
      for (const a of [b1, b1 + 2.6]) trunks.add(t.x, t.y + th * 0.7, t.z, 0.2 * s, 2.2 * s, 0.2 * s, 0.85, a, 0, bark);   // branches
      const cy = t.y + th + 1.2 * s;
      blobs.add(t.x, cy + 0.6 * s, t.z, 2.3 * s, 1.6 * s, 2.3 * s, r(), r() * 6, 0, OAK[Math.floor(r() * 4)]);
      for (let i = 0; i < 5; i++) {
        const a = b1 + i * 1.26 + r() * 0.4, d = 2 * s;
        small.add(t.x + Math.cos(a) * d, cy - 0.2 * s + r() * 0.6 * s, t.z + Math.sin(a) * d, 1.4 * s, 1.1 * s, 1.4 * s, r(), r() * 6, 0, OAK[Math.floor(r() * 4)]);
      }
      clumps(r, t.x, cy + 0.2 * s, t.z, 2.7 * s, 4, OAK, s * 1.2);
    } else if (t.kind === 'pine') {   // stacked cones
      trunks.add(t.x, t.y, t.z, 0.22 * s, 2.2 * s, 0.22 * s, 0, 0, 0, 0x6e4a2e);
      const spin = r() * 6;
      for (const [y, rad, hh] of [[1.4, 2.2, 2.8], [2.9, 1.75, 2.5], [4.3, 1.2, 2.3]]) cones.add(t.x, t.y + y * s, t.z, rad * s, hh * s, rad * s, 0, spin + y, 0, PINE[Math.floor(r() * 3)]);
    } else if (t.kind === 'fern') {
      const n = 7, base = r() * 6;
      for (let i = 0; i < n; i++) fronds.add(t.x, t.y + 0.05, t.z, s * 0.45, s * 0.55, s * 0.45, -0.35 - r() * 0.3, base + i * 6.28 / n, 0, PALM[Math.floor(r() * 3)]);
    } else if (t.kind === 'palm') {
      const th = 6 * s, lean = (r() - 0.5) * 0.25, dir = r() * 6.28;
      const tx = t.x + Math.sin(lean) * th * Math.cos(dir), tz = t.z + Math.sin(lean) * th * Math.sin(dir);
      trunks.add(t.x, t.y, t.z, 0.2 * s, th, 0.2 * s, lean * Math.sin(dir), 0, -lean * Math.cos(dir), 0xa8794c);
      const n = 8, base = r() * 6;
      for (let i = 0; i < n; i++) fronds.add(tx, t.y + th, tz, s * 1.1, s, s * 1.1, 0.15 + r() * 0.3, base + i * 6.28 / n, 0, PALM[Math.floor(r() * 3)]);
      for (let i = 0; i < 3; i++) small.add(tx + Math.cos(i * 2.1) * 0.22 * s, t.y + th - 0.3 * s, tz + Math.sin(i * 2.1) * 0.22 * s, 0.24 * s, 0.24 * s, 0.24 * s, 0, 0, 0, 0x7a4a24);   // coconuts
    } else if (t.kind === 'bush') {
      for (let i = 0; i < 2; i++) small.add(t.x + (r() - 0.5) * s, t.y + 0.45 * s, t.z + (r() - 0.5) * s, 0.75 * s, 0.6 * s, 0.75 * s, r(), r() * 6, 0, LEAF[Math.floor(r() * 5)]);
    } else if (t.kind === 'rock') {
      small.add(t.x, t.y + 0.3 * s, t.z, s, s * 0.8, s * 1.1, r(), r() * 6, r(), 0xa4a9ae);
    }
  }
  for (const b of [trunks, blobs, fronds, small, cones]) b.build(parent);
}

/** Vines with leaves, ropes (thick, like real rope), tire swings. */
export function buildJungle(parent, city) {
  const leafGeo = new THREE.BufferGeometry();     // vine leaf: two crossed diamonds
  leafGeo.setAttribute('position', new THREE.Float32BufferAttribute([
    -0.5, 0, 0, 0, 0.5, 0, 0.5, 0, 0, -0.5, 0, 0, 0.5, 0, 0, 0, -0.5, 0,
    0, 0, -0.5, 0, 0.5, 0, 0, 0, 0.5, 0, 0, -0.5, 0, 0, 0.5, 0, -0.5, 0,
  ], 3));
  leafGeo.computeVertexNormals();

  const leaves = batch(leafGeo, softLook(new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide }), { key: 'vineleaf', rim: 0.3 }));
  const tires = batch(new THREE.TorusGeometry(0.42, 0.17, 6, 12), softLook(new THREE.MeshLambertMaterial({ color: 0x33373d }), { key: 'tire', rim: 0.5 }));
  const rope = batch(new THREE.CylinderGeometry(1, 1, 1, 4, 1, true).translate(0, 0.5, 0).rotateX(Math.PI / 2), softLook(new THREE.MeshLambertMaterial({ color: 0xffffff }), { key: 'rope', rim: 0.3 }));
  const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _o = new THREE.Object3D(), _r = new THREE.Euler();
  const tube = (x0, y0, z0, x1, y1, z1, r, color) => {   // a thick segment from a to b (local +z = along)
    _a.set(x0, y0, z0); _b.set(x1, y1, z1); _o.position.copy(_a); _o.lookAt(_b);
    _r.setFromQuaternion(_o.quaternion, 'YXZ');
    rope.add(x0, y0, z0, r, r, _a.distanceTo(_b), _r.x, _r.y, _r.z, color);
  };

  // vines: a green stem + crossed leaves along it
  for (const v of city.vines) {
    const r = mulberry32(Math.floor(v.pts[0][0] * 131 + v.pts[0][2] * 71) >>> 0);
    for (let i = 0; i < v.pts.length; i++) {
      const p = v.pts[i];
      const sz = 0.45 + r() * 0.35;
      leaves.add(p[0] + (r() - 0.5) * 0.3, p[1], p[2] + (r() - 0.5) * 0.3, sz, sz, sz, r() * 0.8, r() * 6, r() * 0.8, LEAF[Math.floor(r() * 5)]);
    }
  }
  for (const t of city.tires) tires.add(t.x, t.y, t.z, 1, 1, 1, 0, t.rot, 0);

  for (const k of city.ropes) tube(k[0], k[1], k[2], k[3], k[4], k[5], 0.06, 0xb08a55);
  for (const b of [leaves, tires, rope]) b.build(parent);
}

/** Puffy white clouds around the island (no fog on them, so they stay bright). */
export function buildClouds(parent, seed, radius) {
  const r = mulberry32(seed + 99);
  const puffs = batch(gradient(new THREE.IcosahedronGeometry(1, 1), 0.8), softLook(new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true, emissive: 0x9fb4cc, fog: false }), { key: 'cloud', rim: 0.4 }));
  for (let i = 0; i < 26; i++) {
    const a = r() * 6.28, d = radius * (0.15 + r() * 0.5), y = 150 + r() * 90;
    const cx = Math.cos(a) * d, cz = Math.sin(a) * d, s = 12 + r() * 14;
    for (let k = 0; k < 6; k++) {
      const ps = s * (0.5 + r() * 0.5);
      puffs.add(cx + (r() - 0.5) * s * 2.6, y + r() * s * 0.4, cz + (r() - 0.5) * s * 1.4, ps, ps * 0.7, ps, 0, r() * 6, 0);
    }
  }
  return puffs.build(parent);
}
