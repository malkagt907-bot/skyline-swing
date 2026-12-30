// Drawing for the landmarks in world/cityLandmarks.js (basic shapes, 2026-12-16):
// monorail track + sea wall (swept along the island outline), moving trains, Ferris wheel (turning),
// stadium bowl, hangar roof, plane, waterfall. About 12 draw calls in all. Collision is NOT here
// (the boxes are made by the generator), so nothing drawn here changes movement.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { softLook } from './softLook.js';

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();

// cross-sections: [side0, side1, y0, y1, color] relative to the path (side = metres to the right), y relative to the top
const PROFILES = {
  track: (w) => [[-w / 2, w / 2, -1.2, 0, 0xd5d8de], [-w / 2, -w / 2 + 0.3, 0, 0.35, 0x9aa3ad], [w / 2 - 0.3, w / 2, 0, 0.35, 0x9aa3ad], [-0.45, 0.45, 0, 0.6, 0x6f7a86]],
  wall: () => [[-0.4, 0.4, -3.2, 0, 0xdcd3c3], [-0.55, 0.55, 0, 0.25, 0xf1ebdf]],
};

/** One geometry for a path: every rectangle of the profile becomes a tube of 4 faces (+ end caps if open). */
function sweepGeometry(pts, closed, y, rects) {
  const n = pts.length, segs = closed ? n : n - 1;
  const pos = [], col = [];
  const side = pts.map((p, i) => {
    const a = pts[closed ? (i - 1 + n) % n : Math.max(0, i - 1)], b = pts[closed ? (i + 1) % n : Math.min(n - 1, i + 1)];
    const tx = b[0] - a[0], tz = b[1] - a[1], l = Math.hypot(tx, tz) || 1;
    return [-tz / l, tx / l];
  });
  const at = (i, s, h) => [pts[i][0] + side[i][0] * s, y + h, pts[i][1] + side[i][1] * s];
  const quad = (a, b, c, d, color, shade) => {
    _c.setHex(color).multiplyScalar(shade);
    for (const v of [a, b, c, a, c, d]) { pos.push(...v); col.push(_c.r, _c.g, _c.b); }
  };
  for (const [s0, s1, y0, y1, color] of rects) {
    for (let k = 0; k < segs; k++) {
      const i = k, j = (k + 1) % n;
      quad(at(i, s0, y1), at(i, s1, y1), at(j, s1, y1), at(j, s0, y1), color, 1.0);    // top
      quad(at(i, s1, y0), at(i, s0, y0), at(j, s0, y0), at(j, s1, y0), color, 0.62);   // bottom
      quad(at(i, s1, y1), at(i, s1, y0), at(j, s1, y0), at(j, s1, y1), color, 0.9);    // right
      quad(at(i, s0, y0), at(i, s0, y1), at(j, s0, y1), at(j, s0, y0), color, 0.84);   // left
    }
    if (!closed) for (const [i, f] of [[0, 1], [n - 1, -1]]) {
      const q = f > 0 ? [at(i, s0, y0), at(i, s0, y1), at(i, s1, y1), at(i, s1, y0)] : [at(i, s1, y0), at(i, s1, y1), at(i, s0, y1), at(i, s0, y0)];
      quad(...q, color, 0.8);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

/** Bake a colour into a geometry (so many small parts merge into one mesh, one draw call). */
function tint(g, hex) {
  g = g.index ? g.toNonIndexed() : g;
  _c.setHex(hex);
  const n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([_c.r, _c.g, _c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  if (g.attributes.uv) g.deleteAttribute('uv');
  return g;
}

function fieldTexture() {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256;
  const g = cv.getContext('2d');
  for (let i = 0; i < 10; i++) { g.fillStyle = i % 2 ? '#4fae3c' : '#5cbd47'; g.fillRect(i * 51.2, 0, 51.2, 256); }
  g.strokeStyle = '#f4f8f0'; g.lineWidth = 4;
  g.strokeRect(70, 40, 372, 176); g.beginPath(); g.moveTo(256, 40); g.lineTo(256, 216); g.stroke();
  g.beginPath(); g.arc(256, 128, 30, 0, Math.PI * 2); g.stroke();
  g.strokeRect(70, 88, 40, 80); g.strokeRect(402, 88, 40, 80);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
function fallTexture() {
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 256;
  const g = cv.getContext('2d');
  g.fillStyle = '#7fd3f2'; g.fillRect(0, 0, 64, 256);
  for (let i = 0; i < 70; i++) {
    const x = Math.random() * 64, y = Math.random() * 256, l = 20 + Math.random() * 60;
    g.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,0.75)' : 'rgba(200,240,255,0.8)';
    g.fillRect(x, y, 2 + Math.random() * 3, l); g.fillRect(x, y - 256, 2, l);
  }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function buildLandmarks(parent, city) {
  const group = new THREE.Group();
  parent.add(group);
  const vc = softLook(new THREE.MeshLambertMaterial({ vertexColors: true }), { key: 'landmarks', rim: 0.22 });
  const anim = [];

  // --- monorail track + sea wall: one mesh ---
  if (city.sweeps && city.sweeps.length) {
    const geos = city.sweeps.map((s) => sweepGeometry(s.pts, s.closed, s.y, PROFILES[s.kind](s.w)));
    const mesh = new THREE.Mesh(mergeGeometries(geos), vc);
    group.add(mesh);
  }

  // --- trains on the track ---
  const track = city.sweeps && city.sweeps.find((s) => s.kind === 'track');
  if (track && city.trains.length) {
    const pts = track.pts, n = pts.length, cum = [0];
    for (let i = 1; i <= n; i++) cum.push(cum[i - 1] + Math.hypot(pts[i % n][0] - pts[i - 1][0], pts[i % n][1] - pts[i - 1][1]));
    const total = cum[n];
    const carLen = 11, gapLen = 1.2;
    const car = mergeGeometries([
      tint(new THREE.BoxGeometry(2.9, 2.6, carLen).translate(0, 1.3, 0), 0xf4f6f8),
      tint(new THREE.BoxGeometry(2.96, 0.8, carLen - 1).translate(0, 1.75, 0), 0x2c3a4a),   // windows
      tint(new THREE.BoxGeometry(2.4, 0.4, carLen - 0.6).translate(0, 2.75, 0), 0xdfe4ea),  // roof
    ]);
    const stripe = new THREE.BoxGeometry(2.98, 0.35, carLen - 0.2).translate(0, 0.75, 0);
    const cars = city.trains.reduce((s, t) => s + t.cars, 0);
    const body = new THREE.InstancedMesh(car, vc, cars), band = new THREE.InstancedMesh(stripe, softLook(new THREE.MeshLambertMaterial(), { key: 'band' }), cars);
    let k = 0;
    for (const t of city.trains) for (let i = 0; i < t.cars; i++) band.setColorAt(k++, _c.setHex(t.color));
    body.frustumCulled = band.frustumCulled = false;
    group.add(body, band);
    const place = (d) => {
      d = ((d % total) + total) % total;
      let lo = 0, hi = n;
      while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (cum[mid] <= d) lo = mid; else hi = mid; }
      const a = pts[lo], b = pts[(lo + 1) % n], f = (d - cum[lo]) / (cum[lo + 1] - cum[lo] || 1);
      return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, Math.atan2(b[0] - a[0], b[1] - a[1])];
    };
    anim.push((time) => {
      let k = 0;
      for (const t of city.trains) {
        const head = t.start * total + time * t.speed;
        for (let i = 0; i < t.cars; i++) {
          const mid = head - i * (carLen + gapLen) - carLen / 2;
          const p0 = place(mid - carLen * 0.4), p1 = place(mid + carLen * 0.4), c = place(mid);
          _e.set(0, Math.atan2(p1[0] - p0[0], p1[1] - p0[1]), 0); _q.setFromEuler(_e);
          _m.compose(_p.set(c[0], track.y + 0.6, c[1]), _q, _s.set(1, 1, 1));
          body.setMatrixAt(k, _m); band.setMatrixAt(k, _m); k++;
        }
      }
      body.instanceMatrix.needsUpdate = band.instanceMatrix.needsUpdate = true;
    });
  }

  // --- Ferris wheels: turning rim + spokes, cabins that stay upright, A-frame legs ---
  for (const w of city.wheels || []) {
    const rot = new THREE.Group();
    rot.position.set(w.x, w.hub, w.z);
    const parts = [];
    for (const sx of [-1.2, 1.2]) parts.push(tint(new THREE.TorusGeometry(w.r, 0.3, 6, 64).rotateY(Math.PI / 2).translate(sx, 0, 0), 0xf7f4ee));
    parts.push(tint(new THREE.TorusGeometry(w.r * 0.55, 0.18, 5, 40).rotateY(Math.PI / 2), 0xe0453a));
    for (let i = 0; i < w.n * 2; i++) {
      const a = i / (w.n * 2) * Math.PI * 2;
      for (const sx of [-1.2, 1.2]) parts.push(tint(new THREE.BoxGeometry(0.12, w.r, 0.12).translate(0, w.r / 2, 0).rotateX(a).translate(sx, 0, 0), 0xdfe3e8));
    }
    parts.push(tint(new THREE.CylinderGeometry(1, 1, 3.2, 14).rotateZ(Math.PI / 2), 0x7b8794));
    rot.add(new THREE.Mesh(mergeGeometries(parts), vc));
    group.add(rot);
    const legs = [];
    for (const sx of [-1.6, 1.6]) for (const sz of [-1, 1]) {
      const foot = new THREE.Vector3(w.x + sx, 0, w.z + sz * w.r * 0.62), top = new THREE.Vector3(w.x + sx, w.hub, w.z);
      const len = foot.distanceTo(top), g = new THREE.BoxGeometry(0.5, len, 0.5).translate(0, len / 2, 0);
      g.applyQuaternion(_q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), top.clone().sub(foot).normalize())).translate(foot.x, 0, foot.z);
      legs.push(tint(g, 0x9aa3ad));
    }
    group.add(new THREE.Mesh(mergeGeometries(legs), vc));
    const cabGeo = mergeGeometries([
      tint(new THREE.BoxGeometry(2.6, 2.0, 2.0).translate(0, -1.6, 0), 0xffffff),
      tint(new THREE.CylinderGeometry(0.06, 0.06, 0.8, 5).translate(0, -0.4, 0), 0x444444),
    ]);
    const cabMat = softLook(new THREE.MeshLambertMaterial({ vertexColors: true }), { key: 'cabins', rim: 0.25 });
    const cabs = new THREE.InstancedMesh(cabGeo, cabMat, w.n);
    const cols = [0xe0453a, 0x2f8fd8, 0xf4c542, 0x3aa65a, 0xef6f8a, 0xf39a3c];
    for (let i = 0; i < w.n; i++) cabs.setColorAt(i, _c.setHex(cols[i % cols.length]));
    cabs.frustumCulled = false;
    group.add(cabs);
    anim.push((time) => {
      const a = time * 0.08;
      rot.rotation.x = a;
      for (let i = 0; i < w.n; i++) {
        const t = a + i / w.n * Math.PI * 2;
        _m.makeTranslation(w.x, w.hub + Math.cos(t) * w.r, w.z + Math.sin(t) * w.r);
        cabs.setMatrixAt(i, _m);
      }
      cabs.instanceMatrix.needsUpdate = true;
    });
  }

  // --- stadiums: bowl (outer wall + coloured stands), roof ring, field ---
  for (const s of city.stadiums || []) {
    // profile (unit radius): outer wall, top rim, then seat rows stepping down to the field
    const H = s.h, rows = 9, prof = [[1, 0], [1, H], [0.97, H + 0.5], [0.93, H + 0.5]];
    for (let i = 0; i < rows; i++) {
      const r = 0.93 - (i + 1) * (0.93 - 0.64) / rows, y = H + 0.5 - (i + 1) * (H - 0.7) / rows;
      prof.push([prof[prof.length - 1][0], y], [r, y]);
    }
    prof.push([0.64, 0.25]);
    const bowl = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 64).toNonIndexed();
    bowl.deleteAttribute('uv');
    const p = bowl.attributes.position, cols = new Float32Array(p.count * 3), seat = [0xe0453a, 0x2f6fd0, 0xf4c542];
    for (let i = 0; i < p.count; i += 3) {   // colour per triangle: wall panels, seat rows in three colours
      let r = 0, y = 0;
      for (let k = 0; k < 3; k++) { r += Math.hypot(p.getX(i + k), p.getZ(i + k)) / 3; y += p.getY(i + k) / 3; }
      const row = Math.floor((H + 0.5 - y) / ((H - 0.7) / rows));
      const c = r > 0.995 ? (Math.floor(y / 3.5) % 2 ? 0xeee8dc : 0xbfd0e0) : y > H ? 0xf7f4ee : seat[((row % 3) + 3) % 3];
      _c.setHex(c);
      for (let k = 0; k < 3; k++) cols.set([_c.r, _c.g, _c.b], (i + k) * 3);
    }
    bowl.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    bowl.scale(s.rx, 1, s.rz).translate(s.x, 0, s.z);
    bowl.computeVertexNormals();
    const roof = tint(new THREE.LatheGeometry([new THREE.Vector2(1.02, H + 0.6), new THREE.Vector2(0.86, H + 3), new THREE.Vector2(0.86, H + 3.3), new THREE.Vector2(1.02, H + 1.0)], 64), 0xf7f4ee)
      .scale(s.rx, 1, s.rz).translate(s.x, 0, s.z);
    roof.computeVertexNormals();
    const mat = softLook(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), { key: 'bowl', rim: 0.2 });
    group.add(new THREE.Mesh(mergeGeometries([bowl, roof]), mat));
    const field = new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2).scale(s.rx * 0.66, 1, s.rz * 0.66),
      new THREE.MeshLambertMaterial({ map: fieldTexture() }));
    field.position.set(s.x, 0.27, s.z);
    group.add(field);
  }

  // --- hangar roofs (half barrels) and planes ---
  const misc = [];
  for (const a of city.arches || []) {
    misc.push(tint(new THREE.CylinderGeometry(a.r, a.r, a.len, 20, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2).translate(a.x, 0, a.z), a.color));
    misc.push(tint(new THREE.PlaneGeometry(a.r * 1.2, a.r * 0.75).translate(a.x, a.r * 0.38, a.z + a.len / 2 + 0.05), 0x3a3f48));
  }
  for (const pl of city.planes || []) {
    const parts = [
      tint(new THREE.CylinderGeometry(1.4, 1.2, 14, 14).rotateZ(Math.PI / 2), 0xf7f4ee),
      tint(new THREE.SphereGeometry(1.4, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2).rotateZ(-Math.PI / 2).translate(7, 0, 0), 0xf7f4ee),
      tint(new THREE.ConeGeometry(1.2, 4, 12).rotateZ(Math.PI / 2).translate(-9, 0.3, 0), 0xf7f4ee),
      tint(new THREE.BoxGeometry(3.4, 0.3, 16).translate(0, -0.2, 0), 0xe8ecf0),
      tint(new THREE.BoxGeometry(2.2, 3.4, 0.25).translate(-9.6, 2.2, 0), 0xe0453a),
      tint(new THREE.BoxGeometry(1.8, 0.2, 6).translate(-9.8, 0.8, 0), 0xe8ecf0),
      tint(new THREE.BoxGeometry(14, 0.45, 2.86).translate(-0.5, 0.3, 0), 0x2f6fd0),
      tint(new THREE.CylinderGeometry(0.6, 0.6, 2.4, 10).rotateZ(Math.PI / 2).translate(0.8, -0.9, -4), 0x9aa3ad),
      tint(new THREE.CylinderGeometry(0.6, 0.6, 2.4, 10).rotateZ(Math.PI / 2).translate(0.8, -0.9, 4), 0x9aa3ad),
      tint(new THREE.CylinderGeometry(0.25, 0.25, 1.6, 6).translate(4.5, -1.6, 0), 0x333333),
      tint(new THREE.CylinderGeometry(0.25, 0.25, 1.6, 6).translate(-1, -1.6, 1.8), 0x333333),
      tint(new THREE.CylinderGeometry(0.25, 0.25, 1.6, 6).translate(-1, -1.6, -1.8), 0x333333),
    ];
    misc.push(mergeGeometries(parts).rotateY(pl.yaw).translate(pl.x, 2.2, pl.z));
  }
  if (misc.length) group.add(new THREE.Mesh(mergeGeometries(misc), vc));

  // --- waterfalls: scrolling streaks + foam ---
  for (const f of city.falls || []) {
    const tex = fallTexture();
    tex.repeat.set(f.w / 6, f.top / 12);
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(f.w, f.top + 0.6).rotateY(Math.PI / 2).translate(f.x, (f.top - 0.6) / 2, f.z),
      new THREE.MeshBasicMaterial({ map: tex, fog: true }));
    group.add(sheet);
    const foam = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.2, 1, 16).scale(f.w * 0.35, 1.2, f.w * 0.7).translate(f.x + f.w * 0.3, -0.4, f.z),
      new THREE.MeshLambertMaterial({ color: 0xf2fbff, emissive: 0x4a6a78 }));
    group.add(foam);
    anim.push((time) => { tex.offset.y = time * 0.9; });
  }

  const t0 = performance.now();
  return { group, update() { const time = (performance.now() - t0) / 1000; for (const f of anim) f(time); } };
}
