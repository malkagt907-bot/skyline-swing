// City materials: lit (Lambert) + instance colors. Buildings are painted from the facade atlas
// (render/cityTextures.js) by world position: one atlas tile per window bay and floor, ground floor =
// shop tile, optional fire-escape overlay columns, light cornice band at the top, darker roof, and
// darkened vertical corners + street-level shade for a cartoon outline feel. Still 1 draw call per chunk.

import * as THREE from 'three';
import { facadeAtlas, ATLAS_PAD } from './cityTextures.js';
import { softLook, groundPaint } from './softLook.js';
import { grainTexture } from './realLook.js';

/** Unit box standing on y = 0 (scale/translate per instance). */
export function unitBox(ao = false) {
  const geo = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  if (ao) {   // fake ambient occlusion in vertex colors: bottom 70% → top 100%
    const pos = geo.attributes.position, col = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = 0.7 + 0.3 * pos.getY(i);
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  }
  return geo;
}

let _building = null;
export function buildingMaterial() {
  if (_building) return _building;
  const atlas = facadeAtlas();
  const m = new THREE.MeshLambertMaterial({ color: 0xffffff });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.cityAtlas = { value: atlas };
    sh.uniforms.grainTex = { value: grainTexture() };
    sh.vertexShader = `attribute vec4 aStyle; attribute vec4 aExtra;
varying vec3 vCityPos; varying vec3 vCityN; flat varying vec4 vStyle; flat varying vec4 vExtra;
` + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  vec4 cityWP = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    cityWP = instanceMatrix * cityWP;
  #endif
  cityWP = modelMatrix * cityWP;
  vCityPos = cityWP.xyz; vCityN = objectNormal; vStyle = aStyle; vExtra = aExtra;`);
    sh.fragmentShader = `uniform sampler2D cityAtlas; uniform sampler2D grainTex;
varying vec3 vCityPos; varying vec3 vCityN; flat varying vec4 vStyle; flat varying vec4 vExtra;
vec4 cityTile(float t, vec2 f, vec2 gx, vec2 gy) {
  vec2 cr = vec2(mod(t, 4.0), 3.0 - floor(t / 4.0));
  vec2 uv = (cr + ${ATLAS_PAD.toFixed(5)} + f * ${(1 - 2 * ATLAS_PAD).toFixed(5)}) / 4.0;
  return textureGrad(cityAtlas, uv, gx, gy);
}
` + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
  {
    vec3 N = normalize(vCityN);
    float side = abs(N.x) > 0.5 ? 1.0 : 0.0;
    float wall = 1.0 - step(0.5, abs(N.y));
    vec2 g = vec2(mix(vCityPos.x, vCityPos.z, side) / vStyle.x, vCityPos.y / vStyle.y);
    vec2 gx = dFdx(g) * ${((1 - 2 * ATLAS_PAD) / 4).toFixed(5)}, gy = dFdy(g) * ${((1 - 2 * ATLAS_PAD) / 4).toFixed(5)};
    vec2 cell = floor(g), f = fract(g);
    vec3 tint = diffuseColor.rgb;
    float ground = 1.0 - step(1.0, cell.y);
    vec4 s = cityTile(mix(vStyle.z, vStyle.w, ground), f, gx, gy);
    vec3 col = mix(s.rgb, s.rgb * tint, s.a);
    {   // every window its own: glass shade, sky reflection running across the facade, blinds, a few warm lit rooms
      float h = fract(sin(dot(cell + vec2(vExtra.z * 0.37, side * 17.0), vec2(12.9898, 78.233))) * 43758.5453);
      float glass = (1.0 - s.a) * step(s.r + 0.08, s.b);
      vec3 gcol = col * mix(0.78, 1.15, h) * mix(0.9, 1.12, smoothstep(-0.6, 0.6, sin(vCityPos.y * 0.09 + g.x * 0.35)));
      gcol = mix(gcol, vec3(1.0, 0.86, 0.6), step(0.93, h) * 0.55);                                   // lamp on inside
      float blind = step(0.62, h) * step(1.0 - fract(h * 7.3) * 0.55, f.y + 0.02);                       // blinds part-way down
      gcol = mix(gcol, mix(vec3(0.93, 0.89, 0.8), vec3(0.85, 0.9, 0.95), step(0.8, h)), blind * 0.92);
      col = mix(col, gcol, glass * (1.0 - ground));
    }
    if (vExtra.x > 0.5 && ground < 0.5 && mod(cell.x + vExtra.z, vExtra.x) < 0.5) {
      vec4 o = cityTile(3.0, f, gx, gy);
      col = mix(o.rgb, col, o.a);
    }
    {   // stone corner blocks (quoins), long/short alternating, on painted and brick walls
      vec3 qd = vBoxSize * 0.5 - abs((vBoxLocal - vec3(0.0, 0.5, 0.0)) * vBoxSize);
      float edgeD = mix(qd.x, qd.z, side), qy = vCityPos.y / 0.6, fy = fract(qy);
      float qw = mod(floor(qy), 2.0) < 0.5 ? 0.85 : 0.5;
      if (vStyle.z < 3.5 && ground < 0.5 && edgeD < qw) {
        vec3 stone = mix(tint, vec3(0.98, 0.95, 0.89), 0.7);
        float seam = smoothstep(0.0, 0.08, fy) * smoothstep(1.0, 0.92, fy) * smoothstep(qw, qw - 0.06, edgeD);
        col = stone * mix(0.7, 1.0, seam) * mix(1.04, 0.94, fy);
      }
    }
    {   // weathering: fine grain in the plaster/brick, soft rain streaks running down, grime near the street
      vec2 wq = vec2(mix(vCityPos.x, vCityPos.z, side), vCityPos.y);
      vec3 wg = texture2D(grainTex, wq / 7.0).rgb, ws = texture2D(grainTex, vec2(wq.x / 11.0, wq.y / 60.0 + vExtra.z)).rgb;
      col *= (0.93 + wg.r * 0.12) * (1.0 - smoothstep(0.55, 0.8, ws.g) * 0.14) * (1.0 - (1.0 - smoothstep(0.0, 5.0, vCityPos.y)) * wg.g * 0.18);
    }
    float top = vExtra.w - vCityPos.y;
    if (top < 0.9) {                                                               // chunky cornice: light cap, soft shadow under it
      vec3 cap = mix(tint, vec3(1.0), 0.55);
      col = top < 0.55 ? cap * mix(0.92, 1.05, top / 0.55) : mix(col * 0.7, col, smoothstep(0.55, 0.9, top));
    }
    col *= mix(0.7, 1.0, smoothstep(0.0, 2.5, vCityPos.y));   // soft contact shade at street level
    vec3 roof = mix(vec3(0.72, 0.69, 0.64), tint, 0.3) * vExtra.y;
    { vec3 rg = texture2D(grainTex, vCityPos.xz / 6.0).rgb, rb = texture2D(grainTex, vCityPos.xz / 31.0).rgb; roof *= (0.9 + rg.r * 0.18) * (1.0 - smoothstep(0.5, 0.8, rb.g) * 0.15); }   // gravel + stains
    {   // soft square roof tiles (faded out in the distance so they never shimmer)
      vec2 rq = vCityPos.xz / 1.6, rp = abs(fract(rq) - 0.5);
      float seam = smoothstep(0.42, 0.48, max(rp.x, rp.y));
      float aa = clamp(1.4 - length(fwidth(rq)) * 1.6, 0.0, 1.0);
      roof *= 1.0 - (seam * 0.2 - (0.5 - max(rp.x, rp.y)) * 0.1) * aa;
    }
    vec3 rd = vBoxSize * 0.5 - abs((vBoxLocal - vec3(0.0, 0.5, 0.0)) * vBoxSize);   // metres to the roof edge (softLook varyings)
    float re = min(rd.x, rd.z);
    roof = mix(mix(tint, vec3(1.0), 0.45), roof, smoothstep(0.3, 0.6, re));       // light roof rim
    diffuseColor.rgb = mix(roof, col, wall);
  }`);
  };
  _building = softLook(m, { key: 'building', box: true, bevel: 0.9, rim: 0.12 });
  return _building;
}

let _prop = null;
export function propMaterial() {
  return _prop || (_prop = softLook(new THREE.MeshLambertMaterial({ vertexColors: true }), { key: 'prop', box: true, bevel: 0.12, rim: 0.25 }));
}

let _slab = null;
/** Ground pieces (streets, sidewalks, gardens): rounded curbs. */
export function slabMaterial() {
  return _slab || (_slab = groundPaint(softLook(new THREE.MeshLambertMaterial({ color: 0xffffff }), { key: 'slab', box: true, bevel: 0.12, rim: 0.05 }), 'slab'));
}

/** Animated swirl for portals (opaque: no transparency overdraw). */
export function portalMaterial(colorA, colorB) {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide, fog: false,
    uniforms: { time: { value: 0 }, a: { value: new THREE.Color(colorA) }, b: { value: new THREE.Color(colorB) } },
    vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float time; uniform vec3 a; uniform vec3 b; varying vec2 vUv;
      void main() {
        vec2 p = vUv * 2.0 - 1.0; float r = length(p), ang = atan(p.y, p.x);
        float s = sin(ang * 5.0 + r * 10.0 - time * 2.5) * 0.5 + 0.5;
        vec3 col = mix(a, b, s * (1.0 - r * 0.6)) + vec3(1.0) * pow(1.0 - r, 3.0) * 0.6;
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
}
