// Monkey paw built in code: a rounded palm, 3 fingers + a thumb, each with 2 joints. ONE skinned mesh
// (one draw call) with rigid parts, so the fingers can open and close cleanly (the paw in the model file
// is a closed fist, which looked lumpy when it was bent open).
// Hand space = the model file's hand space: wrist at the origin, fingers point -Y, the thumb is on +Z,
// the palm faces -X on the left hand (sx = 1) and +X on the right (sx = -1).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CONFIG } from '../config.js';
import { FINGERS, handD, sculptHand, weights } from './handSculpt.js';

const UP = new THREE.Vector3(0, -1, 0);
const _qa = new THREE.Quaternion(), _uv = [0, 0];

function roundedBox(w, h, d, r) {
  const g = new THREE.BoxGeometry(w, h, d, 6, 6, 6);
  const p = g.attributes.position, v = new THREE.Vector3(), c = new THREE.Vector3();
  const ix = w / 2 - r, iy = h / 2 - r, iz = d / 2 - r;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    c.set(THREE.MathUtils.clamp(v.x, -ix, ix), THREE.MathUtils.clamp(v.y, -iy, iy), THREE.MathUtils.clamp(v.z, -iz, iz));
    v.sub(c).normalize().multiplyScalar(r).add(c);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

// tag a part: rigid to one bone, one colour (or a colour function of the rest position)
// Texture: every paw vertex takes the texture spot (UV) of the nearest point of the same kind on the
// model file's own paw (finger skin / palm skin / back-of-hand fur), so it wears the same painted look.
let pools = null;
function uvPools(src, sx) {
  const p = src.attributes.position, uv = src.attributes.uv, out = [[], [], []];   // 0 fingers, 1 palm side, 2 back
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), X = x * sx;
    const k = y < -0.125 ? 0 : X < -0.015 ? 1 : X > 0.0 ? 2 : -1;
    if (k >= 0) out[k].push(x, y, z, uv.getX(i), uv.getY(i));
  }
  return out.map(centreUV);
}
// one clean texture spot per kind: the vertex closest to the middle (median) of that kind's UVs, so it
// sits inside the painted area, away from the edges where other parts of the texture start
function centreUV(a) {
  const us = [], vs = [];
  for (let j = 0; j < a.length; j += 5) { us.push(a[j + 3]); vs.push(a[j + 4]); }
  us.sort((x, y) => x - y); vs.sort((x, y) => x - y);
  const mu = us[us.length >> 1], mv = vs[vs.length >> 1];
  let best = 1e9, bi = 0;
  for (let j = 0; j < a.length; j += 5) { const d = (a[j + 3] - mu) ** 2 + (a[j + 4] - mv) ** 2; if (d < best) { best = d; bi = j; } }
  return [a[bi + 3], a[bi + 4]];
}
function nearestUV(k, v, out) { out[0] = pools[k][0]; out[1] = pools[k][1]; }

function part(g, bone, color, kind) {
  const n = g.attributes.position.count, col = new Float32Array(n * 3);
  const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), v = new THREE.Vector3(), c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    v.fromBufferAttribute(g.attributes.position, i);
    (typeof color === 'function' ? color(v, c) : c.copy(color)).toArray(col, i * 3);
    si[i * 4] = bone; sw[i * 4] = 1;
    if (pools && g.attributes.uv) { const k = kind(v); nearestUV(k, v, _uv); g.attributes.uv.setXY(i, _uv[0], _uv[1]); }
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  if (g.index) g = g.toNonIndexed();
  return g;
}

function chainsFor(sx) {
  return [
    { name: 'index', base: [-0.006 * sx, -0.118, 0.043], dir: [0, -1, 0.1], len: [0.046, 0.04], r: [0.0165, 0.015] },
    { name: 'middle', base: [-0.006 * sx, -0.122, 0.012], dir: [0, -1, 0], len: [0.05, 0.043], r: [0.017, 0.0155] },
    { name: 'pinky', base: [-0.006 * sx, -0.116, -0.02], dir: [0, -1, -0.12], len: [0.042, 0.036], r: [0.0155, 0.014] },
    { name: 'thumb', base: [-0.01 * sx, -0.035, 0.05], dir: [-0.35 * sx, -0.6, 0.72], len: [0.038, 0.034], r: [0.018, 0.016],
      toward: [-0.7 * sx, -0.1, -0.7] },
  ];
}

// bones for the 4 finger chains (scaled k about the wrist) + the open/close pose function
function makeRig(sx, k) {
  const palmN = new THREE.Vector3(-sx, 0, 0);
  const bones = [new THREE.Bone()], fingers = {}, chains = chainsFor(sx);
  for (const ch of chains) {
    const d = new THREE.Vector3(...ch.dir).normalize();
    const q0 = new THREE.Quaternion().setFromUnitVectors(UP, d);
    const axis = new THREE.Vector3().crossVectors(d, ch.toward ? new THREE.Vector3(...ch.toward).normalize() : palmN).normalize();
    const b1 = new THREE.Bone(), b2 = new THREE.Bone();
    b1.position.set(...ch.base).multiplyScalar(k); b1.quaternion.copy(q0);
    b2.position.set(0, -ch.len[0] * k, 0);
    bones[0].add(b1); b1.add(b2);
    const i1 = bones.push(b1) - 1, i2 = bones.push(b2) - 1;
    fingers[ch.name] = { b1, b2, q0, axis, local: axis.clone().applyQuaternion(q0.clone().invert()), i1, i2, ch };
  }
  const set = (f, a, b) => {
    f.b1.quaternion.copy(_qa.setFromAxisAngle(f.axis, a)).multiply(f.q0);
    f.b2.quaternion.setFromAxisAngle(f.local, b);
  };
  const pose = (index, rest, thumb) => {
    const [o1, o2] = CONFIG.pawOpen, [c1, c2] = CONFIG.pawClosed, [t1, t2] = CONFIG.pawThumb;
    set(fingers.index, o1 + (c1 - o1) * index, o2 + (c2 - o2) * index);
    set(fingers.middle, o1 + (c1 - o1) * rest, o2 + (c2 - o2) * rest);
    set(fingers.pinky, o1 + (c1 - o1) * rest, o2 + (c2 - o2) * rest);
    set(fingers.thumb, 0.1 + t1 * thumb, 0.1 + t2 * thumb);
  };
  return { bones, fingers, pose };
}

/** The paw from the model FILE (made from this code paw, open pose, scaled k about the wrist). Each
 *  separate piece (palm, finger segments) is tied to the bone it belongs to (nearest bone shape, by
 *  majority over the piece), bound in the open pose, so Grip/Trigger bend the file's own fingers. */
export function rigPaw(geo, mat, sx, k) {
  const rig = makeRig(sx, k);
  const root = new THREE.Object3D(); root.add(rig.bones[0]);
  rig.pose(0, 0, 0); root.updateMatrixWorld(true);
  // bone shapes in the open pose: palm box + one capsule per finger segment
  const segs = [];
  for (const f of Object.values(rig.fingers)) {
    for (let s = 0; s < 2; s++) {
      const b = s ? f.b2 : f.b1, a = new THREE.Vector3().setFromMatrixPosition(b.matrixWorld);
      const e = new THREE.Vector3(0, -f.ch.len[s] * k, 0).applyMatrix4(b.matrixWorld);
      segs.push({ bone: s ? f.i2 : f.i1, a, e, r: f.ch.r[s] * k, f });
    }
  }
  const half = new THREE.Vector3(0.027, 0.0675, 0.049).multiplyScalar(k), ctr = new THREE.Vector3(0, -0.06, 0.012).multiplyScalar(k);
  const p = geo.attributes.position, n = p.count, v = new THREE.Vector3(), t = new THREE.Vector3(), ab = new THREE.Vector3();
  const best = new Int32Array(n), segOf = new Map(segs.map(sg => [sg.bone, sg]));
  for (let i = 0; i < n; i++) {
    v.fromBufferAttribute(p, i);
    t.copy(v).sub(ctr); t.set(Math.max(Math.abs(t.x) - half.x, 0), Math.max(Math.abs(t.y) - half.y, 0), Math.max(Math.abs(t.z) - half.z, 0));
    let bd = t.length() - 0.01 * k, bb = 0;
    for (const sg of segs) {
      ab.subVectors(sg.e, sg.a);
      const h = THREE.MathUtils.clamp(t.subVectors(v, sg.a).dot(ab) / ab.lengthSq(), 0, 1);
      const d = t.subVectors(v, sg.a).addScaledVector(ab, -h).length() - sg.r;
      if (d < bd) { bd = d; bb = sg.bone; }
    }
    best[i] = bb;
  }
  // pieces: vertices joined by triangles (and by same position, across texture seams)
  const parent = new Int32Array(n).map((_, i) => i);
  const find = (x) => { while (parent[x] !== x) x = parent[x] = parent[parent[x]]; return x; };
  const join = (x, y) => { x = find(x); y = find(y); if (x !== y) parent[x] = y; };
  const keyOf = new Map();
  for (let i = 0; i < n; i++) {
    const key = Math.round(p.getX(i) * 1e5) + ',' + Math.round(p.getY(i) * 1e5) + ',' + Math.round(p.getZ(i) * 1e5);
    if (keyOf.has(key)) join(i, keyOf.get(key)); else keyOf.set(key, i);
  }
  const idx = geo.index ? geo.index.array : null;
  if (idx) for (let j = 0; j < idx.length; j += 3) { join(idx[j], idx[j + 1]); join(idx[j], idx[j + 2]); }
  const votes = new Map();
  for (let i = 0; i < n; i++) { const c = find(i); let m = votes.get(c); if (!m) votes.set(c, m = new Map()); m.set(best[i], (m.get(best[i]) || 0) + 1); }
  const win = new Map();
  for (const [c, m] of votes) { let bv = -1, bb = 0; for (const [b, cnt] of m) if (cnt > bv) { bv = cnt; bb = b; } win.set(c, bb); }
  // a piece that belongs to a finger: each vertex shares the finger's 2 bones by where it lies along
  // the finger (soft over the middle joint), so a finger made as one piece still bends at both joints
  const segDist = (sg, v) => { ab.subVectors(sg.e, sg.a); const h = THREE.MathUtils.clamp(t.subVectors(v, sg.a).dot(ab) / ab.lengthSq(), 0, 1); return t.subVectors(v, sg.a).addScaledVector(ab, -h).length(); };
  const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const b = win.get(find(i)), sg = segOf.get(b);
    if (!sg) { si[i * 4] = b; sw[i * 4] = 1; continue; }
    const f = sg.f, s1 = segOf.get(f.i1), s2 = segOf.get(f.i2);
    v.fromBufferAttribute(p, i);
    const w2 = THREE.MathUtils.smoothstep(segDist(s1, v) - segDist(s2, v), -0.4 * s1.r, 0.4 * s1.r);
    si[i * 4] = f.i1; si[i * 4 + 1] = f.i2; sw[i * 4] = 1 - w2; sw[i * 4 + 1] = w2;
  }
  const g = geo.clone();
  if (!g.attributes.normal) g.computeVertexNormals();      // the file's paw came without shading normals (= black)
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  const mesh = new THREE.SkinnedMesh(g, mat);
  mesh.add(rig.bones[0]);
  mesh.updateMatrixWorld(true);
  mesh.bind(new THREE.Skeleton(rig.bones));          // bound in the open pose = how the file was made
  mesh.frustumCulled = false;
  mesh.pose = rig.pose;
  mesh.pose(0, 0, 0);
  return mesh;
}

// Wear the paw texture you sent (monkey_vr_hands_texture): its big clean FUR patch goes on the back
// and outsides, its big clean SKIN patch on the palm side and the insides of the fingers. Each
// triangle is laid flat onto its patch (seen along its main direction), so the fur pattern shows and a
// triangle never reaches outside its patch (no stripes from other parts of the texture).
function patchUV(mesh, sx) {
  const palmN = new THREE.Vector3(-sx, 0, 0), size = 0.26;          // the whole paw fits ~26 cm of a patch
  const g = mesh.geometry, p = g.attributes.position, uv = g.attributes.uv;
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), N = new THREE.Vector3(), v = new THREE.Vector3();
  const lim = (x) => THREE.MathUtils.clamp(x, 0, 1);
  for (let t = 0; t < p.count; t += 3) {
    A.fromBufferAttribute(p, t); B.fromBufferAttribute(p, t + 1); C.fromBufferAttribute(p, t + 2);
    N.subVectors(C, B).cross(v.subVectors(A, B)).normalize();
    const R = N.dot(palmN) > CONFIG.pawSkinSide ? CONFIG.pawSkinUV : CONFIG.pawFurUV;
    const ax = Math.abs(N.x), ay = Math.abs(N.y), az = Math.abs(N.z);
    for (let j = 0; j < 3; j++) {
      v.fromBufferAttribute(p, t + j);
      // flat view along the triangle's main direction; hand space: x ±0.04, y +0.03..-0.23, z -0.04..+0.1
      const s1 = ax >= ay && ax >= az ? v.z + 0.06 : v.x + 0.13;
      const s2 = ay >= ax && ay >= az ? v.z + 0.06 : 0.03 - v.y;
      uv.setXY(t + j, R[0] + (R[2] - R[0]) * lim(s1 / size), R[1] + (R[3] - R[1]) * lim(s2 / size));
    }
  }
  uv.needsUpdate = true;
}

/** sx = 1 left, -1 right. Returns the paw mesh with .pose(index, fingers, thumb) (0 = open, 1 = closed). */
export function buildPaw(sx, srcGeo = null, srcMat = null, fileK = 0) {
  pools = srcGeo && srcGeo.attributes.uv && !fileK ? uvPools(srcGeo, sx) : null;
  const fur = new THREE.Color(CONFIG.pawFur), skin = new THREE.Color(CONFIG.pawSkin);
  const palmN = new THREE.Vector3(-sx, 0, 0);                    // palm faces this way
  const bones = [new THREE.Bone()];                               // 0 = palm (the wrist)
  const parts = [];
  // palm: back of the hand fur, palm side skin (soft blend over the edge)
  const palm = roundedBox(0.054, 0.135, 0.098, 0.026);
  palm.translate(0, -0.06, 0.012);
  parts.push(part(palm, 0, (v, c) => c.copy(fur).lerp(skin, THREE.MathUtils.smoothstep(-v.x * sx, -0.005, 0.02)),
    (v) => (-v.x * sx > 0.006 ? 1 : 2)));

  // finger chains: base (hand space), rest direction, segment lengths, radii
  const S = CONFIG.pawFingerSize;
  const chains = chainsFor(sx);
  const fingers = {};
  for (const ch of chains) {
    const d = new THREE.Vector3(...ch.dir).normalize();
    const q0 = new THREE.Quaternion().setFromUnitVectors(UP, d);
    // bend axis: tips curl toward the palm (thumb: across, toward the fingers)
    const axis = new THREE.Vector3().crossVectors(d, ch.toward ? new THREE.Vector3(...ch.toward).normalize() : palmN).normalize();
    const b1 = new THREE.Bone(), b2 = new THREE.Bone();
    b1.position.set(...ch.base); b1.quaternion.copy(q0);
    b2.position.set(0, -ch.len[0] * S, 0);
    bones[0].add(b1); b1.add(b2);
    const i1 = bones.push(b1) - 1, i2 = bones.push(b2) - 1;
    const local = axis.clone().applyQuaternion(q0.clone().invert());   // the same axis inside the finger
    fingers[ch.name] = { b1, b2, q0, axis, local };
    // geometry at rest: capsules from joint to joint (round ends sit on the joints, so bends stay closed)
    const restM = new THREE.Matrix4().compose(new THREE.Vector3(...ch.base), q0, new THREE.Vector3(1, 1, 1));
    for (let s = 0; s < 2; s++) {
      const L = ch.len[s] * S, g = new THREE.CapsuleGeometry(ch.r[s] * S, L, 4, 10);
      g.translate(0, -L / 2, 0);
      if (s === 1) g.translate(0, -ch.len[0] * S, 0);
      g.applyMatrix4(restM);
      parts.push(part(g, s ? i2 : i1, skin, () => 0));
    }
  }
  const geo = mergeGeometries(parts);
  pools = null;
  const mat = srcMat || new THREE.MeshLambertMaterial({ vertexColors: true });
  const mesh = new THREE.SkinnedMesh(geo, mat);
  mesh.add(bones[0]);
  mesh.updateMatrixWorld(true);
  mesh.bind(new THREE.Skeleton(bones));
  mesh.frustumCulled = false;

  const set = (f, a, b) => {
    f.b1.quaternion.copy(_qa.setFromAxisAngle(f.axis, a)).multiply(f.q0);
    f.b2.quaternion.setFromAxisAngle(f.local, b);
  };
  /** 0 = open (relaxed), 1 = closed round the controller. */
  mesh.pose = (index, rest, thumb) => {
    const [o1, o2] = CONFIG.pawOpen, [c1, c2] = CONFIG.pawClosed, [t1, t2] = CONFIG.pawThumb;
    set(fingers.index, o1 + (c1 - o1) * index, o2 + (c2 - o2) * index);
    set(fingers.middle, o1 + (c1 - o1) * rest, o2 + (c2 - o2) * rest);
    set(fingers.pinky, o1 + (c1 - o1) * rest, o2 + (c2 - o2) * rest);
    set(fingers.thumb, 0.1 + t1 * thumb, 0.1 + t2 * thumb);
  };
  mesh.pose(0, 0, 0);
  if (fileK && srcMat && srcMat.map) patchUV(mesh, sx);
  return mesh;
}

// ---------------------------------------------------------------------------------------------------
// SMOOTH PAW (v39-monkey20): same 4 fingers (index, middle, little + thumb, 2 joints each) and the same
// bones/pose as above, but a rounder, tapered palm and smooth many-sided fingers, coloured per vertex
// (fur on the back, skin on the palm and fingers, soft blend between them) times a small tiling fur
// noise texture. No texture atlas, so no stripes or blocks, and the colours come from the arm itself.
let _noise = null;
function furNoise() {
  if (_noise) return _noise;
  const N = 128, c = document.createElement('canvas'); c.width = c.height = N;
  const x = c.getContext('2d'), img = x.createImageData(N, N);
  const grid = (G, seed) => { const a = []; let s = seed; for (let i = 0; i < G * G; i++) { s = (s * 16807) % 2147483647; a.push(s / 2147483647); } return a; };
  const g1 = grid(16, 7), g2 = grid(32, 11);
  const val = (g, G, u, v) => {                          // smooth, wraps at the edges (tiles seamlessly)
    const fx = u * G, fy = v * G, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0;
    const at = (i, j) => g[((j % G + G) % G) * G + ((i % G + G) % G)];
    const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
    return (at(x0, y0) * (1 - sx) + at(x0 + 1, y0) * sx) * (1 - sy) + (at(x0, y0 + 1) * (1 - sx) + at(x0 + 1, y0 + 1) * sx) * sy;
  };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const n = 0.65 * val(g1, 16, i / N, j / N) + 0.35 * val(g2, 32, i / N, j / N);
    const l = Math.round(255 * (0.84 + 0.16 * n));
    const k = (j * N + i) * 4; img.data[k] = img.data[k + 1] = img.data[k + 2] = l; img.data[k + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  _noise = new THREE.CanvasTexture(c);
  _noise.wrapS = _noise.wrapT = THREE.RepeatWrapping;
  _noise.colorSpace = THREE.SRGBColorSpace;
  return _noise;
}

// Palm + wrist as ONE skin: cross-sections from just inside the cuff (round, filling the cuff opening so
// the cuff's cracked inner lining never shows), in to a narrower wrist, out to the knuckles (wide, flat). [y, half width x, half width z, centre z, squareness]
const PALM_RINGS = [
  [0.036, 0.07, 0.07, 0, 2], [0.0235, 0.066, 0.066, 0, 2], [0.0125, 0.0475, 0.0505, 0, 2], [0.001, 0.0375, 0.0425, 0.002, 2.1],
  [-0.015, 0.0325, 0.0405, 0.007, 2.3], [-0.04, 0.0315, 0.0445, 0.011, 2.5], [-0.07, 0.0305, 0.049, 0.013, 2.7],
  [-0.1, 0.0285, 0.0515, 0.013, 2.7], [-0.118, 0.0255, 0.0495, 0.013, 2.6], [-0.129, 0.0195, 0.0435, 0.013, 2.4], [-0.1355, 0.009, 0.03, 0.013, 2.2]];
function palmSkin(around = 24, between = 2) {
  const pos = [], idx = [], R = PALM_RINGS, N = R.length;
  const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  let rings = 0;
  for (let i = 0; i < N; i++) for (let k = 0; k < (i < N - 1 ? between : 1); k++, rings++) {
    const at = (j) => cr(R[Math.max(0, i - 1)][j], R[i][j], R[Math.min(N - 1, i + 1)][j], R[Math.min(N - 1, i + 2)][j], k / between);
    const y = at(0), hx = at(1), hz = at(2), cz = at(3), e = 2 / at(4);
    for (let a = 0; a < around; a++) {
      const A = a / around * Math.PI * 2, c = Math.cos(A), q = Math.sin(A);
      pos.push(Math.sign(c) * Math.abs(c) ** e * hx, y, cz + Math.sign(q) * Math.abs(q) ** e * hz);
    }
  }
  for (let r = 0; r < rings - 1; r++) for (let a = 0; a < around; a++) {
    const b = (a + 1) % around, p = r * around;
    idx.push(p + a, p + b, p + around + a, p + b, p + around + b, p + around + a);
  }
  const tip = pos.length / 3; pos.push(0, -0.1375, 0.013);          // closed at the knuckles, open inside the cuff
  for (let a = 0; a < around; a++) idx.push((rings - 1) * around + a, (rings - 1) * around + (a + 1) % around, tip);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

function smoothPart(g, bone, colorAt) {
  g = g.index ? g.toNonIndexed() : g;
  const p = g.attributes.position, nrm = g.attributes.normal, n = p.count;
  const col = new Float32Array(n * 3), uv = new Float32Array(n * 2);
  const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), v = new THREE.Vector3(), nn = new THREE.Vector3(), c = new THREE.Color();
  const T = CONFIG.pawFurTile;
  for (let i = 0; i < n; i++) {
    v.fromBufferAttribute(p, i); nn.fromBufferAttribute(nrm, i);
    colorAt(v, nn, c).toArray(col, i * 3);
    uv[i * 2] = (v.z + 0.6 * v.x) * T; uv[i * 2 + 1] = v.y * T;   // continuous → no seams inside a piece
    si[i * 4] = bone; sw[i * 4] = 1;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  return g;
}

/** colors = { fur, skin } (THREE.Color, linear). Returns the paw mesh with .pose(index, fingers, thumb). */
export function buildSmoothPaw(sx, colors) {
  const fur = colors.fur, skin = colors.skin, mix = new THREE.Color();
  const palmN = new THREE.Vector3(-sx, 0, 0), ss = THREE.MathUtils.smoothstep;
  const rig = makeRig(sx, 1);
  const parts = [];
  // palm + wrist: one skin. Its wrist end follows the forearm (bone `fore`), the rest the paw, blended
  // softly, so the wrist bends like skin and the join with the arm is hidden inside the cuff.
  const fore = new THREE.Bone();
  rig.bones[0].add(fore);
  const iFore = rig.bones.push(fore) - 1;
  const palm = smoothPart(palmSkin(), 0, (v, n, c) => c.copy(fur).lerp(skin, ss(n.dot(palmN), -0.05, 0.55) * ss(-v.y, -0.005, 0.045)).multiplyScalar(1 - 0.5 * ss(v.y, 0.004, 0.024)));   // darker inside the cuff
  { const p = palm.attributes.position, si = palm.attributes.skinIndex, sw = palm.attributes.skinWeight;
    for (let i = 0; i < p.count; i++) {
      const w = ss(p.getY(i), CONFIG.pawWristBend[0], CONFIG.pawWristBend[1]);
      si.setY(i, iFore); sw.setXY(i, 1 - w, w);
    } }
  parts.push(palm);
  // fingers: smooth tapered capsules; the back of the first segment keeps a little fur
  for (const f of Object.values(rig.fingers)) {
    const ch = f.ch, restM = new THREE.Matrix4().compose(new THREE.Vector3(...ch.base), f.q0, new THREE.Vector3(1, 1, 1));
    for (let s = 0; s < 2; s++) {
      const L = ch.len[s], r = ch.r[s] * CONFIG.pawFingerThick;
      const g = new THREE.CapsuleGeometry(r, L, 5, 12);
      g.translate(0, -L / 2, 0);
      if (s === 1) g.translate(0, -ch.len[0], 0);
      g.applyMatrix4(restM);
      const back = s ? 0.25 : 0.6;
      parts.push(smoothPart(g, s ? f.i2 : f.i1, (v, n, c) => c.copy(skin).lerp(fur, back * (1 - ss(n.dot(palmN), -0.35, 0.25)))));
    }
  }
  const geo = mergeGeometries(parts);
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, map: furNoise() });
  const mesh = new THREE.SkinnedMesh(geo, mat);
  mesh.add(rig.bones[0]);
  rig.pose(0, 0, 0);                                    // bind at rest (straight), like the old paw
  for (const f of Object.values(rig.fingers)) { f.b1.quaternion.copy(f.q0); f.b2.quaternion.identity(); }
  mesh.updateMatrixWorld(true);
  mesh.bind(new THREE.Skeleton(rig.bones));
  /** dir = forearm direction (elbow → wrist, unit) in hand space: the wrist end of the skin lines up with it. */
  mesh.setForearm = (dir, stretch) => {                // stretch = forearm length ÷ normal: the cuff grows with it, so does this end
    fore.quaternion.setFromUnitVectors(UP, dir);
    const t = Math.pow(stretch, CONFIG.playerArmBulk);
    fore.scale.set(t, stretch, t);
  };
  mesh.frustumCulled = false;
  mesh.pose = rig.pose;
  mesh.pose(0, 0, 0);
  return mesh;
}

// ---------------------------------------------------------------------------------------------------
// SCULPTED HAND (v39-monkey22): one continuous hand (handSculpt.js) with 3 joints per finger. Fur on the
// back and wrist, skin on the palm and fingers, soft shading in the gaps. Same 4 fingers.
let _sculpt = null, _skinTex = null;                      // made once, mirrored / shared for the right hand
const TEX_TOP = 0.045, TEX_LEN = 0.15;                    // the painted texture covers y = +4.5 cm … -10.5 cm (below: plain skin)
// where the wrist fur ends: short on the palm side, longer on the back of the hand (A = angle round the hand, 0 = back)
const furEdge = (A) => -0.016 - 0.034 * Math.max(0, Math.cos(A)) ** 1.5;
function handTexture(fur, skin) {
  if (_skinTex) return _skinTex;
  const N = 512, c = document.createElement('canvas'); c.width = c.height = N;
  const x = c.getContext('2d'); let seed = 5;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const css = (col, k) => { const q = col.clone().convertLinearToSRGB(); return 'rgb(' + [q.r, q.g, q.b].map((v) => Math.round(Math.min(1, v * k) * 255)).join(',') + ')'; };
  x.fillStyle = css(skin, 1); x.fillRect(0, 0, N, N);
  for (let i = 0; i < 260; i++) {                         // very soft blotches, like the face skin
    const px = rnd() * N, py = rnd() * N * 0.86, r = 14 + rnd() * 34;
    for (const ox of [-N, 0, N]) {
      const gr = x.createRadialGradient(px + ox, py, 0, px + ox, py, r), k = rnd() < 0.5 ? '255,214,190' : '90,45,30';
      gr.addColorStop(0, 'rgba(' + k + ',0.05)'); gr.addColorStop(1, 'rgba(' + k + ',0)');
      x.fillStyle = gr; x.fillRect(px + ox - r, py - r, r * 2, r * 2);
    }
  }
  // fur: overlapping strokes pointing to the fingers, from its ragged edge up to the cuff
  const yPx = (y) => (TEX_TOP - y) / TEX_LEN * N, rows = 46, per = 120;
  for (let r = 0; r < rows; r++) for (let i = 0; i < per; i++) {
    const u = (i + rnd()) / per, A = u * Math.PI * 2, e = furEdge(A), t = r / (rows - 1);
    const tipY = e + (TEX_TOP - e) * t + (rnd() - 0.5) * (t < 0.08 ? 0.014 : 0.006), len = 0.012 + rnd() * 0.01;
    const px = u * N, lean = (rnd() - 0.5) * 9, w = 1.8 + rnd() * 2.2, y1 = yPx(tipY), y0 = yPx(tipY + len);
    x.fillStyle = css(fur, 0.9 + rnd() * 0.2);
    for (const ox of [-N, 0, N]) {
      x.beginPath(); x.moveTo(px + ox - w, y0); x.quadraticCurveTo(px + ox - w * 0.7, (y0 + y1) / 2, px + ox + lean, y1);
      x.quadraticCurveTo(px + ox + w * 0.9, (y0 + y1) / 2, px + ox + w, y0); x.fill();
    }
  }
  _skinTex = new THREE.CanvasTexture(c);
  _skinTex.flipY = false; _skinTex.wrapS = THREE.RepeatWrapping; _skinTex.colorSpace = THREE.SRGBColorSpace; _skinTex.anisotropy = 4;
  return _skinTex;
}
/** colors = { fur, skin }. Returns the hand mesh with .pose(index, fingers, thumb) and .setForearm(dir, stretch). */
export function buildSculptHand(sx, colors) {
  const S = _sculpt || (_sculpt = sculptHand()), n = S.pos.length / 3, ss = THREE.MathUtils.smoothstep;
  const pos = [], nrm = [], col = [], uv = [], si = [], sw = [], idx = [];
  const add = (x, y, z, nx, ny, nz, u, v, shade, w) => {  // left-hand values; mirrored here for the right hand
    pos.push(x * sx, y, z); nrm.push(nx * sx, ny, nz); uv.push(u, v);
    if (Array.isArray(shade)) col.push(...shade); else col.push(shade, shade, shade);
    const used = []; for (let b = 0; b < 14; b++) if (w[b] > 0) used.push([b, w[b]]);
    for (let j = 0; j < 4; j++) { si.push(used[j] ? used[j][0] : 0); sw.push(used[j] ? used[j][1] : 0); }
    return pos.length / 3 - 1;
  };
  const tri = (a, b, c) => (sx < 0 ? idx.push(a, c, b) : idx.push(a, b, c));
  const triOut = (a, b, c) => {                           // always facing the same way as its normals (correct light)
    const P = (i, j) => pos[i * 3 + j], N = (j) => nrm[a * 3 + j] + nrm[b * 3 + j] + nrm[c * 3 + j];
    const u = [0, 1, 2].map((j) => P(b, j) - P(a, j)), v = [0, 1, 2].map((j) => P(c, j) - P(a, j));
    const d = (u[1] * v[2] - u[2] * v[1]) * N(0) + (u[2] * v[0] - u[0] * v[2]) * N(1) + (u[0] * v[1] - u[1] * v[0]) * N(2);
    if (d < 0) idx.push(a, c, b); else idx.push(a, b, c);
  };
  const vOf = (y) => Math.min(0.985, Math.max(0, (TEX_TOP - y) / TEX_LEN));
  const uOf = (x, z) => (Math.atan2(z, x) / (Math.PI * 2) + 1) % 1;
  const bend = CONFIG.pawWristBend, W = [];
  for (let v = 0; v < n; v++) {
    const x = S.pos[v * 3], y = S.pos[v * 3 + 1], z = S.pos[v * 3 + 2];
    W.push(weights(x, y, z, bend));
    add(x, y, z, S.nrm[v * 3], S.nrm[v * 3 + 1], S.nrm[v * 3 + 2], uOf(x, z), vOf(y), 0.62 + 0.38 * Math.min(1, S.ao[v] * 1.2), W[v]);
  }
  const twin = new Map();                                 // points on the texture seam get a copy with u + 1
  const seam = (v) => { if (!twin.has(v)) { const k = v * 3; twin.set(v, pos.length / 3); for (const [arr, m] of [[pos, 3], [nrm, 3], [col, 3], [si, 4], [sw, 4]]) for (let j = 0; j < m; j++) arr.push(arr[v * m + j]); uv.push(uv[v * 2] + 1, uv[v * 2 + 1]); } return twin.get(v); };
  for (let t = 0; t < S.idx.length; t += 3) {
    let q = [S.idx[t], S.idx[t + 1], S.idx[t + 2]]; const us = q.map((v) => uv[v * 2]);
    if (Math.max(...us) - Math.min(...us) > 0.5) q = q.map((v, i) => (us[i] < 0.5 ? seam(v) : v));
    tri(q[0], q[1], q[2]);
  }
  const foreW = (y) => { const w = new Array(14).fill(0); w[13] = ss(y, bend[0], bend[1]); w[0] = 1 - w[13]; return w; };
  // a dark ring closes the cuff opening behind the fur (the cuff's own lining has cracks)
  const R = 28, first = pos.length / 3, all = new Array(14).fill(0); all[13] = 1;
  for (let i = 0; i < R; i++) for (let o = 0; o < 2; o++) {
    const A = i / R * Math.PI * 2, r = o ? 0.067 : 0.036;
    add(Math.cos(A) * r, o ? 0.0205 : 0.0225, Math.sin(A) * r, 0, -1, 0, 0.5, 0.02, 0.2, all);
  }
  for (let i = 0; i < R; i++) { const a = first + i * 2, b = first + (i + 1) % R * 2; tri(a, a + 1, b); tri(b, a + 1, b + 1); }
  // shaggy fur tufts that spill out of the cuff over the wrist (like your character sheet)
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const [count, r0, y0, L] of [[24, 0.054, 0.022, 0.03], [22, 0.0495, 0.013, 0.032], [19, 0.046, 0.003, 0.028]]) for (let i = 0; i < count; i++) {
    const A = (i + 0.7 * rnd()) / count * Math.PI * 2, ca = Math.cos(A), sa = Math.sin(A), back = Math.max(0, ca);
    const len = L * (0.75 + 0.5 * rnd()) * (1 + 0.3 * back), hw = 0.0075 + 0.003 * rnd(), lean = (rnd() - 0.5) * 0.012, k = 0.95 + 0.1 * rnd();
    const ring = [];
    for (let s = 0; s < 4; s++) {                         // 3 cross-sections (width shrinking to a point) and the tip
      const t = s / 3, y = y0 - len * t, half = hw * (1 - t) ** 0.7;
      // lies on the hand: the surface distance in this direction, plus a little lift that closes at the tip
      let r = 0.03; for (let it = 0; it < 14; it++) { const d = handD(ca * r, y, sa * r); if (d > -0.0003) break; r += Math.max(0.0006, -d); }
      r = Math.max(r, (r0 + 0.004) * (1 - t) ** 2) + 0.0022 * Math.sin(Math.PI * Math.min(1, t * 1.15 + 0.12));
      const off = lean * t * t, w = foreW(y), shade = k * (0.78 + 0.22 * t);
      const pt = (side, up) => add(ca * (r + up) - sa * (side + off), y, sa * (r + up) + ca * (side + off), ca - sa * side * 22, -0.3 * t, sa + ca * side * 22, A / (Math.PI * 2), 0.06 + 0.1 * t, shade, w);
      ring.push(s < 3 ? [pt(-half, -0.002), pt(0, 0.0022 * (1 - t)), pt(half, -0.002)] : [pt(0, 0)]);
    }
    for (let s = 0; s < 2; s++) for (let j = 0; j < 2; j++) { const [p, q, u, v] = [ring[s][j], ring[s][j + 1], ring[s + 1][j], ring[s + 1][j + 1]]; triOut(p, u, q); triOut(q, u, v); }
    triOut(ring[2][0], ring[3][0], ring[2][1]); triOut(ring[2][1], ring[3][0], ring[2][2]);
  }
  // nails: small shiny-dark caps on the back of each fingertip
  let fi = 0;
  for (const key in FINGERS) {
    const f = FINGERS[key], d = new THREE.Vector3(...f.dir), out = new THREE.Vector3(...(key === 'thumb' ? [0.75, 0.15, 0.65] : [1, 0, 0]));
    out.addScaledVector(d, -out.dot(d)).normalize();
    const side = new THREE.Vector3().crossVectors(d, out), at = new THREE.Vector3(...f.base).addScaledVector(d, f.total + f.r[1] * 0.28).addScaledVector(out, f.r[1] * 0.8);
    const tilt = new THREE.Vector3().copy(d).addScaledVector(out, -0.32).normalize(), up = new THREE.Vector3().crossVectors(side, tilt).normalize();
    if (up.dot(out) < 0) up.negate();
    const g = new THREE.SphereGeometry(1, 10, 6), p = g.attributes.position, base = pos.length / 3, w = new Array(14).fill(0); w[3 + fi * 3] = 1;
    const A = f.r[1] * 0.62, B = f.r[1] * 0.72, C = f.r[1] * 0.3, v = new THREE.Vector3(), m = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      const [X, Y, Z] = [p.getX(i), p.getY(i), p.getZ(i)];
      v.copy(at).addScaledVector(side, X * A).addScaledVector(tilt, Z * B).addScaledVector(up, Y * C);
      m.set(0, 0, 0).addScaledVector(side, X / A).addScaledVector(tilt, Z / B).addScaledVector(up, Y / C).normalize();
      add(v.x, v.y, v.z, m.x, m.y, m.z, 0.5, 0.98, [0.5, 0.43, 0.4], w);
    }
    for (let i = 0; i < g.index.count; i += 3) triOut(base + g.index.getX(i), base + g.index.getX(i + 1), base + g.index.getX(i + 2));
    fi++;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  g.setIndex(idx); g.normalizeNormals();

  const palmN = new THREE.Vector3(-sx, 0, 0), bones = [new THREE.Bone()], joints = {};
  for (const k in FINGERS) {
    const f = FINGERS[k], d = new THREE.Vector3(f.dir[0] * sx, f.dir[1], f.dir[2]);
    // fingers curl toward the palm; the thumb swings across the palm toward the fingers
    const to = k === 'thumb' ? new THREE.Vector3(-0.75 * sx, -0.15, -0.65) : palmN;
    const axis = new THREE.Vector3().crossVectors(d, to).normalize();
    let parent = bones[0]; const chain = [];
    for (let j = 0; j < 3; j++) {
      const b = new THREE.Bone();
      if (j) b.position.copy(d).multiplyScalar(f.len[j - 1]); else b.position.set(f.base[0] * sx, f.base[1], f.base[2]);
      parent.add(b); bones.push(b); chain.push(b); parent = b;
    }
    joints[k] = { chain, axis };
  }
  const fore = new THREE.Bone(); bones[0].add(fore); bones.push(fore);
  const mesh = new THREE.SkinnedMesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, map: handTexture(colors.fur, new THREE.Color(CONFIG.handSkin)) }));
  mesh.add(bones[0]);
  mesh.updateMatrixWorld(true);
  mesh.bind(new THREE.Skeleton(bones));
  mesh.frustumCulled = false;
  const curl = (k, t) => {
    const J = joints[k], o = CONFIG.handOpen[k], c = CONFIG.handClosed[k];
    for (let j = 0; j < 3; j++) J.chain[j].quaternion.setFromAxisAngle(J.axis, o[j] + (c[j] - o[j]) * t);
  };
  /** 0 = open (relaxed), 1 = closed. */
  mesh.pose = (index, rest, thumb) => { curl('index', index); curl('middle', rest); curl('pinky', rest); curl('thumb', thumb); };
  mesh.pose(0, 0, 0);
  /** dir = forearm direction (elbow → wrist, unit) in hand space; stretch = forearm length ÷ normal. */
  mesh.setForearm = (dir, stretch) => {
    fore.quaternion.setFromUnitVectors(UP, dir);
    const t = Math.pow(stretch, CONFIG.playerArmBulk);
    fore.scale.set(t, stretch, t);
  };
  return mesh;
}
