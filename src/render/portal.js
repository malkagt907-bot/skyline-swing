// Portal visual: glowing ring + swirling disc + a label above it. No collision (you walk through).

import * as THREE from 'three';
import { portalMaterial } from './cityMaterials.js';

export function textPlane(text, w, h, { bg = '#1b2433', fg = '#ffe2b8', font = 'bold 84px system-ui, sans-serif' } = {}) {
  const cv = document.createElement('canvas');
  cv.width = 512; cv.height = Math.round(512 * h / w);
  const g = cv.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, cv.width, cv.height);
  g.fillStyle = fg; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, cv.width / 2, cv.height / 2);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, fog: false }));
}

export function createPortal(parent, portal, label, colors = [0x35d0ff, 0x7a3cff]) {
  const g = new THREE.Group();
  g.position.set(portal.x, portal.y, portal.z);
  if (portal.facing < 0) g.rotation.y = Math.PI;   // opening faces -z
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.22, 8, 32), new THREE.MeshBasicMaterial({ color: colors[0], fog: false }));
  ring.position.y = 2.4;
  const mat = portalMaterial(colors[0], colors[1]);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(2.05, 32), mat);
  disc.position.y = 2.4;
  const sign = textPlane(label, 5, 1.2);
  sign.position.set(0, 5.6, 0);
  g.add(ring, disc, sign);
  parent.add(g);
  return { group: g, update(t) { mat.uniforms.time.value = t; } };
}
