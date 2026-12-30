// What you bought in the mall sits on your own monkey, and the big mirror of the mall shows this monkey with your real arms, head and mouth.
// Drawing only. The things are models in the space of the monkey file, so every one has its place at once.
import * as THREE from 'three';
const LIGHT = 'mix(vec3(0.60, 0.53, 0.48), vec3(1.0, 1.0, 1.02), n.y * 0.5 + 0.5) + vec3(0.34, 0.31, 0.26) * max(0.0, dot(n, normalize(v + vec3(0.0, 0.7, 0.0))))';
/** Hats that leave the tuft of hair free. */
const OPEN = ['halo', 'devil_horns', 'bunny_ears', 'headphones', 'unicorn_horn', 'flower_crown', 'mohawk', 'crown'];

/** at = player.wearAt() (the parts of the monkey), kit = { geometry(model), full, map }, ware(name) = { at, turn, place }, look() = { hat: name, ... }. */
export function createWear(player, kit, ware, HEAD_LAYER) {
  const parts = player.wearAt(), geo = {}, on = {}, flat = { value: 0 }; let worn = '';
  const front = new THREE.ShaderMaterial({ vertexColors: true, uniforms: { map: { value: kit.map } },
    vertexShader: 'varying vec4 vC; varying vec3 vN, vV; varying vec2 vT; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal); vC = color; vT = uv; vV = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform sampler2D map; varying vec4 vC; varying vec3 vN, vV; varying vec2 vT; void main() { vec3 n = normalize(vN), v = normalize(vV), l = ${LIGHT}; vec3 c = mix(vec3(1.0), texture2D(map, vT).rgb, vC.a) * vC.rgb; gl_FragColor = linearToOutputTexel(vec4(c * l, 1.0)); }` });
  let glass = null;      // the mirror: { X, press, framed } once it is there
  const twins = [];
  /** The same mesh once more, on the other side of the glass. A child of the real one, so it moves with it. */
  function twin(o, mat) {
    const t = o.isSkinnedMesh ? new THREE.SkinnedMesh(o.geometry, mat) : new THREE.Mesh(o.geometry, mat); if (o.isSkinnedMesh) t.bind(o.skeleton, o.bindMatrix);
    t.name = 'in the mirror'; t.frustumCulled = false; t.renderOrder = 6; t.visible = false; t.userData.twin = true; t.matrixAutoUpdate = false; o.add(t); t.updateMatrixWorld(true); twins.push(t); return t;
  }
  let back = null;
  const lambert = new Map(), behind = (src, tuft) => {      // the monkey's own paint, wind and mouth, only turned round
    const key = src.uuid + (tuft ? 't' : ''); if (lambert.has(key)) return lambert.get(key); const m = src.clone(), own = src.onBeforeCompile, k = src.customProgramCacheKey.bind(src); m.side = THREE.BackSide;
    m.onBeforeCompile = (s, r) => {
      own.call(m, s, r); s.uniforms.uFlat = flat;
      s.vertexShader = '#undef FLIP_SIDED\nuniform float uFlat;\n' + glass.press + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (tuft ? 'if (position.y > 0.91) transformed.y = 0.91 + (transformed.y - 0.91) * mix(1.0, 0.2, uFlat);' : '')).replace('#include <project_vertex>', `vec4 wM = modelMatrix * vec4(transformed, 1.0); wM.x = ${(2 * glass.X).toFixed(3)} - wM.x; vec4 mvPosition = viewMatrix * wM; gl_Position = press(wM);`);
      // his own steady light from the glass and from above: his paint as it is, at once and wherever you stand (v112: with the light of the room he was dark)
      const sum = 'vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;'; if (!s.fragmentShader.includes(sum)) console.error('mirror: the light line of three.js has changed');
      s.fragmentShader = '#undef FLIP_SIDED\n' + glass.framed + s.fragmentShader.replace('void main() {', 'void main() { framed();').replace(sum, 'vec3 wN = normalize((vec4(normal, 0.0) * viewMatrix).xyz); vec3 outgoingLight = diffuseColor.rgb * (1.12 + 0.28 * wN.y + 0.38 * max(0.0, -wN.x));');
    };
    m.customProgramCacheKey = () => k() + '+mirror' + (tuft ? 't' : ''); lambert.set(key, m); return m;
  };
  function mirrored(o) { if (glass) twin(o, back); }
  const api = {
    /** The mirror is hung up: X = its place, press / framed = its shader pieces (mirror.js). */
    hang(g) {
      glass = g; back = front.clone(); back.uniforms = front.uniforms; back.side = THREE.BackSide;
      back.vertexShader = g.press + front.vertexShader.replace('vN = normalize(mat3(modelMatrix) * normal);', `w.x = ${(2 * g.X).toFixed(3)} - w.x; vN = normalize(mat3(modelMatrix) * normal); vN.x = -vN.x;`).replace('gl_Position = projectionMatrix * viewMatrix * w;', 'gl_Position = press(w);');
      back.fragmentShader = g.framed + front.fragmentShader.replace('void main() {', 'void main() { framed();');
      const all = []; player.root.traverse((o) => { if (o.isMesh && !o.userData.twin && !o.userData.wear && o.layers.mask !== 1 << parts.eyesOnly) all.push(o); }); for (const o of all) twin(o, behind(o.material, o === parts.whole)); for (const o of Object.values(on)) mirrored(o);
    },
    show(yes) { for (const t of twins) t.visible = yes; },
    /** Puts on what look says. held = things for the hand may be shown (in the lobby, with an empty hand). */
    dress(L, held) {
      if (on.held) on.held.visible = held; const key = JSON.stringify(L); if (key === worn) return; worn = key;
      for (const p of Object.keys({ ...L, ...on })) {
        const n = L[p]; if (on[p]) { if (on[p].name === n) continue; const t = on[p].children[0]; if (t) twins.splice(twins.indexOf(t), 1); on[p].removeFromParent(); delete on[p]; } if (!n || !kit.full[n]) continue;
        const w = ware(n), [to, base] = p === 'hat' || p === 'face' ? parts.head : p === 'wrist' ? parts.wrist : p === 'finger' || p === 'held' ? parts.hand : parts.body, o = new THREE.Mesh((geo[n] ||= kit.geometry(kit.full[n])), front);
        const b = p === 'held' ? [0, 0, 0] : base; o.position.set(w.at[0] - b[0], w.at[1] - b[1], w.at[2] - b[2]); o.rotation.set(...w.turn); o.updateMatrix(); o.name = n; o.frustumCulled = false; o.userData.wear = true; if (p === 'hat' || p === 'face') o.layers.set(HEAD_LAYER);      // on your own head you do not see it, in the mirror you do
        to.add(o); on[p] = o; mirrored(o); if (p === 'held') o.visible = held;
      }
      flat.value = L.hat && !OPEN.includes(L.hat) ? 1 : 0; player.root.updateMatrixWorld(true);
    },
  };
  return api;
}
