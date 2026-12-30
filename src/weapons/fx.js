// Everything you SEE of the weapons: flashes, shots, flying things, explosions, splats, light blood, stars, sword trails.
// Few draw calls (each kind of thing is one, and only while it is on screen). Feed it the events of combat.js: fx.on(event), then fx.update(dt) every frame.
import { WEAPONS, SHOTS, RULES } from './specs.js';

const R = (a) => (Math.random() * 2 - 1) * a, clamp = (a, b, c) => Math.max(b, Math.min(c, a));
const MESS = { ink: 0x2a49c8, water: 0x9fdcff, crumbs: 0xd89a4a, candy: 0xff8fc4, banana: 0xffd63a, keys: 0xe9e4d8, spark: 0xaef2ff };
const WORD = { gong: 'GONG!', bat: 'CRACK!', bonk: 'BONK!', slap: 'SLAP!', clang: 'CLANG!', thump: 'POW!', chord: 'KRANGG!', clack: 'CLACK!', splat: 'SPLAT!', plop: 'PLOP!' };

/** Cuts a weapon in two: the moving part (barrels, rocket, arrow) and the rest. */
export function splitPart(THREE, geo, box) {
  const p = geo.attributes.position, idx = geo.index, a = [], b = [], inside = (i) => [p.getX(i), p.getY(i), p.getZ(i)].every((v, k) => v >= box[0][k] - 1e-3 && v <= box[1][k] + 1e-3);
  for (let t = 0; t < idx.count; t += 3) { const v = [idx.getX(t), idx.getX(t + 1), idx.getX(t + 2)]; (v.every(inside) ? a : b).push(...v); }
  const make = (list) => { const g = new THREE.BufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.setIndex(list); g.boundingSphere = geo.boundingSphere; return g; };
  return { part: make(a), body: make(b) };
}

/** A weapon in a hand: call held.update(hand, dt). Moves with the kick, spins the minigun, hides the arrow while loading. */
/** v90: the material of a blade that has been in a body: red specks and smears that stay. gore 0..3 = how much; one drawing program for all. */
export function goreMats(mat) {
  const made = {}; return (name, gore) => { const W = WEAPONS[name], g = Math.min(3, Math.ceil(gore || 0)); if (!W || W.hit !== 'cut' || W.mess || W.to === undefined) return mat; const key = name + g; if (made[key]) return made[key];
    const m = mat.clone(), u = { value: [W.from + 0.03, W.to, [0, 0.45, 0.7, 0.9][g]] }; m.customProgramCacheKey = () => 'gore'; m.onBeforeCompile = (s) => { s.uniforms.gore = u;
      s.vertexShader = 'varying vec3 vG;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vG = position;');
      s.fragmentShader = 'varying vec3 vG; uniform vec3 gore; float lumpG(vec3 p) { return sin(p.x + 1.7 * sin(p.y * 0.8 + p.z)) * sin(p.y * 1.1 + 1.3 * sin(p.z * 0.9 - p.x)) * sin(p.z + 1.9 * sin(p.x * 0.7 + 2.0)); }\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n if (gore.z > 0.0) { float a = smoothstep(gore.x, gore.x + 0.03, vG.y) * step(vG.y, gore.y + 0.05), e = 0.6 * lumpG(vG * 170.0) + 0.5 * lumpG(vG * 420.0 + 3.0) + 0.35 * lumpG(vG * 60.0); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.20, 0.008, 0.012), a * smoothstep(0.42 - gore.z * 0.5, 0.52 - gore.z * 0.5, e) * 0.92); }'); };
    return made[key] = m; };
}
export function createHeld(THREE, scene, models, mat, gory = null) {
  const g = new THREE.Group(), body = new THREE.Mesh(undefined, mat), part = new THREE.Mesh(undefined, mat.clone()), cache = {}; g.add(body, part); g.visible = false; scene.add(g); body.frustumCulled = part.frustumCulled = false; let heat = 0;
  const off = new THREE.Vector3(), tilt = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0);
  return { group: g, part, update(H, dt, hidden, fist = null) {   // fist = the monkey's hand already says where it is (inGame.js holds)
    const W = H.W; g.visible = !!W && !hidden; if (!W) return; const c = cache[H.name] ??= W.part ? splitPart(THREE, models[H.name], W.part.box) : { body: models[H.name] };
    body.geometry = c.body; if (gory) body.material = gory(H.name, H.gore); part.visible = !!c.part && !(W.part.how === 'hide' && (H.load > 0 || H.ammo <= 0)); if (c.part) part.geometry = c.part;
    if (W.part?.how === 'spin') { const y = W.part.axis; part.rotation.z = H.turn; part.position.set(Math.sin(H.turn) * y, y - Math.cos(H.turn) * y, 0); heat = clamp(heat + (H.recoil > 0.2 ? dt * 0.45 : -dt * 0.5), 0, 1); part.material.emissive.setRGB(heat * heat * 1.1, heat * heat * 0.22, 0); } else { part.rotation.z = 0; part.position.set(0, 0, 0); part.material.emissive.setRGB(0, 0, 0); heat = 0; }
    if (fist) { g.position.copy(fist.p2); g.quaternion.copy(fist.q2); return; }
    const load = H.load > 0 ? Math.sin(Math.min(1, H.load / W.reload) * Math.PI) : 0, k = Math.min(H.recoil, 3);
    g.quaternion.set(H.q.x, H.q.y, H.q.z, H.q.w).multiply(tilt.setFromAxisAngle(X, k * 0.09 - load * 0.7)); off.set(0, k * 0.008 - load * 0.06, k * 0.035).applyQuaternion(g.quaternion); g.position.set(H.p.x + off.x, H.p.y + off.y, H.p.z + off.z);
  } };
}

export function createFx(THREE, scene, { models, mat, eye = () => null, gory = null, soak = null, smooth = false, flash: flashFor = 0, under = null }) {   // under(p) = how high the floor is there (the big city), null = 0 everywhere
  let base = 0;
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = V(), S = V(), D = V(), C = new THREE.Color(), Y = V(0, 1, 0), F = V(0, 0, -1), hide = new THREE.Matrix4().makeScale(0, 0, 0); let now = 0;
  const pre = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
  const inst = (geo, material, n, name) => { const m = new THREE.InstancedMesh(geo, material, n); m.frustumCulled = false; m.name = 'fx ' + name; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); for (let i = 0; i < n; i++) m.setMatrixAt(i, hide); m.count = 0; scene.add(m); return m; };
  const quad = new THREE.PlaneGeometry(1, 1);

  // --- small flying bits, moved by the graphics chip. kinds: 0 smoke, 1 spark, 2 drop, 3 star, 4 chip, 5 glow, 6 ring
  const N = 720, pg = new THREE.InstancedBufferGeometry(); pg.index = quad.index; pg.setAttribute('position', quad.attributes.position); const at = (name, s) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(N * s), s); a.setUsage(THREE.DynamicDrawUsage); pg.setAttribute(name, a); return a; };
  const aP = at('aP', 4), aV = at('aV', 4), aK = at('aK', 4), aC = at('aC', 3); for (let i = 0; i < N; i++) aV.setW(i, -99); pg.instanceCount = N; let pi = 0, dirty = false, lastP = -9;
  const pm = new THREE.ShaderMaterial({ ...pre, uniforms: { now: { value: 0 } }, vertexShader: `
    attribute vec4 aP; attribute vec4 aV; attribute vec4 aK; attribute vec3 aC; uniform float now; varying vec2 u; varying vec4 c; varying float k;
    void main() { float age = now - aV.w, t = age / aK.z; k = aK.x; u = position.xy * 2.0; if (t < 0.0 || t > 1.0) { gl_Position = vec4(9.0, 9.0, 9.0, 1.0); return; }
      float drag = k < 0.5 ? 3.0 : k < 1.5 ? 2.0 : 0.6, e = (1.0 - exp(-drag * age)) / drag; vec3 v = aV.xyz * exp(-drag * age), p = aP.xyz + aV.xyz * e; p.y += -0.5 * aK.w * age * age; v.y -= aK.w * age; float low = aP.w + aK.y * 0.4; bool lies = p.y < low && aK.w > 0.1; if (lies) { p.y = low; v = vec3(0.0); }
      float s = aK.y, a = 1.0; if (k < 0.5) { s *= 0.5 + 1.6 * sqrt(t); a = 0.62 * (1.0 - t * t); } else if (k < 1.5) s *= 1.0 - t; else if (k < 2.5) s *= 1.0 - 0.6 * t * t; else if (k < 3.5) s *= min(1.0, t * 10.0) * (1.0 - t * t); else if (k < 4.5) s *= min(1.0, (1.0 - t) * 5.0); else if (k < 5.5) { s *= 0.7 + 0.5 * t; a = 1.0 - t; } else { s *= 0.15 + 0.85 * sqrt(t); a = 1.0 - t; }
      c = vec4(aC, a); vec4 q = viewMatrix * vec4(p, 1.0); s *= smoothstep(0.05, 0.9, -q.z); vec2 o = position.xy * s; vec2 w = (viewMatrix * vec4(v, 0.0)).xy; float l = length(w);
      if ((k > 0.5 && k < 2.5) && l > 0.3) { vec2 d = w / l; float st = k < 1.5 ? 1.0 + min(7.0, l * 0.9) : 1.0 + min(1.2, l * 0.18); o = d * o.x * st + vec2(-d.y, d.x) * o.y; } else if (k > 2.5 && k < 4.5) { float g = aV.x * 9.0 + (lies ? 0.0 : age * (aV.z * 5.0 + 3.0)); o = mat2(cos(g), sin(g), -sin(g), cos(g)) * o; }
      q.xy += o; if (k > 4.5) q.xyz *= 0.985; gl_Position = projectionMatrix * q; }`, fragmentShader: `
    varying vec2 u; varying vec4 c; varying float k; void main() { float r = length(u), a = 1.0; vec3 q = c.rgb; bool glow = false;
      if (k < 0.5) { a = smoothstep(1.0, 0.55, r) * c.a; q *= 0.82 + 0.25 * u.y; } else if (k < 1.5) { a = max(0.0, 1.0 - r); a *= 2.0; glow = true; } else if (k < 2.5) { if (r > 1.0) discard; q *= 0.8 + 0.35 * u.y; q += smoothstep(0.35, 0.1, length(u - vec2(-0.3, 0.35))) * 0.35; }
      else if (k < 3.5) { float g = atan(u.y, u.x), e = 0.62 + 0.38 * cos(5.0 * g); if (r > mix(0.42, 1.0, e * e)) discard; q = mix(q * 1.25, q * 0.8, smoothstep(0.35, 0.9, r)); } else if (k < 4.5) { if (max(abs(u.x), abs(u.y)) > 0.8) discard; q *= 0.85 + 0.25 * u.y; } else if (k < 5.5) { a = pow(max(0.0, 1.0 - r), 1.6) * c.a * 1.1; glow = true; } else { a = smoothstep(0.72, 0.86, r) * smoothstep(1.0, 0.92, r) * c.a; }
      gl_FragColor = vec4(q, 1.0);
      #include <colorspace_fragment>
      gl_FragColor = vec4(gl_FragColor.rgb * a, glow ? 0.0 : a); }` });
  const pmesh = new THREE.Mesh(pg, pm); pmesh.frustumCulled = false; pmesh.renderOrder = 5; pmesh.name = 'fx bits'; scene.add(pmesh);
  function bit(k, x, y, z, vx, vy, vz, size, life, grav, color, floor = base) { aP.setXYZW(pi, x, y, z, floor); aV.setXYZW(pi, vx, vy, vz, now); aK.setXYZW(pi, k, size, life, grav); C.set(color); aC.setXYZ(pi, C.r, C.g, C.b); pi = (pi + 1) % N; dirty = true; lastP = now; }
  const burst = (n, k, p, sp, size, life, grav, color, dir, push = 0) => { for (let i = 0; i < n; i++) { const s = 0.5 + Math.random(); bit(k, p.x, p.y, p.z, R(sp) + (dir ? dir.x * push * s : 0), R(sp) + (dir ? dir.y * push * s : 0) + (grav > 0 ? sp * 0.7 : 0), R(sp) + (dir ? dir.z * push * s : 0), size * (0.6 + Math.random() * 0.7), life * (0.7 + Math.random() * 0.5), grav, Array.isArray(color) ? color[i % color.length] : color); } };

  // --- spots on floor and walls (blood, ink, mush, soot, bullet marks), they fade away by themselves
  const DN = 70, dg = new THREE.InstancedBufferGeometry(); dg.index = quad.index; dg.setAttribute('position', quad.attributes.position); const da = (n, s) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(DN * s), s); dg.setAttribute(n, a); return a; }, dP = da('dP', 4), dN = da('dN', 4), dC = da('dC', 4); for (let i = 0; i < DN; i++) dC.setW(i, -99); dg.instanceCount = DN; let di = 0;
  const dm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, uniforms: { now: pm.uniforms.now }, vertexShader: `
    attribute vec4 dP; attribute vec4 dN; attribute vec4 dC; uniform float now; varying vec2 u; varying vec4 c; varying float s; void main() { float age = now - dC.w, life = abs(dN.w); u = position.xy * 2.6; s = dP.x * 7.0 + dP.z * 3.0; c = vec4(dC.rgb, (dN.w < 0.0 ? 0.55 : 1.0) * smoothstep(life, life * 0.6, age)); if (age > life) { gl_Position = vec4(9.0, 9.0, 9.0, 1.0); return; }
      vec3 n = dN.xyz, a = normalize(abs(n.y) > 0.9 ? cross(n, vec3(0.0, 0.0, 1.0)) : cross(n, vec3(0.0, 1.0, 0.0))), b = cross(n, a); float z = dP.w * min(1.0, 0.4 + age * 6.0) * 1.3; gl_Position = projectionMatrix * viewMatrix * vec4(dP.xyz + n * 0.006 + (a * position.x + b * position.y) * z, 1.0); }`, fragmentShader: `
    varying vec2 u; varying vec4 c; varying float s; void main() { float g = atan(u.y, u.x), r = length(u), e = 0.72 + 0.13 * sin(g * 3.0 + s) + 0.1 * sin(g * 7.0 - s * 2.0) + 0.05 * sin(g * 13.0 + s * 5.0); vec2 q = u - vec2(cos(s * 3.0), sin(s * 3.0)) * 1.05; float a = max(smoothstep(e, e - 0.06, r), smoothstep(0.17, 0.12, length(q))) * c.a; if (a < 0.01) discard; gl_FragColor = vec4(c.rgb * (0.9 + 0.15 * smoothstep(0.7, 0.2, r)), a);
      #include <colorspace_fragment>
    }` });
  const dmesh = new THREE.Mesh(dg, dm); dmesh.frustumCulled = false; dmesh.renderOrder = 1; dmesh.name = 'fx spots'; scene.add(dmesh);
  function spot(p, n, size, color, life = 7, soft = false) { dP.setXYZW(di, p.x, p.y, p.z, size); dN.setXYZW(di, n.x, n.y, n.z, soft ? -life : life); C.set(color); dC.setXYZW(di, C.r, C.g, C.b, now); di = (di + 1) % DN; for (const a of [dP, dN, dC]) a.needsUpdate = true; }
  const UP = { x: 0, y: 1, z: 0 };

  // --- fire balls of an explosion: round, bright, then smoke that shrinks away
  const BN = 64, bm = inst(new THREE.IcosahedronGeometry(1, 3), new THREE.ShaderMaterial({ vertexShader: 'varying vec3 n; varying vec3 c; varying vec3 v; void main() { n = normalize(mat3(instanceMatrix) * normal); c = instanceColor; vec4 w = instanceMatrix * vec4(position, 1.0); v = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: 'varying vec3 n; varying vec3 c; varying vec3 v; void main() { float hot = clamp(max(c.r - 0.6, 0.0) * 2.0, 0.0, 1.0), rim = 1.0 - max(dot(normalize(v), n), 0.0); vec3 q = c * mix(0.62 + 0.45 * n.y, 1.0, hot); q = mix(q, c * vec3(1.0, 0.45, 0.2), hot * smoothstep(0.45, 0.9, rim)); gl_FragColor = vec4(q, 1.0);\n#include <colorspace_fragment>\n}' }), BN, 'fire'), blobs = Array.from({ length: BN }, () => ({ t: 9, life: 1 })); let bi = 0; bm.setColorAt(0, C);
  const FIRE = [0xffffff, 0xfff0a0, 0xffb52e, 0xf0641e, 0x9a7468, 0x8d8688].map((c) => new THREE.Color(c));
  function blob(p, v, size, life, delay, cool) { Object.assign(blobs[bi], { low: base, t: -delay, life, x: p.x, y: p.y, z: p.z, vx: v.x, vy: v.y, vz: v.z, size, cool }); bi = (bi + 1) % BN; }
  const ringG = new THREE.RingGeometry(0.86, 1, 40).rotateX(-Math.PI / 2), rings = Array.from({ length: 4 }, () => { const m = new THREE.Mesh(ringG, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, forceSinglePass: true, depthWrite: false, side: THREE.DoubleSide })); m.visible = false; m.t = 9; scene.add(m); return m; }); let ri = 0;
  function ring(p, size, color, life = 0.4) { const m = rings[ri]; ri = (ri + 1) % 4; m.position.set(p.x, Math.max(base + 0.03, p.y), p.z); m.material.color.set(color); m.t = 0; m.size = size; m.life = life; }

  // --- shots in the air
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xffffff }), tr = inst(new THREE.BoxGeometry(1, 1, 1).translate(0, 0, 0.5), glowMat, 90, 'tracers'); tr.setColorAt(0, C);
  const gBolt = splitPart(THREE, models.crossbow, WEAPONS.crossbow.part.box).part, gRocket = splitPart(THREE, models.rocket_launcher, WEAPONS.rocket_launcher.part.box).part;
  const kinds = { banana: inst(models.banana, mat, 64, 'bananas'), rocket: inst(gRocket, mat, 6, 'rockets'), nade: inst(new THREE.IcosahedronGeometry(0.045, 2), new THREE.MeshLambertMaterial({ color: 0x5fd04a, emissive: 0x1c5a12 }), 10, 'nades'), ball: inst(new THREE.IcosahedronGeometry(0.03, 2), new THREE.MeshLambertMaterial({ color: 0xd4dde6, emissive: 0x333a40 }), 12, 'balls'), bolt: inst(gBolt, mat, 20, 'bolts') };
  const cBolt = V(0, 0.105, -0.36), cRocket = V(0, 0.1, -0.4), cBan = models.banana.boundingBox ? models.banana.boundingBox.getCenter(V()) : V(0, 0.08, 0);

  // --- empty shells, peels, thrown things, stars round the head
  const shellG = new THREE.CylinderGeometry(0.0055, 0.0055, 0.03, 7).rotateX(Math.PI / 2), sh = inst(shellG, new THREE.MeshLambertMaterial({ color: 0xffc24a, emissive: 0x5a3a08 }), 70, 'shells'), shells = Array.from({ length: 70 }, () => ({ t: 9 })); let si = 0;
  const peelG = (() => { const pos = [], idx = [], nor = [], col = []; const y = new THREE.Color(0xffd23a), i0 = new THREE.Color(0xfff3c0); for (let a = 0; a < 4; a++) { const g = a * Math.PI / 2 + 0.3, b = pos.length / 3; for (let k = 0; k <= 5; k++) { const t = k / 5, r = 0.02 + 0.15 * t, h = 0.07 * (1 - t) * (1 - t) + 0.012 + 0.03 * Math.sin(t * 3.1), w = 0.034 * Math.sin(0.5 + t * 2.4) + 0.004; for (const s of [-1, 1]) { pos.push(Math.cos(g) * r - Math.sin(g) * w * s, h, Math.sin(g) * r + Math.cos(g) * w * s); nor.push(Math.cos(g) * 0.4, 0.9, Math.sin(g) * 0.4); const c = s > 0 ? y : i0; col.push(c.r, c.g, c.b); } if (k) { const q = b + k * 2; idx.push(q - 2, q, q - 1, q, q + 1, q - 1); } } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); return g; })(), pl = inst(peelG, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: 0x3a2c00 }), 14, 'peels');
  const starG = (() => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, r = i % 2 ? 0.45 : 1; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } return new THREE.ExtrudeGeometry(s, { depth: 0.35, bevelEnabled: false }).translate(0, 0, -0.17); })(), st = inst(starG, new THREE.MeshLambertMaterial({ color: 0xffd83a, emissive: 0x8a5c00 }), 60, 'stars');
  const things = [], used = new Map();
  function thing(i) { let m = used.get(i); if (!m) { m = things.pop() || (() => { const x = new THREE.Mesh(models.glock, mat); x.frustumCulled = false; scene.add(x); return x; })(); m.geometry = models[i.name] || gBolt; m.visible = true; used.set(i, m); } m.material = gory ? gory(i.name, i.gore) : mat; return m; }

  // --- muzzle flash (a spiky star of light, one per hand is enough) and sword trail
  const fg = new THREE.BufferGeometry(); { const pos = [], col = []; for (let i = 0; i < 9; i++) { const a = i * 0.698, l = i % 3 === 0 ? 0.6 : 1; const x = Math.cos(a), y = Math.sin(a), w = 0.12; pos.push(x * 0.3 * l * 1.6, y * 0.3 * l * 1.6, -0.12, -y * w, x * w, 0, y * w, -x * w, 0); col.push(1, 0.55, 0.12, 1, 0.95, 0.7, 1, 0.95, 0.7); } for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4, x = Math.cos(a) * 0.13, y = Math.sin(a) * 0.13; pos.push(x, y, 0, -x, -y, 0, 0, 0, -0.95); col.push(1, 1, 0.8, 1, 1, 0.8, 1, 0.5, 0.1); } fg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); fg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); }
  const flashes = Array.from({ length: 3 }, () => { const m = new THREE.Mesh(fg, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, forceSinglePass: true, blending: THREE.AdditiveBlending, depthWrite: false })); m.visible = false; m.t = 9; m.frustumCulled = false; scene.add(m); return m; }); let fi = 0;
  const trails = new Map(), TN = 14;
  function trail(H) { let t = trails.get(H); if (!t) { const g = new THREE.BufferGeometry(), idx = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TN * 6), 3)); g.setAttribute('a', new THREE.BufferAttribute(new Float32Array(TN * 2), 1)); for (let k = 0; k < TN - 1; k++) { const q = k * 2; idx.push(q, q + 1, q + 2, q + 2, q + 1, q + 3); } g.setIndex(idx); const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...pre, side: THREE.DoubleSide, uniforms: { col: { value: new THREE.Color(1, 1, 1) } }, vertexShader: 'attribute float a; varying float v; void main() { v = a; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying float v; uniform vec3 col; void main() { float a = v * v * 0.55; gl_FragColor = vec4(col * a, a * 0.5); }' })); m.frustumCulled = false; m.renderOrder = 4; scene.add(m); t = { m, h: [] }; trails.set(H, t); } return t; }

  trail(trails).m.visible = false;   // (v95: made once now, so that its program is there before the first swing)

  // --- comic words
  const words = Array.from({ length: 5 }, () => { const c = document.createElement('canvas'); c.width = 256; c.height = 96; const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, depthWrite: false, depthTest: false })); s.visible = false; s.t = 9; s.renderOrder = 8; s.c = c; scene.add(s); return s; }); let wi = 0, lastWord = -9;
  function word(text, p, color = '#ffd83a', size = 0.62) { if (now - lastWord < 0.16) return; lastWord = now; const s = words[wi]; wi = (wi + 1) % words.length; if (s.text !== text + color) { const x = s.c.getContext('2d'); x.clearRect(0, 0, 256, 96); const face = 'px "Arial Black", Impact, sans-serif'; x.font = '900 60' + face; x.font = `900 ${Math.min(60, Math.floor(60 * 226 / x.measureText(text).width))}${face}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = 13; x.strokeStyle = '#2b1d3a'; x.strokeText(text, 128, 50); x.fillStyle = color; x.fillText(text, 128, 50); s.material.map.needsUpdate = true; s.text = text + color; } s.t = 0; s.size = size; s.position.set(p.x + R(0.12), p.y + 0.35, p.z); s.material.rotation = R(0.2); s.visible = true; }

  function blood(p, dir, k) {
    k *= RULES.blood; if (k <= 0) return; const n = Math.max(2, Math.round(RULES.bloodDrops * k)); burst(n, 2, p, 0.7, 0.045, 0.65, 9.8, [0xd9263a, 0xb81a30], dir, 1.3);
    if (Math.random() < k) spot({ x: p.x + (dir ? dir.x : 0) * 0.35 + R(0.15), y: base, z: p.z + (dir ? dir.z : 0) * 0.35 + R(0.15) }, UP, 0.1 + 0.12 * k * Math.random() + 0.05, 0xb5182c, RULES.bloodFade);
  }
  /** v90: a blade goes in, moves or comes out: many fine dark drops and a little mist fly out of the wound, for a moment. dir = out of the body. */
  function spray(p, dir, k) {
    if (soak) k *= soak.soakSpray; k *= RULES.blood; if (k <= 0) return; for (let i = 0, n = Math.round(16 * k); i < n; i++) { const s = 0.4 + Math.random() * 1.5, q = dir || UP; bit(2, p.x + R(0.02), p.y + R(0.02), p.z + R(0.02), q.x * s + R(0.75), q.y * s + R(0.75) + 0.35, q.z * s + R(0.75), 0.008 + Math.random() * 0.012, 0.28 + Math.random() * 0.22, 6, i % 3 ? 0x7c1210 : 0x9a2018); }
    for (let i = 0; i < 3 * k; i++) bit(0, p.x, p.y, p.z, (dir ? dir.x : 0) * 0.5 + R(0.3), (dir ? dir.y : 0) * 0.5 + R(0.3), (dir ? dir.z : 0) * 0.5 + R(0.3), 0.05 + Math.random() * 0.04, 0.26, 0, 0x7a2018);
  }
  function mess(kind, p, dir, k = 1) {
    if (kind === 'ink') { burst(8, 2, p, 0.9, 0.05, 0.6, 9.8, MESS.ink, dir, 1.2); spot({ x: p.x + R(0.3), y: base, z: p.z + R(0.3) }, UP, 0.28, MESS.ink, 9); }
    if (kind === 'water') { burst(14, 2, p, 1.7, 0.045, 0.6, 9.8, [MESS.water, 0xffffff], dir, 1.2); spot({ x: p.x, y: base, z: p.z }, UP, 0.4, 0x5aa9d6, 4, true); }
    if (kind === 'crumbs') burst(18, 4, p, 1.5, 0.035, 1.3, 9.8, [0xd89a4a, 0xf3d9a4, 0xb8742e], dir, 0.8);
    if (kind === 'candy') burst(18, 4, p, 1.6, 0.032, 1.2, 9.8, [0xff8fc4, 0xffffff, 0x8fe3ff], dir, 0.8);
    if (kind === 'keys') burst(16, 4, p, 2, 0.045, 1.8, 9.8, [0xe9e4d8, 0x6fd2ff, 0xff8a7a], dir, 1);
    if (kind === 'spark') { burst(20, 1, p, 3.4, 0.06, 0.4, 4, [MESS.spark, 0xfff0a0]); bit(5, p.x, p.y, p.z, 0, 0, 0, 1.2, 0.14, 0, 0xaef2ff); }
    if (kind === 'banana') { burst(9 * k, 2, p, 1.6, 0.06, 0.7, 9.8, [0xffd63a, 0xfff1a8], dir, -0.8); bit(6, p.x, p.y, p.z, 0, 0, 0, 0.6 * k, 0.22, 0, 0xfff1a8); }
  }

  const act = {
    shoot(e) {
      const W = e.W, T = SHOTS[W.shot], d = e.dir, a = e.at, f = flashes[fi]; fi = (fi + 1) % 3;
      if (W.flash) { f.t = 0; f.big = W.flash * (e.boss ? 1.8 : 1) * (0.85 + Math.random() * 0.4) * (soak ? soak.soakFlash : 1); f.hand = e.hand; f.muzzle = W.muzzle; f.material.color.set(W.tint); f.roll = Math.random() * 6; bit(5, a.x, a.y, a.z, 0, 0, 0, 0.3 * f.big, 0.05, 0, W.tint); }
      if (T.look === 'tracer' && W.sound !== 'shotgun' && W.sound !== 'pop') { sh_(e, W.shells || 1); if (Math.random() < 0.4) bit(0, a.x, a.y, a.z, d.x * 0.6, 0.35, d.z * 0.6, 0.1, 0.5, 0, 0xe8e2d8); }
      if (soak && W.flash && T.look === 'tracer') {   // v94: a cloud of smoke that stays for a moment, sparks
        for (let k = 0; k < 2; k++) bit(0, a.x + d.x * 0.08 + R(0.03), a.y + d.y * 0.08 + R(0.03), a.z + d.z * 0.08 + R(0.03), d.x * (0.8 + k * 0.7) + R(0.25), d.y * (0.8 + k * 0.7) + 0.25 + R(0.15), d.z * (0.8 + k * 0.7) + R(0.25), 0.16 + Math.random() * 0.12, 0.7 + Math.random() * 0.4, -0.25, 0xd9d4cc); burst(4, 1, a, 1.2, 0.03, 0.16, 2, [0xfff0a0, 0xff9a2a], d, 6);
      }
      if (W.sound === 'shotgun') { sh_(e, 1, 0xe04a3a); burst(7, 1, a, 1.4, 0.035, 0.22, 0, [0xffe08a, 0xff8a2a], d, 7); burst(4, 0, a, 0.3, 0.2, 0.8, -0.3, 0xe8e2d8, d, 1.6); }
      if (W.sound === 'sniper') { for (let k = 0; k < 14; k++) bit(0, a.x + d.x * (0.3 + k * 0.9), a.y + d.y * (0.3 + k * 0.9), a.z + d.z * (0.3 + k * 0.9), 0, 0.1, 0, 0.1, 0.8, 0, 0xe4f4ff); sh_(e, 1); }
      if (W.shot === 'rocket') burst(9, 0, { x: a.x - d.x * 0.95, y: a.y - d.y * 0.95, z: a.z - d.z * 0.95 }, 0.4, 0.24, 0.9, -0.2, [0xffffff, 0xd8d2cc], d, -2.6);
      if (W.shot === 'nade') { burst(5, 0, a, 0.3, 0.14, 0.5, 0, 0xd9f7cf, d, 1.4); }
      if (W.shot === 'banana') { burst(e.boss ? 12 : 4, 2, a, 0.8, 0.035, 0.5, 9.8, [0xffd63a, 0xfff1a8], d, 2); if (e.boss) word('MEGA!', { x: a.x + d.x, y: a.y, z: a.z + d.z }, '#fff06a', 0.9); }
    },
    impact(e) { const p = e.at, n = e.n; if (e.kind === 'slug') bit(6, p.x, p.y, p.z, 0, 0, 0, 0.5, 0.25, 0, 0xffffff); burst(e.kind === 'pellet' ? 2 : 4, 1, p, 0.9, 0.025, 0.25, 4, 0xffd98a, n, 1.8); if (e.kind !== 'pellet' || Math.random() < 0.4) { bit(0, p.x, p.y, p.z, n.x * 0.5, n.y * 0.5 + 0.2, n.z * 0.5, 0.14, 0.5, 0, 0xe2d6c0); if (!e.crate) spot(p, n, 0.05, 0x3a3338, 6); } if (e.crate) burst(3, 4, p, 1, 0.03, 0.9, 9.8, [0xb67a3e, 0xe0ae6c], n, 1); },
    splat(e) { mess('banana', e.at, { x: -e.n.x, y: -e.n.y, z: -e.n.z }, Math.min(3, e.size)); if (!e.npc) spot(e.at, e.n, 0.28 * Math.sqrt(e.size), 0xffd02e, 7); if (e.size > 1) { word('SPLAT!', e.at, '#fff06a', 0.9); for (let k = 0; k < 6; k++) blob(e.at, { x: R(1.8), y: 1 + R(1), z: R(1.8) }, 0.22, 0.5, 0, 0xffd63a); } },
    hit(e) {
      const p = e.at, d = e.dir; if (e.blood && now - (e.npc.bledAt ?? -9) > 0.14) { e.npc.bledAt = now; if (e.real) spray(p, e.stab && d ? { x: -d.x, y: -d.y, z: -d.z } : d, 1); else blood(p, d, e.blood); } if (e.patch) { bit(6, p.x, p.y, p.z, 0, 0, 0, 0.35, 0.18, 0, 0xffffff); burst(3, 3, p, 1.1, 0.07, 0.5, 2, [0xffffff, 0xffe28a]); } if (e.mess) mess(e.mess, p, d);
      if (e.bonk) { const big = clamp((e.speed || 5) / 6, 0.6, 1.5); bit(6, p.x, p.y, p.z, 0, 0, 0, 0.6 * big, 0.2, 0, 0xffffff); burst(5, 3, p, 1.5, 0.11 * big, 0.55, 3, [0xffd83a, 0xffffff, 0xff9a3a]); const W = WEAPONS[e.weapon]; word(WORD[W?.sound] || 'BONK!', p, W?.sound === 'gong' || e.ko ? '#ff7a4a' : '#ffd83a', 0.5 + 0.2 * big); }
      if (e.cut && !e.stab && d && !(smooth && e.real)) { bit(5, p.x, p.y, p.z, 0, 0, 0, 0.5, 0.1, 0, 0xffffff); for (let k = 0; k < 3; k++) bit(1, p.x, p.y, p.z, d.x * 5 + R(0.4), d.y * 5 + R(0.4), d.z * 5 + R(0.4), 0.07, 0.18, 0, 0xffffff); }
    },
    flop(e) { bit(0, e.npc.p.x, base + 0.1, e.npc.p.z, 0, 0.2, 0, 0.35, 0.5, 0, 0xeadfc8); },
    thud(e) { const k = clamp(e.speed / 6, 0.3, 1.2); for (let i = 0; i < 5; i++) bit(0, e.at.x, Math.max(base + 0.08, e.at.y) + (smooth ? 0.12 * k : 0), e.at.z, R(1.2 * k), 0.2, R(1.2 * k), 0.2 * k + 0.08, 0.55, 0, 0xeadfc8); },
    poof(e) { burst(12, 0, e.at, 0.9, 0.42, 0.8, -0.4, [0xffffff, 0xf2ead8]); burst(6, 3, e.at, 1.3, 0.1, 0.8, 0, 0xffd83a); }, new(e) { burst(8, 0, e.npc.p, 0.7, 0.35, 0.6, -0.3, 0xffffff); },
    boom(e) {
      const p = e.at, r = e.R, low = p.y < base + 0.6; bit(5, p.x, p.y + 0.2, p.z, 0, 0, 0, r * 1.7, 0.16, 0, 0xfff3c4); const n = Math.round(9 + r * 2);
      for (let k = 0; k < n; k++) { const a = k * 2.4, h = Math.random(), q = r * 0.66; blob({ x: p.x + Math.cos(a) * r * 0.06, y: p.y + 0.1, z: p.z + Math.sin(a) * r * 0.06 }, { x: Math.cos(a) * q * (0.95 - h * 0.6), y: q * (0.15 + h * 1.15), z: Math.sin(a) * q * (0.95 - h * 0.6) }, q * (0.08 + Math.random() * 0.1), 0.55 + Math.random() * 0.4, Math.random() * 0.05); }
      burst(22, 1, p, r * 1.7, 0.07, 0.5, 5, [0xfff0a0, 0xff9a2a]); burst(12, 4, p, r * 0.9, 0.06, 1.4, 9.8, [0x4d4038, 0x8a6a4a]); burst(8, 0, { x: p.x, y: p.y + 0.3, z: p.z }, r * 0.35, r * 0.14, 1.5, -0.6, [0x6e6a70, 0x8c868a]);
      ring(p, r * 1.05, 0xfff6d8); if (low) { spot({ x: p.x, y: base, z: p.z }, UP, r * 0.5, 0x2c2628, 10, true); } word('BOOM!', { x: p.x, y: p.y + r * 0.3, z: p.z }, '#ff8a3a', 0.6 + r * 0.22);
    },
    quake(e) { ring(e.at, e.R, 0xf6e6c4, 0.45); for (let k = 0; k < 16; k++) { const a = k * 0.393; bit(0, e.at.x, base + 0.08, e.at.z, Math.cos(a) * 5, 0.5, Math.sin(a) * 5, 0.3, 0.6, 0, 0xe2d0ac); } spot(e.at, UP, 0.5, 0x5a4c42, 6, true); word('BAM!', e.at, '#ffd83a', 0.8); },
    break(e) { const b = e.box, p = { x: (b.min.x + b.max.x) / 2, y: (b.min.y + b.max.y) / 2, z: (b.min.z + b.max.z) / 2 }; burst(30, 4, p, 2.4, 0.11, 1.6, 9.8, [0xb67a3e, 0xe0ae6c, 0x8a5626]); burst(6, 0, p, 0.7, 0.3, 0.7, 0, 0xeadfc8); word('CRASH!', p, '#ffd83a', 0.6); },
    clash(e) { if (e.W.hit === 'cut' || e.W.sound === 'clang') burst(5, 1, e.at, 1.6, 0.03, 0.25, 3, 0xffe6a0); if (e.W.mess) mess(e.W.mess, e.at); else bit(0, e.at.x, e.at.y + 0.03, e.at.z, 0, 0.3, 0, 0.16, 0.4, 0, 0xeadfc8); },
    bounce(e) { if (e.kind === 'bat') { word('PONG!', e.at); burst(4, 3, e.at, 1.2, 0.09, 0.4, 0, 0xffffff); } else bit(0, e.at.x, e.at.y + 0.02, e.at.z, 0, 0.2, 0, 0.1, 0.3, 0, 0xeadfc8); },
    stick(e) { burst(4, 4, e.at, 0.7, 0.025, 0.6, 9.8, 0xc49a62, e.n, 0.8); bit(0, e.at.x, e.at.y, e.at.z, 0, 0.2, 0, 0.12, 0.35, 0, 0xeadfc8); },
    bleed(e) { spray(e.at, e.dir, 0.4); },
    pull(e) { if (e.real) spray(e.at, e.dir, 0.7); else if (e.soft) bit(0, e.at.x, e.at.y, e.at.z, 0, 0.2, 0, 0.14, 0.4, 0, 0xf4ead6); else blood(e.at, null, 0.35); }, slip(e) { word('WHOOPS!', { ...e.at, y: base + 0.9 }, '#fff06a', 0.7); }, stop(e) { word('STOP!', { ...e.npc.p, y: base + 1.4 }, '#ff5a4a', 0.8); }, squash(e) { word('SQUASH!', { ...e.npc.p, y: base + 1.0 }, '#ffd83a', 0.7); ring({ ...e.npc.p, y: base + 0.03 }, 0.8, 0xffffff, 0.25); }, homerun(e) { word('HOME RUN!', e.at, '#7affc8', 1); burst(10, 3, e.at, 2.4, 0.13, 0.7, 0, [0xffffff, 0xffd83a]); }, plop(e) { word('PLOP!', { ...e.npc.p, y: base + 1.2 }, '#8fe3ff', 0.6); }, catch(e) { burst(3, 3, e.at, 0.8, 0.07, 0.3, 0, 0xffffff); }, fade(e) { burst(4, 0, e.at, 0.3, 0.18, 0.4, 0, 0xffffff); }, crate(e) { act.fade({ at: { x: (e.box.min.x + e.box.max.x) / 2, y: 0.5, z: (e.box.min.z + e.box.max.z) / 2 } }); },
    arm(e) { if (e.name === 'grenade') { const p = e.hand.p; bit(4, p.x, p.y + 0.06, p.z, 0.7, 1.6, 0.2, 0.05, 1.2, 9.8, 0xdfe6ea); } },
  };
  function sh_(e, n, color) { for (let k = 0; k < n; k++) { const H = e.hand, m = e.W.muzzle, s = shells[si]; si = (si + 1) % 70; D.set(0.03, m[1], m[2] * 0.12).applyQuaternion(Q.set(H.q.x, H.q.y, H.q.z, H.q.w)); P.set(1.4 + Math.random() * 0.8, 1.6 + Math.random() * 0.8, 0.3 + R(0.3)).applyQuaternion(Q); Object.assign(s, { t: 0, low: base, x: H.p.x + D.x, y: H.p.y + D.y, z: H.p.z + D.z, vx: P.x, vy: P.y, vz: P.z, r: Math.random() * 6, w: 12 + R(8), big: color ? 1.9 : 1 }); } }

  function update(dt, combat, hands = [], late = 0) {   // late = s since the last small step (v95): moving things are drawn where they are now, they do not shake
    now += dt; base = -1e6; /* tails of flying things: the floor of the last event may be a roof far above them */ pm.uniforms.now.value = now; if (dirty) { for (const a of [aP, aV, aK, aC]) a.needsUpdate = true; dirty = false; } pmesh.visible = now - lastP < 2.5;
    let n = 0; const flash = (now * 60) | 0;
    // shots
    const cnt = { banana: 0, rocket: 0, nade: 0, ball: 0, bolt: 0 };
    for (const s of combat.shots) {
      const L = s.T.look; if (L === 'tracer' || L === 'beam') { if (n >= 90) continue; const l = Math.hypot(s.vel.x, s.vel.y, s.vel.z), gone = Math.hypot(s.p.x - s.from.x, s.p.y - s.from.y, s.p.z - s.from.z), len = Math.min(gone + 0.05, L === 'beam' ? 5 : s.kind === 'pellet' ? 0.55 : 1.5), w = L === 'beam' ? 0.03 : s.kind === 'pellet' ? 0.012 : 0.02; D.set(s.vel.x / l, s.vel.y / l, s.vel.z / l); M.compose(P.set(s.p.x, s.p.y, s.p.z), Q.setFromUnitVectors(F, D), S.set(w, w, len)); tr.setMatrixAt(n, M); C.set(s.spec.tint).lerp(FIRE[0], 0.45); tr.setColorAt(n++, C); continue; }
      const m = kinds[L], k = cnt[L]; if (k >= m.instanceMatrix.count) continue; cnt[L]++; const z = s.size; P.set(s.p.x, s.p.y, s.p.z);
      if (L === 'banana') { Q.setFromAxisAngle(D.set(0.5, 0.2 * s.w, 0.85).normalize(), s.t * 17 + s.w * 6); z > 1 ? S.setScalar(z * 1.25) : S.setScalar(1.15); D.copy(cBan).multiply(S).applyQuaternion(Q); P.sub(D); if (z > 1 && flash % 2) bit(2, s.p.x, s.p.y, s.p.z, R(0.5), R(0.5), R(0.5), 0.05, 0.4, 6, 0xffe25a); }
      else { S.setScalar(1); Q.set(s.q.x, s.q.y, s.q.z, s.q.w); if (L === 'bolt' || L === 'rocket') { D.copy(L === 'bolt' ? cBolt : cRocket).applyQuaternion(Q); P.sub(D); } if (L === 'rocket') { const l = Math.hypot(s.vel.x, s.vel.y, s.vel.z), bx = s.p.x - s.vel.x / l * 0.25, by = s.p.y - s.vel.y / l * 0.25, bz = s.p.z - s.vel.z / l * 0.25; bit(0, bx, by, bz, R(0.25), 0.15 + R(0.2), R(0.25), 0.2, 0.9, -0.1, 0xf0ece6); bit(5, bx, by, bz, 0, 0, 0, 0.36, 0.08, 0, 0xff9a2a); bit(1, bx, by, bz, -s.vel.x * 0.1 + R(0.7), R(0.7), -s.vel.z * 0.1 + R(0.7), 0.05, 0.3, 3, 0xffc24a); } if (L === 'nade' && flash % 2) bit(0, s.p.x, s.p.y, s.p.z, 0, 0.1, 0, 0.07, 0.4, 0, 0xc8f0b8); }
      m.setMatrixAt(k, M.compose(P, Q, S));
    }
    tr.count = n; if (n) { tr.instanceMatrix.needsUpdate = true; tr.instanceColor.needsUpdate = true; }
    // thrown and stuck things
    for (const [i, m] of used) if (!combat.items.includes(i)) { m.visible = false; things.push(m); used.delete(i); }
    for (const i of combat.items) {
      Q.set(i.q.x, i.q.y, i.q.z, i.q.w); if (i.name === 'bolt') { const k = cnt.bolt; if (k < 20) { cnt.bolt++; D.copy(cBolt).applyQuaternion(Q); kinds.bolt.setMatrixAt(k, M.compose(P.set(i.p.x, i.p.y, i.p.z).sub(D), Q, S.setScalar(1))); } continue; }
      if (i.chuck) continue;   // drawn by moving.js
      const m = thing(i); D.set(i.c.x, i.c.y, i.c.z).applyQuaternion(Q); { const f = i.rest || i.stuck || i.inPan ? 0 : late; m.position.set(i.p.x - D.x + i.vel.x * f, i.p.y - D.y + i.vel.y * f, i.p.z - D.z + i.vel.z * f); if (smooth && i.stuck && i.npc?.body?.limp) { const g = combat.bodies.drift(i.npc, late); m.position.x += g.x; m.position.y += g.y; m.position.z += g.z; } } m.quaternion.copy(Q);
      if (!i.stuck) { const l = Math.hypot(i.vel.x, i.vel.y, i.vel.z); if (i.how === 'star' || i.dart || i.how === 'stick') bit(1, i.p.x, i.p.y, i.p.z, i.vel.x * 0.03, i.vel.y * 0.03, i.vel.z * 0.03, i.how === 'star' ? 0.05 : 0.035, 0.14, 0, i.name === 'kunai' ? 0xff6a5a : 0xe8f4ff); else if (l > 6 && flash % 3 === 0) bit(0, i.p.x, i.p.y, i.p.z, 0, 0, 0, 0.08, 0.25, 0, 0xffffff); }
      if (i.fuse !== undefined) fuse(i, i.p, i.q, i.fuse, i.c);
    }
    for (const H of hands) if (H.armed !== undefined) fuse(H, H.p, H.q, H.armed, null);
    for (const k in kinds) { kinds[k].count = cnt[k]; kinds[k].visible = cnt[k] > 0; if (cnt[k]) kinds[k].instanceMatrix.needsUpdate = true; }
    // fire balls
    const E = eye(); n = 0; for (const b of blobs) { if (b.t >= b.life) continue; b.t += dt; if (b.t < 0 || b.t >= b.life) continue; const u = b.t / b.life, drag = Math.exp(-5 * dt); b.vx *= drag; b.vz *= drag; b.vy = b.vy * drag + 0.9 * dt; b.x += b.vx * dt * 1.6; b.y += b.vy * dt * 1.6; b.z += b.vz * dt * 1.6; const s = Math.min(b.size, E ? Math.hypot(b.x - E.x, b.y - E.y, b.z - E.z) * 0.2 : 9) * Math.min(1, 0.35 + u * 9) * (u < 0.35 ? 1.25 : 1.25 * Math.max(0, 1 - ((u - 0.35) / 0.65) ** 2)); M.compose(P.set(b.x, Math.max(b.y, b.low + s * 0.4), b.z), Q.identity(), S.setScalar(Math.max(s, 0.001))); bm.setMatrixAt(n, M); if (b.cool) C.set(b.cool); else { const f = Math.min(4.99, u * 6.5), q = f | 0; C.copy(FIRE[q]).lerp(FIRE[q + 1], f - q); } bm.setColorAt(n++, C); } bm.count = n; bm.visible = n > 0; if (n) { bm.instanceMatrix.needsUpdate = true; bm.instanceColor.needsUpdate = true; }
    for (const m of rings) { m.t += dt; m.visible = m.t < m.life; if (m.visible) { const u = m.t / m.life, k = m.size * (1 - (1 - u) ** 2) + 0.05; m.scale.set(k, 1, k); m.material.opacity = 0.85 * (1 - u); } }
    for (const f of flashes) { f.t += dt; f.visible = !!f.hand && f.t < (flashFor || 0.045) && f.hand?.W?.muzzle === f.muzzle; if (f.visible) { const H = f.hand, m = f.muzzle; Q.set(H.q.x, H.q.y, H.q.z, H.q.w); D.set(m[0], m[1], m[2]).applyQuaternion(Q); f.position.set(H.p.x + D.x, H.p.y + D.y, H.p.z + D.z); f.quaternion.copy(Q); f.rotateZ(f.roll); const k = flashFor ? 1 - f.t / flashFor : 1; f.scale.setScalar(0.2 * f.big * (flashFor ? 0.6 + 0.4 * k : 1)); if (flashFor) f.material.opacity = k * (2 - k); } }
    n = 0; for (const s of shells) { if (s.t > 2.2) continue; s.t += dt; s.vy -= 9.8 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; if (s.y < s.low + 0.008) { s.y = s.low + 0.008; if (s.vy < -0.8) { s.vy *= -0.4; s.w *= 0.6; } else { s.vy = 0; s.w = 0; s.vx *= 0.9; s.vz *= 0.9; } s.vx *= 0.6; s.vz *= 0.6; } s.r += s.w * dt; Q.setFromAxisAngle(D.set(0.3, 1, 0.2).normalize(), s.r); M.compose(P.set(s.x, s.y, s.z), Q, S.setScalar(s.big * Math.min(1, (2.2 - s.t) * 4))); sh.setMatrixAt(n++, M); } sh.count = n; sh.visible = n > 0; if (n) sh.instanceMatrix.needsUpdate = true;
    n = 0; for (const e of combat.peels) { if (n >= 14) break; const k = Math.min(1, e.t * 5) * Math.min(1, (12 - e.t) * 3); M.compose(P.set(e.x, (e.y || 0) + 0.004 + Math.max(0, 0.25 - e.t) * 1.5, e.z), Q.setFromAxisAngle(Y, e.x * 9), S.setScalar(Math.max(0.001, k * 1.25))); pl.setMatrixAt(n++, M); } pl.count = n; pl.visible = n > 0; if (n) pl.instanceMatrix.needsUpdate = true;
    n = 0; for (const o of combat.npcs) { if (!(o.dizzy > 0 || (o.state === 'down' && o.hp <= 0)) || o.child) continue; const u = o.h / 2 + 0.1; D.set(0, 1, 0).applyQuaternion(Q.set(o.q.x, o.q.y, o.q.z, o.q.w)); const y = o.state === 'stand' ? (o.ground || 0) + o.h * (1 - 0.62 * o.squash) + 0.1 : o.p.y + D.y * u + 0.22; for (let k = 0; k < 4 && n < 60; k++) { const a = now * 4 + k * 1.571; M.compose(P.set(o.p.x + D.x * u * 0.8 + Math.cos(a) * 0.24, y + Math.sin(a * 2) * 0.03, o.p.z + D.z * u * 0.8 + Math.sin(a) * 0.24), Q.setFromAxisAngle(Y, now * 6 + k), S.setScalar(0.055)); st.setMatrixAt(n++, M); } } st.count = n; st.visible = n > 0; if (n) st.instanceMatrix.needsUpdate = true;
    // sword trails
    for (const H of hands) { const t = trail(H), W = H.W; if (W && W.use === 'melee' && H.prev && H.speed > 2.4 && !(smooth && combat.npcs.some((n) => n.body && n.body.pins.length && combat.bodies.pinOf(n, H)))) t.h.unshift({ a: { ...H.prev[1] }, b: { ...H.prev[6] }, t: 0, k: Math.min(1, (H.speed - 2) / 5) }); for (const q of t.h) q.t += dt; while (t.h.length && (t.h.length > TN || t.h[t.h.length - 1].t > 0.13)) t.h.pop(); t.m.visible = t.h.length > 1; if (t.m.visible) { const p = t.m.geometry.attributes.position, a = t.m.geometry.attributes.a, last = t.h.length - 1; t.m.material.uniforms.col.value.set(W?.mess && W.mess !== 'spark' ? MESS[W.mess] : 0xffffff); for (let k = 0; k < TN; k++) { const q = t.h[Math.min(k, last)], f = k > last ? 0 : (1 - q.t / 0.13) * q.k; p.setXYZ(k * 2, q.a.x, q.a.y, q.a.z); p.setXYZ(k * 2 + 1, q.b.x, q.b.y, q.b.z); a.setX(k * 2, f * 0.15); a.setX(k * 2 + 1, f); } p.needsUpdate = a.needsUpdate = true; } }
    for (const s of words) { s.t += dt; s.visible = s.t < 0.75; if (s.visible) { const k = s.t < 0.1 ? 0.5 + s.t * 7 : 1.2 - Math.min(0.2, (s.t - 0.1) * 2), e = eye(), far = e ? clamp(Math.hypot(s.position.x - e.x, s.position.z - e.z) / 3.5, 0.5, 3) : 1; s.position.y += dt * 0.35; s.scale.set(s.size * k * far, s.size * k * far * 0.375, 1); s.material.opacity = Math.min(1, (0.75 - s.t) * 5); } }
  }
  function fuse(o, p, q, left, c) {
    const W = o.W || WEAPONS[o.name]; o.fxT = (o.fxT || 0) - 1; Q.set(q.x, q.y, q.z, q.w); const top = models[o.name].boundingBox; D.set(0, c ? top.max.y - c.y : top.max.y, 0).applyQuaternion(Q); const x = p.x + D.x, y = p.y + D.y, z = p.z + D.z;
    if (W.name === 'dynamite') { for (let k = 0; k < 2; k++) bit(1, x, y, z, R(1.3), 0.5 + R(1.3), R(1.3), 0.035, 0.25, 3, k ? 0xfff0a0 : 0xff9a2a); bit(5, x, y, z, 0, 0, 0, 0.16, 0.06, 0, 0xffc24a); if (o.fxT <= 0) { o.fxT = 5; bit(0, x, y, z, 0, 0.4, 0, 0.07, 0.6, 0, 0xe8e2d8); } }
    else if (o.fxT <= 0) { o.fxT = clamp(left * 11, 4, 30); bit(5, p.x, p.y + (c ? 0 : 0.03), p.z, 0, 0, 0, 0.55, 0.13, 0, 0xff2a1a); o.blink = (o.blink || 0) + 1; }
  }
  const at0 = (e) => e.at || e.npc?.p || e.hand?.p || e.box && { x: (e.box.min.x + e.box.max.x) / 2, y: e.box.max.y, z: (e.box.min.z + e.box.max.z) / 2 };
  let heard = -99;   // when the last event came: 11 s later everything it can start has ended (soot, ink)
  return { on(e) { const f = act[e.type]; if (!f) return; const p = under && at0(e); base = p ? under(p) : 0; heard = now; f(e); }, busy: () => now - heard < 11, update, word, bit, calls: () => scene.children.filter((c) => c.name.startsWith('fx') && c.visible).length };
}
