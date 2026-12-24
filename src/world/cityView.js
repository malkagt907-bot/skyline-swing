// v73: draws the test city (testCity.js). Everything is instanced boxes with baked shading: walls, dark bands and window columns, roof edges,
// pavements and road lines. Cut into squares of about 130 m, so what is behind you is not drawn. No textures.
import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { AVENUE, STREET, COLS, ROWS, START_Z, avenueX, streetZ, block } from './testCity.js';

const PALETTES = { left: [0x9fb7c9, 0xb8a9c9, 0x8aa0b8, 0xc9c3d6], middle: [0xe8d5b7, 0xc9a27e, 0xd98c6c, 0xe0b98f], right: [0x8fa98a, 0xc9b98a, 0xa9c0a0, 0xd6cfa8] };   // a colour family per side of town: you always know where you are
const CHUNK = 130;

function shadedBox() {   // unit box, darker toward its foot
  const g = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), p = g.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = 0.55 + 0.45 * p.getY(i);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
}
/** items: [x0, y0, z0, x1, y1, z1, colour?] → one instanced mesh per square of the city. */
function chunked(scene, items, geo, mat) {
  const by = new Map(), m = new THREE.Matrix4(), c = new THREE.Color();
  for (const q of items) { const k = `${Math.floor((q[0] + q[3]) / 2 / CHUNK)},${Math.floor((q[2] + q[5]) / 2 / CHUNK)}`; (by.get(k) || by.set(k, []).get(k)).push(q); }
  for (const list of by.values()) {
    const mesh = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach(([x0, y0, z0, x1, y1, z1, col], i) => { m.makeScale(x1 - x0, y1 - y0, z1 - z0); m.setPosition((x0 + x1) / 2, y0, (z0 + z1) / 2); mesh.setMatrixAt(i, m); if (col !== undefined) mesh.setColorAt(i, c.setHex(col)); });
    mesh.computeBoundingSphere(); scene.add(mesh);
  }
}

export function buildCity(scene, boxes) {
  const size = CONFIG.arenaSize;
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x565f69 })));
  const walls = [], dark = [], flat = [];
  boxes.forEach((b, i) => {
    const { x: x0, y: y0, z: z0 } = b.min, { x: x1, y: y1, z: z1 } = b.max, h = y1 - y0, mx = (x0 + x1) / 2, pal = PALETTES[mx < -52 ? 'left' : mx > 52 ? 'right' : 'middle'];
    walls.push([x0, y0, z0, x1, y1, z1, pal[(i * 7 + (i >> 2)) % pal.length]]);
    if (h < 6) return;
    for (let y = y0 + 3.5; y < y1 - 2; y += 3.5) dark.push([x0 - 0.06, y, z0 - 0.06, x1 + 0.06, y + 0.35, z1 + 0.06]);
    dark.push([x0 - 0.2, y1 - 0.8, z0 - 0.2, x1 + 0.2, y1 - 0.35, z1 + 0.2]);   // roof edge (well below the roof: it never gets in the way of your hands, and far roofs do not flicker)
    for (let z = z0 + 3; z < z1 - 1; z += 7) dark.push([x0 - 0.12, y0, z, x1 + 0.12, y1 - 0.8, z + 0.5]);        // one slab right through the house = the same column on both sides
    for (let x = x0 + 3; x < x1 - 1; x += 7) dark.push([x, y0, z0 - 0.12, x + 0.5, y1 - 0.8, z1 + 0.12]);
  });
  // pavements round the blocks, dashed middle lines (they show where the middle of the street is), zebra crossings
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const q = block(c, r); flat.push([q.x0 - 2.5, 0, q.z0 - 2.5, q.x1 + 2.5, 0.02, q.z1 + 2.5, 0x8c939b]); }
  const zEnd = block(0, ROWS - 1).z0, xEnd = block(COLS - 1, 0).x1;
  for (let k = -2; k <= 2; k++) for (let z = START_Z - 3; z > zEnd; z -= 8) {
    const f = (((START_Z - z) % (52 + STREET)) + 72) % 72; if (f < 48) flat.push([avenueX(k) - 0.18, 0, z - 4, avenueX(k) + 0.18, 0.02, z, 0xf0d890]);
  }
  for (let r = 1; r < ROWS; r++) {
    for (let x = -xEnd; x < xEnd; x += 8) { const f = (((x + xEnd) % 62) + 62) % 62; if (f < 38) flat.push([x, 0, streetZ(r) - 0.18, x + 4, 0.02, streetZ(r) + 0.18, 0xf0d890]); }
    for (let k = -2; k <= 2; k++) for (const s of [-1, 1]) for (let x = -AVENUE / 2 + 3.5; x < AVENUE / 2 - 3; x += 2) flat.push([avenueX(k) + x, 0, streetZ(r) + s * 10 - 1.5, avenueX(k) + x + 1, 0.02, streetZ(r) + s * 10 + 1.5, 0xdfe3e6]);
  }
  chunked(scene, walls, shadedBox(), new THREE.MeshLambertMaterial({ vertexColors: true }));
  chunked(scene, dark, new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), new THREE.MeshLambertMaterial({ color: 0x3a3f4a }));
  const quad = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 1, 0);
  chunked(scene, flat, quad, new THREE.MeshLambertMaterial({ polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  return { dark: dark.length, flat: flat.length };
}
