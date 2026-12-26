// v83: three monkeys in the test city (user: "add 3 NPCs"). They stand and stroll near the start, look at you, and weapons work on them.
// Models: assets/npcs (from the map's own people, made by the map branch; the big map brings its own crowd). What happens to them: weapons/combat.js.
// Every monkey is one drawing; the graphics chip bends it (poses are kept in a texture), so they cost the processor next to nothing.
import * as THREE from 'three';
import { createMeet } from '../weapons/meet.js';
import { createMind } from '../weapons/mind.js';

const DIR = 'assets/npcs/';
const VERT = `
  precision highp sampler2D; uniform sampler2D poses; uniform float row, row2, blend, squash, tall, head, open; uniform vec2 bend, mouth; uniform vec3 neck; in vec2 aMask; in vec4 aCol; in vec4 aBone; in vec4 aWei; out vec2 vT; out vec3 vN; out vec3 vP; out vec4 vC; out float vH; out float vD; out vec3 vR;
  vec4 a, b, c;
  void add(int k, float at, float w) { if (w < 0.004) return; int r = int(floor(at)); float f = at - floor(at); a += w * mix(texelFetch(poses, ivec2(k, r), 0), texelFetch(poses, ivec2(k, r + 1), 0), f); b += w * mix(texelFetch(poses, ivec2(k + 1, r), 0), texelFetch(poses, ivec2(k + 1, r + 1), 0), f); c += w * mix(texelFetch(poses, ivec2(k + 2, r), 0), texelFetch(poses, ivec2(k + 2, r + 1), 0), f); }
  vec2 rot(vec2 v, float t) { float s = sin(t), q = cos(t); return vec2(v.x * q - v.y * s, v.x * s + v.y * q); }
  void main() {
    a = b = c = vec4(0.0); for (int i = 0; i < 4; i++) { float w = aWei[i]; if (w < 0.004) break; int k = int(aBone[i] + 0.5) * 3; add(k, row, w * blend); add(k, row2, w * (1.0 - blend)); }
    vec4 P = vec4(position * 2.0, 1.0); vR = P.xyz;
    if (open > 0.01 && aMask.x > 0.5) {      // the jaw drops, the upper lip lifts a little (as on the big map)
      float side = 1.0 - smoothstep(mouth.y * 1.1, mouth.y * 2.0, abs(P.x)), front = smoothstep(0.02, 0.14, P.z), y = P.y - mouth.x;
      P.y += open * side * front * (y < 0.0 ? -0.034 * smoothstep(0.0, 0.012, -y) * (1.0 - smoothstep(0.06, 0.12, -y)) : 0.006 * smoothstep(0.0, 0.01, y) * (1.0 - smoothstep(0.02, 0.05, y))); }
    vec3 L = vec3(dot(a, P), dot(b, P), dot(c, P)), D = vec3(dot(a.xyz, normal), dot(b.xyz, normal), dot(c.xyz, normal)); float turn = head * aMask.x; L.zx = neck.zx + rot(L.zx - neck.zx, turn); D.zx = rot(D.zx, turn); float h = clamp(L.y / tall, 0.0, 1.0); vH = L.y;
    L.xz += bend * h * h * tall; L.y -= dot(bend, bend) * h * h * 0.35 * tall; L.y *= 1.0 - 0.68 * squash; L.xz *= 1.0 + 0.55 * squash;
    vec4 W = modelMatrix * vec4(L, 1.0), V = viewMatrix * W; vP = W.xyz; vD = -V.z; vN = mat3(modelMatrix) * D; vT = uv; vC = aCol * aCol; gl_Position = projectionMatrix * V;
  }`;
const FRAG = `
  uniform sampler2D map, mask; uniform vec2 mouth; uniform float soot, hit, near, far, open; in vec3 vR; uniform vec3 mist; in vec2 vT; in vec3 vN; in vec3 vP; in vec4 vC; in float vH; in float vD; layout(location = 0) out vec4 o;
  void main() {
    vec3 n = normalize(vN), v = normalize(cameraPosition - vP); float s = max(dot(n, normalize(vec3(-3.0, 5.0, 4.0))), 0.0), rim = pow(1.0 - max(dot(n, v), 0.0), 3.0);
    vec3 k = texture(map, vT).rgb * vC.rgb;
    if (open > 0.02 && vR.z > 0.1 && abs(vR.x) < mouth.y * 1.2) {      // the open mouth: dark inside, teeth above, tongue below
      vec2 q = vec2(vR.x / (mouth.y * (0.92 - 0.2 * open)), (vR.y - mouth.x + 0.010 * open) / (0.004 + 0.019 * open)); float r = length(q), e = max(fwidth(r), 0.02), in1 = (1.0 - smoothstep(1.0 - e, 1.0 + e, r)) * smoothstep(0.02, 0.12, open) * smoothstep(0.3, 0.7, texture(mask, vT).b);
      vec3 i = vec3(0.055, 0.008, 0.012); i = mix(i, vec3(0.55, 0.12, 0.12), 1.0 - smoothstep(0.55, 0.75, length((q - vec2(0.0, -0.85)) / vec2(0.75, 0.9)))); i = mix(i, vec3(0.80, 0.77, 0.68), smoothstep(0.52, 0.62, q.y) * smoothstep(0.25, 0.5, open) * (1.0 - smoothstep(0.6, 0.75, abs(q.x)))); k = mix(k, i, in1); }
    vec3 c = k * (vec3(0.62, 0.66, 0.72) + vec3(0.75, 0.68, 0.56) * s) * mix(0.75, 1.05, smoothstep(0.0, 0.45, vH)) + rim * vec3(0.22, 0.2, 0.16); if (vC.a > 0.5) c = vec3(2.2, 2.2, 2.0);
    c = mix(c, vec3(0.045, 0.04, 0.045) * (0.6 + s + rim * 2.0), soot * 0.88 * step(vC.a, 0.5)); c *= 1.0 + hit * 0.55; o = linearToOutputTexel(vec4(mix(c, mist, smoothstep(near, far, vD)), 1.0));
  }`;

const LIPS = [0.654, 0.077], turnTo = (a) => Math.atan2(Math.sin(a), Math.cos(a));      // the mouth line on the monkey standing still: height, half its width

/** combat = the weapons' world (weapons/combat.js), C = CONFIG.featureValues.testFolk, talk = CONFIG.featureValues.folkTalk or null (v84: hello, bumping, moving mouths), human = CONFIG.featureValues.folkHuman or null (v88: mind.js).
 * Gives { update(dt, eye, you), ready }. you = { vel, hands, fwd, voices() → citySounds player or null, touched(hand, speed) }. */
export function createFolk(scene, combat, C, talk = null, human = null, random = Math.random) {
  let you = null; const speak = (n, kind, d) => { const s = you.voices(); return s ? s.monkey(n, kind, d) : true; };
  const lines = { speak: (n, line, d, urgent) => { const s = you.voices(); return s ? s.say(n, line, d, urgent) : true; }, hush: (n) => you.voices()?.hush(n), ready: (n) => you.voices()?.prepare(n) === true };   // v88
  const mind = talk && human ? createMind(() => combat.npcs, human, lines, random) : null, meet = talk && createMeet(combat, talk, { mind, speak, touched: (i, v) => you.touched(i, v) });
  const all = [], q = new THREE.Quaternion(), foot = new THREE.Vector3();
  const spot = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), dark = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, vertexShader: 'varying vec2 v; void main() { v = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 v; void main() { gl_FragColor = vec4(0.1, 0.06, 0.05, 0.42 * smoothstep(1.0, 0.1, length(v))); }' });

  async function load() {
    const get = async (f) => { const r = await fetch(DIR + f); if (!r.ok) throw new Error(f + ' ' + r.status); return r; };
    const [list, bin] = await Promise.all([get('folk.json').then((r) => r.json()), get('folk.bin').then((r) => r.arrayBuffer())]), part = ([at, n]) => bin.slice(at, at + n);
    for (const [i, w] of list.entries()) {
      const raw = await new Response(new Blob([part(w.pose)]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer();
      const poses = new THREE.DataTexture(new Uint16Array(raw), w.cols, w.rows, THREE.RGBAFormat, THREE.HalfFloatType); poses.needsUpdate = true;
      const map = new THREE.Texture(await createImageBitmap(new Blob([part(w.tex)], { type: 'image/webp' }))); map.flipY = false; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; map.needsUpdate = true;
      const mask = new THREE.Texture(await createImageBitmap(new Blob([part(w.mask)], { type: 'image/webp' }))); mask.flipY = false; mask.needsUpdate = true;
      const shapes = w.lods.map((l) => { const g = new THREE.BufferGeometry(), set = (k, a, s, norm) => g.setAttribute(k, new THREE.BufferAttribute(a, s, norm));
      set('position', new Int16Array(part(l.pos)), 3, true); set('normal', new Int8Array(part(l.nor)), 3, true); set('uv', new Uint16Array(part(l.uv)), 2, true); set('aCol', new Uint8Array(part(l.col)), 4, true); set('aMask', new Uint8Array(part(l.mask)), 2, true); set('aBone', new Uint8Array(part(l.bone)), 4); set('aWei', new Uint8Array(part(l.wei)), 4, true); g.setIndex(new THREE.BufferAttribute(new Uint16Array(part(l.idx)), 1));
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, w.height / 2, 0), w.height); return g; }), g = shapes[0], size = C.size * w.fit;
      const f = scene.fog, m = new THREE.Mesh(g, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader: FRAG, uniforms: { map: { value: map }, poses: { value: poses }, row: { value: 0 }, row2: { value: 0 }, blend: { value: 1 }, head: { value: 0 }, open: { value: 0 }, mouth: { value: new THREE.Vector2(...LIPS) }, neck: { value: new THREE.Vector3(...w.neck) }, mask: { value: mask }, bend: { value: new THREE.Vector2() }, squash: { value: 0 }, soot: { value: 0 }, hit: { value: 0 }, tall: { value: w.height }, near: { value: f ? f.near : 1e6 }, far: { value: f ? f.far : 2e6 }, mist: { value: f ? f.color : new THREE.Color() } } }));
      const blob = new THREE.Mesh(spot, dark), [x, z] = C.places[i]; m.name = blob.name = 'folk'; scene.add(m, blob);
      const n = combat.addNpc({ name: w.name, x, z, h: w.height * size, speed: w.speed, yaw: 0 }); n.id = 'folk' + i; all.push({ w, size, shapes, n, m, blob, clip: null, mix: 1, old: 0, lift: 0, head: 0, open: 0, t: random() * 5, think: random() * 3, flash: 0, hp: n.hp, hello: 0 });
    }
  }
  const ready = load().catch((e) => console.warn('the monkeys did not load', e));

  /** eye = your eyes in the world. After combat.step. */
  function update(dt, eye, me) {
    you = me;
    if (meet && you) { meet.update(dt, eye, you.vel, you.hands); const s = you.voices(), f = you.fwd, l = Math.hypot(f.x, f.z) || 1; if (s) s.follow((n) => { const x = n.p.x - eye.x, z = n.p.z - eye.z, d = Math.hypot(x, n.p.y - eye.y, z); return { d, pan: (z * f.x - x * f.z) / l / Math.max(1.5, d) }; }); }
    for (const a of all) {
      const { w, n, m, blob, size } = a, u = m.material.uniforms, dx = eye.x - n.p.x, dz = eye.z - n.p.z, d = Math.hypot(dx, dz, eye.y - n.p.y);
      a.think -= dt; a.hello = Math.max(0, a.hello - dt);
      if (a.think < 0 && n.state === 'stand' && !(n.hold > 0)) {   // somewhere new, never far from its place; near you it looks at you and sometimes waves
        const r = n.scared > 0 ? C.stroll * 2 : C.stroll, t = random() * 6.28; n.goal = { x: n.home.x + Math.cos(t) * r * random(), z: n.home.z + Math.sin(t) * r * random(), face: d < C.look ? Math.atan2(dx, dz) : random() * 6.28 };
        if (!meet && d < C.look && !(n.scared > 0) && random() < 0.5) { n.goal = { x: n.p.x, z: n.p.z, face: Math.atan2(dx, dz) }; a.hello = w.clips.wave.sec; }
        a.think = n.scared > 0 ? 1 + random() : 4 + random() * 5;
      }
      if (n.attend > 0 && n.state === 'stand' && !(n.scared > 0) && !(n.hold > 0)) { n.goal = { x: n.p.x, z: n.p.z, face: Math.atan2(dx, dz) }; a.think = Math.max(a.think, 0.8); }   // you are here: it stands and turns to you
      if (n.wave) { n.wave = false; a.hello = w.clips.wave.sec; }
      if (n.moving > 0 || (mind && !mind.calm(n))) a.hello = 0;   // hit or lying: the wave stops at once
      const fly = n.state === 'air', name = fly && mind ? 'walk' : fly || a.hello > 0 ? 'wave' : n.moving > 0 && n.state === 'stand' ? 'walk' : n.mouth !== undefined && n.state === 'stand' ? 'talk' : 'idle', c = w.clips[name]; if (name !== a.clip) { a.old = u.row.value; a.mix = a.clip ? 0 : 1; a.clip = name; a.t = mind && c.loop && name !== 'walk' ? random() * c.sec : 0; }   // never two monkeys in step
      a.t += dt * (fly ? 3 : name === 'walk' ? (n.moving || 0) / (c.stride * size / c.sec) : n.freeze > 0 || n.state === 'down' ? 0 : 1);
      u.row.value = c.start + Math.min((a.t % c.sec) / c.sec, 0.999) * (c.n - 0.01);
      a.mix = Math.min(1, a.mix + dt / 0.22); u.row2.value = a.old; u.blend.value = a.mix * a.mix * (3 - 2 * a.mix);   // from one movement into the next without a jump
      const F = w.floor, low = (r) => { const i = Math.floor(r); return F[i] + (F[i + 1] - F[i]) * (r - i); }; a.lift = (low(u.row.value) * u.blend.value + low(a.old) * (1 - u.blend.value)) / 1000 * size;   // no hand goes into the ground
      const eyes = mind ? n.gaze : eye, see = eyes && d < C.look && n.state === 'stand' && !(n.dizzy > 0) ? Math.max(-1, Math.min(1, turnTo(Math.atan2(eyes.x - n.p.x, eyes.z - n.p.z) - n.yaw))) : 0; a.head += (Math.abs(see) >= 1 && d > 3 ? -a.head : see - a.head) * Math.min(1, dt * 5); u.head.value = a.head;   // the head follows you
      a.open += ((n.mouth || (n.state === 'air' ? 0.8 : 0)) - a.open) * Math.min(1, dt * 30); u.open.value = a.open;
      if (n.hp < a.hp) a.flash = 1; a.hp = n.hp; a.flash = Math.max(0, a.flash - dt * 9);
      m.visible = blob.visible = n.state !== 'gone'; if (!m.visible) continue;
      m.quaternion.copy(q.set(n.q.x, n.q.y, n.q.z, n.q.w)); foot.set(0, -n.h / 2, 0).applyQuaternion(q); m.position.set(n.p.x + foot.x, n.p.y + foot.y + (n.state === 'stand' ? a.lift : 0), n.p.z + foot.z); m.scale.setScalar(size); m.geometry = a.shapes[d < (m.geometry === a.shapes[0] ? C.fine + 0.4 : C.fine) ? 0 : 1];   // the finest model only close to you
      const co = Math.cos(n.yaw), si = Math.sin(n.yaw); u.bend.value.set(co * n.bend.x - si * n.bend.z, si * n.bend.x + co * n.bend.z); u.squash.value = Math.max(n.squash, n.duck ? Math.min(0.5, n.duck) : 0); u.soot.value = Math.min(1, n.soot * 1.4); u.hit.value = a.flash;
      const k = Math.max(0.35, 1 - (n.p.y - n.h / 2) * 0.25), long = 1 - Math.abs(foot.y) / (n.h / 2), s = (0.75 + long * 0.5) * k; blob.position.set(n.p.x, 0.006, n.p.z); blob.scale.set(s * size / 1.45, 1, s * size / 1.45);
    }
  }
  return { update, ready, all };
}
