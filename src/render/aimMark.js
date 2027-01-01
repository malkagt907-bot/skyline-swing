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
const RIM = 0.13;      // v117: a stronger dark outline: easy to see on bright walls and sky (was 0.09)
function aimShape(color) {
  const tick = (deg, grow) => { const s = Math.sin(deg / 57.2958), c = Math.cos(deg / 57.2958), a = 0.48 - grow, b = 1.08 + grow, w = 0.2 + grow; return [[-w, a], [w, a], [w, b], [-w, b]].map(([x, y]) => [x * c + y * s, y * c - x * s]); };
  const dot = (r) => [0, 1, 2, 3, 4, 5, 6, 7].map((k) => [Math.cos(k * Math.PI / 4) * r, Math.sin(k * Math.PI / 4) * r]), at = [0, 120, 240];
  return flat([...at.map((d) => [DARK, ...tick(d, RIM)]), [DARK, ...dot(0.3 + RIM)], ...at.map((d) => [color, ...tick(d, 0)]), [0xffffff, ...dot(0.3)]]);
}
const bar = (w, h) => [[-w, -h], [w, -h], [w, h], [-w, h]];

/** v100: both hands on the same thing: a ring of two half circles, one in each hand's color, with a small arrow head at each end. */
function twinShape(a, b) {
  const arc = (from, r0, r1, grow) => { const out = []; for (let k = 0; k < 10; k++) { const p = (from + k * 13.5 - (k ? 0 : grow * 40)) / 57.2958, q = (from + (k + 1) * 13.5 + (k === 9 ? grow * 40 : 0)) / 57.2958; out.push([[r0, p], [r1, p], [r1, q], [r0, q]].map(([r, t]) => [Math.cos(t) * r, Math.sin(t) * r])); } return out; };
  const head = (deg, g) => { const at = (r, d) => [Math.cos(d / 57.2958) * r, Math.sin(d / 57.2958) * r]; return [at(0.6 - g * 1.6, deg - g * 30), at(1.24 + g * 1.6, deg - g * 30), at(0.92, deg + 24 + g * 90)]; }, dot = (r) => [0, 1, 2, 3, 4, 5, 6, 7].map((k) => [Math.cos(k * Math.PI / 4) * r, Math.sin(k * Math.PI / 4) * r]);
  return flat([...[8, 188].flatMap((d) => [...arc(d, 0.84 - RIM * 0.7, 1 + RIM * 0.7, 0.12).map((p) => [DARK, ...p]), [DARK, ...head(d + 135, 0.05)]]), [DARK, ...dot(0.2)], ...[[a, 8], [b, 188]].flatMap(([c, d]) => [...arc(d, 0.84, 1, 0).map((p) => [c, ...p]), [c, ...head(d + 135, 0)]]), [0xffffff, ...dot(0.13)]]);
}

export function createAimMark(scene, cfg, two = null) {
  const Z = new THREE.Vector3(0, 0, 1), e = new THREE.Vector3();
  const add = (g) => { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, depthTest: false, depthWrite: false, side: THREE.DoubleSide, transparent: true, forceSinglePass: true })); m.renderOrder = 10; m.visible = false; m.frustumCulled = false; scene.add(m); return m; };
  const views = [cfg.markLeft, cfg.markRight].map((color) => ({ aim: add(aimShape(color)), edge: add(flat([[DARK, ...bar(0.19 + RIM, 1 + RIM)], [color, ...bar(0.19, 1)]])), corner: false }));

  const twin = two ? add(twinShape(cfg.markLeft, cfg.markRight)) : null, Q = new THREE.Quaternion(); let turn = 0, held = 0, big = 0; if (twin) twin.name = 'both marks';
  /** After both hands: spots = the two marks of this picture. Near each other on the same thing (spot.item) they become one turning ring; pulled = both webs are on it. */
  function together(dt, spots, eye) {
    if (!twin) return; const [a, b] = spots, on = !!a && !!b && !!a.item && a.item === b.item && Math.hypot(a.point.x - b.point.x, a.point.y - b.point.y, a.point.z - b.point.z) < two.twinNear; twin.visible = on; if (!on) { big = held = 0; return; }
    views[0].aim.visible = views[1].aim.visible = false; big += (1 - big) * Math.min(1, dt * 14); held += ((a.held && b.held ? 1 : 0) - held) * Math.min(1, dt * 10); turn += dt * (two.twinTurn + (two.twinHeld - two.twinTurn) * held);
    const p = a.point; e.set(eye.x - p.x, eye.y - p.y, eye.z - p.z); const d = e.length() || 1; twin.position.set(p.x, p.y, p.z); twin.quaternion.setFromUnitVectors(Z, e.divideScalar(d)).multiply(Q.setFromAxisAngle(Z, -turn)); twin.scale.setScalar(Math.max(d, 0.6) * cfg.markSize * (a.big || 1) * two.twinSize * (1.5 - 0.5 * big) * (1 - (1 - two.twinPull) * held));
  }

  /** Hand i: spot = physics' landing spot ({ point, normal, corner, edge }) or null. Returns true at the moment it catches an edge. */
  function update(i, dt, spot, eye) {
    const v = views[i]; v.aim.visible = !!spot; v.edge.visible = !!spot && spot.corner;
    if (!spot) { v.corner = v.was = false; return false; }
    const caught = spot.corner && !v.corner; v.corner = spot.corner;
    // v117: it glides to the new spot within a few pictures instead of jumping (the web itself always takes the real spot at once); coming back after nothing it is there at once
    const q0 = spot.point, p = v.shown || (v.shown = { x: q0.x, y: q0.y, z: q0.z }), g = v.was ? 1 - Math.exp(-dt * (cfg.markGlide || 1e9)) : 1; p.x += (q0.x - p.x) * g; p.y += (q0.y - p.y) * g; p.z += (q0.z - p.z) * g; v.was = true;
    v.pop = caught ? 1 : Math.max(0, (v.pop || 0) - dt * 6); e.set(eye.x - p.x, eye.y - p.y, eye.z - p.z); const d = e.length() || 1, size = d * cfg.markSize * (spot.big || 1) * (1 + 0.35 * v.pop);   // always equally small in your view; it swells for a moment when it catches an edge
    v.aim.position.set(p.x, p.y, p.z); v.aim.quaternion.setFromUnitVectors(Z, e.divideScalar(d)); v.aim.scale.setScalar(size);
    if (v.edge.visible) { const q = spot.edge; v.edge.position.set(q.x, q.y, q.z); v.edge.rotation.set(0, Math.atan2(eye.x - q.x, eye.z - q.z), 0); v.edge.scale.set(size, size * cfg.markEdge, size); }
    return caught;
  }
  return { update, together, views };
}
