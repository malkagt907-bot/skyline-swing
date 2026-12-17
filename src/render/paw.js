// Monkey paw built in code: a rounded palm, 3 fingers + a thumb, each with 2 joints. ONE skinned mesh
// (one draw call) with rigid parts, so the fingers can open and close cleanly (the paw in the model file
// is a closed fist, which looked lumpy when it was bent open).
// Hand space = the model file's hand space: wrist at the origin, fingers point -Y, the thumb is on +Z,
// the palm faces -X on the left hand (sx = 1) and +X on the right (sx = -1).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CONFIG } from '../config.js';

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

// Wear the file paw's texture, cleanly: take one spot of its skin (the most palm-facing part) and one
// of its fur (the most back-facing part), and give every triangle of this paw one of the two: palm side
// + insides of the fingers = skin, back + outsides = fur. Whole triangles, so no stripes or patches.
function spotUV(mesh, src, sx) {
  const g0 = src.clone(); if (!g0.attributes.normal) g0.computeVertexNormals();
  const n = g0.attributes.normal, u = g0.attributes.uv, palmN = new THREE.Vector3(-sx, 0, 0), v = new THREE.Vector3();
  const ranked = [];
  for (let i = 0; i < n.count; i++) ranked.push([v.fromBufferAttribute(n, i).dot(palmN), u.getX(i), u.getY(i)]);
  ranked.sort((x, y) => y[0] - x[0]);
  const pick = (list) => {                               // of the best 40, the one nearest their middle
    const top = list.slice(0, 40), mu = top.reduce((s, x) => s + x[1], 0) / top.length, mv = top.reduce((s, x) => s + x[2], 0) / top.length;
    let best = top[0], bd = 1e9;
    for (const x of top) { const d = (x[1] - mu) ** 2 + (x[2] - mv) ** 2; if (d < bd) { bd = d; best = x; } }
    return [best[1], best[2]];
  };
  const skin = pick(ranked), fur = pick(ranked.slice().reverse());
  const g = mesh.geometry, p = g.attributes.position, uv = g.attributes.uv;
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), N = new THREE.Vector3();
  for (let t = 0; t < p.count; t += 3) {
    A.fromBufferAttribute(p, t); B.fromBufferAttribute(p, t + 1); C.fromBufferAttribute(p, t + 2);
    N.subVectors(C, B).cross(v.subVectors(A, B)).normalize();
    const s = N.dot(palmN) > CONFIG.pawSkinSide ? skin : fur;
    for (let j = 0; j < 3; j++) uv.setXY(t + j, s[0], s[1]);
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
  if (fileK && srcGeo && srcGeo.attributes.uv) spotUV(mesh, srcGeo, sx);
  return mesh;
}
