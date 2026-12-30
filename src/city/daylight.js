// Puts the clock (day.js) into the picture: sun, sky, moving shadows, lamp light, glowing lamps, car lights.
//   view.day.hour            town clock 0..24          view.day.speed   1 = a day takes 2 hours
//   view.day.set(hour)       jump there at once        view.day.now     the numbers of this moment (day.js lookAt)
import * as THREE from 'three';
import { DAY, pass, lookAt, shadowDir } from './day.js';
import { makeSweeper } from './shadeSweep.js';
import { cityLights, paintLamps } from './lamps.js';
import { paintClouds } from '../island/mods/coast/sky.js';
import { AREA, SUN } from '../island/material.js';
import { TILE_NAMES } from '../island/tiles.js';
import { darkPicture } from '../island/shadeHeights.js';

/** What a surface does at night: [part of its windows that can be lit, how much the picture itself shines (signs, shop windows)]. */
export function tileGlow() {
  const G = TILE_NAMES.map(() => new THREE.Vector2(0, 0)), set = (names, x, y) => { for (const n of names) { const i = TILE_NAMES.indexOf(n); if (i >= 0) G[i].set(x, y); } };
  for (const n of TILE_NAMES) if (/^win_|^tw_/.test(n)) set([n], 1, 0);
  set(['tw_teal', 'tw_bronze', 'tw_grid', 'win_glass', 'win_office'], 0.85, 0); set(['tw_lobby'], 0, 0.42); set(['shop_a', 'shop_b', 'shop_c', 'shop_d'], 0, 0.95); set(['shop_door'], 0, 0.4); set(['door_apt', 'door_apt_b'], 0, 0.25); set(['soon', 'vsign', 'bill_a', 'bill_b'], 0, 0.85); return G;
}
export function makeDaylight({ world, group, material, parts, step, opts, frames }) {
  const U = material.uniforms, { H, W, D, B } = parts, dark = parts.dark || darkPicture(B, W, D), day = { hour: opts.hour ?? DAY.start, speed: 1, now: null }; parts.H = parts.B = null;
  // ---- shadow pictures: red and green take turns
  const both = new Uint16Array(W * D * 2), sweeper = makeSweeper(H, W, D, step, both), tex = new THREE.DataTexture(both, W, D, THREE.RGFormat, THREE.HalfFloatType); tex.magFilter = tex.minFilter = THREE.LinearFilter; U.shadeMap.value = tex;
  let side = 0, baked = null, next = null, row = 0, fading = false, data = both, jumped = true; const src = new THREE.DataTexture(both, W, D, THREE.RGFormat, THREE.HalfFloatType), box = new THREE.Box2(), at = new THREE.Vector2();
  { const n = 3, w = Math.ceil(W / n), d = Math.ceil(D / n), t = new THREE.DataTexture(dark, w, d, THREE.RedFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; U.aoMap.value = t; }
  // ---- lamps
  const lights = world.data.stored?.glow || cityLights(world, world.data.lights || []), L = world.data.stored?.lamps || paintLamps(lights, AREA), lamp = new THREE.DataTexture(L.data, L.W, L.D); lamp.magFilter = lamp.minFilter = THREE.LinearFilter; lamp.needsUpdate = true; U.lampMap.value = lamp;
  const halo = halos(lights.filter((l) => l.halo > 0)), cars = carLights(world.data.traffic); group.add(halo, cars.points, cars.beams);
  const apply = () => {
    const n = (day.now = lookAt(day.hour)); SUN.set(...n.dir); U.sunCol.value.set(...n.light); U.skyCol.value.set(...n.sky); U.groundCol.value.set(...n.ground); U.dayTone.value.set(...n.tone); U.fogColor.value.setRGB(...n.low, THREE.LinearSRGBColorSpace); U.night.value = n.lamps; U.rooms.value = n.rooms;
    skyU.top.value.set(...n.top); skyU.mid.value.set(...n.mid); skyU.sunAt.value.set(...n.sun); skyU.stars.value = n.stars; halo.visible = n.lamps > 0.02; cars.on(n.lamps);
  };
  const skyU = { map: { value: null }, time: U.time, fogColor: U.fogColor, dayTone: U.dayTone, night: U.night, sunCol: U.sunCol, top: { value: new THREE.Vector3() }, mid: { value: new THREE.Vector3() }, sunAt: { value: new THREE.Vector3() }, moonAt: { value: new THREE.Vector3(...lookAt(0).dir) }, stars: { value: 0 } };
  group.add(skyDome(skyU, opts.paint?.clouds));
  day.set = (h) => { day.hour = ((h % 24) + 24) % 24; jumped = true; apply(); };
  const far = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2] < 0.9992;      // 2.3 degrees
  day.update = (dt, renderer) => {
    if (!opts.still) day.hour = pass(day.hour, dt, day.speed); apply(); const d = shadowDir(day.now.dir);
    if (jumped && !sweeper.busy()) { jumped = false; data = sweeper.here(d, side); tex.image.data = data; tex.needsUpdate = true; baked = d; next = null; fading = false; U.shadeMix.value = side; return; }
    if (fading) { const v = U.shadeMix.value + (side ? 1 : -1) * (dt / (day.speed > 4 ? 0.4 : 6)); U.shadeMix.value = Math.max(0, Math.min(1, v)); if (v <= 0 || v >= 1) fading = false; return; }
    if (next) {      // the finished picture goes to the graphics card in thin strips
      const n = Math.min(D - row, day.speed > 4 ? 180 : 24); box.min.set(0, row); box.max.set(W, row + n); at.set(0, row); if (renderer) { src.image.data = next.data; renderer.copyTextureToTexture(src, tex, box, at); } row += n;
      if (row >= D) { data = next.data; tex.image.data = data; baked = next.d; side = 1 - side; next = null; fading = true; } return;
    }
    if (baked && far(baked, d) && !sweeper.busy()) sweeper.ask(d, 1 - side, data, (out) => { if (jumped) return; next = { data: out, d }; row = 0; });
  };
  frames.push((t, dt, camera) => { if (halo.visible) cars.move(camera); });
  apply(); return day;
}

const HALO = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, glslVersion: THREE.GLSL3 }, view4 = new THREE.Vector4();
const haloShader = (grow) => new THREE.ShaderMaterial({ ...HALO, uniforms: { px: { value: 800 }, power: { value: 1 } },
  vertexShader: /* glsl */`in vec4 tint; uniform float px; out vec3 vC; void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); float d = max(-p.z, 0.1); p.xyz *= 1.0 - min(0.5, d * 0.3) / d; gl_Position = projectionMatrix * p; float s = tint.w * 1.5 * projectionMatrix[1][1] * px / d; gl_PointSize = clamp(s, 3.0, 150.0); vC = tint.rgb * min(1.0, s / 2.0 + ${grow}) * smoothstep(0.3, 2.5, d) * (1.0 - 0.6 * smoothstep(60.0, 900.0, d)); }`,
  fragmentShader: /* glsl */`in vec3 vC; uniform float power; layout(location = 0) out vec4 outColor; void main() { float r = length(gl_PointCoord - 0.5) * 2.0, a = max(0.0, 1.0 - r); outColor = vec4(vC * (a * a * 0.75 + pow(a, 5.0) * 1.6) * power, 1.0); }` });
function points(n, m) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('tint', new THREE.BufferAttribute(new Float32Array(n * 4), 4)); const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 5; o.onBeforeRender = (r) => { r.getCurrentViewport(view4); m.uniforms.px.value = view4.w * 0.5; }; return o; }
/** Soft glow round every lamp, one draw call. */
function halos(list) { const o = points(list.length, haloShader('0.15')), P = o.geometry.attributes.position, T = o.geometry.attributes.tint; list.forEach((l, i) => { P.setXYZ(i, l.x, l.y, l.z); T.setXYZW(i, ...l.color, l.halo); }); o.name = 'lamp glow'; return o; }
/** Head lights, tail lights and the light on the road in front of every moving car near you. */
function carLights(T) {
  const MAX = 70, m = haloShader('0.1'), pts = points(MAX * 4, m), P = pts.geometry.attributes.position, C = pts.geometry.attributes.tint; P.setUsage(THREE.DynamicDrawUsage); C.setUsage(THREE.DynamicDrawUsage); pts.name = 'car lamps';
  const g = new THREE.PlaneGeometry(4.6, 11, 1, 1); g.rotateX(-Math.PI / 2); g.translate(0, 0, 5.6);
  const bm = new THREE.ShaderMaterial({ ...HALO, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, uniforms: { power: { value: 1 } }, vertexShader: /* glsl */`out vec2 vT; void main() { vT = uv; gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0); }`, fragmentShader: /* glsl */`in vec2 vT; uniform float power; layout(location = 0) out vec4 outColor; void main() { float y = vT.y, x = (vT.x - 0.5) * 2.0, w = mix(1.0, 0.45, smoothstep(0.0, 0.8, y)), a = smoothstep(1.0, 0.15, abs(x) / w) * smoothstep(0.0, 0.18, y) * smoothstep(1.0, 0.35, y); a = a * a; outColor = vec4(vec3(1.0, 0.86, 0.58) * a * 0.20 * power, 1.0); }` });
  const beams = new THREE.InstancedMesh(g, bm, MAX); beams.frustumCulled = false; beams.renderOrder = 4; beams.name = 'car beams'; const e = new Float32Array(16), eye = new THREE.Vector3(); let on = 0;
  return { points: pts, beams, on(v) { on = v; m.uniforms.power.value = bm.uniforms.power.value = v; pts.visible = beams.visible = v > 0.02 && !!T; },
    move(camera) {
      if (!T || on <= 0.02) return; camera.getWorldPosition(eye); let n = 0;
      for (const c of T.cars) {
        if (n >= MAX) break; const k = T.k ?? T.between(c), x = c.px + (c.x - c.px) * k, z = c.pz + (c.z - c.pz) * k; if (Math.hypot(x - eye.x, c.y - eye.y, z - eye.z) > 170) continue;
        const s = c.sin, q = c.cos, f = c.l / 2 - 0.05, w = c.w * 0.34, h = c.y + (c.h > 2.3 ? 0.85 : 0.68);
        [[f, w], [f, -w], [-f, w], [-f, -w]].forEach(([a, b], i) => { P.setXYZ(n * 4 + i, x + s * a + q * b, h, z + q * a - s * b); if (i < 2) C.setXYZW(n * 4 + i, 1, 0.88, 0.62, 0.85); else C.setXYZW(n * 4 + i, 1, 0.06, 0.03, c.v < 1 ? 0.7 : 0.45); });
        e[0] = q; e[1] = 0; e[2] = -s; e[3] = 0; e[4] = 0; e[5] = 1; e[6] = 0; e[7] = 0; e[8] = s; e[9] = 0; e[10] = q; e[11] = 0; e[12] = x + s * f; e[13] = c.y + 0.05; e[14] = z + q * f; e[15] = 1; beams.instanceMatrix.array.set(e, n * 16); n++;
      }
      pts.geometry.setDrawRange(0, n * 4); beams.count = n; P.needsUpdate = C.needsUpdate = beams.instanceMatrix.needsUpdate = true; pts.visible = beams.visible = n > 0;
    } };
}
/** Sky dome with the colours of the hour, sun, moon, stars and the painted clouds. One draw call. */
function skyDome(U, clouds) {
  const W = 4096, H = 640, PD = W / 360, t = new THREE.DataTexture(clouds || paintClouds(), W, H, THREE.RGFormat); t.wrapS = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; U.map.value = t;
  const pos = [], uv = [], idx = [], C = 64, E = [-90, -25, -4, 0, 5, 10, 16, 23, 31, 40, 50, 62, 76, 90];
  for (const e of E) for (let i = 0; i <= C; i++) { const a = (i / C) * Math.PI * 2, q = (e * Math.PI) / 180; pos.push(Math.cos(q) * Math.cos(a), Math.sin(q), Math.cos(q) * Math.sin(a)); uv.push(i / C, (e * PD) / H); }
  for (let k = 0; k + 1 < E.length; k++) for (let i = 0; i < C; i++) { const a = k * (C + 1) + i, b = a + C + 1; idx.push(a, a + 1, b + 1, a, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, depthWrite: false, uniforms: U,
    vertexShader: /* glsl */`out vec3 vD; out vec2 vT; void main() { vD = position; vT = uv; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position * 10.0, 1.0); gl_Position = vec4(p.xy, p.w * 0.999999, p.w); }`,
    fragmentShader: /* glsl */`
      uniform sampler2D map; uniform float time; uniform float stars; uniform float night; uniform vec3 top; uniform vec3 mid; uniform vec3 sunAt; uniform vec3 moonAt; uniform vec3 fogColor; uniform vec3 dayTone; uniform vec3 sunCol; in vec3 vD; in vec2 vT; layout(location = 0) out vec4 outColor;
      float hash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
      void main() {
        vec3 d = normalize(vD); float h = d.y, s = max(dot(d, sunAt), 0.0), up = smoothstep(-0.12, 0.05, sunAt.y), side = dot(normalize(d.xz + 1e-4), normalize(sunAt.xz)) * 0.5 + 0.5, low = 1.0 - smoothstep(0.12, 0.5, sunAt.y);
        vec3 hor = mix(fogColor, mix(mid, fogColor, 0.35 + 0.65 * side), low * up);      // the glow is on the side of the sun
        vec3 c = mix(hor, mid, smoothstep(0.0, 0.34, h)); c = mix(c, top, smoothstep(0.2, 0.95, h));
        vec3 warm = mix(vec3(1.0, 0.80, 0.50), vec3(1.0, 0.45, 0.16), low); c += warm * up * (pow(s, 6.0) * mix(0.10, 0.22, low) + pow(s, 40.0) * 0.22 + smoothstep(0.9975, 0.9992, s) * 0.9);
        if (stars > 0.01) {
          vec3 q = d * 90.0, i = floor(q), f = fract(q) - 0.5; float r = hash(i), a = step(0.955, r) * (1.0 - smoothstep(0.04, 0.20 + 0.2 * fract(r * 77.0), length(f + (vec3(hash(i + 1.0), hash(i + 2.0), hash(i + 3.0)) - 0.5) * 0.5))); c += vec3(0.85, 0.92, 1.0) * a * stars * smoothstep(0.02, 0.25, h) * (0.65 + 0.35 * sin(time * (1.0 + r * 3.0) + r * 900.0));
          float mo = dot(d, moonAt), disc = smoothstep(0.99935, 0.99955, mo); vec3 e = d - moonAt; float spot = 0.82 + 0.18 * smoothstep(-0.2, 0.6, sin(e.x * 210.0 + 1.0) * sin(e.y * 260.0 + 2.0) + sin(e.z * 330.0) * 0.4); c = mix(c, vec3(0.95, 0.93, 0.82) * spot, disc * stars); c += vec3(0.30, 0.38, 0.55) * (pow(max(mo, 0.0), 300.0) * 0.45 + pow(max(mo, 0.0), 24.0) * 0.12) * stars;
        }
        vec2 k = texture(map, vec2(vT.x + time * 0.00006, vT.y)).rg;
        vec3 cl = mix(vec3(0.44, 0.60, 0.80), vec3(0.80, 0.88, 0.95), smoothstep(0.12, 0.5, k.g)); cl = mix(cl, vec3(1.0, 0.985, 0.95), smoothstep(0.45, 0.82, k.g)); cl *= mix(dayTone, dayTone * vec3(1.0, 0.82, 0.72) + vec3(0.30, 0.10, 0.03) * k.g, low * up); cl += warm * up * pow(s, 8.0) * mix(0.12, 0.35, low);
        cl = mix(hor, cl, smoothstep(-0.02, 0.22, h) * 0.6 + 0.4);
        c = mix(c, cl, k.r * step(0.0, vT.y) * step(vT.y, 0.995) * smoothstep(0.0, 0.05, h) * mix(1.0, 0.72, stars));
        c = mix(mix(vec3(0.20, 0.56, 0.74) * dayTone * (1.0 - 0.42 * night), fogColor, clamp((fogColor.r - fogColor.b) * 1.6, 0.0, 0.75)), c, smoothstep(-0.004, 0.006, h)); outColor = linearToOutputTexel(vec4(c, 1.0));
      }` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 1; o.name = 'sky'; return o;
}
