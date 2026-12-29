// v103: the muzzle flash goes out again. In v102 it stayed on after the first shot: its length had the same name as a counter inside update().
import test from 'node:test'; import assert from 'node:assert/strict';
import * as THREE from '../vendor/three-0.170.0.module.min.js'; import { createFx } from '../src/weapons/fx.js'; import { WEAPONS as SPECS } from '../src/weapons/specs.js'; import { CONFIG } from '../src/config.js';
const ctx = new Proxy({}, { get: (o, k) => (k in o ? o[k] : () => ({ addColorStop() {}, width: 10 })), set: (o, k, v) => ((o[k] = v), true) }); globalThis.document ??= { createElement: () => ({ getContext: () => ctx, width: 0, height: 0 }) };
function shots(W, flash) {
  const scene = new THREE.Scene(), fx = createFx(THREE, scene, { models: new Proxy({}, { get: () => new THREE.BoxGeometry(0.1, 0.1, 0.1) }), mat: new THREE.MeshBasicMaterial(), flash }), H = { W, p: { x: 0, y: 1, z: 0 }, q: { x: 0, y: 0, z: 0, w: 1 }, swing: 0, recoil: 0 }, combat = { npcs: [], shots: [], items: [], peels: [], bodies: null };
  const lit = () => { let n = 0; scene.traverse((m) => { if (m.visible && m.isMesh && m.t !== undefined && m.muzzle) n++; }); return n; }, seen = [];
  const run = (sec) => { for (let i = 0; i < sec * 72; i++) { fx.update(1 / 72, combat, [H, H]); seen.push(lit()); } };
  run(0.5); const before = Math.max(...seen); seen.length = 0; fx.on({ type: 'shoot', hand: H, W, at: { x: 0, y: 1, z: 0 }, dir: { x: 0, y: 0, z: -1 } }); run(0.03); const during = Math.max(...seen); seen.length = 0; run(0.12); seen.length = 0; run(2); return { before, during, after: Math.max(...seen) };
}
test('every gun: no flash before a shot, one while shooting, none afterwards', () => { const guns = Object.entries(SPECS).filter(([, W]) => W.flash && W.muzzle); assert.ok(guns.length > 5, String(guns.length)); for (const [k, W] of guns) for (const f of [0, CONFIG.featureValues.shotFlow.flashFor]) assert.deepEqual(shots(W, f), { before: 0, during: 1, after: 0 }, k + ' ' + f); });
