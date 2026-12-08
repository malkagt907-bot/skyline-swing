// Sunset gradient sky dome + sun glow + lights + matching fog. One draw call, no textures.

import * as THREE from 'three';
import { CONFIG } from '../config.js';

export function buildSky(scene) {
  const sunDir = new THREE.Vector3(-0.6, 0.18, -0.78).normalize();

  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      top: { value: new THREE.Color(CONFIG.skyTop) },
      horizon: { value: new THREE.Color(CONFIG.skyHorizon) },
      sun: { value: new THREE.Color(CONFIG.sunColor) },
      sunDir: { value: sunDir },
    },
    vertexShader: /* glsl */`
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 top; uniform vec3 horizon; uniform vec3 sun; uniform vec3 sunDir;
      varying vec3 vDir;
      void main() {
        float h = clamp(vDir.y, 0.0, 1.0);
        vec3 col = mix(horizon, top, pow(h, 0.55));
        float s = max(dot(normalize(vDir), sunDir), 0.0);
        col += sun * (pow(s, 600.0) * 2.0 + pow(s, 12.0) * 0.35);
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(400, 24, 12), mat);
  dome.frustumCulled = false;
  dome.renderOrder = -1;
  scene.add(dome);

  scene.fog = new THREE.Fog(CONFIG.skyHorizon, CONFIG.fogNear, CONFIG.fogFar);
  scene.background = new THREE.Color(CONFIG.skyHorizon);

  scene.add(new THREE.HemisphereLight(0xbcc8ff, 0x6b4a3a, CONFIG.ambientIntensity));
  const sunLight = new THREE.DirectionalLight(CONFIG.sunColor, CONFIG.sunIntensity);
  sunLight.position.copy(sunDir).multiplyScalar(100);
  scene.add(sunLight);

  return { dome };
}
