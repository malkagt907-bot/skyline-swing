// Test mirror: a standing mirror near the spawn so you can see your monkey (render only, no collision).
// It sees the head (MIRROR_LAYER) that first person hides. Costs one extra scene render while in view.
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { CONFIG } from '../config.js';
import { MIRROR_LAYER } from './playerModel.js';

export function buildMirror(scene) {
  const { x, z, width: w, height: h, size } = CONFIG.mirror;
  const group = new THREE.Group();
  group.position.set(x, 0, z);                       // faces +z (toward the spawn)
  const glass = new Reflector(new THREE.PlaneGeometry(w, h), {
    textureWidth: size, textureHeight: Math.round(size * h / w), color: 0xc8c8c8,
  });
  glass.position.y = h / 2 + 0.05;
  glass.camera.layers.enable(MIRROR_LAYER);          // the mirror sees your head
  group.add(glass);
  // wooden frame + back + feet (back = a box behind the glass so the mirror is solid from behind)
  const wood = new THREE.MeshLambertMaterial({ color: 0x8a5a2b });
  const bar = (bw, bh, bd, px, py, pz) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), wood);
    m.position.set(px, py, pz); group.add(m);
  };
  const t = 0.08;
  bar(w + 2 * t, t, 0.1, 0, h + 0.05 + t / 2, -0.03);   // top
  bar(w + 2 * t, t, 0.1, 0, 0.05 - t / 2 + 0.04, -0.03); // bottom
  bar(t, h + 2 * t, 0.1, -(w + t) / 2, h / 2 + 0.05, -0.03);
  bar(t, h + 2 * t, 0.1, (w + t) / 2, h / 2 + 0.05, -0.03);
  bar(w, h, 0.03, 0, h / 2 + 0.05, -0.06);             // back
  scene.add(group);
  return group;
}
