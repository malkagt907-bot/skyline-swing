// Your mark in the world: a tall soft light where you put it, and a sign with the way still to go that you see through the buildings.
// 2 draw calls while there is a mark, none without. The sign is only painted again when its number changes.
import * as THREE from 'three';
import { farText } from './mapCore.js';
import { PIN, pinShape } from './mapPicture.js';

export function createMarkBeam(scene, C) {
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 20, 1, true).translate(0, 0.5, 0), new THREE.ShaderMaterial({ transparent: true, forceSinglePass: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { color: { value: new THREE.Color(PIN) }, k: { value: 1 } },
    vertexShader: 'varying float up; varying float face; void main(){ up = position.y; vec4 p = modelViewMatrix * vec4(position, 1.0); face = abs(dot(normalize(normalMatrix * normal), normalize(p.xyz))); gl_Position = projectionMatrix * p; }',
    fragmentShader: 'varying float up; varying float face; uniform vec3 color; uniform float k; void main(){ gl_FragColor = vec4(mix(color, vec3(1.0, 0.85, 0.8), pow(face, 4.0) * 0.6), k * smoothstep(0.0, 0.8, face) * 0.42 * (1.0 - up * up)); }' }));
  const canvas = document.createElement('canvas'); canvas.width = 256; canvas.height = 256;
  const c = canvas.getContext('2d'), tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false })); sign.renderOrder = 5;
  beam.frustumCulled = false; beam.visible = sign.visible = false; scene.add(beam, sign);
  let shown = '', wait = 0;
  function paint(text) {
    shown = text; c.clearRect(0, 0, 256, 256); c.fillStyle = '#fff3d6'; pinShape(c, 128, 164, 60); c.fillStyle = PIN; pinShape(c, 128, 150, 47); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(128, 78, 19, 0, 7); c.fill();
    c.font = 'bold 58px "Arial Rounded MT Bold", ui-rounded, "Nunito", "Roboto", "Segoe UI", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    const w = c.measureText(text).width + 40; c.fillStyle = '#fff3d6'; c.beginPath(); c.roundRect(128 - w / 2, 176, w, 72, 30); c.fill(); c.fillStyle = '#4a2c17'; c.fillText(text, 128, 214); tex.needsUpdate = true;
  }
  /** Far under the city (in the lobby) there is nothing to see of it: the way there is through a portal. eye = your eyes in the world; ground = height of the ground when the mark does not know its own; menuOpen: the sign must not cover the board. */
  function update(dt, mark, eye, ground, menuOpen) {
    sign.material.depthTest = menuOpen;
    const foot = mark?.foot ?? ground; if (!mark || eye.y < foot - 50) { if (beam.visible) beam.visible = sign.visible = false; return; }
    const dx = mark.x - eye.x, dz = mark.z - eye.z, d = Math.hypot(dx, dz), near = Math.min(d, C.beamFar), s = d > 0.01 ? near / d : 0;   // farther than you can see: it stands in that direction
    const clear = Math.min(1, Math.max(0, (d - C.beamGone) / (C.beamFade - C.beamGone)));                                                  // you are there: it fades out
    beam.visible = sign.visible = clear > 0; if (!clear) return;
    const wide = Math.max(C.beamWide, near * C.beamThin); beam.position.set(eye.x + dx * s, foot, eye.z + dz * s); beam.scale.set(wide, C.beamTall, wide); beam.material.uniforms.k.value = clear;
    sign.position.set(eye.x + dx * s, eye.y + near * C.signUp, eye.z + dz * s); sign.scale.setScalar(near * C.signSize); sign.material.opacity = clear;
    wait -= dt; if (wait <= 0) { wait = 0.25; const t = farText(d); if (t !== shown) paint(t); }
  }
  return { update, beam, sign, get text() { return shown; } };
}
