// The monkey people: the user's NPC pack v6 (npcList.js + assets/city/npcs.bin, packed by tools/packNpcs.mjs from npcData.js, made by tools/recordNpcs.mjs + tools/bakeNpcs.mjs) living all over the island.
// One draw call per model and level of detail; the graphics chip bends arms, fingers and heads from a table of recorded poses.
// Who is drawn: everybody your eyes can reach, with room to spare at the edges; far away they fade in softly; the level of detail changes with some slack, so nobody flickers.
// For the game: w.data.npcs = { list, groups, workers, update, setPlayer({x,y,z} | null), getBoxes() }.
import { NPCS } from '../npcList.js';
import { unpackNpc } from '../npcLoad.js';
import { createNpcs, SCALE as ISLAND } from '../npcSim.js';
import { FLOOR } from '../npcFloor.js';
import { fallenRow, fallen } from '../fallenTools.js';
import { MASKS } from '../npcMasks.js';
/** Fur as painted (0-255), per model; its shades are kept when a monkey gets another colour. */
const FUR = { kid_cap: [173, 114, 45], girl_bow: [170, 89, 60], dad_green: [80, 51, 38], mom_red: [214, 184, 136], grandpa: [107, 106, 109], grandma: [178, 175, 178], baller: [72, 52, 45], hippie: [153, 68, 54], runner: [203, 174, 130], tourist: [152, 88, 47], hipster: [122, 123, 127] };
const COAT = [[1, 1, 1], [236, 233, 226], [50, 48, 54], [134, 136, 142], [98, 64, 44], [214, 160, 74], [186, 92, 46], [214, 190, 152]];      // coat 1..7
/** One more pose for a builder's tools: lying on the ground (twice, the drawing always reads two rows). */
function lay(n, d, data, half) {
  const f = new Float32Array(d.pose.length), q = d.lods[d.lods.length - 1]; for (let k = 0; k < f.length; k++) f[k] = half.fromHalfFloat(d.pose[k]); const pos = new Float32Array(q.pos.length), wei = new Float32Array(q.wei.length), top = q.wei instanceof Uint8Array ? 255 : 65535; for (let k = 0; k < pos.length; k++) pos[k] = q.pos[k] / 16383.5; for (let k = 0; k < wei.length; k++) wei[k] = q.wei[k] / top;
  const { row } = fallenRow(f, n.rows, n.cols / 3, { pos, bone: q.bone, wei }); for (let r = 0; r < 2; r++) for (let k = 0; k < row.length; k++) data[(n.rows + r) * n.cols * 4 + k] = half.toHalfFloat(row[k]);
}
/** The mouth line, on the monkey standing still: height, half its width. Everything below it is the jaw. */
const MOUTH = { kid_cap: [0.658, 0.087], girl_bow: [0.658, 0.087] }, LIPS = [0.654, 0.077];
import { rideSeats } from './fair.js';

/** Up to where each level of detail is used, for monkeys of the island's size (smaller ones change sooner). */
export const RANGE = [2.4, 6.5, 17, 40, 240], FADE = 205, TOWN = [175, 145];      // TOWN: in the big city the crowd ends a little earlier (end, start of fading)
const bytes = (s) => { const t = atob(s), b = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) b[i] = t.charCodeAt(i); return b.buffer; };
export const TYPES = Object.fromEntries(NPCS.filter((n) => !n.tool).map((n) => [n.name, { speed: n.speed, own: n.own, height: n.height, seat: n.seat, acts: n.acts, photo: n.photo, clips: n.clips }]));

/** Everything the monkeys need to know about the map. */
export const lifeOf = (w) => { const C = [...w.cells.values()]; return { types: TYPES, rides: rideSeats(), geo: C.filter((c) => c.layer !== 'far').map((c) => c.b), floors: C.filter((c) => c.layer === 'base').map((c) => c.b) }; };

/** o = another town's own lists: { homes, walks, works, rides, map }. */
export function dress(w, o = {}) {
  const sim = createNpcs(w.boxes, { ...lifeOf(w), ...o }), SCALE = sim.scale, REACH = o.map ? TOWN[0] : RANGE[4], fade = o.map ? TOWN[1] : FADE, NEAR = RANGE.map((d, i) => (i < 4 ? Math.max(i ? 0 : 1.9, d * SCALE / ISLAND) : d)); let player = null;
  w.data.npcs = { looks: [], near: NEAR, list: sim.list, groups: sim.groups, riders: sim.riders, workers: sim.workers, update: (dt, eye = null) => sim.update(dt, player, eye), setPlayer: (p) => { player = p; }, getBoxes: () => [...sim.list, ...sim.workers].map((o) => { const q = o.job === 'excavator' ? 1.1 : 0.35; return { tag: 'npc', id: o.id, min: { x: o.x - q, y: o.y, z: o.z - q }, max: { x: o.x + q, y: o.y + (q > 1 ? 2 : o.height * 0.95), z: o.z + q } }; }) };
  w.custom((THREE, group, view) => {
    const material = (map, n, poses, far, mask) => new THREE.ShaderMaterial({ defines: far ? { FAR: 1 } : {},
      glslVersion: THREE.GLSL3, uniforms: { ...view.material.uniforms, map: { value: map }, mask: { value: mask }, mouth: { value: new THREE.Vector2(...(MOUTH[n.name] || LIPS)) }, poses: { value: poses }, neck: { value: new THREE.Vector3(...n.neck) }, fur: { value: new THREE.Vector3(...(FUR[n.name] || [0, 0, 0])).divideScalar(255) }, coats: { value: COAT.map((c) => new THREE.Vector3(...c.map((v) => (v / 255) ** 2.2))) } },
      vertexShader: /* glsl */`
        precision highp sampler2D; uniform sampler2D poses; uniform vec3 neck; in vec4 aCol; in vec4 aBone; in vec4 aWei; in vec2 aMask;      // aMask: head, clothes
        in vec4 aPose; in vec4 aLook;      // aPose: pose now, pose before, blend, head turn. aLook: colour of the clothes, brightness, colour of the fur, how far the mouth is open
        uniform vec2 mouth; out vec3 vR; flat out float vOpen;
        out vec3 vP; out vec3 vN; out vec2 vT; out vec4 vC; out float vH; flat out vec3 vLook; flat out float vFade;
        vec3 r0, r1; vec4 a, b, c;
        void add(int bone, float row, float w) { if (w < 0.004) return; int r = int(floor(row)), k = bone * 3; float f = row - floor(row);
          a += w * mix(texelFetch(poses, ivec2(k, r), 0), texelFetch(poses, ivec2(k, r + 1), 0), f); b += w * mix(texelFetch(poses, ivec2(k + 1, r), 0), texelFetch(poses, ivec2(k + 1, r + 1), 0), f); c += w * mix(texelFetch(poses, ivec2(k + 2, r), 0), texelFetch(poses, ivec2(k + 2, r + 1), 0), f); }
        vec2 rot(vec2 v, float t) { float s = sin(t), q = cos(t); return vec2(v.x * q - v.y * s, v.x * s + v.y * q); }
        void main() {
          a = b = c = vec4(0.0); for (int i = 0; i < 4; i++) { float w = aWei[i]; if (w < 0.004) break; int k = int(aBone[i] + 0.5); add(k, aPose.x, w * aPose.z); add(k, aPose.y, w * (1.0 - aPose.z)); }
          vec4 P = vec4(position * 2.0, 1.0); vR = P.xyz; vOpen = aLook.w;
          #ifndef FAR
          if (aLook.w > 0.01 && aMask.x > 0.5) {      // the jaw drops, the upper lip lifts a little
            float side = 1.0 - smoothstep(mouth.y * 1.1, mouth.y * 2.0, abs(P.x)), front = smoothstep(0.02, 0.14, P.z), y = P.y - mouth.x;
            P.y += aLook.w * side * front * (y < 0.0 ? -0.034 * smoothstep(0.0, 0.012, -y) * (1.0 - smoothstep(0.06, 0.12, -y)) : 0.006 * smoothstep(0.0, 0.01, y) * (1.0 - smoothstep(0.02, 0.05, y))); }
          #endif
          vec3 L = vec3(dot(a, P), dot(b, P), dot(c, P)), D = vec3(dot(a.xyz, normal), dot(b.xyz, normal), dot(c.xyz, normal));
          float h = aPose.w * aMask.x; L.zx = neck.zx + rot(L.zx - neck.zx, h); D.zx = rot(D.zx, h); mat4 M = modelMatrix * instanceMatrix;
          vec4 W = M * vec4(L, 1.0); vP = W.xyz; vN = mat3(M) * D; vT = uv; vC = aCol * aCol; vH = L.y; vLook = aLook.xyz; vFade = 1.0 - smoothstep(${fade.toFixed(1)}, ${(REACH - 2).toFixed(1)}, distance(M[3].xyz, cameraPosition)); gl_Position = projectionMatrix * viewMatrix * W;
        }`,
      fragmentShader: /* glsl */`
        uniform sampler2D map; uniform sampler2D mask; uniform vec2 mouth; in vec3 vR; flat in float vOpen; uniform vec3 fur; uniform vec3 coats[8]; in vec3 vP; in vec3 vN; in vec2 vT; in vec4 vC; in float vH; flat in vec3 vLook; flat in float vFade; layout(location = 0) out vec4 outColor;
        ${view.lightGLSL}
        vec3 dye(vec3 c, float t) { const vec3 k = vec3(0.57735); float q = cos(t * 6.2832), s = sin(t * 6.2832); vec3 d = max(c * q + cross(k, c) * s + k * dot(k, c) * (1.0 - q), 0.0); float l = dot(c, vec3(0.3, 0.55, 0.15)), m = dot(d, vec3(0.3, 0.55, 0.15)); d *= clamp(l / max(m, 0.01), 0.6, 1.5); return mix(vec3(l), d, t > 0.001 ? 0.66 : 1.0); }      // same brightness, a little softer: cloth, not neon
        void main() {
          #ifdef FAR
            if (vFade < 0.999 && fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715)))) > vFade) discard;      // soft appearing
          #endif
          vec3 n = normalize(vN), v = normalize(cameraPosition - vP); if (dot(n, v) < -0.35) n = -n; vec2 sh = sunShade(vP, n); float rim = pow(1.0 - max(dot(n, v), 0.0), 3.0);
          // which spot is fur, shirt or skin stands in a picture of its own (tools/npcMasks.py); the far model has it in its corners
          #ifdef FAR
            vec3 c = vC.rgb, w = vec3(vT, 0.0);
          #else
            vec3 c = texture(map, vT).rgb * vC.rgb, w = texture(mask, vT).rgb;
          #endif
          const vec3 L = vec3(0.3, 0.55, 0.15);
          if (vLook.z > 0.5) c = mix(c, coats[int(vLook.z + 0.5)] * clamp(dot(sqrt(c), L) / dot(fur, L), 0.55, 1.35), w.r);
          if (vLook.x > 0.001) c = mix(c, dye(c, vLook.x), w.g);
          #ifndef FAR
          if (vOpen > 0.02 && vR.z > 0.1 && abs(vR.x) < mouth.y * 1.2) {      // the open mouth: dark inside, teeth above, tongue below
            vec2 q = vec2(vR.x / (mouth.y * (0.92 - 0.2 * vOpen)), (vR.y - mouth.x + 0.010 * vOpen) / (0.004 + 0.019 * vOpen)); float r = length(q), e = max(fwidth(r), 0.02), in1 = (1.0 - smoothstep(1.0 - e, 1.0 + e, r)) * smoothstep(0.02, 0.12, vOpen) * smoothstep(0.3, 0.7, w.b);
            vec3 k = vec3(0.055, 0.008, 0.012); k = mix(k, vec3(0.55, 0.12, 0.12), 1.0 - smoothstep(0.55, 0.75, length((q - vec2(0.0, -0.85)) / vec2(0.75, 0.9)))); k = mix(k, vec3(0.80, 0.77, 0.68), smoothstep(0.52, 0.62, q.y) * smoothstep(0.25, 0.5, vOpen) * (1.0 - smoothstep(0.6, 0.75, abs(q.x))));
            c = mix(c, k, in1); }
          #endif
          c *= vLook.y;
          c *= islandLight(n, sh) * mix(0.68, 1.06, smoothstep(0.0, 0.45, vH)) * mix(0.82, 1.0, n.y * 0.5 + 0.5) + ${view.material.uniforms.night ? '(sunCol * 0.42 + skyCol * 0.32 + lampL * 0.5)' : 'vec3(0.55, 0.5, 0.4)'} * rim * (0.25 + 0.5 * sh.x);      // painted look: darker towards the ground, a soft light edge
          if (vC.a > 0.5) c = vec3(2.2, 2.2, 2.0);
          outColor = linearToOutputTexel(vec4(islandFog(c, distance(vP, cameraPosition)), 1.0));
        }`,
    });
    const sets = [], M = new THREE.Matrix4(), e = M.elements, eye = new THREE.Vector3();
    for (const n of NPCS) {
      const crowd = n.tool ? sim.workers.filter((o) => o.job === n.name) : [...sim.list, ...sim.riders, ...sim.workers].filter((o) => o.name === n.name); if (!crowd.length) continue;
      const poses = new THREE.DataTexture(new Uint16Array(n.cols * (n.rows + (n.tool ? 2 : 0)) * 4), n.cols, n.rows + (n.tool ? 2 : 0), THREE.RGBAFormat, THREE.HalfFloatType), data = unpackNpc(n), unpack = data.then((d) => { poses.image.data.set(d.pose); if (n.tool && n.name !== 'excavator') lay(n, d, poses.image.data, THREE.DataUtils); poses.needsUpdate = true; }); unpack.catch((e) => console.error('monkeys: ' + e.message));
      const map = n.tool ? new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1) : new THREE.Texture(), set = { n, crowd, ready: false, wide: n.tool ? n.radius * SCALE + 0.8 : 1.7 }; map.needsUpdate = !!n.tool; if (n.tool) unpack.then(() => { set.ready = true; }); else { map.colorSpace = THREE.SRGBColorSpace; map.flipY = false; map.anisotropy = 4; const img = new Image(); img.onload = () => { map.image = img; map.needsUpdate = true; unpack.then(() => { set.ready = true; }); }; data.then((d) => { const at = URL.createObjectURL(d.tex); img.addEventListener('load', () => URL.revokeObjectURL(at)); img.src = at; }, () => {}); }
      const K = MASKS[n.name], mask = K ? new THREE.Texture() : new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); mask.flipY = false; mask.generateMipmaps = !!K; mask.minFilter = K ? THREE.LinearMipmapLinearFilter : THREE.NearestFilter; mask.needsUpdate = !K; if (K) { const pic = new Image(); pic.onload = () => { mask.image = pic; mask.needsUpdate = true; }; pic.src = 'data:image/webp;base64,' + K.pic; }
      const mat = material(map, n, poses, false, mask), matFar = material(map, n, poses, true, mask); set.lods = n.lods.map((l, k) => {
        const g = new THREE.BufferGeometry(), A = (name, a, size, norm) => g.setAttribute(name, new THREE.BufferAttribute(a, size, norm)), I = (name, size) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(crowd.length * size), size); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, a); return a; };
        data.then(({ lods }) => { const q = lods[k]; A('position', q.pos, 3, true); A('normal', q.nor, 3, true); if (k === 4 && K) A('uv', new Uint8Array(bytes(K.far)), 2, true); else A('uv', q.uv, 2, true); A('aCol', q.col, 4, true); A('aBone', q.bone, 4); A('aWei', q.wei, 4, true); A('aMask', q.mask, 2, true); g.setIndex(new THREE.BufferAttribute(q.idx, 1)); }, () => {});
        const pose = I('aPose', 4), look = I('aLook', 4), m = new THREE.InstancedMesh(g, k === 4 ? matFar : mat, crowd.length); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.visible = false; m.name = `npc ${n.name} ${k}`; group.add(m); return { m, pose, look, all: [m.instanceMatrix, pose, look] };
      });
      set.poses = poses; set.mat = mat; set.floor = FLOOR[n.name]; if (!n.tool) { set.done = new Promise((r) => { const t = setInterval(() => { if (set.ready) { clearInterval(t); r(); } }, 50); }); w.data.npcs.looks.push(set); }      // for the real ones near you (src/city/crowdPool.js)
      sets.push(set);
    }
    /** How far a mouth is open: with the voice you hear (o.mouth, from soundscape.js); in a chat without a voice it babbles by itself. */
    const lips = (o, t) => { if (o.mouth !== undefined) return o.mouth; if (o.clip !== 'talk') return 0; const q = t * 1.15 + o.id * 1.7; return Math.max(0, Math.sin(q * 9.1) * 0.55 + Math.sin(q * 14.7 + 1.3) * 0.4) * (Math.sin(q * 1.3) > -0.55 ? 0.85 : 0); };
    let now = 0; w.data.npcs.lips = (o) => lips(o, now);
    // a soft dark spot under each one, so they stand on the ground
    const spot = new THREE.InstancedMesh(new THREE.CircleGeometry(0.42, 16).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexShader: 'varying vec2 v; void main() { v = position.xz / 0.42; gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 v; void main() { gl_FragColor = vec4(0.05, 0.05, 0.09, 0.42 * (1.0 - smoothstep(0.1, 1.0, length(v)))); }' }), sim.list.length + sim.workers.length); spot.frustumCulled = false; spot.name = 'npc shadows'; group.add(spot);
    const low = (n, o, a, b) => { const F = FLOOR[n.name]; return F && !o.ride ? (F[Math.floor(a)] * o.mix + F[Math.floor(b)] * (1 - o.mix)) / 1000 : 0; }, row = (n, clip, t) => { const c = n.clips[clip]; return c.start + Math.min(c.n - (c.loop ? 0.001 : 1.001), (t / c.sec) * c.n); }, k = [0, 0, 0, 0, 0], dir = new THREE.Vector3(), dust = makeDust(THREE, group, SCALE), jobs = Object.fromEntries(NPCS.filter((n) => n.tool).map((n) => [n.name, n]));
    const at = { t: 0, x: 1e9, z: 1e9, jobs: [] };
    /** The workplace of a builder who is not at it: it stays, his tools lie on the ground (o.drop = { x, y, z, a: the place, k: 0 in his hands .. 1 fallen, back: he takes them again }). */
    const i0 = (s, o) => { const d = Math.hypot(o.drop.x - eye.x, o.drop.y - eye.y, o.drop.z - eye.z); let i = 0; while (i < 4 && d > NEAR[i]) i++; return d > REACH ? -1 : i; };
    const left = (s, o, i) => {
      const D = o.drop; if (D.now !== now) { D.k = Math.max(0, Math.min(1, D.k + (D.now === undefined ? 0 : now - D.now) * (D.back ? -1.8 : 2.6))); D.now = now; } if (i < 0) return;
      const pb = row(s.n, o.job, o.ct), pa = s.n.name === 'excavator' ? pb : s.n.rows, L = s.lods[i], j = k[i]++, S = SCALE * o.size, c = Math.cos(D.a) * S, z = Math.sin(D.a) * S;
      e[0] = c; e[1] = 0; e[2] = -z; e[3] = 0; e[4] = 0; e[5] = S; e[6] = 0; e[7] = 0; e[8] = z; e[9] = 0; e[10] = c; e[11] = 0; e[12] = D.x; e[13] = D.y + 0.005; e[14] = D.z; e[15] = 1; L.m.setMatrixAt(j, M); L.pose.setXYZW(j, pa, pb, fallen(D.k), 0); L.look.setXYZW(j, 0, 1, 0, 0);
    };
    let owed = 0, turnOf = false, mark = 0;
    view.onFrame((t, dt, camera) => {
      // the crowd takes every second picture (its people walk 2 cm in that time), except when one of them has just become real or a picture again (v111)
      if (o.map) { let q = 0; for (const s of sets) if (s.close) for (const p of s.close) if (p.real) q += p.real * (p.id + 1); owed += dt; turnOf = !turnOf; if (turnOf && q === mark) return; mark = q; dt = owed; owed = 0; }
      now = t; camera.getWorldPosition(eye);
      // of the thousands only those round you are looked at; chosen anew when you have moved on a little (or after a second)
      if ((at.t -= dt) <= 0 || Math.abs(eye.x - at.x) + Math.abs(eye.z - at.z) > 14) { at.t = 1; at.x = eye.x; at.z = eye.z; for (const s of sets) s.close = s.crowd.filter((o) => o.ride || (Math.abs(o.x - eye.x) < REACH + 20 && Math.abs(o.z - eye.z) < REACH + 20)); at.jobs = sim.workers.filter((o) => Math.abs(o.x - eye.x) < 90 && Math.abs(o.z - eye.z) < 90); }
      sim.update(dt, player, o.map ? eye : null); sim.ride(t, dt, eye); sim.work(dt, eye); camera.getWorldDirection(dir); let shadows = 0;
      // the view as a cone round the middle of the picture, 7 degrees wider than its corners: who is outside costs nothing, and a fast turn never shows a hole
      const p = camera.projectionMatrix.elements, half = Math.min(1.5, Math.atan(Math.hypot((1 + Math.abs(p[8])) / p[0], (1 + Math.abs(p[9])) / p[5])) + 0.12), ca = Math.cos(half), sa = Math.sin(half);
      for (const s of sets) {
        k.fill(0); if (s.ready) for (const o of s.close) {
          if (o.real > 1 && !(s.n.tool && o.drop)) continue;      // real and on its own (src/city/crowdPool.js): only its workplace stays
          if (s.n.tool && o.drop) { left(s, o, i0(s, o)); continue; }
          const dx = o.x - eye.x, dy = o.y + 0.8 - eye.y, dz = o.z - eye.z, d = Math.hypot(dx, dy, dz); if (d > REACH) continue; const on = dx * dir.x + dy * dir.y + dz * dir.z; if (d > s.wide + 1 && Math.sqrt(Math.max(0, d * d - on * on)) * ca - on * sa > s.wide) continue;
          let i = o.lod ?? 4; while (i < 4 && d > NEAR[i] * 1.1) i++; while (i > 0 && d < NEAR[i - 1] * 0.94) i--; o.lod = i;
          const pa = row(s.n, o.clip, o.ct), pb = row(s.n, o.prev, o.pt), L = s.lods[i], j = k[i]++, S = SCALE * o.size, c = Math.cos(o.a) * S, z = Math.sin(o.a) * S;
          e[0] = c; e[1] = 0; e[2] = -z; e[3] = 0; e[4] = 0; e[5] = S; e[6] = 0; e[7] = 0; e[8] = z; e[9] = 0; e[10] = c; e[11] = 0; e[12] = o.x; e[13] = o.y + 0.005 + low(s.n, o, pa, pb) * S; e[14] = o.z; e[15] = 1;
          if (o.real && !s.n.tool) k[i]--; else { L.m.setMatrixAt(j, M); L.pose.setXYZW(j, pa, pb, o.mix * o.mix * (3 - 2 * o.mix), o.head); if (s.n.tool) L.look.setXYZW(j, 0, 1, 0, 0); else L.look.setXYZW(j, o.hue, o.light, o.coat || 0, i > 3 ? 0 : lips(o, t)); }
          if (!s.n.tool && d < 60 && !o.ride) { const q = o.job === 'excavator' ? 3.2 : o.job ? 1.7 : 1; for (const m of [0, 2, 8, 10]) e[m] *= q; e[13] = o.y + 0.02; spot.setMatrixAt(shadows++, M); }
        }
        s.lods.forEach(({ m, all }, i) => { m.count = k[i]; m.visible = k[i] > 0; if (k[i]) for (const a of all) { a.clearUpdateRanges(); a.addUpdateRange(0, k[i] * a.itemSize); a.needsUpdate = true; } });
      }
      // dust, chips and sparks, exactly when the tool hits
      for (const o of at.jobs) { const F = jobs[o.job].fx, was = o.fxt ?? o.ct; o.fxt = o.ct; if (was === o.ct || o.real > 1 || Math.hypot(o.x - eye.x, o.y - eye.y, o.z - eye.z) > 45) continue; const close = Math.hypot(o.x - eye.x, o.y - eye.y, o.z - eye.z) < 16; for (const q of F) if ((close || q[1] === 2 || q[1] === 0) && (was < o.ct ? q[0] > was && q[0] <= o.ct : q[0] > was || q[0] <= o.ct)) dust.add(o, q, t); }
      dust.tick(t);
      spot.count = shadows; spot.visible = shadows > 0; if (shadows) spot.instanceMatrix.needsUpdate = true;
    });
  });
}

/** All dust, chips and sparks of the building site in one draw call. The graphics chip moves them; a new one only writes its start. q = [time, kind (0 dust, 1 spark, 2 flare, 3 chip), x, y, z, size, colour] */
function makeDust(THREE, group, SCALE) {
  const N = 600, g = new THREE.BufferGeometry(), A = (name, size) => { const a = new THREE.BufferAttribute(new Float32Array(N * size), size); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, a); return a; }, pos = A('position', 3), vel = A('aVel', 4), kind = A('aKind', 4), tint = A('aTint', 3), col = new THREE.Color(), R = (a) => (Math.random() - 0.5) * 2 * a; let i = 0, last = -9, fresh = false; for (let j = 0; j < N; j++) vel.setW(j, -99);
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { now: { value: 0 }, high: { value: 500 } },
    vertexShader: `attribute vec4 aVel; attribute vec4 aKind; attribute vec3 aTint; uniform float now; uniform float high; varying vec4 vC; varying float vK;
      void main() { float age = now - aVel.w, u = age / aKind.z; if (u < 0.0 || u > 1.0) { gl_Position = vec4(9.0, 9.0, 9.0, 1.0); gl_PointSize = 0.0; return; } vec3 p = position; float k = aKind.x, a = 1.0 - u, size = aKind.y; vK = k;
        if (k < 0.5) { p += aVel.xyz * (1.0 - exp(-1.8 * age)) / 1.8; size *= 1.0 + 1.8 * u; a = 0.42 * min(1.0, u * 8.0) * (1.0 - u); } else if (k < 1.5) p += aVel.xyz * age - vec3(0.0, 3.6 * age * age, 0.0); else if (k > 2.5) { p += aVel.xyz * age - vec3(0.0, 4.6 * age * age, 0.0); p.y = max(p.y, aKind.w + size * 0.4); a = min(1.0, (1.0 - u) * 4.0); }
        vC = vec4(aTint, a); vec4 q = viewMatrix * vec4(p, 1.0); if (k < 0.5 || (k > 1.5 && k < 2.5)) q.xyz *= 1.0 - min(0.25, 0.5 * size / max(0.1, -q.z)); gl_Position = projectionMatrix * q; gl_PointSize = clamp(size * high * projectionMatrix[1][1] / max(0.1, -q.z), 1.0, 140.0); }`,
    fragmentShader: 'varying vec4 vC; varying float vK; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; if (vK > 2.5) { if (r > 1.0) discard; gl_FragColor = linearToOutputTexel(vec4(vC.rgb * (1.1 - 0.5 * gl_PointCoord.y), 1.0)); return; } bool glow = vK > 0.5; float a = (glow ? max(0.0, 1.0 - r) : smoothstep(1.0, 0.15, r)) * vC.a; vec3 c = linearToOutputTexel(vec4(vC.rgb, 1.0)).rgb * (glow ? 0.35 + a : 0.95); gl_FragColor = vec4(c * a, glow ? 0.0 : a); }' });
  const m = new THREE.Points(g, mat); m.frustumCulled = false; m.visible = false; m.renderOrder = 3; m.name = 'site dust'; m.onBeforeRender = (r) => { const t = r.getRenderTarget(); mat.uniforms.high.value = 0.5 * (t ? t.height : r.domElement.height); }; group.add(m);
  return {
    add(o, [, k, x, y, z, size, colour], t) {
      const S = SCALE * o.size, c = Math.cos(o.a) * S, s = Math.sin(o.a) * S; col.set(colour);
      for (let n = [1, 3, 1, 2][k]; n > 0; n--) { pos.setXYZ(i, o.x + c * x + s * z, o.y + y * S, o.z - s * x + c * z); const v = [[0.2, 0.3], [1.2, 1.5], [0, 0], [0.8, 1.5]][k]; vel.setXYZW(i, R(v[0]), v[1] * (0.6 + Math.random() * 0.8), R(v[0]), t); kind.setXYZW(i, k, size * S * [1.5, 2.2, 1.2, 1.3][k] * (0.8 + Math.random() * 0.5), [1.1, 0.55, 0.13, 1.2][k] * (0.8 + 0.4 * Math.random()), o.y); tint.setXYZ(i, col.r, col.g, col.b); i = (i + 1) % N; }
      last = t; fresh = true;
    },
    tick(t) { mat.uniforms.now.value = t; m.visible = t - last < 2; if (fresh) for (const a of [pos, vel, kind, tint]) a.needsUpdate = true; fresh = false; },
  };
}
