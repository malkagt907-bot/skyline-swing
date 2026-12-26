// The mark that shows where your web WILL stick (switch aimMark). v78 (user on v77: "too big … you don't need the 3D … just a tiny aim"): a tiny flat aim that
// always faces you: a white dot on the exact spot and three short ticks in your hand's own color, dark outline so it reads on every wall.
// When the shot will stick by a building's corner, a small bar lights up on that edge. Allocated once; at most 2 draw calls per hand.
import * as THREE from 'three';

const DARK = 0x160d2b;
/** parts: [color, corners …] = filled flat shapes, drawn in this order. */
function flat(parts) {
  const pos = [], col = [], idx = [], c = new THREE.Color();
  for (const [color, ...p] of parts) {
    const o = pos.length / 3; c.set(color);
    p.forEach(([x, y], k) => { pos.push(x, y, 0); col.push(c.r, c.g, c.b); if (k > 1) idx.push(o, o + k - 1, o + k); });
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); return g;
}
const RIM = 0.09;
function aimShape(color) {
  const tick = (deg, grow) => { const s = Math.sin(deg / 57.2958), c = Math.cos(deg / 57.2958), a = 0.5 - grow, b = 1 + grow, w = 0.19 + grow; return [[-w, a], [w, a], [w, b], [-w, b]].map(([x, y]) => [x * c + y * s, y * c - x * s]); };
  const dot = (r) => [0, 1, 2, 3, 4, 5, 6, 7].map((k) => [Math.cos(k * Math.PI / 4) * r, Math.sin(k * Math.PI / 4) * r]), at = [0, 120, 240];
  return flat([...at.map((d) => [DARK, ...tick(d, RIM)]), [DARK, ...dot(0.27 + RIM)], ...at.map((d) => [color, ...tick(d, 0)]), [0xffffff, ...dot(0.27)]]);
}
const bar = (w, h) => [[-w, -h], [w, -h], [w, h], [-w, h]];

export function createAimMark(scene, cfg) {
  const Z = new THREE.Vector3(0, 0, 1), e = new THREE.Vector3();
  const add = (g) => { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, depthTest: false, depthWrite: false, side: THREE.DoubleSide, transparent: true })); m.renderOrder = 10; m.visible = false; m.frustumCulled = false; scene.add(m); return m; };
  const views = [cfg.markLeft, cfg.markRight].map((color) => ({ aim: add(aimShape(color)), edge: add(flat([[DARK, ...bar(0.19 + RIM, 1 + RIM)], [color, ...bar(0.19, 1)]])), corner: false }));

  /** Hand i: spot = physics' landing spot ({ point, normal, corner, edge }) or null. Returns true at the moment it catches an edge. */
  function update(i, dt, spot, eye) {
    const v = views[i]; v.aim.visible = !!spot; v.edge.visible = !!spot && spot.corner;
    if (!spot) { v.corner = false; return false; }
    const caught = spot.corner && !v.corner; v.corner = spot.corner;
    const p = spot.point; e.set(eye.x - p.x, eye.y - p.y, eye.z - p.z); const d = e.length() || 1, size = d * cfg.markSize * (spot.big || 1);   // always equally small in your view
    v.aim.position.set(p.x, p.y, p.z); v.aim.quaternion.setFromUnitVectors(Z, e.divideScalar(d)); v.aim.scale.setScalar(size);
    if (v.edge.visible) { const q = spot.edge; v.edge.position.set(q.x, q.y, q.z); v.edge.rotation.set(0, Math.atan2(eye.x - q.x, eye.z - q.z), 0); v.edge.scale.set(size, size * cfg.markEdge, size); }
    return caught;
  }
  return { update, views };
}
