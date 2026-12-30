// Draws the cosmetics in the mall: all of them in one BatchedMesh (one draw call), near ones as the full model, further ones as lighter copies (tools/cosmeticsFar.py).
// Also the shop dummies, name plates, buttons, boards, the ring under what is in your bag or on you, and the name over the thing you point at. The rules are in closet.js, the mirror is mirror.js.
import { inTurn } from '../../turns.js';
import { marked } from '../../marks.js';
import { WARES } from './wares.js';
import { MALL, LOBBY } from './plan.js';
import { PLACES, dummyOf, pose, ware } from './goods.js';
import { BAG } from './closet.js';
import { mirror } from './mirror.js';
const file = (name) => new URL(`../../../assets/cosmetics/${name}`, import.meta.url), FONT = '"Trebuchet MS", "Segoe UI", sans-serif';
/** From how far which model is drawn (m): full model, light copy, very light copy, and nothing beyond. */
export const NEAR = { full: 2.6, mid: 8, off: 58, most: 7, dummy: 5 };
/** Models of a .glb by name: { pos, nor (n x 4), uv, col (n x 4), idx } + the picture. Only what this file uses: one mesh = one part. PURE. */
export function readGlb(buf) {
  const d = new DataView(buf), n = d.getUint32(12, true), j = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, n))), at = 28 + n, KIND = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, SIZE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
  const get = (i, out) => { const a = j.accessors[i], v = j.bufferViews[a.bufferView], K = KIND[a.componentType], k = SIZE[a.type], step = (v.byteStride || k * K.BYTES_PER_ELEMENT) / K.BYTES_PER_ELEMENT, src = new K(buf.slice(at + (v.byteOffset || 0) + (a.byteOffset || 0), at + (v.byteOffset || 0) + v.byteLength)); if (step === k && !out) return src.slice(0, a.count * k); const w = out || k, r = new K(a.count * w); for (let q = 0; q < a.count; q++) for (let c = 0; c < k; c++) r[q * w + c] = src[q * step + c]; return r; };
  const models = {}; for (const node of j.nodes) { if (node.mesh === undefined) continue; const p = j.meshes[node.mesh].primitives[0], A = p.attributes; models[node.name] = { pos: get(A.POSITION), nor: get(A.NORMAL, 4), uv: get(A.TEXCOORD_0), col: get(A.COLOR_0), idx: get(p.indices) }; }
  const im = j.images[0], v = j.bufferViews[im.bufferView]; return { models, picture: new Blob([new Uint8Array(buf, at + (v.byteOffset || 0), v.byteLength)], { type: im.mimeType }) };
}
/** The lighter copies: [{ name: model }, ...], same shape as above. PURE. */
export function readFar(buf) {
  const n = new DataView(buf).getUint32(0, true), j = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), b = 4 + n;
  return j.levels.map((lev) => Object.fromEntries(Object.entries(lev).map(([name, { v, i, at, min, max }]) => { const q = new Int16Array(buf.slice(b + at, b + at + v * 8)), pos = new Float32Array(v * 3), o = b + at + v * 8; for (let k = 0; k < v; k++) for (let c = 0; c < 3; c++) pos[k * 3 + c] = min[c] + ((q[k * 4 + c] / 32767 + 1) / 2) * (max[c] - min[c]); return [name, { pos, nor: new Int8Array(buf.slice(o, o + v * 4)), uv: new Uint16Array(buf.slice(o + v * 4, o + v * 8)), col: Uint16Array.from(new Uint8Array(buf, o + v * 8, v * 4), (x) => x * 257), idx: new Uint16Array(buf.slice(o + v * 12, o + v * 12 + i * 2)) }]; })));
}
/** Name plates of all stands in one mesh; a chosen one turns golden. */
function plates(THREE, stands) {
  const N = 7, W = 2048, H = 1024, cw = 288, ch = 64, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.fillStyle = '#4a2c18';
  WARES.forEach((w, i) => { let s = 42; do x.font = `900 ${s}px ${FONT}`; while (x.measureText(w.title).width > cw - 22 && --s > 20); x.fillText(w.title, (i % N) * cw + cw / 2, Math.floor(i / N) * ch + ch / 2 + 2, cw - 18); });
  const pos = [], uv = [], idx = []; stands.forEach((s, k) => { const i = WARES.findIndex((w) => w.name === s.item), a = Math.cos(s.tag.ry), b = Math.sin(s.tag.ry), h = Math.min(0.19, s.tag.w * (ch / cw)), u0 = (i % N) * cw, v0 = Math.floor(i / N) * ch; for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(s.tag.x + (a * p * s.tag.w) / 2 + b * 0.012, s.tag.y + (q * h) / 2, s.tag.z - (b * p * s.tag.w) / 2 + a * 0.012); uv.push((u0 + (p + 1) / 2 * cw) / W, 1 - (v0 + (1 - q) / 2 * ch) / H); } idx.push(k * 4, k * 4 + 1, k * 4 + 2, k * 4, k * 4 + 2, k * 4 + 3); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(stands.length * 12).fill(255), 3, true)); g.setIndex(idx); g.computeBoundingSphere();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t, vertexColors: true })); m.name = 'cosmetic names'; return m;
}
/** The board that floats over the thing you point at. */
function board(THREE) {
  const c = document.createElement('canvas'); c.width = 640; c.height = 200; const x = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 0.35), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false })); m.renderOrder = 20; m.visible = false; m.name = 'cosmetic title';
  let now = ''; m.say = (title, on, hint) => { const k = title + hint; if (k === now) return; now = k; x.clearRect(0, 0, 640, 200); x.fillStyle = on ? '#2f7a3e' : '#7d4a26'; x.strokeStyle = '#fff4d8'; x.lineWidth = 10; x.beginPath(); x.roundRect(8, 8, 624, 184, 40); x.fill(); x.stroke(); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#ffffff'; x.font = `900 66px ${FONT}`; x.fillText(title, 320, 76, 580); x.fillStyle = '#ffe08a'; x.font = `900 40px ${FONT}`; x.fillText(hint, 320, 146, 580); t.needsUpdate = true; };
  return m;
}
/** The three boards upstairs (bag, wardrobe, desk) in one picture, painted again when something changes. */
function boards(THREE, fit, closet) {
  const W = 2048, H = 1024, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), pos = [], uv = [], idx = [], INK = '#4a2c18', NAME = { hat: 'HAT', face: 'FACE', badge: 'BADGE', neck: 'NECK', back: 'BACK', shoulder: 'SHOULDER', waist: 'WAIST', tail: 'TAIL', wrist: 'WRIST', finger: 'RING', held: 'HAND' };
  fit.boards.forEach((s, k) => { const a = Math.cos(s.ry), b = Math.sin(s.ry), [X, Y, w, h] = s.cell; for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(s.x + (a * p * s.w) / 2, s.y + (q * s.h) / 2, s.z - (b * p * s.w) / 2); uv.push((X + ((p + 1) / 2) * w) / W, 1 - (Y + ((1 - q) / 2) * h) / H); } idx.push(k * 4, k * 4 + 1, k * 4 + 2, k * 4, k * 4 + 2, k * 4 + 3); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeBoundingSphere(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t })); m.name = 'mall boards';
  const say = (s, X, Y, size, width, col = INK, al = 'center') => { x.font = `900 ${size}px ${FONT}`; x.textAlign = al; x.fillStyle = col; x.fillText(s, X, Y, width); }, pay = () => (closet.sum() ? String(closet.sum()) : 'FREE');
  m.paint = () => {
    x.textBaseline = 'middle'; x.fillStyle = '#fff8e8'; x.fillRect(0, 0, W, H);
    x.fillStyle = '#d9583f'; x.fillRect(0, 0, 1536, 104); say(`YOUR BAG   ${closet.bag.length} / ${BAG}`, 768, 55, 72, 1400, '#ffffff'); say(closet.bag.length ? 'Press a button: try it on and look in the mirror' : 'Empty. Press the buttons in the shops to fill it', 768, 146, 46, 1480); say(closet.words, 768, 212, 46, 1480, '#2f7a3e');
    x.fillStyle = '#2f9d98'; x.fillRect(1536, 0, 512, 96); say('CHECK OUT', 1792, 50, 62, 480, '#ffffff'); say(`Things: ${closet.bag.length}`, 1792, 158, 56, 470); say(`Price: ${closet.bag.length ? pay() : '-'}`, 1792, 236, 56, 470); say(closet.words || 'Take what is in your bag', 1792, 326, 36, 490, '#2f7a3e'); say(`Yours: ${closet.owned.length} of ${WARES.length}`, 1792, 390, 36, 470, '#8a6a50');
    x.fillStyle = '#3f9a45'; x.fillRect(1536, 440, 256, 72); say('KEEP ALL', 1664, 478, 46, 240, '#ffffff'); x.fillStyle = '#cc4630'; x.fillRect(1792, 440, 256, 72); say('PUT BACK', 1920, 478, 46, 240, '#ffffff');
    [...PLACES, 'off'].forEach((p, i) => { const X = i < 6 ? 0 : 768, Y = 256 + (i % 6) * 128; x.fillStyle = i % 2 ? '#efe6fb' : '#fbf6ff'; x.fillRect(X + 4, Y + 3, 760, 122); if (p === 'off') { say('TAKE ALL OFF', X + 400, Y + 66, 50, 480, '#cc4630'); return; } const n = closet.look()[p], own = closet.owned.filter((q) => ware(q).place === p).length; say(NAME[p] + (own ? `  (${own})` : ''), X + 384, Y + 34, 34, 480, '#7a59b8'); say(n ? ware(n).title + (closet.trying[p] ? ' (trying)' : '') : own ? 'nothing on' : 'nothing yet', X + 384, Y + 84, 44, 480, n ? INK : '#b3a294'); });
    t.needsUpdate = true;
  }; m.paint(); closet.onChange.push(m.paint); return m;
}
/** The plates COMING SOON at all free places. */
function soonPlates(THREE, list) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 96; const x = c.getContext('2d'), pos = [], uv = [], idx = []; x.fillStyle = '#fff1c4'; x.fillRect(0, 0, 512, 96); x.fillStyle = '#c2493a'; x.font = `900 62px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('COMING SOON', 256, 51, 480);
  list.forEach((s, k) => { const a = Math.cos(s.ry), b = Math.sin(s.ry); for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(s.x + (a * p * s.w) / 2, s.y + (q * s.h) / 2, s.z - (b * p * s.w) / 2); uv.push((p + 1) / 2, (q + 1) / 2); } idx.push(k * 4, k * 4 + 1, k * 4 + 2, k * 4, k * 4 + 2, k * 4 + 3); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeBoundingSphere(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t })); m.name = 'coming soon'; return m;
}
/** All buttons: caps that go in when you press, colour = state. Only the ones near you are drawn. */
function buttons(THREE, all, closet) {
  const root = new THREE.Group(), N = 48, C = new THREE.Color(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), V = new THREE.Vector3(), Z = new THREE.Vector3(), cyl = (r0, r1, h, n) => new THREE.CylinderGeometry(r0, r1, h, n).rotateX(Math.PI / 2).translate(0, 0, h / 2);
  const light = (q) => { q.onBeforeCompile = (s) => { s.vertexShader = 'varying vec3 vB;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vB = normal;'); s.fragmentShader = 'varying vec3 vB;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= 0.78 + 0.30 * max(0.0, dot(normalize(vB), normalize(vec3(-0.2, 0.75, 0.7))));'); }; return q; }, inst = (g, c) => { const m = new THREE.InstancedMesh(g, light(new THREE.MeshBasicMaterial({ color: c })), N); m.frustumCulled = false; m.count = 0; root.add(m); return m; };
  const collar = inst(cyl(1.12, 1.25, 0.3, 18), 0x5a4030), cap = inst(cyl(0.8, 0.95, 0.75, 18), 0xffffff), arrow = inst(cyl(0.95, 1.1, 0.75, 3).rotateZ(-Math.PI / 6), 0xffffff), COL = { new: 0xe0533d, bag: 0x46b04e, mine: 0x3f8fd4, worn: 0xffc21a, none: 0xb9ada0 }, push = new Map(); root.name = 'mall buttons';
  root.press = (q) => push.set(q, 1);
  root.step = (eye, dt, T) => { let a = 0, b = 0, c = 0; for (const q of all) { const k = q.btn; if (Math.abs(k.x - eye.x) > 11 || Math.abs(k.z - eye.z) > 11 || Math.abs(k.y - eye.y) > 4 || a >= N) continue; let p = push.get(q) || 0; if (p) { p = Math.max(0, p - dt * 4); if (p) push.set(q, p); else push.delete(q); } const r = k.r * (T === q ? 1.14 : 1), col = q.act ? q.col : q.kind === 'slot' ? (!q.item ? COL.none : closet.isTried(q.item) ? COL.worn : COL.new) : COL[closet.state(q.item)];
      Q.setFromEuler(E.set(k.flat ? -Math.PI / 2 : 0, k.ry, 0)); collar.setMatrixAt(a, M.compose(V.set(k.x, k.y, k.z), Q, Z.set(r, r, r))); a++; const deep = 1 - 0.45 * Math.sin(Math.min(1, p) * Math.PI); if (k.dir) { Q.multiply(new THREE.Quaternion().setFromAxisAngle(V.set(0, 0, 1), k.dir > 0 ? 0 : Math.PI)); arrow.setMatrixAt(c, M.compose(V.set(k.x, k.y, k.z), Q, Z.set(r, r, r * deep))); arrow.setColorAt(c, C.set(col)); c++; } else { cap.setMatrixAt(b, M.compose(V.set(k.x, k.y, k.z), Q, Z.set(r, r, r * deep))); cap.setColorAt(b, C.set(col)); b++; } }
    collar.count = a; cap.count = b; arrow.count = c; for (const m of [collar, cap, arrow]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } };
  return root;
}
/** data = w.data.lobby. Sets data.loading = false when the models are there; data.hint = the word for pressing ("Click", in VR "Trigger"). */
export function cosmetics(THREE, room, view, data) {
  const { stands, closet, fit } = data, root = new THREE.Group(), all = [...stands, ...fit.slots]; root.name = 'cosmetics'; room.add(root); data.hint = data.hint || 'Click'; data.loading = true;
  const names = plates(THREE, stands), sign = board(THREE), keys = buttons(THREE, [...all, ...fit.buttons], closet), GOLD = [255, 196, 40], GREEN = [150, 226, 140]; const panels = boards(THREE, fit, closet); root.add(names, sign, keys, panels, soonPlates(THREE, fit.soon)); data.pressed = (q) => keys.press(q);
  const ring = new THREE.InstancedMesh(new THREE.TorusGeometry(1, 0.075, 8, 40).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff }), all.length); ring.name = 'cosmetic rings'; ring.count = 0; ring.frustumCulled = false; root.add(ring);
  const C = new THREE.Color(), M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), O = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), Z = new THREE.Vector3(), eye = new THREE.Vector3(), put = (s, turn = 0, k = 1) => { const a = s.at, c = Math.cos(turn), n = Math.sin(turn), dx = (a.x - s.x) * k, dz = (a.z - s.z) * k; return M.compose(V.set(s.x + c * dx + n * dz, s.y + (a.y - s.y) * k, s.z - n * dx + c * dz), Q.setFromEuler(E.set(0, a.ry + turn, 0)), Z.setScalar(a.s * k)); };
  let mesh = null, ids = null, level = null, held = -1, turn = 0, spin = 0;
  function mark() {
    const col = names.geometry.attributes.color; let n = 0; const on = (s, i, c, hex) => { const r = s.kind === 'wall' ? Math.min(0.42, Math.max(0.3, s.r)) : s.kind === 'hero' ? 0.62 : s.kind === 'slot' ? 0.24 : 0.5; ring.setMatrixAt(n, M.compose(V.set(s.x, s.y + 0.035, s.z), Q.identity(), Z.set(r, 0.6, s.kind === 'wall' ? Math.min(r, 0.32) : r))); ring.setColorAt(n++, C.set(hex)); };
    stands.forEach((s, i) => { const q = closet.state(s.item), c = q === 'worn' ? GOLD : q === 'bag' ? GREEN : [255, 255, 255]; for (let k = 0; k < 4; k++) col.array.set(c, (i * 4 + k) * 3); if (q === 'worn' || q === 'bag') on(s, i, c, q === 'worn' ? 0xffc21a : 0x46b04e); }); fit.slots.forEach((s, i) => { if (s.item && closet.isTried(s.item)) on(s, i, GOLD, 0xffc21a); });
    col.needsUpdate = true; ring.count = n; ring.instanceMatrix.needsUpdate = true; if (ring.instanceColor) ring.instanceColor.needsUpdate = true;
    fit.slots.forEach((s, j) => { if (s.item) { const q = pose(s.item, 0.5, 0.56, 0.5, true), a = Math.cos(s.ry), b = Math.sin(s.ry); s.at = { x: s.x + a * q.x + b * q.z, y: s.y + q.y, z: s.z - b * q.x + a * q.z, ry: s.ry + q.ry, s: q.s }; } if (mesh) { const i = stands.length + j; mesh.setVisibleAt(i, !!s.item); if (s.item) { mesh.setGeometryIdAt(i, ids[1][s.item]); level[i] = 1; mesh.setMatrixAt(i, put(s)); } } });
  } mark(); closet.onChange.push(mark);
  const dummies = stands.map((s, i) => ({ i, kind: dummyOf(ware(s.item).place), at: ware(s.item).at })).filter((d) => d.kind), dummyAt = (d, m) => M2.multiplyMatrices(m, O.makeTranslation(-d.at[0], -d.at[1], -d.at[2]));
  const geometry = (m) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(m.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(m.nor, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(m.uv, 2, true)); g.setAttribute('color', new THREE.BufferAttribute(m.col, 4, true)); g.setIndex(new THREE.BufferAttribute(m.idx, 1)); return g; };

  const order = all.map((_, i) => i), dist = new Float32Array(all.length), texture = async (blob) => { const t = new THREE.Texture(await createImageBitmap(blob)); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; return t; };
  // 15 MB that only the mall needs: with data.lazy they are loaded when data.wake() is called (src/city/inGame.js: the first time you come down here)
  let woken = false; data.wake = () => { if (woken) return; woken = true; inTurn('mall', () => Promise.all(['cosmetics.glb', 'cosmetics-far.bin', 'monkey-shop.bin'].map((f) => fetch(marked(file(f))).then((r) => { if (!r.ok) throw new Error(f + ' ' + r.status); return r.arrayBuffer(); })))).then(async ([a, b, c]) => {
    const { models, picture } = readGlb(a), sets = [models, ...readFar(b)], shop = readFar(c), map = await texture(picture), parts = [...sets.flatMap((s) => WARES.map((w) => s[w.name])), ...[1, 2].flatMap((l) => Object.values(shop[l]))];
    // same soft bright light as the lobby: sky from above, warm floor from below, a little sun from the front. Colour alpha 0 = plain, without the picture.
    const mat = new THREE.ShaderMaterial({ vertexColors: true, uniforms: { map: { value: map } },
      vertexShader: /* glsl */`#include <common>
        #include <batching_pars_vertex>
        varying vec4 vC; varying vec3 vN; varying vec3 vV; varying vec2 vT;
        void main() {
          #include <batching_vertex>
          vec4 w = modelMatrix * batchingMatrix * vec4(position, 1.0); vN = normalize(mat3(batchingMatrix) * normal); vC = color; vT = uv; vV = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: /* glsl */`uniform sampler2D map; varying vec4 vC; varying vec3 vN; varying vec3 vV; varying vec2 vT;
        void main() { vec3 n = normalize(vN), v = normalize(vV); vec3 l = mix(vec3(0.62, 0.55, 0.50), vec3(1.0, 1.0, 1.02), n.y * 0.5 + 0.5) + vec3(0.30, 0.27, 0.22) * max(0.0, dot(n, normalize(v + vec3(0.0, 0.7, 0.0)))); float shine = pow(max(0.0, dot(n, normalize(v + vec3(0.25, 0.9, 0.2)))), 36.0) * 0.16 * vC.a;
          gl_FragColor = linearToOutputTexel(vec4(mix(vec3(1.0), texture2D(map, vT).rgb, vC.a) * vC.rgb * l + shine, 1.0)); }` });
    mesh = new THREE.BatchedMesh(all.length + dummies.length, parts.reduce((n, m) => n + m.pos.length / 3, 0), parts.reduce((n, m) => n + m.idx.length, 0), mat); mesh.name = 'cosmetics'; mesh.frustumCulled = false;
    const reg = (s) => Object.fromEntries(Object.entries(s).map(([n, m]) => [n, mesh.addGeometry(geometry(m))])); ids = sets.map((s) => reg(Object.fromEntries(WARES.map((w) => [w.name, s[w.name]])))); ids.shop = [reg(shop[1]), reg(shop[2])];
    level = all.map((s) => { mesh.addInstance(ids[2][s.item || WARES[0].name]); return 2; }); stands.forEach((s, i) => mesh.setMatrixAt(i, put(s))); for (const d of dummies) { d.id = mesh.addInstance(ids.shop[1][d.kind]); d.level = 1; mesh.setMatrixAt(d.id, dummyAt(d, put(stands[d.i]))); } mark(); root.add(mesh);
    const jpg = new DataView(c).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(c, 4, jpg))).pic; mirror(THREE, room, view, data, { geometry, full: models, monkey: shop[0], boards: panels, map, skin: await texture(new Blob([new Uint8Array(c, 4 + jpg + head.at, head.n)], { type: 'image/jpeg' })) }); data.loading = false;
  }).catch((e) => { data.loading = false; data.error = String(e && e.stack || e); console.warn('cosmetics: ' + e); }); }; if (!data.lazy) data.wake();

  const SAY = { new: (h) => h + ': put it in your bag', bag: (h) => 'In your bag · ' + h + ': put back', mine: (h) => 'Yours · ' + h + ': wear it', worn: (h) => 'You wear it · ' + h + ': take off' }, byStand = new Map(dummies.map((d) => [d.i, d]));
  view.onFrame((t, dt, camera) => {
    if (!room.visible) return; camera.getWorldPosition(eye); eye.y -= LOBBY.y; root.visible = Math.hypot(eye.x - MALL.x, eye.z - MALL.z) < NEAR.off; if (!root.visible) return;
    const T = closet.target && closet.target.item ? closet.target : null, i = T ? all.indexOf(T) : -1; keys.step(eye, dt, closet.target); sign.visible = !!T; if (T) { const d = Math.max(0.55, Math.min(1.5, Math.hypot(T.x - eye.x, T.z - eye.z) * 0.36)), q = closet.state(T.item), slot = T.kind === 'slot', on = slot ? closet.isTried(T.item) : q !== 'new'; sign.say(ware(T.item).title, on, slot ? (on ? 'You try it on · ' + data.hint + ': off' : data.hint + ': try it on') : SAY[q](data.hint)); sign.scale.setScalar(d); sign.position.set(T.x + Math.sin(T.ry) * 0.3, T.y + T.h * (T.kind === 'wall' ? 0.9 : 1.05) + 0.2 * d, T.z + Math.cos(T.ry) * 0.3); sign.quaternion.copy(camera.quaternion); }
    if (!mesh) return; spin += dt;
    // the thing you point at grows a little and turns, together with its dummy; what sits on a wooden form only moves a little, so it never cuts through it. It goes back when you look away.
    const move = (k, a, b, out) => { const s = all[k], m = put(s, a, b); if (out) { m.elements[12] += Math.sin(s.ry) * out; m.elements[14] += Math.cos(s.ry) * out; } mesh.setMatrixAt(k, m); const d = byStand.get(k); if (d) mesh.setMatrixAt(d.id, dummyAt(d, m)); };
    if (held !== i) { if (held >= 0 && all[held].item) move(held, 0, 1); held = i; turn = 0; } if (i >= 0 && T.kind !== 'slot') { turn += dt; const p = ware(T.item).place, form = ['badge', 'wrist', 'finger'].includes(p); if (p === 'badge') move(i, 0, 1.04, 0.05 + 0.03 * Math.sin(turn * 4)); else if (form) move(i, 0.07 * Math.sin(turn * 4), 1.04); else move(i, turn * 1.1, T.kind === 'wall' ? 1 : 1.08); }
    if (eye.y > 4 && Math.abs(eye.x - fit.middle[0]) < 12) fit.slots.forEach((s, j) => { if (s.item) mesh.setMatrixAt(stands.length + j, put(s, spin * 0.8, stands.length + j === i ? 1.12 : 1)); });
    all.forEach((s, k) => { dist[k] = Math.hypot(s.x - eye.x, s.y - eye.y, s.z - eye.z); }); order.sort((a, b) => dist[a] - dist[b]);
    order.forEach((k, n) => { if (!all[k].item) return; const d = dist[k] - (level[k] === 0 ? 0.35 : level[k] === 1 && dist[k] > NEAR.full + 1 ? 0.8 : 0), q = k === i || (n < NEAR.most && d < NEAR.full) ? 0 : d < NEAR.mid ? 1 : 2; if (q !== level[k]) { level[k] = q; mesh.setGeometryIdAt(k, ids[q][all[k].item]); } });
    for (const d of dummies) { const q = dist[d.i] < NEAR.dummy + (d.level ? 0 : 0.4) ? 0 : 1; if (q !== d.level) { d.level = q; mesh.setGeometryIdAt(d.id, ids.shop[q][d.kind]); } }
  });
  data.shown = () => (level ? level.reduce((a, q) => { a[q]++; return a; }, [0, 0, 0]) : null);
}
