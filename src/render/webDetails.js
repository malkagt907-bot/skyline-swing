// v60 (switch webDetails): the small things the reference videos show around a swing. Visual only, no physics.
//  - a loose web tail hanging under the hand that holds a web, trailing behind as you fly
//  - a short puff at the hand on every shot
//  - thin wind streaks at the edge of your view when you go fast (never in the middle: comfort)
// Everything is allocated once: 3 draw calls at most (tails + streaks are one line set each, one puff per hand).

import * as THREE from 'three';
import { webMaterial, webStrip, layStrip } from './webLook.js';

const TAIL = 6;          // pieces per tail

export function createWebDetails(scene, cfg, toon = null, wind = false) {   // v71: toon = webToon values (round tail), wind = windFlow draws the wind instead of the streaks
  const lines = (n, color, opacity) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3));
    const m = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false }));
    m.frustumCulled = false; m.visible = false; scene.add(m);
    return m;
  };
  const tails = toon ? webStrip(scene, TAIL + 1, webMaterial(toon), 2) : lines(TAIL * 2, 0xffffff, 0.9), streaks = lines(cfg.streakCount, 0xffffff, 0);
  const puffs = [0, 1].map(() => {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xe8e8e8, transparent: true, opacity: 0, depthWrite: false }));
    m.visible = false; m.userData.t = 1e9; scene.add(m);
    return m;
  });
  // each streak: distance along the flight, angle round it, distance from its middle line
  const st = new Float32Array(cfg.streakCount * 3);
  const deal = (k, any) => {
    st[3 * k] = any ? (Math.random() * 2 - 1) * cfg.streakReach : cfg.streakReach;
    st[3 * k + 1] = Math.random() * Math.PI * 2;
    st[3 * k + 2] = cfg.streakNear + Math.random() * (cfg.streakFar - cfg.streakNear);
  };
  for (let k = 0; k < cfg.streakCount; k++) deal(k, true);
  const bend = [new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, -1, 0)];
  const dir = new THREE.Vector3(), side = new THREE.Vector3(), up = new THREE.Vector3(), aim = new THREE.Vector3();

  function shot(i, hand) {
    const p = puffs[i]; p.userData.t = 0; p.position.set(hand.x, hand.y, hand.z);
  }

  const tailWide = (k) => (toon ? toon.toonTail : 0) * (1 - 0.75 * k / TAIL);
  let surge = 0;
  function update(dt, webs, hands, vel, eye, pull = 0) {
    surge = Math.max(pull, surge - dt / 0.35);   // v66: a pull shows at any speed: wind streaks rush past for as long as it carries you
    const sp = Math.hypot(vel.x, vel.y, vel.z);
    // tails: hang down, blown back by your speed, following a little late
    const a = toon ? tails.userData.pts : tails.geometry.attributes.position.array; let any = false;
    for (let i = 0; i < 2; i++) {
      const on = webs[i].active, h = hands[i], b = bend[i], o = toon ? 0 : i * TAIL * 6; any = any || on;
      aim.set(-vel.x * cfg.tailBlow, -1 - vel.y * cfg.tailBlow, -vel.z * cfg.tailBlow).normalize();
      b.lerp(aim, Math.min(1, dt * 7));
      for (let k = 0; k < (toon ? TAIL + 1 : TAIL); k++) for (let e = 0; e < (toon ? 1 : 2); e++) {
        const t = on ? (k + e) / TAIL : 0, L = t * cfg.tailLength, c = t * t, q = o + (toon ? k * 3 : k * 6 + e * 3);   // starts straight down, bends into the wind
        a[q] = h.x + b.x * L * c; a[q + 1] = h.y + (-(1 - c) + b.y * c) * L; a[q + 2] = h.z + b.z * L * c;
      }
      if (toon) layStrip(tails, a, TAIL + 1, eye, tailWide, i);
    }
    tails.visible = any; tails.geometry.attributes.position.needsUpdate = true;

    for (const p of puffs) {
      p.userData.t += dt;
      const f = p.userData.t / cfg.puffTime;
      p.visible = f < 1;
      if (p.visible) { p.scale.setScalar(cfg.puffSize * (0.3 + 0.7 * Math.sqrt(f))); p.material.opacity = 0.45 * (1 - f); }
    }

    // wind streaks: they stand still in the air, you fly past them
    const s = Math.max(surge, Math.min(1, (sp - cfg.streakFrom) / (cfg.streakFull - cfg.streakFrom)));
    streaks.visible = !wind && s > 0.02 && sp > 1;   // (standing still there is no direction to draw them in)
    if (streaks.visible) {
      streaks.material.opacity = s * cfg.streakOpacity;
      dir.set(vel.x, vel.y, vel.z).divideScalar(sp);
      side.set(-dir.z, 0, dir.x); if (side.lengthSq() < 1e-4) side.set(1, 0, 0); side.normalize();
      up.crossVectors(side, dir);
      const q = streaks.geometry.attributes.position.array, len = sp * cfg.streakLength;
      for (let k = 0; k < cfg.streakCount; k++) {
        st[3 * k] -= sp * dt; if (st[3 * k] < -cfg.streakReach) deal(k, false);
        const c = Math.cos(st[3 * k + 1]) * st[3 * k + 2], u = Math.sin(st[3 * k + 1]) * st[3 * k + 2];
        const x = eye.x + side.x * c + up.x * u, y = eye.y + side.y * c + up.y * u, z = eye.z + side.z * c + up.z * u;
        for (let e = 0; e < 2; e++) { const l = st[3 * k] + e * len; q[6 * k + 3 * e] = x + dir.x * l; q[6 * k + 3 * e + 1] = y + dir.y * l; q[6 * k + 3 * e + 2] = z + dir.z * l; }
      }
      streaks.geometry.attributes.position.needsUpdate = true;
    }
  }
  return { shot, update, tails, streaks, puffs };
}
