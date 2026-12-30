// The mirror on the upper floor of the mall and the monkey you see in it. No second picture is rendered: behind the glass the mall is drawn once more, turned round (so it is right for both eyes in VR),
// and in it the player's own monkey (assets/cosmetics/monkey-shop.bin, tools/monkeyShop.py) with everything from closet.look(). Costs nothing while you are not up there.
import { MALL, LOBBY } from './plan.js';
import { FLOOR2 } from './upstairs.js';
import { ware } from './goods.js';
/** Rest places of the parts in the monkey file (m) and what hangs on what. */
const UPPER = [0.25, 0.45, 0], FORE = [0.395, 0.165, -0.005], HAND = [0.465, -0.125, 0.05], NECK = [0, 0.64, 0.02], EYE = 0.787, REACH = 1.16;      // REACH = from the eyes to the hands on the floor
/** Hats that leave the tuft of hair free. */
const OPEN = ['halo', 'devil_horns', 'bunny_ears', 'headphones', 'unicorn_horn', 'flower_crown', 'mohawk', 'crown'];
/** kit = { geometry(model), full: models by name, monkey: parts by name, map, skin: pictures }. data.eyeHeight = your eyes over your feet (m). */
export function mirror(THREE, room, view, data, kit) {
  const { fit, closet } = data, m = fit.mirror, root = new THREE.Group(), flip = new THREE.Group(); root.name = 'mirror'; room.add(root); root.add(flip); flip.matrixAutoUpdate = false; flip.matrix.makeScale(-1, 1, 1).setPosition(2 * m.x, 0, 0); data.eyeHeight = data.eyeHeight || 1.55;
  // 1. the glass. What you see "in" it is pressed flat to a hair before the glass (press) and cut off at the frame (framed), so it needs no stencil and nothing behind the wall shows
  const plane = new THREE.PlaneGeometry(m.w, m.h), at = (q, off) => { q.position.set(m.x + off, m.y, m.z); q.rotation.y = Math.PI / 2; root.add(q); return q; }, X = m.x.toFixed(3);
  const press = `varying vec3 vG3; vec4 press(vec4 w) { vec4 c = projectionMatrix * viewMatrix * w; float e = projectionMatrix[3][2], d = max(0.05, cameraPosition.x - ${X}); vG3 = w.xyz; c.z += 0.97 * e * (${X} - w.x) / d + 0.05 * e / d * c.w; return c; }\n`;
  const framed = `varying vec3 vG3; void framed() { vec3 r = vG3 - cameraPosition; vec3 g = cameraPosition + r * ((${X} - cameraPosition.x) / min(r.x, -1e-4)); if (abs(g.z - ${m.z.toFixed(3)}) > ${(m.w / 2).toFixed(3)} || abs(g.y - ${(m.y + LOBBY.y).toFixed(3)}) > ${(m.h / 2).toFixed(3)}) discard; }\n`;
  const glass = at(new THREE.Mesh(plane, new THREE.ShaderMaterial({ vertexShader: 'varying vec2 vT; void main() { vT = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 vT; void main() { float d = vT.x * 2.0 + vT.y; gl_FragColor = linearToOutputTexel(vec4(mix(vec3(0.55, 0.78, 0.84), vec3(0.80, 0.93, 0.96), smoothstep(0.3, 0.32, fract(d)) * smoothstep(0.75, 0.73, fract(d)) * 0.6 + vT.y * 0.3), 1.0)); }' })), 0); glass.name = 'mirror glass';
  const shine = at(new THREE.Mesh(plane, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec2 vT; void main() { vT = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 vT; void main() { float d = vT.x * 2.0 + vT.y; float a = smoothstep(0.42, 0.44, d) * smoothstep(0.66, 0.64, d) + smoothstep(0.72, 0.74, d) * smoothstep(0.80, 0.78, d); gl_FragColor = vec4(1.0, 1.0, 1.0, 0.03 + a * 0.10); }' })), 0.01); shine.renderOrder = 8;
  // 2. the mall and its signs once more; nothing that really stands behind the glass
  const CUT = (m.x + 0.28).toFixed(3), again = (src, mat) => { const q = new THREE.Mesh(src.geometry, mat); q.matrixAutoUpdate = false; q.renderOrder = 6; flip.add(q); return q; };
  const hall = room.getObjectByName('lobby mall');
  if (hall) { const a = hall.material, b = a.clone(); b.uniforms = a.uniforms; b.vertexShader = a.vertexShader.replace('out float vG;', 'out float vG; out float vX;').replace('void main() {', press + `void main() { vX = position.y < ${(FLOOR2 + 0.05).toFixed(3)} && position.y > ${(FLOOR2 - 0.05).toFixed(3)} ? 99.0 : position.x;`).replace('gl_Position = projectionMatrix * viewMatrix * w;', 'gl_Position = press(w);'); b.fragmentShader = a.fragmentShader.replace('in float vG;', 'in float vG; in float vX;').replace('void main() {', framed + `void main() { if (vX < ${CUT} || vG3.x > ${X}) discard; framed();`); again(hall, b); }
  for (const signs of [room.getObjectByName('lobby signs'), kit.boards]) if (signs) again(signs, new THREE.ShaderMaterial({ uniforms: { map: { value: signs.material.map } }, vertexShader: press + 'varying vec2 vT; varying float vX; void main() { vT = uv; vX = position.x; gl_Position = press(modelMatrix * vec4(position, 1.0)); }', fragmentShader: `${framed}uniform sampler2D map; varying vec2 vT; varying float vX; void main() { if (vX < ${CUT}) discard; framed(); gl_FragColor = linearToOutputTexel(vec4(texture2D(map, vT).rgb, 1.0)); }` }));
  // 3. the monkey
  const mat = (map) => new THREE.ShaderMaterial({ vertexColors: true, uniforms: { map: { value: map }, flat_: { value: 0 }, nod: { value: 0 } },
    vertexShader: /* glsl */`${press}uniform float nod, flat_; varying vec4 vC; varying vec3 vN, vV; varying vec2 vT;
      void main() { vec3 p = position, n = normal;
        #ifdef BODY
          if (p.y > 0.595) p.y = 0.595 + (p.y - 0.595) * mix(1.0, 0.2, flat_); float k = smoothstep(0.27, 0.36, p.y) * nod, c = cos(k), s = sin(k); vec2 q = p.yz - vec2(0.325, 0.02); p.yz = vec2(0.325, 0.02) + vec2(c * q.x - s * q.y, s * q.x + c * q.y); n.yz = vec2(c * n.y - s * n.z, s * n.y + c * n.z);
        #endif
        vec4 w = modelMatrix * vec4(p, 1.0); vN = normalize(mat3(modelMatrix) * n); vC = color; vT = uv; vV = cameraPosition - w.xyz; gl_Position = press(w); }`,
    fragmentShader: /* glsl */`${framed}uniform sampler2D map; varying vec4 vC; varying vec3 vN, vV; varying vec2 vT;
      void main() { framed(); vec3 n = normalize(vN), v = normalize(vV), l = mix(vec3(0.60, 0.53, 0.48), vec3(1.0, 1.0, 1.02), n.y * 0.5 + 0.5) + vec3(0.34, 0.31, 0.26) * max(0.0, dot(n, normalize(v + vec3(0.0, 0.7, 0.0)))); vec3 c = mix(vec3(1.0), texture2D(map, vT).rgb, vC.a) * vC.rgb; gl_FragColor = linearToOutputTexel(vec4(c * l, 1.0)); }` });
  const fur = mat(kit.skin), torso = mat(kit.skin), stuff = mat(kit.map), me = new THREE.Group(), head = new THREE.Group(), geo = {}; torso.defines = { BODY: 1 }; flip.add(me); me.name = 'monkey in the mirror';
  const shape = (n, mirrored) => { const k = n + (mirrored ? '-' : ''); if (!geo[k]) { const g = kit.geometry(kit.monkey[n]); if (mirrored) { g.scale(-1, 1, 1); const I = g.index.array; for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; } const N = g.attributes.normal; for (let i = 0; i < N.count; i++) N.array[i * N.itemSize] = -Math.abs(N.array[i * N.itemSize]) * Math.sign(kit.monkey[n].nor[i * 4]); } geo[k] = g; } return geo[k]; };
  const add = (to, g, q, p) => { const o = new THREE.Mesh(g, q); o.position.set(...p); o.renderOrder = 6; o.frustumCulled = false; to.add(o); return o; }, sub = (a, b) => a.map((v, i) => v - b[i]);
  add(me, shape('Body'), torso, [0, 0.315, 0]); head.position.set(...NECK); me.add(head); for (const [n, s] of [['Eye_L', 1], ['Eye_R', -1]]) add(head, shape(n), fur, sub([s * 0.06848, 0.7869, 0.16496], NECK));
  const arms = [['L', 1], ['R', -1]].map(([n, s]) => { const X = (p) => [p[0] * s, p[1], p[2]], A = add(me, shape('UpperArm_' + n), fur, X(UPPER)), B = add(A, shape('Forearm_' + n), fur, X(sub(FORE, UPPER))); add(B, shape('Gauntlet_' + n), fur, [0, 0, 0]); const C = add(B, shape('hand_open', s < 0), fur, X(sub(HAND, FORE))); return { A, B, C, s }; });
  // 4. what it wears
  const on = {}; let worn = '', holds = false;
  function dress() {
    const L = closet.look(), key = JSON.stringify(L); if (key === worn) return; worn = key;
    for (const [p, n] of Object.entries(L)) { const o = on[p]; if (o && o.name === n) continue; if (o) o.removeFromParent(); delete on[p]; if (!n) continue; const w = ware(n), left = arms[0], [to, base] = p === 'hat' || p === 'face' ? [head, NECK] : p === 'wrist' ? [left.B, FORE] : p === 'finger' ? [left.C, HAND] : p === 'held' ? [left.C, [0, 0, 0]] : [me, [0, 0, 0]]; geo[n] = geo[n] || kit.geometry(kit.full[n]); on[p] = add(to, geo[n], stuff, sub(w.at, base)); on[p].name = n; on[p].rotation.set(...w.turn); }
    const h = L.held && ware(L.held); arms[0].C.geometry = shape(h ? 'hand_' + h.name : 'hand_open'); holds = !!(h && h.up); torso.uniforms.flat_.value = L.hat && !OPEN.includes(L.hat) ? 1 : 0;
  }
  const eye = new THREE.Vector3(), dir = new THREE.Vector3(), last = new THREE.Vector3(); let go = 0, walk = 0, away = true;
  view.onFrame((t, dt, camera) => {
    if (!room.visible) return; camera.getWorldPosition(eye); eye.y -= LOBBY.y; const x = eye.x - m.x, near = x > 0.05 && x < 18 && Math.abs(eye.z - m.z) < 12 && eye.y > FLOOR2 + 0.2; root.visible = Math.hypot(eye.x - MALL.x, eye.z - MALL.z) < 58; flip.visible = near; data.mirrorOn = near;
    const you = data.player && data.player.ready ? data.player : null; if (you && !data.wear) { data.wear = data.makeWear(kit, ware); data.wear.hang({ X: m.x, press, framed }); data.wear.near = false; }      // v105: in the game you see yourself, not the shop's own monkey
    if (data.wear) { me.visible = false; if (near !== data.wear.near) { data.wear.near = near; data.wear.show(near); } }
    if (!near) { if (!away) { away = true; closet.leave(); } return; } away = false; if (data.wear) return; dress();
    camera.getWorldDirection(dir); const s = data.eyeHeight / REACH, yaw = Math.atan2(dir.x, dir.z), nod = Math.max(-0.6, Math.min(0.6, -Math.asin(Math.max(-1, Math.min(1, dir.y))))), v = Math.hypot(eye.x - last.x, eye.z - last.z) / Math.max(dt, 1e-3); last.copy(eye); walk += ((v > 0.3 && v < 40 ? 1 : 0) - walk) * Math.min(1, dt * 8); go += dt * Math.min(12, 3 + v);
    me.rotation.y = yaw; me.scale.setScalar(s); me.position.set(eye.x - Math.sin(yaw) * 0.12 * s, eye.y - EYE * s, eye.z - Math.cos(yaw) * 0.12 * s); torso.uniforms.nod.value = nod; head.rotation.x = nod;
    for (const a of arms) { const w = Math.sin(go) * a.s * 0.55 * walk + Math.sin(t * 1.6 + a.s) * 0.03; a.A.rotation.set(a.s > 0 && holds ? -0.25 : w, 0, a.s * 0.06); a.B.rotation.x = a.s > 0 && holds ? -Math.PI / 2 : -0.12 - 0.15 * walk; }
  });
}
