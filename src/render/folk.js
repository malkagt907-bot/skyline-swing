// v83: three monkeys in the test city (user: "add 3 NPCs"). They stand and stroll near the start, look at you, and weapons work on them.
// Models: assets/npcs (from the map's own people, made by the map branch; the big map brings its own crowd). What happens to them: weapons/combat.js.
// Every monkey is one drawing; the graphics chip bends it (poses are kept in a texture), so they cost the processor next to nothing.
import { marked } from '../marks.js';
import * as THREE from 'three';
import { createMeet } from '../weapons/meet.js';
import { createBump } from '../weapons/bump.js';
import { createMind } from '../weapons/mind.js';
import { createNotice } from '../weapons/notice.js';
import { createRig, splitWaist, calmSkin } from '../weapons/dollRig.js';
import { CONFIG } from '../config.js';
import { featureOn } from '../physics/features.js';
import { twoWebs } from '../physics/goTo.js';
import { RULES } from '../weapons/specs.js';

const DIR = 'assets/npcs/';
export const VERT = `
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
// v90: blood soaked into fur and cloth, painted on the skin as it is before the bones move it: a dark wet stain with a torn edge, splashes round it, streaks running down
export const FRAG = `
  uniform vec4 stains[8]; uniform int bleeds;
  float lump(vec3 p) { return sin(p.x + 1.7 * sin(p.y * 0.8 + p.z)) * sin(p.y * 1.1 + 1.3 * sin(p.z * 0.9 - p.x)) * sin(p.z + 1.9 * sin(p.x * 0.7 + 2.0)); }
  float soaked(vec3 p) {
    float e = 0.55 * lump(p * 46.0) + 0.3 * lump(p * 103.0 + 4.0), fine = lump(p * 150.0 + 9.0), run = sin((p.x + p.z * 0.8) * 95.0) + 0.5 * sin((p.x - p.z) * 41.0), wet = 0.0;
    for (int i = 0; i < 8; i++) { if (i >= bleeds) break; vec3 d = p - stains[i].xyz; float w = stains[i].w, r = length(d) / w; if (r > 3.2) continue; float side = length(d.xz) / w;
      wet = max(wet, 1.0 - smoothstep(0.86, 1.0, r + e * 0.55));                                                                                                  // the stain
      wet = max(wet, smoothstep(0.36, 0.42, fine) * (1.0 - smoothstep(1.2, 2.1, r + e * 0.4)) * 0.9);                                                              // splashes
      if (d.y < 0.0) wet = max(wet, smoothstep(0.75, 0.95, run) * (1.0 - smoothstep(0.55, 0.8, side)) * (1.0 - smoothstep(1.3, 2.4, -d.y / w + 0.5 * lump(p * 23.0))) * 0.95); }   // streaks
    return wet; }
  uniform sampler2D map, mask; uniform vec2 mouth; uniform float soot, hit, near, far, open; in vec3 vR; uniform vec3 mist; in vec2 vT; in vec3 vN; in vec3 vP; in vec4 vC; in float vH; in float vD; layout(location = 0) out vec4 o;
  void main() {
    vec3 n = normalize(vN), v = normalize(cameraPosition - vP); float s = max(dot(n, normalize(vec3(-3.0, 5.0, 4.0))), 0.0), rim = pow(1.0 - max(dot(n, v), 0.0), 3.0);
    vec3 k = texture(map, vT).rgb * vC.rgb;
    if (open > 0.02 && vR.z > 0.1 && abs(vR.x) < mouth.y * 1.2) {      // the open mouth: dark inside, teeth above, tongue below
      vec2 q = vec2(vR.x / (mouth.y * (0.92 - 0.2 * open)), (vR.y - mouth.x + 0.010 * open) / (0.004 + 0.019 * open)); float r = length(q), e = max(fwidth(r), 0.02), in1 = (1.0 - smoothstep(1.0 - e, 1.0 + e, r)) * smoothstep(0.02, 0.12, open) * smoothstep(0.3, 0.7, texture(mask, vT).b);
      vec3 i = vec3(0.055, 0.008, 0.012); i = mix(i, vec3(0.55, 0.12, 0.12), 1.0 - smoothstep(0.55, 0.75, length((q - vec2(0.0, -0.85)) / vec2(0.75, 0.9)))); i = mix(i, vec3(0.80, 0.77, 0.68), smoothstep(0.52, 0.62, q.y) * smoothstep(0.25, 0.5, open) * (1.0 - smoothstep(0.6, 0.75, abs(q.x)))); k = mix(k, i, in1); }
    float wet = bleeds > 0 ? soaked(vR) * step(vC.a, 0.5) : 0.0; if (wet > 0.0) k = mix(k, k * vec3(0.20, 0.012, 0.018) + vec3(0.072, 0.002, 0.004), wet * 0.96);
    vec3 c = k * (vec3(0.62, 0.66, 0.72) + vec3(0.75, 0.68, 0.56) * s) * mix(0.75, 1.05, smoothstep(0.0, 0.45, vH)) + rim * vec3(0.22, 0.2, 0.16); if (vC.a > 0.5) c = vec3(2.2, 2.2, 2.0); if (wet > 0.0) c += wet * (0.26 * pow(max(dot(n, normalize(v + normalize(vec3(-3.0, 5.0, 4.0)))), 0.0), 38.0) + 0.05 * rim);   // wet: it shines
    c = mix(c, vec3(0.045, 0.04, 0.045) * (0.6 + s + rim * 2.0), soot * 0.88 * step(vC.a, 0.5)); c *= 1.0 + hit * 0.55; o = linearToOutputTexel(vec4(mix(c, mist, smoothstep(near, far, vD)), 1.0));
  }`;

const whole = RULES.health, LIPS = [0.654, 0.077], turnTo = (a) => Math.atan2(Math.sin(a), Math.cos(a));      // the mouth line on the monkey standing still: height, half its width

/** combat = the weapons' world (weapons/combat.js), C = CONFIG.featureValues.testFolk, talk = CONFIG.featureValues.folkTalk or null (v84: hello, bumping, moving mouths), human = CONFIG.featureValues.folkHuman or null (v88: mind.js).
 * Gives { update(dt, eye, you), ready }. you = { vel, hands, fwd, voices() → citySounds player or null, touched(hand, speed) }. */
export function createFolk(scene, combat, C, talk = null, human = null, random = Math.random, pool = null) {   // pool = src/city/crowdPool.js: the big city lends its nearest monkeys (null: the three of the test city)
  let you = null; const speak = (n, kind, d) => { const s = you.voices(); return s ? s.monkey(n, kind, d) : true; };
  const lines = { speak: (n, line, d, urgent) => { const s = you.voices(); return s ? s.say(n, line, d, urgent) : true; }, hush: (n) => you?.voices()?.hush(n), ready: (n) => you.voices()?.prepare(n) === true };   // v88
  const vary = featureOn(CONFIG, 'folkVary') ? { ...CONFIG.featureValues.folkVary, random } : null;   // v100
  const bump = featureOn(CONFIG, 'folkBump') ? createBump(combat, CONFIG.featureValues.folkBump) : null;
  const aware = featureOn(CONFIG, 'folkNotice') ? CONFIG.featureValues.folkNotice : null, mind = talk && human ? createMind(() => combat.npcs, human, lines, random, aware, vary) : null, notice = aware && mind && featureOn(CONFIG, 'folkHitbox') ? createNotice(aware, { calm: mind.calm, soothe: mind.soothe }, random, vary) : null, meet = talk && createMeet(combat, talk, { reach: featureOn(CONFIG, 'folkReach') ? CONFIG.featureValues.folkReach : null, vary, mind, notice, speak, touched: (i, v) => you.touched(i, v) });
  const all = [], q = new THREE.Quaternion(), foot = new THREE.Vector3();
  const spot = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), dark = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -12, vertexShader: 'varying vec2 v; void main() { v = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 v; void main() { gl_FragColor = vec4(0.1, 0.06, 0.05, 0.42 * smoothstep(1.0, 0.1, length(v))); }' });

  async function load() {
    const get = async (f) => { const r = await fetch(DIR + f); if (!r.ok) throw new Error(f + ' ' + r.status); return r; };
    const [list, bin] = await Promise.all([get('folk.json').then((r) => r.json()), get(marked('folk.bin')).then((r) => r.arrayBuffer())]), part = ([at, n]) => bin.slice(at, at + n);
    const dolls = featureOn(CONFIG, 'folkHitbox') ? await get('doll.json').then((r) => r.json()).catch(() => ({})) : {}, limp = featureOn(CONFIG, 'folkDoll');   // v89: the skeleton for true hitboxes and the limp body
    for (const [i, w] of list.entries()) {
      const raw = await new Response(new Blob([part(w.pose)]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer();
      const d = dolls[w.name], rig = d ? createRig(w, d, new Uint16Array(raw)) : null; let P = new Uint16Array(raw), cols = w.cols;
      if (rig && limp) { cols += 3; const o = P, a = w.cols * 4; P = new Uint16Array(w.rows * cols * 4); for (let r = 0; r < w.rows; r++) { P.set(o.subarray(r * a, r * a + a), r * cols * 4); P.set(o.subarray(r * a + d.trunk * 12, r * a + d.trunk * 12 + 12), r * cols * 4 + a); } }   // one more bone: the hips (they stand like the trunk until it goes limp)
      const poses = new THREE.DataTexture(P, cols, w.rows, THREE.RGBAFormat, THREE.HalfFloatType); poses.needsUpdate = true;
      const map = new THREE.Texture(await createImageBitmap(new Blob([part(w.tex)], { type: 'image/webp' }))); map.flipY = false; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; map.needsUpdate = true;
      const mask = new THREE.Texture(await createImageBitmap(new Blob([part(w.mask)], { type: 'image/webp' }))); mask.flipY = false; mask.needsUpdate = true;
      const shapes = w.lods.map((l) => { const g = new THREE.BufferGeometry(), set = (k, a, s, norm) => g.setAttribute(k, new THREE.BufferAttribute(a, s, norm)), sp = new Int16Array(part(l.pos)), bo = new Uint8Array(part(l.bone)), we = new Uint8Array(part(l.wei)); if (rig && limp) splitWaist(sp, bo, we, d.trunk, rig.B, d.waist, d.soft, 1 / 16383.5);
      const ix = new Uint16Array(part(l.idx)); if (rig && limp && featureOn(CONFIG, 'folkSkin')) calmSkin(sp, bo, we, ix, d, CONFIG.featureValues.folkSkin, 1 / 16383.5);   // v91: no single points of the shirt that hang on the head
      set('position', sp, 3, true); set('normal', new Int8Array(part(l.nor)), 3, true); set('uv', new Uint16Array(part(l.uv)), 2, true); set('aCol', new Uint8Array(part(l.col)), 4, true); set('aMask', new Uint8Array(part(l.mask)), 2, true); set('aBone', bo, 4); set('aWei', we, 4, true); g.setIndex(new THREE.BufferAttribute(ix, 1));
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, w.height / 2, 0), w.height); return g; }), g = shapes[shapes.length - 1], size = C.size * w.fit;
      const f = scene.fog, m = new THREE.Mesh(g, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader: FRAG, uniforms: { map: { value: map }, poses: { value: poses }, row: { value: 0 }, row2: { value: 0 }, blend: { value: 1 }, head: { value: 0 }, open: { value: 0 }, mouth: { value: new THREE.Vector2(...LIPS) }, neck: { value: new THREE.Vector3(...w.neck) }, mask: { value: mask }, bend: { value: new THREE.Vector2() }, squash: { value: 0 }, stains: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) }, bleeds: { value: 0 }, soot: { value: 0 }, hit: { value: 0 }, tall: { value: w.height }, near: { value: f ? f.near : 1e6 }, far: { value: f ? f.far : 2e6 }, mist: { value: f ? f.color : new THREE.Color() } } }));
      const blob = new THREE.Mesh(spot, dark), [x, z] = C.places[i]; m.name = blob.name = 'folk'; scene.add(m, blob);
      const n = combat.addNpc({ name: w.name, x, z, h: w.height * size, speed: w.speed, yaw: 0, rig, size }); n.id = 'folk' + i; if (n.limps && featureOn(CONFIG, 'folkBlood')) { const p = g.attributes.position.array, f = new Float32Array(p.length); for (let k = 0; k < p.length; k++) f[k] = p[k] / 16383.5; n.skin = { pos: f, bone: g.attributes.aBone.array, wei: g.attributes.aWei.array }; } all.push({ w, size, shapes, n, m, blob, clip: null, mix: 1, old: 0, lift: 0, head: 0, open: 0, t: random() * 5, think: random() * 3, flash: 0, hp: n.hp, hello: 0, poses, own: null });
    }
  }
  const has = (k) => (featureOn(CONFIG, k) ? CONFIG.featureValues[k] : null); Object.assign(combat.bodies.how, { two: twoWebs(CONFIG), collapse: has('folkCollapse') && { ...has('folkCollapse'), ...(has('shotFlow') ? { hitSpread: has('shotFlow').hitSpread } : null) }, curl: has('folkCurl'), rise: has('folkRise'), flee: has('folkFlee'), chop: has('folkChop') });   // v91
  const ready = (pool ? pool.load({ scene, combat, C, limp: featureOn(CONFIG, 'folkDoll'), skin: featureOn(CONFIG, 'folkSkin') ? CONFIG.featureValues.folkSkin : null, blood: featureOn(CONFIG, 'folkBlood'), spot, dark, all, hush: (n) => lines.hush(n) }) : load()).catch((e) => console.warn('the monkeys did not load', e));

  /** eye = your eyes in the world. After combat.step. */
  function update(dt, eye, me, late = 0) {
    you = me; Object.assign(combat.bodies.eye, eye, { on: true }); if (pool) pool.mirror(dt);
    if (meet && you) { meet.update(dt, eye, you.vel, you.hands); if (bump) bump.update(dt); const s = you.voices(), f = you.fwd, l = Math.hypot(f.x, f.z) || 1; if (s) s.follow((n) => { const x = n.p.x - eye.x, z = n.p.z - eye.z, d = Math.hypot(x, n.p.y - eye.y, z); return { d, pan: (z * f.x - x * f.z) / l / Math.max(1.5, d) }; }); }
    if (pool) pool.think(dt, eye);
    for (const a of all) {
      if (pool && !a.on) { a.m.visible = a.blob.visible = false; continue; }
      const { w, n, m, blob, size } = a, u = m.material.uniforms, dx = eye.x - n.p.x, dz = eye.z - n.p.z, d = Math.hypot(dx, dz, eye.y - n.p.y);
      a.think -= dt; a.hello = Math.max(0, a.hello - dt);
      if (!pool && a.think < 0 && n.state === 'stand' && !(n.hold > 0)) {   // somewhere new, never far from its place; near you it looks at you and sometimes waves
        const r = n.ground > 0.05 ? 0.1 : n.scared > 0 ? C.stroll * 2 : C.stroll, t = random() * 6.28; n.goal = { x: n.home.x + Math.cos(t) * r * random(), z: n.home.z + Math.sin(t) * r * random(), face: d < C.look ? Math.atan2(dx, dz) : random() * 6.28 };
        if (!meet && d < C.look && !(n.scared > 0) && random() < 0.5) { n.goal = { x: n.p.x, z: n.p.z, face: Math.atan2(dx, dz) }; a.hello = w.clips.wave.sec; }
        a.think = n.scared > 0 ? 1 + random() : 4 + random() * 5;
      }
      if (n.attend > 0 && n.state === 'stand' && !(n.scared > 0) && !(n.hold > 0)) { n.goal = { x: n.p.x, z: n.p.z, face: Math.atan2(dx, dz) }; a.think = Math.max(a.think, 0.8); }   // you are here: it stands and turns to you
      if (notice && n.flee > 0 && n.state === 'stand') {   // v99: it has just got up: it looks at you, then goes away (hurt) or steps back (only pulled)
        if (!n.stared) { n.stared = aware.stareFirst; n.scared = 0; } n.stared -= dt; if (n.stared > 0) { n.gaze = eye; n.goal = { x: n.p.x, z: n.p.z, face: Math.atan2(dx, dz) }; a.think = 1; } else { n.stared = 0.001; if (n.hp >= whole) { const l = Math.hypot(dx, dz) || 1; if (d < 3) n.goal = { x: n.p.x - dx / l * aware.backOff, z: n.p.z - dz / l * aware.backOff, face: Math.atan2(dx, dz), back: aware.backSpeed }; a.think = 3; n.flee = 0; n.stared = 0; n.home = { x: n.p.x, z: n.p.z }; } else flee(); }
      } else if (n.flee > 0 && n.state === 'stand') flee();
      function flee() { n.flee -= dt; n.scared = Math.max(n.scared, 0.5); const l = Math.hypot(dx, dz) || 1; n.goal = { x: n.p.x - dx / l * 2, z: n.p.z - dz / l * 2 }; a.think = 1; a.hello = 0; if (n.flee <= 0) { n.stared = 0; n.goal = null; n.home = { x: n.p.x, z: n.p.z }; } }   // v91: it has just got up: away from here
      if (pool && n.goal) pool.edge(a);
      if (n.wave) { n.wave = false; a.hello = w.clips.wave.sec; }
      if (n.moving > 0 || (mind && !mind.calm(n)) || n.act && n.act.lift > 0.05) a.hello = 0;   // hit or lying: the wave stops at once
      if (n.up) { n.up = false; a.clip = 'idle'; a.t = 0; a.mix = 1; a.old = w.clips.idle.start; a.head = 0; }   // it has just stood up: the picture goes on from exactly there
      const lies = n.limps && n.state !== 'stand', fly = n.state === 'air' && !lies, name = a.follow ? a.o.job || a.o.clip : fly && mind ? 'walk' : fly || a.hello > 0 ? 'wave' : n.moving > 0 && n.state === 'stand' ? 'walk' : n.mouth !== undefined && n.state === 'stand' ? 'talk' : 'idle', c = w.clips[name]; if (name !== a.clip) { a.old = a.row ?? 0; a.mix = a.clip ? 0 : 1; a.clip = name; a.t = a.follow ? a.o.ct : mind && c.loop && name !== 'walk' ? random() * c.sec : 0; }   // never two monkeys in step
      a.t += dt * (fly ? 3 : name === 'walk' ? (n.backward ? -1 : 1) * (n.moving || 0) / (c.stride * size / c.sec) : n.freeze > 0 || n.state === 'down' ? 0 : 1);
      if (a.follow) a.t = a.o.ct; if (a.t < 0) a.t += c.sec; u.row.value = a.row = c.start + Math.min(((pool && !c.loop ? Math.min(a.t, c.sec * 0.999) : a.t % c.sec)) / c.sec, 0.999) * (c.n - 0.01);
      a.mix = Math.min(1, a.mix + dt / (a.follow ? 0.32 : 0.22)); u.row2.value = a.old; u.blend.value = a.mix * a.mix * (3 - 2 * a.mix);   // from one movement into the next without a jump
      const F = w.floor, low = (r) => { const i = Math.floor(r); return F[i] + (F[i + 1] - F[i]) * (r - i); }; a.lift = (low(u.row.value) * u.blend.value + low(a.old) * (1 - u.blend.value)) / 1000 * size;   // no hand goes into the ground
      const eyes = mind ? n.gaze : eye, see = eyes && d < C.look && n.state === 'stand' && !(n.dizzy > 0) ? Math.max(-1, Math.min(1, turnTo(Math.atan2(eyes.x - n.p.x, eyes.z - n.p.z) - n.yaw))) : 0; if (a.follow && !eyes) a.head += (a.o.head - a.head) * Math.min(1, dt * 8); else a.head += (Math.abs(see) >= 1 && d > 3 && !(n.notice?.look > 0) ? -a.head : see - a.head) * Math.min(1, dt * 5); u.head.value = a.head;   // the head follows you
      a.open += ((n.mouth || (a.follow && n.mouth === undefined ? pool.lips(a.o) : 0) || (n.state === 'air' && !(lies && (n.held || n.hp <= 0)) ? 0.8 : 0)) - a.open) * Math.min(1, dt * 30); u.open.value = a.open;
      if (n.hp < a.hp) a.flash = whiter; a.hp = n.hp; a.flash = Math.max(0, a.flash - dt * 9);
      if (u.standing) u.standing.value = lies || n.act && n.pose && n.body ? 0 : 1;
      m.visible = blob.visible = n.state !== 'gone'; if (!m.visible) continue;
      if (n.pose && !lies) { const p = n.pose; p.row = u.row.value; p.row2 = a.old; p.blend = u.blend.value; p.head = a.head; p.act = notice ? n.act : null; n.lift = n.state === 'stand' ? a.lift : 0; n.stamp = -1; }   // the hitboxes follow this very picture
      const L = n.stains; u.bleeds.value = L ? L.length : 0; if (L) for (let i = 0; i < L.length; i++) u.stains.value[i].set(L[i].x, L[i].y, L[i].z, Math.max(0.004, L[i].r));
      if (lies) { drawLimp(a, d, late); u.squash.value = 0; u.soot.value = Math.min(1, n.soot * 1.4); u.hit.value = a.flash; continue; }
      if (notice && n.act && n.pose && n.body) { boneMap(a); const B = n.body.rig.bones(n.pose), o = a.own.image.data; o.set(B); o.set(B, B.length); a.own.needsUpdate = true; a.seen = null; if (u.poses.value !== a.own) u.poses.value = a.own; u.row.value = u.row2.value = 0; u.blend.value = 1; u.head.value = 0; }   // v99: the recorded pose with a lifted hand or a nod
      else if (u.poses.value !== a.poses) u.poses.value = a.poses;
      m.quaternion.copy(q.set(n.q.x, n.q.y, n.q.z, n.q.w)); foot.set(0, -n.h / 2, 0).applyQuaternion(q); m.position.set(n.p.x + foot.x, n.p.y + foot.y + (n.state === 'stand' ? a.lift : 0), n.p.z + foot.z); m.scale.setScalar(size); m.geometry = pool ? pool.shape(a, d) : a.shapes[d < (m.geometry === a.shapes[0] ? C.fine + 0.4 : C.fine) ? 0 : 1];   // the finest model only close to you
      const co = Math.cos(n.yaw), si = Math.sin(n.yaw); u.bend.value.set(co * n.bend.x - si * n.bend.z, si * n.bend.x + co * n.bend.z); u.squash.value = Math.max(n.squash, n.duck ? Math.min(0.5, n.duck) : 0); u.soot.value = Math.min(1, n.soot * 1.4); u.hit.value = a.flash;
      const k = Math.max(0.35, 1 - (n.p.y - n.h / 2) * 0.25), long = 1 - Math.abs(foot.y) / (n.h / 2), s = (0.75 + long * 0.5) * k; blob.position.set(n.p.x, (n.ground || 0) + 0.02, n.p.z); blob.scale.set(s * size / 1.45, 1, s * size / 1.45); if (a.follow) blob.visible = false;   // (the crowd draws the shadow of those it leads)
    }
    plasters();
  }
  // plasters where a blade was (instead of blood): one drawing for all, only while there are some
  const P1 = { x: 0, y: 0, z: 0 }, P2 = { x: 0, y: 0, z: 0 }, Z = new THREE.Vector3(0, 0, 1), dir = new THREE.Vector3(), M = new THREE.Matrix4(), one = new THREE.Vector3(), roll = new THREE.Quaternion(); let stickers = null;
  function plasters() {
    const L = combat.bodies.marks; if (!L.length) { if (stickers) stickers.visible = false; return; }
    if (!stickers) { const pos = [], col = [], idx = [], bar = (w, h, z, t, c) => { const at = pos.length / 3, r = h / 2; pos.push(0, 0, z); for (let k = 0; k <= 20; k++) { const g = k / 20 * Math.PI * 2, x = Math.cos(g) * r + (Math.cos(g) >= 0 ? 1 : -1) * (w / 2 - r), y = Math.sin(g) * r; pos.push(x * Math.cos(t) - y * Math.sin(t), x * Math.sin(t) + y * Math.cos(t), z); if (k < 20) idx.push(at, at + k + 1, at + k + 2); } for (let k = 0; k < 22; k++) col.push(...c); }; bar(1.25, 0.4, 0.05, 0.78, [0.86, 0.6, 0.4]); bar(1.25, 0.4, 0.08, -0.78, [0.93, 0.68, 0.47]); bar(0.42, 0.4, 0.1, 0, [1, 0.93, 0.84]);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); stickers = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), CONFIG.featureValues.folkBlade.markMost); stickers.frustumCulled = false; stickers.name = 'plasters'; scene.add(stickers); }
    let k = 0; for (const e of L) { const b = e.n.limps && combat.bodies.place(e.n); if (!b) continue; b.world(e.part, e.l, P1); b.world(e.part, e.l2, P2); dir.set(P2.x - P1.x, P2.y - P1.y, P2.z - P1.z).normalize(); const s = CONFIG.featureValues.folkBlade.plasterSize * Math.min(1, e.t * 8 + 0.2, (CONFIG.featureValues.folkBlade.markLife - e.t) * 2); M.compose(foot.set(P1.x + dir.x * 0.006, P1.y + dir.y * 0.006, P1.z + dir.z * 0.006), q.setFromUnitVectors(Z, dir).multiply(roll.setFromAxisAngle(Z, e.turn)), one.setScalar(Math.max(0.001, s))); stickers.setMatrixAt(k++, M); }
    stickers.count = k; stickers.visible = k > 0; stickers.instanceMatrix.needsUpdate = true;
  }
  function boneMap(a) { if (!a.own) { const k = a.n.body.bones * 3; a.own = new THREE.DataTexture(new Float32Array(k * 2 * 4), k, 2, THREE.RGBAFormat, THREE.FloatType); a.seen = null; } }
  const smooth = featureOn(CONFIG, 'smoothPull'), whiter = featureOn(CONFIG, 'bladeSmooth') ? CONFIG.featureValues.bladeSmooth.steadyFlash : 1;
  /** A limp one: its bones come from the body itself (weapons/doll.js), no recorded movement at all. late = s since the last small step. */
  function drawLimp(a, d, late) {
    const { n, m, blob, size } = a, b = n.body, u = m.material.uniforms; boneMap(a);
    if (b.awake || n.state === 'rise' || a.seen !== n.t0) { if (b.holds.length) b.see(true); b.draw(a.own.image.data, n.p.x, n.p.y - n.h / 2, n.p.z); a.own.needsUpdate = true; a.seen = b.awake || n.state === 'rise' ? null : n.t0; a.ox = n.p.x; a.oy = n.p.y - n.h / 2; a.oz = n.p.z; }
    const f = b.awake && n.state === 'air' && !b.holds.length && !b.onFloor && !b.pins.length ? late : 0; u.poses.value = a.own; u.row.value = u.row2.value = 0; u.blend.value = 1; u.head.value = 0; u.bend.value.set(0, 0); a.head = 0;
    const go = smooth ? combat.bodies.drift(n, late) : { x: n.vel.x * f, y: n.vel.y * f, z: n.vel.z * f }; m.quaternion.identity(); m.position.set(a.ox + go.x, a.oy + go.y, a.oz + go.z); m.scale.setScalar(size); m.geometry = pool ? pool.shape(a, d) : a.shapes[d < C.fine + 0.4 ? 0 : 1];
    const y = pool || n.p.y > 0.1 ? combat.bodies.floorUnder(n.p.x, n.p.y, n.p.z) : 0, k = Math.max(0.3, 1 - (n.p.y - y) * 0.25), s = 2.1 * k * size / 1.45; blob.position.set(n.p.x, y + 0.03, n.p.z); blob.scale.set(s, 1, s);
  }
  /** v95: what the graphics chip should have before you need it: every shape of every monkey, and the picture of its limp bones. */
  const later = () => { for (const a of all) if (a.n.limps) boneMap(a); return all.map((a) => ({ mesh: a.m, list: a.shapes })); };
  return { update, ready, all, later, pool };
}
