// The portal model (wooden vine ring, about 1,200 triangles) and the free places in the city where one stands.
import * as L from '../layout.js';
import { groundY } from '../ground.js';
import { pathD, water, MEADOW } from '../parkPlan.js';
import { STATIONS } from '../railPlan.js';
import { leaf, grain, GREENS } from './hall.js';
import { PICTURES } from './pictures.js';
const TAU = Math.PI * 2;
/** Carved stone ring standing on y = 0, opening radius r, looking at +z: a smooth band, raised blocks, vines on one side, light stones in the colour of the place. */
export function ring(b, r, base = true, seg = 24, tone = [1, 0.8, 0.35]) {
  const Y = r + 0.12, k = 0.55 + r * 0.3, w = 0.44 * k, d = 0.24 * k, o = { t: 'stone', c: 0xe2d3b1, m: 1.6 }, n = Math.round(seg / 4) + 1, hex = tone.reduce((h, v) => h * 256 + Math.round(Math.min(1, v * 0.75 + 0.25) * 255), 0);
  b.push().move(0, Y, 0).rotX(Math.PI / 2); b.lathe(0, 0, 0, [[r + 0.01, -d * 0.8], [r + w * 0.22, -d], [r + w * 0.85, -d * 0.9], [r + w, -d * 0.45], [r + w, d * 0.45], [r + w * 0.85, d * 0.9], [r + w * 0.22, d], [r + 0.01, d * 0.8], [r + 0.01, -d * 0.8]], { ...o, seg, bays: Math.round(r * 4) }); b.pop();
  for (let i = 0; i < n; i++) { const a = -0.55 + (i / (n - 1)) * (Math.PI + 1.1), top = i === (n - 1) / 2; b.push().move(Math.cos(a) * (r + w * 0.55), Y + Math.sin(a) * (r + w * 0.55), 0).rotZ(a - Math.PI / 2); b.box(0, -w * 0.55, 0, (top ? 0.62 : 0.4) * k, w * (top ? 1.6 : 1.2), d * 2.35, { ...o, c: i % 2 ? 0xcdbb95 : 0xd8c8a4, bevel: 0.05 * k }); b.pop(); if (i % 2 === 1 || top) b.blob(Math.cos(a) * (r + w * 0.6), Y + Math.sin(a) * (r + w * 0.6), d * 1.2, 0.11 * k, 0.11 * k, 0.05, { seg: 6, rings: 3, c: hex, glow: 0.95 }); }
  b.tube(Array.from({ length: 16 }, (_, i) => { const a = 1.9 + i * 0.13, q = i * 0.9; return [Math.cos(a) * (r + w * 0.6 + Math.cos(q) * w * 0.55), Y + Math.sin(a) * (r + w * 0.6 + Math.cos(q) * w * 0.55), Math.sin(q) * d * 1.4]; }), 0.04 * k, { t: 'leaf', c: 0x4f9544, seg: 3 }); for (let i = 0; i < 7; i++) { const a = 1.95 + i * 0.28; leaf(b, Math.cos(a) * (r + w * 0.75), Y + Math.sin(a) * (r + w * 0.75), d * 1.25, a + (i % 3 - 1) * 0.8, 0.28 * k, GREENS[i % 4]); }
  if (base) { b.box(0, 0, 0, r * 2 + 1.1, 0.1, 1.5, { ...o, c: 0xcdbb95, bevel: 0.03, no: 'b' }); for (const s of [-1, 1]) b.box(s * (r * 0.86), 0.02, 0, 0.7 * k, r * 0.5, d * 3.2, { ...o, bevel: 0.08, ao0: 0.7 }); }
}
export const CITY_R = 0.95;
export function prefab(w) {
  const r = CITY_R; w.prefab('portal', { base: (b) => { grain(b); ring(b, r); b.cyl(0, -0.25, 0, 1.75, 1.6, 0.345, { seg: 28, t: 'cobble', c: 0xe8dabb }); }, far: (b) => b.tube(Array.from({ length: 18 }, (_, i) => { const a = (i / 18) * TAU; return [Math.cos(a) * (r + 0.1), r + 0.12 + Math.sin(a) * (r + 0.1), 0]; }), 0.17, { seg: 3, closed: true, t: 'bark', c: 0xb9814f }),
    solids: [[-1.3, 0, -0.25, -0.86, 2.0, 0.25], [0.86, 0, -0.25, 1.3, 2.0, 0.25], [-0.75, 2.0, -0.2, 0.75, 2.35, 0.2]] });
}
/** Glowing discs of many portals in one geometry: position, uv (-1..1), colour, picture number and turn. list = [{ x, y (middle), z, ry, r, c, pic }] */
export function discs(THREE, list) {
  const pos = [], uv = [], col = [], pic = [], idx = [], N = 56; for (const p of list) { const st = pos.length / 3, s = Math.sin(p.ry), c = Math.cos(p.ry); for (let i = 0; i <= N; i++) { const a = (i / N) * TAU, u = i ? Math.cos(a) : 0, v = i ? Math.sin(a) : 0, R = p.r + 0.03; pos.push(p.x + c * u * R, p.y + v * R, p.z - s * u * R); uv.push(u, v); col.push(...p.c); pic.push(p.pic, s, c); if (i) idx.push(st, st + i, st + (i % N) + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aTone', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('aPic', new THREE.Float32BufferAttribute(pic, 3)); g.setIndex(idx); g.computeBoundingSphere(); return g;
}
/** What you see in a portal: a round picture of the place behind it that shifts a little like a real window, with a turning light round the edge. */
export function swirl(THREE, view) {
  const pics = new THREE.Texture(), img = new Image(); pics.colorSpace = THREE.SRGBColorSpace; pics.anisotropy = 4; const on = { value: 0 }; img.onload = () => { pics.image = img; pics.needsUpdate = true; on.value = 1; }; img.src = PICTURES;
  return new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, uniforms: { ...view.material.uniforms, pics: { value: pics }, on },
    vertexShader: /* glsl */`in vec3 aTone; in vec3 aPic; out vec2 vT; out vec3 vC; out vec3 vP; flat out vec3 vI; void main() { vT = uv; vC = aTone; vI = aPic; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */`in vec2 vT; in vec3 vC; in vec3 vP; flat in vec3 vI; uniform float time; uniform sampler2D pics; uniform float on; layout(location = 0) out vec4 outColor; ${view.lightGLSL}
    void main() {
      float r = length(vT), a = atan(vT.y, vT.x), w = sin(a * 3.0 + r * 9.0 - time * 1.7), v = sin(a * 5.0 - r * 12.0 + time * 2.3); vec3 V = normalize(cameraPosition - vP);
      vec2 look = clamp(vec2(V.x * vI.z - V.z * vI.y, V.y), -0.8, 0.8), q = vT * 0.84 - look * 0.14 + vT * 0.012 * sin(r * 22.0 - time * 2.6) * smoothstep(0.35, 0.95, r); q = clamp(q, -0.985, 0.985) * 0.5 + 0.5;
      float i = floor(vI.x + 0.5); vec3 c = texture(pics, vec2((mod(i, 3.0) + q.x) / 3.0, 1.0 - (floor(i / 3.0) + 1.0 - q.y) / 3.0)).rgb * 1.06; c = mix(vC * 0.6, c, on);
      vec3 ring = mix(vC, vec3(1.0), 0.25 + 0.35 * smoothstep(0.2, 1.0, w) + 0.25 * smoothstep(0.8, 1.0, v)); c *= 1.0 - 0.35 * smoothstep(0.55, 0.92, r); float rim = smoothstep(0.885 + 0.012 * w, 0.95, r), veil = 0.10 + 0.14 * smoothstep(0.55, 1.0, sin(a * 2.0 + r * 5.0 - time * 0.9) * 0.5 + 0.5) * smoothstep(0.35, 0.9, r); c = mix(c, vC * 1.1, veil); c = mix(c, ring * 1.15, rim);
      outColor = linearToOutputTexel(vec4(islandFog(c, distance(vP, cameraPosition)), 1.0));
    }` });
}

/** Free flat ground for a portal with room in front of it, as close to (x, z) as possible. good(x, z) = extra wish. */
export function findSpot(w, x, z, ry, { good = () => true, slope = 0.12, reach = 26, top } = {}) {
  const near = w.boxes.filter((b) => b.min.x < x + reach + 6 && b.max.x > x - reach - 6 && b.min.z < z + reach + 6 && b.max.z > z - reach - 6 && b.max.y > -1.5 && b.min.y < 30), s = Math.sin(ry), c = Math.cos(ry), H = (a, b) => (top === undefined ? groundY(a, b) : top);
  const ok = (X, Z) => {
    const y = H(X, Z); if (!good(X, Z)) return null;
    for (let u = -1.6; u <= 1.61; u += 0.8) for (let v = -0.8; v <= 4.01; v += 0.8) { const a = X + c * u + s * v, b = Z - s * u + c * v; if (Math.abs(H(a, b) - y) > slope * (1 + Math.max(0, v - 0.8)) || (top === undefined && ['road', 'sea', 'median'].includes(L.zoneAt(a, b)) && slope < 0.3)) return null; }
    const x0 = X + Math.min(-1.7 * Math.abs(c), -1.7 * Math.abs(s) , s * 3.8), x1 = X + Math.max(1.7 * Math.abs(c), 1.7 * Math.abs(s), s * 3.8), z0 = Z + Math.min(-1.7 * Math.abs(s), -0.9 * Math.abs(c), c * 3.8), z1 = Z + Math.max(1.7 * Math.abs(s), 0.9 * Math.abs(c), c * 3.8);
    return near.some((b) => b.min.x < x1 && b.max.x > x0 && b.min.z < z1 && b.max.z > z0 && b.max.y > y + 0.1 && b.min.y < y + 3) ? null : { x: X, y: top === undefined ? Math.max(H(X, Z), H(X + c, Z - s), H(X - c, Z + s)) : top, z: Z, ry, r: CITY_R };
  };
  for (let d = 0; d <= reach; d += 1) for (let a = 0; a < (d ? 20 : 1); a++) { const q = ok(x + Math.cos((a / 20) * TAU) * d, z + Math.sin((a / 20) * TAU) * d); if (q) return q; }
  return null;
}
/** One portal near every place of the list, all beside the path. Call when the city stands. */
export function citySpots(w) {
  const E = Math.PI / 2, S = STATIONS[1], T = L.SITES[2], B = L.PLAZA, lawn = (x, z) => { const d = pathD(x, z); return L.inPark(x, z, -2) && d > 1.9 && d < 9 && water(x, z).d > 3; }, block = (x, z) => L.zoneAt(x, z) === 'block';
  const mid = L.BLOCKS.slice().sort((p, q) => Math.hypot(p.x, p.z - 860) - Math.hypot(q.x, q.z - 860))[0];
  return {
    south: mid.z > 700 ? findSpot(w, mid.x, mid.z, Math.PI, { good: block, reach: 44 }) || findSpot(w, mid.x, mid.z, Math.PI, { good: (x, z) => L.zoneAt(x, z) === 'walk', reach: 70 }) : null,
    city: { x: L.SPAWN.x, y: L.SPAWN.y, z: L.LOTS[L.SPAWN.lot].z1 - 3.4, ry: Math.PI, r: CITY_R },
    park: findSpot(w, MEADOW.x + 6, MEADOW.z + 26, Math.PI, { good: lawn, slope: 0.22, reach: 40 }),
    towers: findSpot(w, B.x1 - 14, B.z1 - 12, Math.PI, { good: block }),
    beach: findSpot(w, -606, 44, -E, { slope: 0.42, good: (x, z) => L.edge(x, z) > 2 && groundY(x, z) > -1.2, reach: 30 }),
    harbour: findSpot(w, 591, -30, E, { good: (x, z) => L.zoneAt(x, z) === 'prom', reach: 30 }),
    train: findSpot(w, S.x - 17, S.z + 18, E, { good: (x, z) => L.inPark(x, z, -2) && pathD(x, z) > 1.7, slope: 0.22, reach: 30 }),
    site: findSpot(w, T.x - 32, T.z1 - 13, -E, { good: (x, z) => x > T.x0 + 5 && x < T.x1 - 5 && z > T.z0 + 5 && z < T.z1 - 5, reach: 34 }),
  };
}
