// Web visuals: rope line (sags when slack, straight when taut), anchor splat, aim reticle,
// and a quick "miss" strand that retracts. All pre-allocated, no per-frame allocation.

import * as THREE from 'three';
import { CONFIG } from '../config.js';

const SEG = 12;
const MISS_TIME = 0.18;

export function createWebViews(scene) {
  const make = () => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((SEG + 1) * 3), 3));
    const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0xf4f4f4 }));
    line.frustumCulled = false; line.visible = false;
    scene.add(line);

    const splat = new THREE.Mesh(new THREE.IcosahedronGeometry(0.18, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    splat.visible = false;
    scene.add(splat);

    const reticle = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0x5cff8a, fog: false, depthTest: false }));
    reticle.renderOrder = 10; reticle.visible = false;
    scene.add(reticle);

    const missGeo = new THREE.BufferGeometry();
    missGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
    const miss = new THREE.Line(missGeo, new THREE.LineBasicMaterial({ color: 0xbbbbbb }));
    miss.frustumCulled = false; miss.visible = false;
    scene.add(miss);
    return { line, splat, reticle, miss, missT: 0, missDir: new THREE.Vector3() };
  };
  const views = [make(), make()];

  /** Start the retracting miss strand for hand i. */
  function showMiss(i, dir) {
    views[i].missT = MISS_TIME;
    views[i].missDir.set(dir.x, dir.y, dir.z);
  }

  /**
   * webs[i], hands[i], handWorld[i] = {x,y,z} world hand pos, targets[i] = hit or null (aim preview),
   * eye = camera world position (to size the reticle).
   */
  function update(dt, webs, handWorld, targets, eye) {
    for (let i = 0; i < 2; i++) {
      const v = views[i], w = webs[i], h = handWorld[i];

      // Rope
      v.line.visible = v.splat.visible = w.active;
      if (w.active) {
        const ax = w.visualAnchor.x, ay = w.visualAnchor.y, az = w.visualAnchor.z;
        const dx = ax - h.x, dy = ay - h.y, dz = az - h.z;
        const d = Math.hypot(dx, dy, dz);
        const sag = w.taut ? 0 : Math.min(4, Math.max(0, w.length - d) * CONFIG.webSag + 0.05 * d * CONFIG.webSag);
        const p = v.line.geometry.attributes.position;
        for (let k = 0; k <= SEG; k++) {
          const t = k / SEG;
          p.setXYZ(k, h.x + dx * t, h.y + dy * t - sag * 4 * t * (1 - t), h.z + dz * t);
        }
        p.needsUpdate = true;
        v.splat.position.set(ax, ay, az);
      }

      // Aim reticle (only when this hand has no web)
      const tg = targets[i];
      v.reticle.visible = !w.active && !!tg;
      if (v.reticle.visible) {
        v.reticle.position.set(tg.point.x, tg.point.y, tg.point.z);
        const de = Math.hypot(tg.point.x - eye.x, tg.point.y - eye.y, tg.point.z - eye.z);
        v.reticle.scale.setScalar(Math.max(0.04, de * 0.008));
      }

      // Miss strand: shoots out then retracts
      if (v.missT > 0) {
        v.missT -= dt;
        const f = Math.max(0, v.missT / MISS_TIME);
        const L = CONFIG.webMaxRange * 0.5 * Math.sin(f * Math.PI);
        const p = v.miss.geometry.attributes.position;
        p.setXYZ(0, h.x, h.y, h.z);
        p.setXYZ(1, h.x + v.missDir.x * L, h.y + v.missDir.y * L, h.z + v.missDir.z * L);
        p.needsUpdate = true;
        v.miss.visible = true;
      } else v.miss.visible = false;
    }
  }

  return { update, showMiss };
}
