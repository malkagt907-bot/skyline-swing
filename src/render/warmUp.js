// v95: no freezes in the middle of the game. Everything that will be drawn later (webs, stars, flashes, blood, smoke, weapons, the finest monkeys) is drawn once,
// very small and unseen, as soon as it is loaded: the graphics chip builds its programs and takes the models and pictures then, not at your first web shot or pull.
import * as THREE from 'three';

/** more = [{ geometry, material }]: things that are not in the scene yet. shapes = [{ mesh, list }]: meshes that change their shape later. Changes nothing you can see. */
export function warmDraw(renderer, scene, camera, more = [], shapes = []) {
  const was = [], add = new THREE.Group(), eye = camera.clone(false), zero = new THREE.Matrix4().makeScale(0, 0, 0), xr = renderer.xr.enabled, target = renderer.getRenderTarget(); eye.layers.enableAll(); eye.matrixAutoUpdate = true; eye.position.set(0, 2, 0);
  for (const x of more) add.add(new THREE.Mesh(x.geometry, x.material)); for (const s of shapes) for (const g of s.list) add.add(new THREE.Mesh(g, s.mesh.material)); add.scale.setScalar(0.001); scene.add(add);
  scene.traverse((o) => {
    if (o.isReflector) { was.push([o, o.visible, o.frustumCulled]); o.visible = false; return; }   // (the mirror draws the whole city again by itself)
    if (o.visible && !o.frustumCulled && !(o.isInstancedMesh && !o.count)) return; was.push([o, o.visible, o.frustumCulled, o.isInstancedMesh ? o.count : -1]); o.visible = true; o.frustumCulled = false;
    if (o.isInstancedMesh && !o.count) { o.setMatrixAt(0, zero); o.count = 1; }
  });
  renderer.xr.enabled = false;
  try {   // once as you see it, once as the mirror sees it (its colours are worked out differently: other programs)
    for (const own of [true, false]) { const t = new THREE.WebGLRenderTarget(16, 16); if (own) { t.isXRRenderTarget = true; t.texture.colorSpace = renderer.outputColorSpace; } renderer.setRenderTarget(t); renderer.render(scene, eye); renderer.setRenderTarget(null); t.dispose(); }
  } finally {
    renderer.setRenderTarget(target); renderer.xr.enabled = xr; scene.remove(add); for (const [o, seen, cull, n] of was) { o.visible = seen; o.frustumCulled = cull; if (n >= 0) o.count = n; }
  }
}
