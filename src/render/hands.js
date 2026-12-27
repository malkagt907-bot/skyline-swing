// Hand visuals: collider sphere (wireframe, shows the 'physics hand') + aim line per hand.
// With CONFIG.playerModel on, the monkey hands (playerModel.js) replace the spheres; aim lines stay.
// Everything pre-allocated; per-frame work only writes positions.

import * as THREE from 'three';
import { CONFIG } from '../config.js';

const AIM_LEN = 3;
const COL_IDLE = new THREE.Color(0xffffff), COL_TRIGGER = new THREE.Color(0xff8a3d), COL_GRIP = new THREE.Color(0x4dd2ff);

export function createHandViews(scene, rigGroup, hands) {
  const M = CONFIG.features?.aimMark && !CONFIG.v27Mode ? CONFIG.featureValues.aimMark : null, own = M ? [new THREE.Color(M.markLeft), new THREE.Color(M.markRight)] : null;   // v77: each hand's aim line has the color of its mark
  const views = hands.map(() => {
    const sphere = new THREE.Mesh(
      new THREE.IcosahedronGeometry(CONFIG.handRadius, 1),
      new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true }));
    scene.add(sphere);

    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
    const line = new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: 0xffffff }));
    line.frustumCulled = false;
    scene.add(line);
    return { sphere, line };
  });

  /** at[i] = what this hand's line ends on (a loose weapon), or null: a short line ahead. */
  function update(handWorld, at = null) {
    hands.forEach((h, i) => {
      const v = views[i];
      v.line.visible = h.connected && !(at && at[i] === false);   // false = it holds a monkey: no line through its body (v91)
      v.sphere.visible = h.connected && !CONFIG.playerModel;
      if (!h.connected) return;
      v.sphere.position.set(handWorld[i].x, handWorld[i].y, handWorld[i].z);
      v.sphere.material.color.copy(h.gripDown ? COL_GRIP : h.triggerDown ? COL_TRIGGER : COL_IDLE);
      const p = v.line.geometry.attributes.position;
      p.setXYZ(0, h.aimOrigin.x, h.aimOrigin.y, h.aimOrigin.z);
      p.setXYZ(1, h.aimOrigin.x + h.aimDir.x * AIM_LEN, h.aimOrigin.y + h.aimDir.y * AIM_LEN, h.aimOrigin.z + h.aimDir.z * AIM_LEN);
      if (at && at[i]) p.setXYZ(1, at[i].p.x, at[i].p.y, at[i].p.z);
      p.needsUpdate = true;
      v.line.material.color.copy(h.triggerDown ? COL_TRIGGER : own ? own[i] : COL_IDLE);
    });
  }

  return { update };
}
