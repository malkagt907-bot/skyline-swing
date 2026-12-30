// Draws the traffic of trafficSim.js (one instanced draw call per model, a lean copy for far cars) and places the parked cars.
// For the game: w.data.traffic = { cars, setPlayer({x,y,z} | null), getBoxes(), lights: { ew, ns, at }, stats }.
import { createTraffic, asphaltAt, TYPES } from '../trafficSim.js';
import { STADIUM_BLOCK, ANCHOR, ALLEYS } from '../layout.js';
import { groundY } from './roads.js';

const NEAR = 85, FAR = 450;
export const TINTS = { car_compact: [0x5fb3a1, 0xd98a5c, 0x7fa9c9, 0xd9b34a], car_family: [0x9cb98a, 0xc9604a, 0x6f86b5], jeep: [0x7c9a5a], scooter: [0xd9694f], pickup_fruit: [0x6fa7b8] };

/** Parked cars: { x, z, ry, type, tint }. Never on asphalt. dress() skips a spot when something solid already stands there. */
export const PARKED = (() => {
  const out = [], kinds = ['car_family', 'taxi', 'car_compact', 'jeep', 'car_compact', 'van_banana', 'car_family', 'pickup_fruit'], add = (x, z, ry) => { const type = kinds[(out.length * 3) % kinds.length], T = TINTS[type]; out.push({ x, z, ry, type, tint: T && T[(out.length >> 1) % T.length] }); };
  for (let i = 0; i < 8; i++) add(STADIUM_BLOCK.x0 + 10 + i * 3.6 + (i > 3 ? 52 : 0), STADIUM_BLOCK.z0 + 3.8, i % 3 ? 0 : Math.PI);        // both ends of the stadium front
  const A = ANCHOR.airfield; for (let i = 0; i < 7; i++) add(A.x + A.w / 2 - 12 - i * 3.6, A.z - A.d / 2 + 5, i % 2 ? Math.PI : 0);          // airfield, north-east corner
  const used = []; for (const a of ALLEYS) { if (a.ax !== 'z' || used.some((q) => Math.hypot(q.x - a.x, q.z - a.z) < 42)) continue; used.push(a); add(a.x, a.z - 1.05 * Math.sign(a.z), used.length % 2 ? Math.PI / 2 : -Math.PI / 2); }    // back lanes between the house rows
  return out;
})();

/** The model of a type; while it does not exist yet, a taxi stands in. */
const model = (w, n) => w.prefabs.get(n) || w.prefabs.get('taxi');
/** Real sizes of the models (mirrors and bumpers included), so the simulation keeps apart exactly what you see. */
export function measureTypes(w) {
  const out = {};
  for (const n of Object.keys(TYPES)) {
    const p = model(w, n); out[n] = { ...TYPES[n] }; if (!p) continue; let hx = 0, hz = 0, h = 0;
    for (const k of ['base', 'near']) if (p[k]) for (let i = 0, q = p[k].pos; i < q.length; i += 3) { if (q[i + 1] < 1.55) hx = Math.max(hx, Math.abs(q[i])); hz = Math.max(hz, Math.abs(q[i + 2])); h = Math.max(h, q[i + 1]); }
    if (!hz) continue; for (const b of p.solids) out[n].top = Math.max(out[n].top || 0, b[4]);
    if (!w.prefabs.has(n)) { out[n].l = Math.max(out[n].l, 2 * hz); out[n].w = Math.max(out[n].w, 2 * hx); continue; }      // stand-in model
    out[n].l = 2 * hz; out[n].w = 2 * hx; out[n].h = out[n].top || h;
  }
  return out;
}

export function build(w, o = {}) {
  const sim = w.data.traffic = createTraffic({ seed: 1, types: measureTypes(w), ...o });
  w.custom((THREE, group, view) => {
    const lean = !!o.map, sets = [], mat = new THREE.Matrix4(), e = mat.elements;
    const tinted = (name, part, tint) => {      // a hidden prefab holding one colour and one level of detail
      if (!w.prefabs.has(name)) w.missing.add(name); const p = model(w, name), key = `${name}|${part}|${tint || 0}`; if (!p || !(p.base || p.near)) return null;
      w.prefab(key, { base: (b) => { if (part === 'low') { b.add(p.far, 0, 0, 0, 0, 1, tint); return; } if (p.base) b.add(p.base, 0, 0, 0, 0, 1, tint); if (part === 'near' && p.near) b.add(p.near, 0, 0, 0, 0, 1, tint); } }); return key;
    };
    for (const type of Object.keys(sim.types)) {
      const list = sim.cars.filter((c) => c.type === type), T = TINTS[type] || [undefined];
      T.forEach((tint, i) => {
        const cars = list.filter((_, k) => k % T.length === i), a = tinted(type, 'near', tint), b = tinted(type, 'base', tint); if (!cars.length || !a) return;
        const near = view.instanced(a, cars.length, true), far = view.instanced(b, cars.length, true); near.instanceMatrix.setUsage(THREE.DynamicDrawUsage); far.instanceMatrix.setUsage(THREE.DynamicDrawUsage); near.name = far.name = 'traffic ' + type; let low = null; if (lean && model(w, type).far) { low = view.instanced(tinted(type, 'low', tint), cars.length, true); low.instanceMatrix.setUsage(THREE.DynamicDrawUsage); low.name = 'traffic far'; } sets.push({ cars, near, far, low });
      });
    }
    const p = new THREE.Vector3(), ahead = new THREE.Vector3(), ride = sim.cars.map(() => ({ x: NaN, z: 0, h: 0, v: 0, go: 0, steer: 0, roll: 0, rv: 0, pitch: 0, pv: 0 }));
    /** Body on soft springs: leans out of bends, dips when braking, rocks a little when it stops. Only looks; the simulation does not know. */
    const swing = (q, x, z, h, dt, c) => {
      if (!(dt > 0)) return; if (Number.isNaN(q.x) || Math.hypot(x - q.x, z - q.z) > 5) { q.x = x; q.z = z; q.h = h; q.v = c.v; return; }
      const d = (x - q.x) * Math.sin(h) + (z - q.z) * Math.cos(h), v = d / dt; let turn = h - q.h; turn = Math.atan2(Math.sin(turn), Math.cos(turn)) / dt; const a = Math.max(-5, Math.min(5, (v - q.v) / dt)); q.x = x; q.z = z; q.h = h; q.v += (v - q.v) * Math.min(1, dt * 8); q.go += lean ? d * Math.min(1, 4.2 / Math.max(0.1, Math.abs(v))) : d;      // faster turning spokes would line up again in every picture and look stuck
     
      q.steer += (Math.max(-0.55, Math.min(0.55, (turn * 2.7) / Math.max(1.5, v))) - q.steer) * Math.min(1, dt * 7);
      const s = Math.min(dt, 0.04), wr = Math.max(-0.075, Math.min(0.075, v * turn * 0.013)), wp = (-a * 0.05) / Math.max(4, c.l);      // long ones nod less
      q.rv += ((wr - q.roll) * 70 - q.rv * 5.5) * s; q.roll += q.rv * s; q.pv += ((wp - q.pitch) * 75 - q.pv * 5.5) * s; q.pitch += q.pv * s;
    };
    view.onFrame((t, dt, camera) => {
      let k = 1; if (lean) sim.glide(dt); else k = sim.k = sim.update(dt); camera.getWorldPosition(p); camera.getWorldDirection(ahead);
      for (const s of sets) {
        let n = 0, f = 0, l3 = 0;
        for (const c of s.cars) {
          if (lean) { if (Math.abs(c.x - p.x) > FAR || Math.abs(c.z - p.z) > FAR) continue; k = sim.between(c); }
          const x = c.px + (c.x - c.px) * k, z = c.pz + (c.z - c.pz) * k, d = Math.hypot(x - p.x, p.y - c.y, z - p.z); if (d > FAR) continue;
          let a = c.ps + (c.sin - c.ps) * k, b = c.pc + (c.cos - c.pc) * k; const l = Math.hypot(a, b) || 1; a /= l; b /= l;
          if (lean && Math.hypot(x - p.x, z - p.z) > 60 && (x - p.x) * ahead.x + (z - p.z) * ahead.z < -8 - p.y * 0.6) continue;      // behind you: not drawn
          const q = ride[c.id], near = d < (lean ? 45 : NEAR), poor = s.low && d > 110, go = Math.min(1, c.v / 4); if (poor) q.x = NaN; else swing(q, x, z, Math.atan2(a, b), dt, c); const bob = 0;
          const R = near ? s.near.ride : poor ? s.low.ride : s.far.ride; R.setXYZW(near ? n : poor ? l3 : f, q.go, q.steer, q.roll + Math.sin(t * 2.3 + c.id * 1.7) * 0.007 * go, q.pitch + Math.sin(t * 5.1 + c.id) * 0.004 * go);
          e[0] = b; e[1] = 0; e[2] = -a; e[3] = 0; e[4] = 0; e[5] = 1; e[6] = 0; e[7] = 0; e[8] = a; e[9] = 0; e[10] = b; e[11] = 0; e[12] = x; e[13] = c.y + bob + 0.01; e[14] = z; e[15] = 1;
          if (near) s.near.setMatrixAt(n++, mat); else if (poor) s.low.setMatrixAt(l3++, mat); else s.far.setMatrixAt(f++, mat);
        }
        s.near.count = n; s.far.count = f; if (s.low) { s.low.count = l3; s.low.visible = l3 > 0; if (l3) s.low.instanceMatrix.needsUpdate = s.low.ride.needsUpdate = true; } s.near.visible = n > 0; s.far.visible = f > 0; if (n) s.near.instanceMatrix.needsUpdate = s.near.ride.needsUpdate = true; if (f) s.far.instanceMatrix.needsUpdate = s.far.ride.needsUpdate = true;
      }
    });
  });
}

export function dress(w) {
  const T = w.data.traffic ? w.data.traffic.types : TYPES; w.data.parked = [];
  for (const q of PARKED) {
    const t = T[q.type], s = Math.abs(Math.sin(q.ry)), c = Math.abs(Math.cos(q.ry)), hx = (s * t.l + c * t.w) / 2 + 0.15, hz = (c * t.l + s * t.w) / 2 + 0.15, y = Math.abs(q.z) > 160 ? 0 : groundY(q.x, q.z);
    if (asphaltAt(q.x, q.z, 1.2)) continue;
    if (w.boxes.some((b) => b.min.x < q.x + hx && b.max.x > q.x - hx && b.min.z < q.z + hz && b.max.z > q.z - hz && b.max.y > y + 0.12 && b.min.y < y + t.h + 0.2)) continue;
    w.put(w.prefabs.has(q.type) ? q.type : 'taxi', q.x, y, q.z, q.ry, 1, { tint: q.tint }); w.data.parked.push(q);
  }
}
