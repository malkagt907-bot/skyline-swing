// Test arena rendering: floor + grid + instanced boxes (1 draw call for all boxes).
// Fake ambient occlusion is baked into vertex colors (darker toward the bottom of each box).

import * as THREE from 'three';
import { CONFIG } from '../config.js';

const PALETTE = [0xe8d5b7, 0xc9a27e, 0x9fb7c9, 0xd98c6c, 0x8fa98a, 0xb8a9c9];

export function buildArena(scene, boxes) {
  const size = CONFIG.arenaSize;

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2),
    new THREE.MeshLambertMaterial({ color: 0x5d6b73 }));
  scene.add(floor);

  const grid = new THREE.GridHelper(size, size / 4, 0x8796a0, 0x6f7d86);
  grid.position.y = 0.002;
  scene.add(grid);

  // Unit box with vertex-color AO gradient (bottom 55% brightness → top 100%).
  const geo = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const pos = geo.attributes.position;
  const ao = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const k = 0.55 + 0.45 * pos.getY(i);
    ao[i * 3] = ao[i * 3 + 1] = ao[i * 3 + 2] = k;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(ao, 3));

  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }), boxes.length);
  const m = new THREE.Matrix4(), c = new THREE.Color();
  boxes.forEach((b, i) => {
    m.makeScale(b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z);
    m.setPosition((b.min.x + b.max.x) / 2, b.min.y, (b.min.z + b.max.z) / 2);
    mesh.setMatrixAt(i, m);
    mesh.setColorAt(i, c.setHex(PALETTE[i % PALETTE.length]));
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingSphere();
  scene.add(mesh);

  // Speed references: dark floor bands wrapping each building + vertical pillars on street faces.
  const trims = [];
  for (const b of boxes) {
    const h = b.max.y - b.min.y;
    for (let y = 3.5; y < h - 0.5; y += 3.5) trims.push([b.min.x - 0.06, b.min.y + y, b.min.z - 0.06, b.max.x + 0.06, b.min.y + y + 0.35, b.max.z + 0.06]);
    for (let z = b.min.z + 3; z < b.max.z - 1; z += 6) {
      trims.push([b.min.x - 0.12, b.min.y, z, b.min.x, b.max.y, z + 0.5]);
      trims.push([b.max.x, b.min.y, z, b.max.x + 0.12, b.max.y, z + 0.5]);
    }
  }
  const trimMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0),
    new THREE.MeshLambertMaterial({ color: 0x3a3f4a }), trims.length);
  trims.forEach(([x0, y0, z0, x1, y1, z1], i) => {
    m.makeScale(x1 - x0, y1 - y0, z1 - z0);
    m.setPosition((x0 + x1) / 2, y0, (z0 + z1) / 2);
    trimMesh.setMatrixAt(i, m);
  });
  trimMesh.computeBoundingSphere();
  scene.add(trimMesh);
  return { floor, grid, mesh, trimMesh };
}
