// The big city's monkeys near you are real: the crowd (src/island/npcSim.js, mods/npcs.js) lends them to the weapons, webs and hands of the game (weapons/combat.js, render/folk.js).
// o = the monkey of the crowd, a = its real body ("actor", folk.js), n = the same for combat.js. o.real: 0 only crowd · 1 real, the crowd still leads it (it walks, talks, works on as before)
// · 2 real and on its own (you touched, webbed, hurt or greeted it) · 3 vanished for a while. Which ones: crowdChoose.js.
// Real ones use the very same models, poses, pictures and light as the crowd, so nothing jumps when they change.
import * as THREE from 'three';
import { createRig, splitWaist, calmSkin } from '../weapons/dollRig.js';
import { VERT, FRAG } from '../render/folk.js';
import { CONFIG } from '../config.js';
import { featureOn } from '../physics/features.js';
import { choose, inView, nearestSpot, POOL } from './crowdChoose.js';

const LODS = 4, SKIN = 2, UNIT = 1 / 16383.5;   // the four finer models; the one blood looks for its place on
export function createCrowdPool(crowd, view, wet = () => false) {
  const looks = new Map(), actors = [], idle = new Map(), lost = [], eye = { x: 0, y: 0, z: 0 }, fwd = { x: 0, y: 0, z: -1 }, everybody = [...crowd.list, ...crowd.workers]; let E = null, close = [], again = 0, lines = [], points = [], hooked = () => false, clock = 0;
  const stats = { taken: 0, given: 0, most: 0 };

  // the city's own light on the real ones: the crowd's drawing (mods/npcs.js) with the stains, the soot and the hit of folk.js
  const vert = VERT.replace('uniform sampler2D poses;', 'uniform sampler2D poses; uniform float standing, hip, trunk;').replace('int k = int(aBone[i] + 0.5) * 3;', 'float bone = aBone[i]; if (standing > 0.5 && abs(bone - hip) < 0.5) bone = trunk; int k = int(bone + 0.5) * 3;');
  const cut = FRAG.indexOf('uniform sampler2D map, mask;'), frag = () => FRAG.slice(0, cut) + /* glsl */`
    uniform sampler2D map; uniform sampler2D mask; uniform vec2 mouth; uniform float soot; uniform float hit; uniform float open; uniform vec3 fur; uniform vec3 coats[8]; uniform vec3 look; in vec3 vR; in vec2 vT; in vec3 vN; in vec3 vP; in vec4 vC; in float vH; in float vD; layout(location = 0) out vec4 o;
    ${view.lightGLSL}
    vec3 dye(vec3 c, float t) { const vec3 k = vec3(0.57735); float q = cos(t * 6.2832), s = sin(t * 6.2832); vec3 d = max(c * q + cross(k, c) * s + k * dot(k, c) * (1.0 - q), 0.0); float l = dot(c, vec3(0.3, 0.55, 0.15)), m = dot(d, vec3(0.3, 0.55, 0.15)); d *= clamp(l / max(m, 0.01), 0.6, 1.5); return mix(vec3(l), d, t > 0.001 ? 0.66 : 1.0); }
    void main() {
      vec3 n = normalize(vN), v = normalize(cameraPosition - vP); if (dot(n, v) < -0.35) n = -n; vec2 sh = sunShade(vP, n); float rim = pow(1.0 - max(dot(n, v), 0.0), 3.0); vec3 c = texture(map, vT, -0.5).rgb * vC.rgb, w = texture(mask, vT).rgb; const vec3 L = vec3(0.3, 0.55, 0.15);
      if (look.z > 0.5) c = mix(c, coats[int(look.z + 0.5)] * clamp(dot(sqrt(c), L) / dot(fur, L), 0.55, 1.35), w.r); if (look.x > 0.001) c = mix(c, dye(c, look.x), w.g);
      if (open > 0.02 && vR.z > 0.1 && abs(vR.x) < mouth.y * 1.2) {
        vec2 q = vec2(vR.x / (mouth.y * (0.92 - 0.2 * open)), (vR.y - mouth.x + 0.010 * open) / (0.004 + 0.019 * open)); float r = length(q), e = max(fwidth(r), 0.02), in1 = (1.0 - smoothstep(1.0 - e, 1.0 + e, r)) * smoothstep(0.02, 0.12, open) * smoothstep(0.3, 0.7, w.b);
        vec3 k = vec3(0.055, 0.008, 0.012); k = mix(k, vec3(0.55, 0.12, 0.12), 1.0 - smoothstep(0.55, 0.75, length((q - vec2(0.0, -0.85)) / vec2(0.75, 0.9)))); k = mix(k, vec3(0.80, 0.77, 0.68), smoothstep(0.52, 0.62, q.y) * smoothstep(0.25, 0.5, open) * (1.0 - smoothstep(0.6, 0.75, abs(q.x)))); c = mix(c, k, in1); }
      c *= look.y; float wet = bleeds > 0 ? soaked(vR) * step(vC.a, 0.5) : 0.0; if (wet > 0.0) c = mix(c, c * vec3(0.20, 0.012, 0.018) + vec3(0.072, 0.002, 0.004), wet * 0.96);
      vec3 edge = ${view.material.uniforms.night ? '(sunCol * 0.42 + skyCol * 0.32 + lampL * 0.5)' : 'vec3(0.55, 0.5, 0.4)'} * rim * (0.25 + 0.5 * sh.x);
      c *= islandLight(n, sh) * mix(0.68, 1.06, smoothstep(0.0, 0.45, vH)) * mix(0.82, 1.0, n.y * 0.5 + 0.5) + edge; if (vC.a > 0.5) c = vec3(2.2, 2.2, 2.0);
      if (wet > 0.0) c += wet * (0.26 * pow(max(dot(n, normalize(v + sunDir)), 0.0), 38.0) * sh.x + 0.05 * rim); c = mix(c, vec3(0.045, 0.04, 0.045) * (0.6 + rim * 2.0), soot * 0.88 * step(vC.a, 0.5)); c *= 1.0 + hit * 0.55;
      o = linearToOutputTexel(vec4(islandFog(c, distance(vP, cameraPosition)), 1.0));
    }`;

  /** Everything that all monkeys of one look share. s = its set in mods/npcs.js. */
  function makeLook(s, d) {
    const { n } = s, w = { ...n, floor: s.floor }, rig = d ? createRig(w, d, s.poses.image.data) : null, limp = !!(rig && E.limp), some = everybody.find((o) => o.name === n.name), size = some.height / some.T.height;
    const shapes = s.lods.slice(0, LODS).map(({ m }) => {
      const g = new THREE.BufferGeometry(), from = m.geometry.attributes, own = (k) => { const a = from[k]; return new THREE.BufferAttribute(a.array.slice(), a.itemSize, a.normalized); }, pos = own('position'), bone = own('aBone'), wei = own('aWei');
      if (limp) { splitWaist(pos.array, bone.array, wei.array, d.trunk, rig.B, d.waist, d.soft, UNIT); if (E.skin) calmSkin(pos.array, bone.array, wei.array, m.geometry.index.array, d, E.skin, UNIT); }
      for (const k of ['normal', 'uv', 'aCol', 'aMask']) g.setAttribute(k, from[k]); g.setAttribute('position', pos); g.setAttribute('aBone', bone); g.setAttribute('aWei', wei); g.setIndex(m.geometry.index); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, w.height / 2, 0), w.height); return g;
    });
    let skin = null; if (limp && E.blood) { const p = shapes[SKIN].attributes.position.array, f = new Float32Array(p.length); for (let k = 0; k < p.length; k++) f[k] = p[k] * UNIT; skin = { pos: f, bone: shapes[SKIN].attributes.aBone.array, wei: shapes[SKIN].attributes.aWei.array }; }
    return { s, w, d, size, shapes, skin, numbers: rig && rig.numbers, first: rig, hip: rig ? w.cols / 3 : -1 };
  }
  function makeActor(name) {
    const K = looks.get(name), { s, w, d, size } = K, V = (v) => ({ value: v }), rig = K.first || (d ? createRig(w, d, K.numbers) : null); K.first = null;
    const mat = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vert, fragmentShader: E.frag, uniforms: { ...view.material.uniforms, ...Object.fromEntries(['map', 'mask', 'mouth', 'neck', 'fur', 'coats'].map((k) => [k, s.mat.uniforms[k]])), poses: V(s.poses), row: V(0), row2: V(0), blend: V(1), head: V(0), open: V(0), bend: V(new THREE.Vector2()), squash: V(0), stains: V(Array.from({ length: 8 }, () => new THREE.Vector4())), bleeds: V(0), soot: V(0), hit: V(0), tall: V(w.height), standing: V(1), hip: V(K.hip), trunk: V(d ? d.trunk : -1), look: V(new THREE.Vector3(0, 1, 0)) } });
    const m = new THREE.Mesh(K.shapes[LODS - 1], mat), blob = new THREE.Mesh(E.spot, E.dark); m.name = blob.name = 'folk'; m.visible = blob.visible = false; E.scene.add(m, blob);
    const n = E.combat.addNpc({ name, x: 0, z: 0, h: w.height * size, speed: 1, yaw: 0, rig, size }); E.combat.leave(n); if (n.limps && K.skin) n.skin = K.skin;
    const a = { w, size, shapes: K.shapes, n, m, blob, clip: null, mix: 1, old: 0, lift: 0, head: 0, open: 0, t: 0, think: 0, flash: 0, hp: n.hp, hello: 0, poses: s.poses, own: null, on: false, o: null, follow: false, quiet: 0, aim: 0, lod: 3 }; E.all.push(a); return a;
  }
  /** Called once by folk.js. env = { scene, combat, C, limp, skin, blood, spot, dark, all, mind } */
  async function load(env) {
    const t0 = performance.now(); let busy = 0; E = env; E.combat.bodies.wet = wet; E.frag = frag(); const dolls = await fetch('assets/npcs/city-doll.json').then((r) => (r.ok ? r.json() : {}));
    for (const s of crowd.looks) { await s.done; const t = performance.now(); looks.set(s.n.name, makeLook(s, dolls[s.n.name])); idle.set(s.n.name, [makeActor(s.n.name)]); busy += performance.now() - t; stats.loadMost = Math.max(stats.loadMost || 0, Math.round(performance.now() - t)); await new Promise((r) => setTimeout(r, 0)); }
    stats.loadWork = Math.round(busy); stats.loadAll = Math.round(performance.now() - t0);
  }

  const row = (w, clip, t) => { const c = w.clips[clip]; return c.start + Math.min(c.n - (c.loop ? 0.001 : 1.001), (t / c.sec) * c.n); };
  function take(o) {
    const a = idle.get(o.name)?.pop() || (looks.has(o.name) ? makeActor(o.name) : null); if (!a) return null; const { n, w } = a, M = o.keep;
    E.combat.renew(n, { x: o.x, y: o.y, z: o.z, yaw: o.a }); Object.assign(n, { who: o.id, id: 'c' + o.id, speed: o.speed || 0.8, mind: M ? M.mind : undefined, meet: M ? M.meet : undefined, notice: M ? M.notice : undefined, act: null, attend: 0, wave: false, hold: 0, stared: 0, gaze: null, moving: 0, watching: false, led: true, outAt: undefined }); delete n.mouth;
    if (n.mind) Object.assign(n.mind, { hp: n.hp, scared: 0, state: 'stand', todo: null, watch: null, sore: false, seen: 0 });
    Object.assign(a, { o, on: true, follow: true, clip: o.job || o.clip, t: o.ct, mix: o.mix, old: row(w, o.prev, o.pt), row: row(w, o.job || o.clip, o.ct), head: o.head, open: 0, hello: 0, think: 0, flash: 0, hp: n.hp, quiet: 0, aim: 0, seen: null, lod: 3 });
    a.m.material.uniforms.look.value.set(o.hue, o.light, o.coat || 0); o.real = 1; actors.push(a); stats.taken++; stats.most = Math.max(stats.most, actors.length); lead(a); return a;
  }
  function give(a) {
    const { n, o } = a; actors.splice(actors.indexOf(a), 1); idle.get(o.name).push(a); a.on = false; a.o = null; a.follow = false; a.m.visible = a.blob.visible = false; o.keep = { mind: n.mind, meet: n.meet, notice: n.notice }; o.real = 0; a.hop = null; if (o.job && o.place) { o.drop = null; Object.assign(o, o.place); } stats.given++;
    for (const b of actors) if (b.n.mind?.watch?.n === n) b.n.mind.watch = null; E.hush?.(n); E.combat.leave(n);
  }
  /** The crowd leads: the real one stands where the crowd's monkey is. */
  function lead(a) {
    const { n, o } = a; n.p.x = o.x; n.p.z = o.z; n.ground = o.y; n.p.y = o.y + n.h / 2; n.yaw = o.a; n.q.x = n.q.z = 0; n.q.y = Math.sin(o.a / 2); n.q.w = Math.cos(o.a / 2); n.vel.x = n.vel.y = n.vel.z = 0; n.goal = null; n.moving = o.job ? 0 : o.v; if (n.home) { n.home.x = o.x; n.home.y = o.y; n.home.z = o.z; }
  }
  const touched = (n) => n.state !== 'stand' || n.held || n.web || n.scared > 0 || n.flee > 0 || n.hold > 0 || n.freeze > 0 || n.drag || n.later || n.spin || n.squash > 0.02 || n.duck > 0 || n.dizzy > 0 || Math.hypot(n.vel.x, n.vel.z) > 0.3;
  const asked = (n) => n.attend > 0 || n.goal || n.wave || n.act || n.watching || n.mouth !== undefined;   // it has to do with you: it leaves its walk for that; a builder answers and works on
  const hurt = (n) => n.hp < n.mind?.max || n.hp <= 0 || n.soot > 0.05 || (n.stains && n.stains.length > 0) || (n.mind && n.body && n.body.pins.length > 0);
  /** A builder leaves his work: his workplace stays, his tools fall (island/fallenTools.js); a driver is thrown out of the digger beside it. */
  const tools = featureOn(CONFIG, 'workTools');
  function leaves(a) {
    const { n, o } = a, P = o.place; a.back = 0; o.drop = { x: P.x, y: P.y, z: P.z, a: P.a, k: 0, back: false }; if (o.job !== 'excavator' || n.held || n.send || hooked(n)) return;
    let s = 1, best = -1; for (const q of [1, -1]) { const x = Math.cos(P.a) * q, z = -Math.sin(P.a) * q, w = E.combat.cast({ x: n.p.x, y: n.p.y + 0.3, z: n.p.z }, { x, y: 0, z }, 6), t = w ? w.t : 6; if (t > best) { best = t; s = q; } }
    E.combat.bodies.toss(n, { x: Math.cos(P.a) * s * 3.2, y: 3.4, z: -Math.sin(P.a) * s * 3.2 });
  }
  /** He is well again: he walks back, takes his tools and works on. */
  function returns(a, dt, free) {
    const { n, o } = a, P = o.place, far = Math.hypot(P.x - n.p.x, P.z - n.p.z), digger = o.job === 'excavator'; if (!free || n.state !== 'stand' || touched(n) || n.attend > 0 || n.mouth !== undefined) { a.back = 0; return; }
    a.back += dt; if (a.back < 4) return; if (far < (digger ? 3.4 : 0.45) && Math.abs(n.ground - P.y) < 1.5) { const from = { x: n.p.x, y: n.ground, z: n.p.z, a: n.yaw }; n.goal = null; join(a, from); o.drop ||= { ...P, k: 1 }; a.hop = { from, t: 0, sec: digger ? 0.8 : 0.45, up: digger ? 1.3 : 0 }; return; }
    if (!n.goal && far < 40) n.goal = { x: P.x, z: P.z };
  }
  function hop(a, dt) {
    const H = a.hop, { o } = a, P = o.place, u = Math.min(1, (H.t += dt) / H.sec), f = u * u * (3 - 2 * u); let turn = P.a - H.from.a; turn -= Math.round(turn / 6.2832) * 6.2832; o.x = H.from.x + (P.x - H.from.x) * f; o.z = H.from.z + (P.z - H.from.z) * f; o.y = H.from.y + (P.y - H.from.y) * f + Math.sin(u * Math.PI) * H.up; o.a = H.from.a + turn * f;
    if (u >= 1) { o.drop.back = true; if (o.drop.k <= 0 || H.t > 3) { a.hop = null; o.drop = null; Object.assign(o, P); } }
  }
  function own(a) { if (tools && a.o.job && !a.o.drop) leaves(a); a.hop = null; if (a.o.drop) a.o.drop.back = false; a.follow = false; a.quiet = 0; a.n.led = false; a.o.real = 2; a.o.to = null; a.o.end = null; a.o.path = []; a.o.v = 0; }
  /** After the physics: who leads whom. */
  function mirror() {
    for (const a of actors) {
      const { n, o } = a; if (a.follow && touched(n)) own(a);
      if (a.follow) lead(a); else { o.x = n.p.x; o.y = n.state === 'stand' ? n.ground : n.p.y - n.h / 2; o.z = n.p.z; o.a = n.yaw; o.to = null; o.v = 0; o.clip = o.prev = o.job || 'idle'; o.left = 0; }
    }
  }
  /** The crowd leads it again from where it stands. */
  function join(a, p = null) {
    const { n, o } = a; if (p) { o.x = p.x; o.y = p.y; o.z = p.z; if (p.a !== undefined) o.a = p.a; } else { o.x = n.p.x; o.y = n.ground; o.z = n.p.z; o.a = n.yaw; }
    Object.assign(o, { real: 1, to: null, end: null, path: [], v: 0, spin: 0, clip: o.job || 'idle', prev: o.job || 'idle', mix: 1, head: a.head, left: 0, hello: 15, act: 2 + Math.random() * 4, rest: 0, stuck: 0 }); if (!o.job) o.ct = o.pt = a.clip === 'idle' ? a.t % a.w.clips.idle.sec : 0; n.led = true; a.follow = true; lead(a);
  }
  /** Somewhere it lives, where you do not see it. */
  function hidden(o) { if (o.job) return seen(o.place) ? null : o.place; const A = o.G.all; for (let k = 0; k < 12; k++) { const p = A[Math.floor(Math.random() * A.length)]; if (!seen(p) && crowd.list.every((q) => q === o || q.real === 3 || Math.abs(q.x - p.x) > 1 || Math.abs(q.z - p.z) > 1 || Math.abs(q.y - p.y) > 2)) return p; } return null; }
  const seen = (p) => { const d = Math.hypot(p.x - eye.x, p.y - eye.y, p.z - eye.z); return d < POOL.away || (d < 170 && inView(eye, fwd, p)); };
  for (const o of crowd.workers) o.place = { x: o.x, y: o.y, z: o.z, a: o.a };

  /** Where you look, point and shoot. Every picture, before the monkeys are drawn. */
  function look(e, f, L, P, hook) { eye.x = e.x; eye.y = e.y; eye.z = e.z; fwd.x = f.x; fwd.y = f.y; fwd.z = f.z; lines = L; points = P; hooked = hook; }
  /** After the monkeys' minds: takes over, gives back. */
  function think(dt) {
    clock += dt; if (!looks.size) return;
    for (const a of [...actors]) {
      const { n, o } = a; if (n.state === 'gone') { give(a); o.real = 3; lost.push({ o, t: clock + POOL.back }); continue; }
      if (tools && o.job) { if (a.follow && a.hop) hop(a, dt); else if (!a.follow) { returns(a, dt, !n.held && !n.web && !hooked(n)); if (a.follow) continue; } }
      if (a.follow) { if (o.job) { n.act = null; n.wave = false; n.goal = null; if (touched(n)) own(a); } else if (touched(n) || asked(n)) own(a); continue; }
      if (n.state !== 'gone' && !n.held && n.ground !== undefined && wet(n.p.x, n.p.z, n.p.y - n.h / 2)) { E.combat.say('poof', { npc: n, at: { ...n.p } }); give(a); o.real = 3; lost.push({ o, t: clock + POOL.back }); continue; }   // it fell into the water: it is back at its place later
      const d = Math.hypot(n.p.x - eye.x, n.p.y - eye.y, n.p.z - eye.z), unseen = d > POOL.gone || (d > POOL.away && !inView(eye, fwd, n.p)), free = !n.held && !n.web && !hooked(n);
      a.out = unseen && free ? (a.out || 0) + dt : 0;
      if (a.out > (d < POOL.gone && (n.state !== 'stand' || hurt(n)) ? POOL.lie : 0)) { const p = hidden(o); if (p) { join(a, p); give(a); a.out = 0; } continue; }
      a.quiet = free && !touched(n) && !(n.attend > 0) && !n.act && n.mouth === undefined && !(a.hello > 0) && !hurt(n) && !(n.mind?.todo) ? a.quiet + dt : 0;
      if (a.quiet > POOL.calm && !o.job) {   // quiet again: from here on it lives its own life, or it walks back to where its people are
        const at = nearestSpot(o, n.p.x, n.ground, n.p.z); if (at && at.d < 0.4) join(a); else if (at && at.d < 25 && a.quiet < 20) { if (!n.goal) n.goal = { x: at.p.x, z: at.p.z }; } else if (!n.goal) n.goal = null;
      }
    }
    for (let k = lost.length - 1; k >= 0; k--) if (clock > lost[k].t) { const { o } = lost[k], p = hidden(o); if (p) { lost.splice(k, 1); Object.assign(o, { x: p.x, y: p.y, z: p.z, to: null, end: null, path: [], v: 0, real: 0, keep: null, drop: null, clip: o.job || 'idle', prev: o.job || 'idle', mix: 1 }); if (p.a !== undefined) o.a = p.a; } else lost[k].t = clock + 2; }
    if ((again -= dt) <= 0) { again = 0.25; close = everybody.filter((o) => Math.abs(o.x - eye.x) < POOL.gunFar + 10 && Math.abs(o.z - eye.z) < POOL.gunFar + 10); }
    const want = choose(close.filter((o) => o.real !== 3 && o.real !== 2), eye, lines, points);
    if (actors.length >= POOL.most + POOL.extra + 6) { let far = null, d = POOL.away; for (const a of actors) { const e = a.follow || a.n.held || a.n.web || hooked(a.n) ? 0 : Math.hypot(a.n.p.x - eye.x, a.n.p.y - eye.y, a.n.p.z - eye.z); if (e > d) { d = e; far = a; } } if (far) { const o = far.o; give(far); o.real = 3; lost.push({ o, t: clock + POOL.back }); } }   // too many on their own: the one furthest away goes
    for (const o of want) if (!o.real && actors.length < POOL.most + POOL.extra + 6) take(o);
    for (const a of [...actors]) { if (!a.follow) continue; if (want.includes(a.o)) a.aim = 0; else if ((a.aim += dt) > POOL.linger && !hooked(a.n)) give(a); }
  }
  /** It walks by itself (away from you): never over an edge or into the water. */
  function edge(a) {
    const { n } = a, g = n.goal; if (a.follow || n.state !== 'stand') return; const x = g.x - n.p.x, z = g.z - n.p.z, d = Math.hypot(x, z); if (d < 0.12) return;
    const ok = (t) => { const c = Math.cos(t), s = Math.sin(t), ux = (x * c + z * s) / d, uz = (z * c - x * s) / d; for (const r of [0.35, 0.8]) { const px = n.p.x + ux * r, pz = n.p.z + uz * r, y = E.combat.bodies.floorUnder(px, n.ground + 0.5, pz); if (y < n.ground - 0.3 || wet(px, pz, y)) return null; } return { ux, uz }; };
    if (ok(0)) return; for (const t of [0.7, -0.7, 1.4, -1.4, 2.1, -2.1]) { const w = ok(t); if (w) { g.x = n.p.x + w.ux * Math.min(d, 2); g.z = n.p.z + w.uz * Math.min(d, 2); delete g.back; return; } } n.goal = { x: n.p.x, z: n.p.z, face: g.face };
  }
  /** The same steps of detail as the crowd (mods/npcs.js). */
  function shape(a, d) { const N = crowd.near; let i = a.lod; while (i < LODS - 1 && d > N[i] * 1.1) i++; while (i > 0 && d < N[i - 1] * 0.94) i--; a.lod = i; return a.shapes[i]; }
  return { load, mirror, think, look, edge, shape, take, actors, stats, lips: (o) => crowd.lips(o), near: () => true, everybody, sizes: POOL };
}
