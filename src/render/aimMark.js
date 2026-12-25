// v77 (switch aimMark; user: "not a green dot … know better where it's gonna land … if it sticks to the edge you will see it sticking to the edge"):
// the mark that shows where your web WILL stick. A small six-sided piece of web in your hand's own color, dark outline so it reads on every wall, with a
// diamond in the middle: that is the exact spot. It lies on the wall, but turns toward you when you see the wall from the side, so it never gets thin.
// When the shot will stick by a building's corner, that edge lights up and a thread ties the mark to it. Allocated once; at most 3 draw calls per hand.
import * as THREE from 'three';

const DARK = 0x160d2b;
/** Pieces of [points, width]; the dark outline comes first, so it is always drawn under the color. */
function shape(lines, color, rim) {
  const pos = [], col = [], idx = [], c = new THREE.Color();
  for (const pass of [0, 1]) {
    c.set(pass ? color : DARK);
    for (const [p, w, tip = 1] of lines) {      // tip: how wide its end is, as a share of the start
      const o = pos.length / 3, n = p.length, ex = pass ? 0 : rim;
      p.forEach(([x, y], k) => {
        const a = p[Math.max(0, k - 1)], b = p[Math.min(n - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, tx = (b[0] - a[0]) / l, ty = (b[1] - a[1]) / l;
        const h = w / 2 * (1 + (tip - 1) * k / (n - 1)) + ex, s = k === 0 ? -ex : k === n - 1 ? ex : 0;   // the outline also goes round the ends
        pos.push(x + tx * s - ty * h, y + ty * s + tx * h, 0, x + tx * s + ty * h, y + ty * s - tx * h, 0); col.push(c.r, c.g, c.b, c.r, c.g, c.b);
        if (k < n - 1) { const q = o + 2 * k; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
      });
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); return g;
}
function webShape(color) {
  const at = (deg, r) => [Math.sin(deg * Math.PI / 180) * r, Math.cos(deg * Math.PI / 180) * r], lines = [];
  for (let k = 0; k < 6; k++) {
    const a = 60 * k; lines.push([[at(a, 1.02), at(a, 0.4)], 0.24, 0.6]);                                    // six threads that point at the spot
    const ring = []; for (let e = 0; e <= 4; e++) { const t = e / 4; ring.push(at(a + 60 * t, 0.76 * (1 - 0.24 * 4 * t * (1 - t)))); } lines.push([ring, 0.17]);   // hanging in between, like a web
  }
  const g = shape(lines, color, 0.08), p = [...g.attributes.position.array], c = [...g.attributes.color.array], i = [...g.index.array], q = new THREE.Color();
  for (const [r, col] of [[0.32, DARK], [0.2, 0xffffff]]) { const o = p.length / 3; q.set(col); for (const [x, y] of [[0, r], [r, 0], [0, -r], [-r, 0]]) { p.push(x, y, 0); c.push(q.r, q.g, q.b); } i.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(i); return g;
}

export function createAimMark(scene, cfg) {
  const Z = new THREE.Vector3(0, 0, 1), n = new THREE.Vector3(), e = new THREE.Vector3(), x = new THREE.Vector3(), y = new THREE.Vector3(), z = new THREE.Vector3(), basis = new THREE.Matrix4();
  const add = (g) => { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, depthTest: false, depthWrite: false, side: THREE.DoubleSide, transparent: true })); m.renderOrder = 10; m.visible = false; m.frustumCulled = false; scene.add(m); return m; };
  const views = [cfg.markLeft, cfg.markRight].map((color) => ({ web: add(webShape(color)), edge: add(shape([[[[0, -1], [0, 1]], 0.26]], color, 0.09)), link: add(shape([[[[0, 0], [1, 0]], 0.17]], color, 0.08)), pop: 0, corner: false }));

  /** Hand i: spot = physics' landing spot ({ point, normal, corner, edge }) or null. Returns true at the moment it catches an edge. */
  function update(i, dt, spot, eye) {
    const v = views[i]; v.web.visible = !!spot; v.edge.visible = v.link.visible = !!spot && spot.corner;
    if (!spot) { v.corner = false; v.pop = 0; return false; }
    const caught = spot.corner && !v.corner; v.corner = spot.corner; v.pop = caught ? 1 : Math.max(0, v.pop - dt / cfg.markPop);
    const p = spot.point; e.set(eye.x - p.x, eye.y - p.y, eye.z - p.z); const d = e.length() || 1; e.divideScalar(d); n.set(spot.normal.x, spot.normal.y, spot.normal.z);
    if (n.lengthSq() < 0.5) n.copy(e); if (n.dot(e) < 0) n.copy(e);
    for (let k = 0; k < 8 && n.dot(e) < cfg.markFace; k++) n.addScaledVector(e, 0.25).normalize();       // seen from the side it turns toward you
    const size = Math.max(cfg.markLeast, d * cfg.markSize);
    v.web.position.set(p.x, p.y, p.z); v.web.quaternion.setFromUnitVectors(Z, n); v.web.scale.setScalar(size * (1 + 0.45 * v.pop));
    if (v.edge.visible) { const q = spot.edge; v.edge.position.set(q.x, q.y, q.z); v.edge.rotation.set(0, Math.atan2(eye.x - q.x, eye.z - q.z), 0); v.edge.scale.set(size * (1 + v.pop), size * cfg.markEdge * (1 + 0.3 * v.pop), size);
      x.set(q.x - p.x, q.y - p.y, q.z - p.z); const l = x.length(); v.link.visible = l > size * 1.1;   // the thread from the mark's rim to the edge
      if (v.link.visible) { x.divideScalar(l); y.crossVectors(e, x).normalize(); z.crossVectors(x, y); v.link.quaternion.setFromRotationMatrix(basis.makeBasis(x, y, z)); v.link.position.set(p.x, p.y, p.z).addScaledVector(x, size); v.link.scale.set(l - size, size, size); } }
    return caught;
  }
  return { update, views };
}
