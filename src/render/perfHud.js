import { BUILD } from '../version.js';
// Perf HUD: fps, draw calls, triangles, physics ms.
// Desktop: a DOM overlay. VR: a small canvas panel on the left controller (wrist).
// Redraws only CONFIG.hudUpdateHz times per second (canvas upload is not free).

import * as THREE from 'three';
import { CONFIG } from '../config.js';

export function createPerfHud(domEl) {
  const canvas = document.createElement('canvas');
  canvas.width = 384; canvas.height = 272;   // v29: room for the mode line + speed ledger
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.099), new THREE.MeshBasicMaterial({ map: tex, fog: false }));
  panel.position.set(0, 0.07, 0.06);   // above the left controller, tilted toward the face
  panel.rotation.x = -0.7;

  let visible = CONFIG.hudVisibleByDefault;
  let frames = 0, acc = 0, physAcc = 0, fps = 0, physMs = 0;

  function setVisible(v) { visible = v; panel.visible = v; domEl.style.display = v ? 'block' : 'none'; }
  setVisible(visible);

  function update(frameDt, physicsMs, info, inXR, extra = '') {
    frames++; acc += frameDt; physAcc += physicsMs;
    if (acc < 1 / CONFIG.hudUpdateHz) return;
    fps = frames / acc; physMs = physAcc / frames;
    frames = 0; acc = 0; physAcc = 0;
    if (!visible) return;
    const calls = info.render.calls, tris = info.render.triangles;
    const lines = [
      `FPS ${fps.toFixed(0)}   ${BUILD}`,
      `draws ${calls}  tris ${(tris / 1000).toFixed(1)}k`,
      `physics ${physMs.toFixed(2)} ms`,
    ];
    // extra: a string or a function returning one ('\n' = more lines); a function is only called
    // when the HUD redraws (no strings built every frame)
    const ex = typeof extra === 'function' ? extra() : extra;
    if (ex) lines.push(...String(ex).split('\n'));
    if (inXR) {
      ctx.fillStyle = '#111820'; ctx.fillRect(0, 0, 384, 272);
      ctx.fillStyle = fps < 70 ? '#ff6b5b' : '#9cf59c';
      ctx.font = 'bold 22px monospace';
      lines.forEach((l, i) => ctx.fillText(l, 10, 30 + i * 34));
      tex.needsUpdate = true;
    } else {
      domEl.textContent = lines.join('\n');
    }
  }

  return { panel, update, setVisible, toggle: () => setVisible(!visible) };
}
