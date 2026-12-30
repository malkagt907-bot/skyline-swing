// The game's own monkey hand (player-model branch, src/render/paw.js), closed round every thing you hold.
// node tools/cosmetics/hand.mjs <player-model folder> → tools/cosmetics/hand.json (used by build.py and the review page)
import fs from 'node:fs';
import path from 'node:path';
import { registerHooks } from 'node:module';
import { pathToFileURL } from 'node:url';

const PM = path.resolve(process.argv[2]), url = (f) => pathToFileURL(path.join(PM, f)).href;
registerHooks({ resolve(s, ctx, next) {
  if (s === 'three') return { url: pathToFileURL(path.resolve('vendor/three-0.170.0.module.min.js')).href, shortCircuit: true };
  if (s.startsWith('three/addons')) return { url: 'data:text/javascript,export const mergeGeometries = null', shortCircuit: true };
  return next(s, ctx);
} });
const ctx2d = new Proxy({}, { get: (_, k) => (k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : () => {}), set: () => true });
globalThis.document = { createElement: () => ({ getContext: () => ctx2d }) };       // the painted texture is not needed here
const THREE = await import('three');
const { buildSculptHand } = await import(url('src/render/paw.js'));
const { FINGERS } = await import(url('src/render/handSculpt.js'));
const { fingerPoints } = await import(url('src/render/handAnim.js'));
const { CONFIG } = await import(url('src/config.js'));

// What is in the fist: radius (cm) of the handle there. Hand space: wrist (0,0,0), fingers -Y, thumb +Z, palm -X.
const HELD = JSON.parse(fs.readFileSync('tools/cosmetics/held.json', 'utf8'));
const NAMES = ['index', 'middle', 'pinky', 'thumb'], MAX = { index: [1.3, 1.5, 0.95], middle: [1.35, 1.5, 0.95], pinky: [1.4, 1.5, 0.95], thumb: [1.0, 0.8, 0.8] };
const PALM = -0.0225, Y = -0.083, Z = 0.008;
const centre = (r) => [PALM - r, Y, Z];
/** Every joint bends until its bone touches the handle (a rod along Z). */
function wrap(r) {
  const [cx, cy] = centre(r), out = [];
  for (const n of NAMES) {
    const f = FINGERS[n], a = [0, 0, 0], thick = f.r.map((q) => q * (n === 'thumb' ? 0.6 : 0.97));
    const free = (j) => { const p = fingerPoints(n, a); for (let i = 0; i <= 8; i++) { const t = i / 8, x = p[j][0] + (p[j + 1][0] - p[j][0]) * t, y = p[j][1] + (p[j + 1][1] - p[j][1]) * t; if (Math.hypot(x - cx, y - cy) < r + thick[0] + (thick[1] - thick[0]) * (j + t) / 3) return false; } return true; };
    if (n === 'thumb') {                                    // lies over the outside of the handle
      a[0] = 1.7; a[1] = a[2] = 0; while (a[0] > -0.5 && free(0) && free(1) && free(2)) a[0] -= 0.01;
      a[0] += 0.01; a[1] = r < 0.03 ? 0.25 : 0.1; a[2] = a[1];
      if (a[0] > 1.7) a[0] = -0.5;                         // too thick to reach round: the thumb lies along it
    } else for (let j = 0; j < 3; j++) { a[j] = -0.2; while (a[j] < MAX[n][j] && free(j)) a[j] += 0.01; a[j] -= 0.01; }
    out.push(...a.map((q) => +q.toFixed(2)));
  }
  return out;
}
const hand = buildSculptHand(1, { fur: new THREE.Color(0x6d4634), skin: new THREE.Color(CONFIG.handSkin) }), g = hand.geometry, n = g.attributes.position.count, v = new THREE.Vector3();
const shot = (c) => {
  hand.setFingers(c, [0, 0, 0, 0]); hand.updateMatrixWorld(true); hand.skeleton.update();
  const out = [];
  for (let i = 0; i < n; i++) { hand.getVertexPosition(i, v); out.push(...v.toArray().map((q) => Math.round(q * 1e4))); }        // 0.1 mm
  return out;
};
// colours: fur over the wrist (longer on the back of the hand), skin below
const fur = new THREE.Color(0x6d4634), skin = new THREE.Color(CONFIG.handSkin), col = [], p = g.attributes.position, q = new THREE.Color();
for (let i = 0; i < n; i++) {
  const A = Math.atan2(p.getZ(i), p.getX(i)), edge = -0.016 - 0.034 * Math.max(0, Math.cos(A)) ** 1.5, hair = g.attributes.sway.getX(i) > 0;
  q.copy(skin).lerp(fur, hair ? 1 : THREE.MathUtils.smoothstep(p.getY(i), edge - 0.004, edge + 0.004)).multiplyScalar(g.attributes.color.getX(i));
  col.push(...q.toArray().map((x) => Math.round(Math.min(1, x) * 255)));                      // linear
}
const open = NAMES.flatMap((k) => CONFIG.handOpen[k]), poses = { open: shot(open) }, held = {};
for (const [name, h] of Object.entries(HELD)) {
  const r = h.r / 100, fingers = wrap(r); poses[name] = shot(fingers);
  // up: the arm is bent and the thing stands up in the fist. down: the arm hangs and the thing hangs from its handle
  held[name] = { arm: h.arm, turn: h.arm === 'up' ? [1.5708, 3.1416, 0] : [0, 3.1416, 0], at: centre(r).map((x) => +x.toFixed(4)), fingers };
}
fs.writeFileSync('tools/cosmetics/hand.json', JSON.stringify({ held, open, index: [...g.index.array], color: col, poses }));
console.log(n, 'points', g.index.count / 3, 'triangles', (fs.statSync('tools/cosmetics/hand.json').size / 1048576).toFixed(2), 'MB'); for (const k in held) console.log(k, held[k].fingers.join(' '));
