// City chunks: the map is cut into square pieces (CONFIG.city.chunkSize). Each piece gets its own
// instanced meshes, so the camera skips pieces outside the view, and pieces farther than the fog are
// hidden. A bigger city = more pieces; nothing else changes.

import * as THREE from 'three';

export function createChunks(size, chunkSize) {
  const n = Math.max(1, Math.ceil(size / chunkSize)), half = size / 2;
  const chunks = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    chunks.push({ x0: -half + i * chunkSize, z0: -half + j * chunkSize, x1: -half + (i + 1) * chunkSize, z1: -half + (j + 1) * chunkSize, lists: {}, group: new THREE.Group() });
  }
  const indexOf = (x, z) => {
    const i = Math.min(n - 1, Math.max(0, Math.floor((x + half) / chunkSize)));
    const j = Math.min(n - 1, Math.max(0, Math.floor((z + half) / chunkSize)));
    return i * n + j;
  };
  return {
    chunks,
    /** File an item (anything with min/max) under a list name, by its center. */
    add(kind, item) {
      const c = chunks[indexOf((item.min.x + item.max.x) / 2, (item.min.z + item.max.z) / 2)];
      (c.lists[kind] || (c.lists[kind] = [])).push(item);
    },
    /** factories[kind](items) → Object3D, built once per chunk. */
    build(parent, factories) {
      for (const c of chunks) {
        for (const kind in c.lists) if (factories[kind] && c.lists[kind].length) c.group.add(factories[kind](c.lists[kind]));
        parent.add(c.group);
      }
    },
    /** Hide pieces farther than viewDist (XZ distance from p to the piece). Returns visible count. */
    update(p, viewDist) {
      let vis = 0;
      for (const c of chunks) {
        const dx = Math.max(c.x0 - p.x, 0, p.x - c.x1), dz = Math.max(c.z0 - p.z, 0, p.z - c.z1);
        c.group.visible = dx * dx + dz * dz < viewDist * viewDist;
        if (c.group.visible) vis++;
      }
      return vis;
    },
  };
}
