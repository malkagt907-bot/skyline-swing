// Boats that move: fishing boats, speed boats and yachts on slow closed loops, and two big ships far out.
// One instanced draw call per kind; the white wake is part of the model. boatAt(i, t) is pure.
export const SEA_Y = -2;
// ---------------------------------------------------------------- loops: ellipses in open water, away from land and bridges
const loop = (cx, cz, rx, rz, speed, kinds) => kinds.map((kind, k) => ({ cx, cz, rx, rz, speed, kind, phase: (k / kinds.length) * Math.PI * 2 + cx * 0.01 }));
export const BOATS = [
  ...loop(-760, 0, 55, 135, 3.2, ['boat_yacht', 'boat_fishing']), ...loop(770, 10, 50, 140, 3.4, ['boat_speed']),
  ...loop(-745, 420, 60, 150, 6.5, ['boat_speed', 'boat_speed']), ...loop(740, -430, 65, 140, 3.0, ['boat_yacht', 'boat_fishing']),
  ...loop(-750, -430, 55, 130, 3.0, ['boat_fishing']), ...loop(760, 430, 60, 140, 3.3, ['boat_yacht']),
  ...loop(-660, 900, 55, 150, 3.0, ['boat_fishing', 'boat_yacht']), ...loop(660, 880, 55, 150, 6.0, ['boat_speed', 'boat_speed']),
  ...loop(180, -790, 130, 70, 3.2, ['boat_fishing']),
  ...loop(-60, 1620, 160, 60, 3.0, ['boat_yacht', 'boat_fishing']), ...loop(0, 1980, 520, 100, 4.0, ['boat_ship']), ...loop(380, -1120, 230, 110, 3.5, ['boat_ship']),
];
/** Where boat i is at time t (seconds). ry = heading (the model's bow is +Z). */
export function boatAt(i, t) {
  const b = BOATS[i], r = Math.sqrt((b.rx * b.rx + b.rz * b.rz) / 2), a = b.phase + (b.speed * t) / r;
  return { x: b.cx + Math.cos(a) * b.rx, y: SEA_Y + 0.05 * Math.sin(t * 1.3 + i * 2.1), z: b.cz + Math.sin(a) * b.rz, ry: Math.atan2(-Math.sin(a) * b.rx, Math.cos(a) * b.rz), kind: b.kind };
}
// ---------------------------------------------------------------- collision: a few boxes along each hull, [x half, y0, y1, z0, z1]
const HULL = {
  boat_fishing: [[1.6, -0.6, 0.75, -4.6, -1.8], [1.6, -0.6, 0.75, -1.8, 1], [0.95, -0.6, 0.75, 1, 3.6], [1.05, 0.75, 2.98, -0.7, 1.7]],
  boat_speed: [[1.25, -0.4, 0.6, -4, -1.6], [1.25, -0.4, 0.6, -1.6, 0.8], [0.8, -0.4, 0.6, 0.8, 3.2]],
  boat_yacht: [[1.9, -0.6, 1.45, -6.2, -2.5], [2, -0.6, 1.45, -2.5, 1.2], [1.3, -0.6, 1.45, 1.2, 4.8], [1.5, 1.45, 2.78, -2.2, 2.2]],
  boat_ship: [[6.5, -1, 3, -30, -18], [6.5, -1, 3, -18, -6], [6.5, -1, 3, -6, 6], [6.5, -1, 3, 6, 18], [3.5, -1, 3, 18, 30], [5, 3, 12, -26, -17]],
};
export function boatBoxes(i, t) {
  const q = boatAt(i, t), c = Math.cos(q.ry), s = Math.sin(q.ry);
  return HULL[q.kind].map(([hx, y0, y1, z0, z1]) => {
    const zm = (z0 + z1) / 2, hz = (z1 - z0) / 2, x = q.x + s * zm, z = q.z + c * zm, ex = Math.abs(c) * hx + Math.abs(s) * hz, ez = Math.abs(s) * hx + Math.abs(c) * hz;
    return { min: { x: x - ex, y: q.y + y0, z: z - ez }, max: { x: x + ex, y: q.y + y1, z: z + ez }, tag: 'boat' };
  });
}
// ---------------------------------------------------------------- shapes
export const BOXCOL = [0xc8553d, 0x3f8f8a, 0xe0a43a, 0x4a77b0, 0x6f9a54, 0xd9d2c0];
/** Outline of a big hull, bow towards +Z. */
const outline = (len, beam) => { const h = beam / 2, l = len / 2; return [[-h * 0.85, -l], [h * 0.85, -l], [h, -l + 4], [h, l - len * 0.2], [h * 0.6, l - len * 0.07], [0, l], [-h * 0.6, l - len * 0.07], [-h, l - len * 0.2], [-h, -l + 4]]; };
/** Container or cargo ship, water line at y = 0, deck at y = 3. cargo = put containers on it. */
export function shipShape(b, len, beam, hull = 0x2f4a63, cargo = true) {
  const O = outline(len, beam), big = outline(len + 0.5, beam + 0.5);
  b.prism(O, -1.6, 0.35, { c: 0xa8453a, top: false }); b.prism(big, 0.35, 3, { c: hull, top: { c: 0xb9a98a, t: 'metal' } });
  b.prism(outline(len + 0.62, beam + 0.62), 2.45, 2.75, { c: 0xf1e9d6, top: false });
  const s = -len / 2 + 8;
  b.box(0, 3, s, beam * 0.72, 6, 7, { c: 0xf5eedc, bevel: 0.25 }); b.box(0, 9, s + 0.3, beam * 0.86, 2.2, 5, { c: 0xf5eedc, bevel: 0.2 }); b.box(0, 9.5, s + 2.85, beam * 0.8, 1.1, 0.15, { c: 0x5b87a6 });
  b.box(0, 11.2, s - 1, 3, 3, 2.6, { c: 0xd35a3f, bevel: 0.4 }); b.box(0, 13.2, s - 1, 3.2, 0.6, 2.8, { c: 0x33383d });
  if (cargo) { let n = 0; for (let z = s + 9; z < len / 2 - len * 0.2; z += 6.5) for (let x = -beam / 2 + 2.2; x < beam / 2 - 1.5; x += 2.8) { const h = 1 + ((n * 7) % 3 === 0 ? 1 : 0) + (n % 5 === 0 ? 1 : 0); for (let k = 0; k < h; k++) b.box(x, 3 + k * 2.55, z, 2.6, 2.5, 6.1, { t: 'corrugated', c: BOXCOL[(n + k * 2) % BOXCOL.length], no: 'b' }); n++; } }
}
/** Foam behind a boat: two spreading arms and a patch at the stern. */
function wake(b, stern, half, long) {
  const o = { c: 0xf4fbff, shadow: false }, y = 0.11;
  b.quad([-half * 0.85, y, stern + 0.4], [half * 0.85, y, stern + 0.4], [half * 0.7, y, stern - long * 0.35], [-half * 0.7, y, stern - long * 0.35], o);
  for (const s of [-1, 1]) {
    const P = [[s * half * 0.8, stern + 1, 0.55], [s * (half + long * 0.12), stern - long * 0.45, 0.45], [s * (half + long * 0.26), stern - long, 0.05]];
    for (let i = 0; i < 2; i++) { const [x0, z0, w0] = P[i], [x1, z1, w1] = P[i + 1]; b.quad([x0 - w0, y + 0.03, z0], [x0 + w0, y + 0.03, z0], [x1 + w1, y + 0.03, z1], [x1 - w1, y + 0.03, z1], o); }
  }
}
export function build(w) {
  w.data.moving = (w.data.moving || []);
  let now = 0;
  w.data.moving = w.data.moving.concat(() => BOATS.flatMap((_, i) => boatBoxes(i, now)));
  w.custom((THREE, group, view) => {
    const moving = (name, from, stern, half, long) => w.prefab(name + '_moving', { base: (b) => { if (from) { if (from.base) b.add(from.base, 0, 0, 0, 0, 1, name === 'boat_speed' ? 0xf7f0e1 : undefined); if (from.near) b.add(from.near, 0, 0, 0, 0, 1, name === 'boat_speed' ? 0xf7f0e1 : undefined); } else shipShape(b, 60, 13); wake(b, stern, half, long); } });
    const P = (n) => { const p = w.prefabs.get(n); return p && { base: p.near ? null : p.base, near: p.near || null }; };      // near already holds the whole model
    moving('boat_fishing', P('boat_fishing'), -4.6, 1.4, 14); moving('boat_speed', P('boat_speed'), -4.2, 1.1, 22); moving('boat_yacht', P('boat_yacht'), -6.2, 1.9, 18); moving('boat_ship', null, -30, 6, 55);
    const kinds = [...new Set(BOATS.map((b) => b.kind))].map((kind) => { const ids = BOATS.map((b, i) => (b.kind === kind ? i : -1)).filter((i) => i >= 0); const mesh = view.instanced(kind + '_moving', ids.length); mesh.name = 'boats'; return { ids, mesh, r: kind === 'boat_ship' ? 90 : 26, reach: kind === 'boat_ship' ? 1e9 : 650 }; });
    const m = new THREE.Matrix4(), e = new THREE.Vector3(0, 1, 0), pos = new THREE.Vector3(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), F = new THREE.Frustum(), V = new THREE.Matrix4(), ball = new THREE.Sphere(), eye = new THREE.Vector3();
    // only the boats in the picture are drawn (with room to spare: in the headset each eye looks from another spot)
    const move = (t, dt, camera) => { now = t; if (camera) { F.setFromProjectionMatrix(V.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); camera.getWorldPosition(eye); } for (const k of kinds) { let n = 0; for (const i of k.ids) { const a = boatAt(i, t); pos.set(a.x, a.y, a.z); if (camera && (pos.distanceTo(eye) > k.reach || !F.intersectsSphere(ball.set(pos, k.r)))) continue; k.mesh.setMatrixAt(n++, m.compose(pos, q.setFromAxisAngle(e, a.ry), one)); } k.mesh.count = n; k.mesh.visible = n > 0; k.mesh.instanceMatrix.needsUpdate = true; } };
    move(0); view.onFrame(move);
  });
}
