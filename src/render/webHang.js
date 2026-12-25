// v77 (switch webHang; user: "give it more Spider-Man vibe"): a web you let go does not vanish. It stays on the building, its loose end swings down,
// sways a little and fades after some seconds, so your way through the city stays hung with webs. Visual only, no physics, nothing allocated per frame.
import * as THREE from 'three';
import { webMaterial, webStrip, layStrip, cordWide, toonNet, netSize } from './webLook.js';

const PTS = 14;
export function createWebHang(scene, cfg, toon) {
  const Z = new THREE.Vector3(0, 0, 1), n = new THREE.Vector3(), star = toonNet(7919, 8, 3, 1.35);
  const pool = []; for (let k = 0; k < cfg.hangCount; k++) {
    const line = webStrip(scene, PTS, webMaterial(toon, toon.toonPitch)), net = new THREE.Mesh(star, webMaterial(toon)); net.visible = false; scene.add(net);
    pool.push({ line, net, t: 1e9, a: new THREE.Vector3(), n: new THREE.Vector3(), out: 0, side: 0, L: 0, from: 0, ph: 0 });
  }
  let next = 0;
  /** A web let go: anchor = where it sticks, normal of that wall, hand = its loose end now, floor = height of the street. */
  function drop(anchor, normal, hand, eye, floor = 0) {
    const w = pool[next]; next = (next + 1) % pool.length;
    const dx = hand.x - anchor.x, dy = hand.y - anchor.y, dz = hand.z - anchor.z, d = Math.hypot(dx, dy, dz); if (d < 1) return;
    w.t = 0; w.a.set(anchor.x, anchor.y, anchor.z); w.n.set(normal.x, normal.y, normal.z); w.from = d; w.L = Math.max(0.5, Math.min(d, cfg.hangLong, anchor.y - floor - 0.5));
    w.ux = dx / d; w.uy = dy / d; w.uz = dz / d; w.ph = anchor.x * 3 + anchor.z;
    w.net.position.set(anchor.x + normal.x * 0.04, anchor.y + normal.y * 0.04, anchor.z + normal.z * 0.04); w.net.quaternion.setFromUnitVectors(Z, n.copy(w.n).lengthSq() > 0.5 ? n : Z);
    w.net.scale.setScalar(netSize(toon, Math.hypot(anchor.x - eye.x, anchor.y - eye.y, anchor.z - eye.z)));
  }
  function update(dt, eye) {
    for (const w of pool) {
      w.t += dt; const on = w.t < cfg.hangTime; w.line.visible = w.net.visible = on; if (!on) continue;
      const fade = Math.min(1, (cfg.hangTime - w.t) / cfg.hangFade), pts = w.line.userData.pts, L = w.L + (w.from - w.L) * Math.exp(-w.t * 3);
      for (let k = 0; k < PTS; k++) {       // each piece swings to and fro and comes to rest, the lower ones later: it hangs like a rope, not like a stick
        const s = k / (PTS - 1), t = Math.max(0, w.t - 0.35 * s * s), q = Math.exp(-1.1 * t) * Math.cos(cfg.hangSwing * t), r = L * s, sway = 0.12 * s * Math.sin(1.3 * w.t + w.ph + 2 * s) * Math.min(1, w.t);
        let x = w.ux * q * r + sway * w.n.z, y = 0, z = w.uz * q * r - sway * w.n.x; const h2 = x * x + z * z; y = -Math.sqrt(Math.max(0, r * r - h2)); y += (w.uy * r - y) * Math.exp(-4 * t);
        const off = x * w.n.x + z * w.n.z, least = 0.12 * Math.min(1, 4 * s); if (off < least && Math.abs(w.n.y) < 0.5) { x += w.n.x * (least - off); z += w.n.z * (least - off); }   // never into the wall
        pts[3 * k] = w.a.x + x; pts[3 * k + 1] = w.a.y + y; pts[3 * k + 2] = w.a.z + z;
      }
      layStrip(w.line, pts, PTS, eye, (j, e) => cordWide(toon, e) * 0.8);
      w.line.material.uniforms.opacity.value = w.net.material.uniforms.opacity.value = fade;
    }
  }
  return { drop, update, pool };
}
