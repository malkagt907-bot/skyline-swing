// Sunny day for the city: re-colors what sky.js made (dome, fog, lights) from CONFIG.city.
// sky.js itself is untouched, so the arena keeps its sunset.

import * as THREE from 'three';
import { skyPanorama, panoramaSkyMaterial } from './realLook.js';

export function applySunnyDay(scene, cfg) {
  const sunDir = new THREE.Vector3(...cfg.sunDir).normalize();
  scene.traverse((o) => {
    const u = o.material && o.material.uniforms;
    if (u && u.top && u.horizon && u.sunDir) {   // the sky dome
      u.top.value.setHex(cfg.skyTop); u.horizon.value.setHex(cfg.skyHorizon);
      u.sun.value.setHex(cfg.sunColor); u.sunDir.value.copy(sunDir);
      if (cfg.skyPicture !== false) {   // painted sky picture all around (clouds included), like a VR game skybox
        const hz = '#' + cfg.fogColor.toString(16).padStart(6, '0');
        o.material = panoramaSkyMaterial(skyPanorama({ horizon: hz }), sunDir, cfg.sunColor, cfg.fogColor);
      }
    }
    if (o.isHemisphereLight) { o.color.setHex(cfg.shadeSky); o.groundColor.setHex(cfg.shadeGround); o.intensity = cfg.ambientIntensity; }
    if (o.isDirectionalLight) { o.color.setHex(cfg.sunColor); o.intensity = cfg.sunIntensity; o.position.copy(sunDir).multiplyScalar(100); }
  });
  if (scene.fog) { scene.fog.color.setHex(cfg.fogColor); scene.fog.near = cfg.fogNear; scene.fog.far = cfg.fogFar; }
  scene.background = new THREE.Color(cfg.fogColor);
}
