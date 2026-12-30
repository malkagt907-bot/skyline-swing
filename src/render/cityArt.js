// Blender art for the city (CONFIG.city.art): loads each zone's .glb (Draco-compressed, vertex colours)
// and its baked shading pictures (ambient occlusion), and draws it with the soft cartoon material.
// Drawing only: collision is the generator's boxes (see world/artZones.js).

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { softLook } from './softLook.js';

const DRACO = 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/libs/draco/gltf/';
let loader = null;

export function loadCityArt(parent, zones, onDone) {
  if (!zones || !zones.length) return;
  if (!loader) {
    loader = new GLTFLoader();
    const draco = new DRACOLoader(); draco.setDecoderPath(DRACO);
    loader.setDRACOLoader(draco);
  }
  const texLoader = new THREE.TextureLoader();
  for (const z of zones) {
    loader.load(z.file, (gltf) => {
      gltf.scene.traverse((o) => {
        if (!o.isMesh) return;
        const aoFile = z.ao && z.ao[o.name];
        const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
        if (aoFile) {
          const t = texLoader.load(aoFile);
          t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.channel = 0;   // saved by Blender with the Standard (sRGB) view
          mat.map = t;   // baked shading multiplies the colours (direct sun too, like a painted picture)
        }
        o.material = softLook(mat, { key: 'art', rim: 0.18 });
        o.matrixAutoUpdate = false; o.updateMatrix();
      });
      parent.add(gltf.scene);
      if (onDone) onDone(z, gltf.scene);
    }, undefined, (e) => console.warn('city art: could not load', z.file, e));
  }
}
