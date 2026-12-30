// One matte material for the whole island + sun shadows without shadow maps.
// Shadows: a top-down picture of "how high does the shadow reach here" is worked out once from the finished
// geometry; any surface lower than that height is in shade. Costs one texture read, works on walls, roofs, cars and you.
import * as THREE from 'three';

export const SUN = new THREE.Vector3(-0.72, 0.6, 0.35).normalize();      // towards the sun: west, a bit south, mid-afternoon
export const FOG = { color: new THREE.Color(0xbfe3f2), near: 380, far: 2600 };
export const AREA = { x0: -640, z0: -380, w: 1280, d: 760 };               // metres covered by the shadow picture

/** Another map: other area, other sun. Call before anything else of this file. */
export function setLight(area, sun, fog, clock) { DAY = !!clock; Object.assign(AREA, area); if (sun) SUN.set(...sun).normalize(); if (fog) { FOG.near = fog[0]; FOG.far = fog[1]; } LIGHT_GLSL = DAY ? dayGlsl() : lightGlsl(); }
/** true = a map with a clock: sun, sky and lamps change (src/city/daylight.js sets the values). */
export let DAY = false;
const lightGlsl = () => /* glsl */`
uniform sampler2D shadeMap; uniform vec3 sunDir; uniform vec3 fogColor; uniform vec2 fogRange; uniform float shadeOn;
// x: 0 shade .. 1 sun   y: ambient occlusion from nearby buildings
vec2 sunShade(vec3 wp, vec3 n) {
  vec3 q = wp + n * 0.9 + sunDir * 0.35;
  vec2 uv = (q.xz - vec2(${AREA.x0.toFixed(1)}, ${AREA.z0.toFixed(1)})) / vec2(${AREA.w.toFixed(1)}, ${AREA.d.toFixed(1)});
  if (shadeOn < 0.5 || uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return vec2(1.0);
  vec2 s = texture(shadeMap, uv).rg;
  return vec2(smoothstep(s.r - 0.7, s.r - 0.05, wp.y), 1.0 - 0.42 * clamp((s.g - wp.y) / 22.0, 0.0, 1.0));
}
vec3 islandLight(vec3 n, vec2 sh) {
  vec3 sky = mix(vec3(0.40, 0.37, 0.32), vec3(0.47, 0.57, 0.70), n.y * 0.5 + 0.5) * sh.y;
  float d = max(dot(n, sunDir) * 0.92 + 0.08, 0.0);
  return sky + vec3(1.0, 0.87, 0.67) * d * 0.95 * sh.x;
}
vec3 islandFog(vec3 c, float dist) { float f = smoothstep(fogRange.x, fogRange.y, dist); return mix(c, fogColor, f * 0.8); }
`;
/** The same two functions for a map with a clock. Two shadow pictures (red, green) blend while the sun moves on; lampL = lamp light on this spot. */
const dayGlsl = () => /* glsl */`
uniform sampler2D shadeMap; uniform sampler2D aoMap; uniform sampler2D lampMap; uniform vec3 sunDir; uniform vec3 fogColor; uniform vec2 fogRange; uniform float shadeOn; uniform float shadeMix;
uniform vec3 sunCol; uniform vec3 skyCol; uniform vec3 groundCol; uniform vec3 dayTone; uniform float night; uniform float rooms;
vec3 lampL = vec3(0.0);
vec2 sunShade(vec3 wp, vec3 n) {
  vec3 q = wp + n * 0.9 + sunDir * 0.35; const vec2 o = vec2(${AREA.x0.toFixed(1)}, ${AREA.z0.toFixed(1)}), s = vec2(${AREA.w.toFixed(1)}, ${AREA.d.toFixed(1)}); vec2 uv = (q.xz - o) / s; lampL = vec3(0.0);
  if (shadeOn < 0.5 || uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return vec2(1.0);
  vec2 h = texture(shadeMap, uv).rg, m = smoothstep(h - 0.7, h - 0.05, vec2(wp.y));
  if (night > 0.01) { vec4 l = texture(lampMap, (wp.xz + n.xz * 1.2 - o) / s); float y = wp.y - (l.a * 255.0 - 8.0); lampL = l.rgb * l.rgb * (1.6 * 1.5 * night) * (1.0 - smoothstep(3.0, 7.5, y)) * smoothstep(-2.5, -1.0, y) * (0.62 + 0.38 * n.y); }
  return vec2(mix(m.x, m.y, shadeMix), 1.0 - 0.42 * clamp((texture(aoMap, uv).r * 45.0 - wp.y) / 22.0, 0.0, 1.0));
}
vec3 islandLight(vec3 n, vec2 sh) { return mix(groundCol, skyCol, n.y * 0.5 + 0.5) * sh.y + sunCol * max(dot(n, sunDir) * 0.92 + 0.08, 0.0) * sh.x + lampL; }
vec3 farSea() { return mix(vec3(0.20, 0.56, 0.74) * dayTone * (1.0 - 0.42 * night), fogColor, clamp((fogColor.r - fogColor.b) * 1.6, 0.0, 0.75)); }
vec3 islandFog(vec3 c, float dist) { float f = smoothstep(fogRange.x, fogRange.y, dist); return mix(c, fogColor, f * (0.8 - 0.35 * night)); }
`;
export let LIGHT_GLSL = lightGlsl();

const dayUniforms = (o) => ({ aoMap: { value: null }, lampMap: { value: null }, shadeMix: { value: 0 }, sunCol: { value: new THREE.Vector3() }, skyCol: { value: new THREE.Vector3() }, groundCol: { value: new THREE.Vector3() }, dayTone: { value: new THREE.Vector3(1, 1, 1) }, night: { value: 0 }, rooms: { value: 0 }, tileGlow: { value: o.tileGlow } });
export function makeMaterial(texArray, opts = {}) {
  const DECALS = (opts.decals || []).filter((i) => i >= 0); if (!DECALS.length) DECALS.push(-9);
  const GR = opts.grain, m = new THREE.ShaderMaterial({ defines: { ...(opts.decals ? { LIFT: 1 } : {}), ...(opts.mirror ? { MIRROR: 1 } : {}), ...(GR ? { GRAIN: 1 } : {}) },
    glslVersion: THREE.GLSL3,
    uniforms: { atlas: { value: texArray }, shadeMap: { value: null }, shadeOn: { value: 0 }, sunDir: { value: SUN }, fogColor: { value: FOG.color }, fogRange: { value: new THREE.Vector2(FOG.near, FOG.far) }, time: { value: 0 }, ...(DAY ? dayUniforms(opts) : {}), ...(GR ? { grain: { value: GR.tex }, tileGrain: { value: GR.table } } : {}) },
    vertexShader: /* glsl */`
      in vec4 aCol; in vec4 aFx; uniform float time;
      #ifdef RIDE
      in vec4 aHub; in vec4 aRide;      // hub x, y, z, kind (0 body, 1 rear wheel, 2 front wheel) · metres driven, steering, roll, pitch
      vec2 turn(vec2 p, float a) { float c = cos(a), s = sin(a); return vec2(p.x * c - p.y * s, p.x * s + p.y * c); }
      #endif
      out vec3 vP; out vec3 vN; out vec4 vC; out vec2 vT; flat out vec4 vF;${DAY ? ` uniform vec2 tileGlow[${opts.tileGlow.length}]; flat out vec2 vE;` : ''}${GR ? ` uniform vec3 tileGrain[${GR.table.length}]; flat out vec3 vG;` : ''}
      void main() {
        mat4 MM = modelMatrix;
        #ifdef USE_INSTANCING
          MM = modelMatrix * instanceMatrix;
        #endif
        vec3 P = position, N = normal;
        #ifdef RIDE
          if (aHub.w > 0.5) {
            P -= aHub.xyz; float a = aRide.x / aHub.y; P.yz = turn(P.yz, a); N.yz = turn(N.yz, a);
            if (aHub.w > 1.5) { P.zx = turn(P.zx, aRide.y); N.zx = turn(N.zx, aRide.y); }
            P += aHub.xyz;
          } else { P.y -= 0.3; P.xy = turn(P.xy, aRide.z); P.yz = turn(P.yz, aRide.w); P.y += 0.3; N.xy = turn(N.xy, aRide.z); N.yz = turn(N.yz, aRide.w); }
        #endif
        vec4 w = MM * vec4(P, 1.0);
        float sway = aFx.z / 255.0;
        if (sway > 0.0) { float a = time * 1.3 + w.x * 0.35 + w.z * 0.27; w.xyz += vec3(sin(a), sin(a * 1.7) * 0.35, cos(a * 0.8)) * (0.2 + 0.11 * sin(time * 0.31 + (w.x + w.z) * 0.012)) * sway; }      // the wind comes in soft gusts
        vP = w.xyz; vN = mat3(MM) * N; vT = uv;
        vC = vec4(pow(aCol.rgb, vec3(2.2)), aCol.a); vF = aFx;${DAY ? ' vE = tileGlow[int(aFx.x + 0.5)];' : ''}${GR ? ' vG = tileGrain[int(aFx.x + 0.5)];' : ''}
        gl_Position = projectionMatrix * viewMatrix * w;
        #ifdef LIFT      // what is painted or laid ON something (road marks, kerbs, wall paintings, signs) stays in front of it also far away, where the depth can not tell 2 cm apart
        if (${DECALS.map((i) => `abs(aFx.x - ${i}.0) < 0.5`).join(' || ')}) gl_Position.z -= 1.2e-6 * gl_Position.w;
        #endif
      }`,
    fragmentShader: /* glsl */`
      precision highp sampler2DArray;
      uniform sampler2DArray atlas; in vec3 vP; in vec3 vN; in vec4 vC; in vec2 vT; flat in vec4 vF;
      layout(location = 0) out vec4 outColor;
      ${LIGHT_GLSL}${DAY ? ' flat in vec2 vE;' : ''}${GR ? ' uniform sampler2D grain; flat in vec3 vG;' : ''}
      void main() {
        vec4 t = texture(atlas, vec3(vT, floor(vF.x + 0.5)));${DAY ? ' vec4 t0 = t;' : ''}
        float vary = mod(vF.w, 128.0) / 127.0;
        if (vary > 0.0) {   // every window its own: brightness, blinds, a few warm lit rooms
          vec2 cell = floor(vT), f = fract(vT); float h = fract(sin(dot(cell + floor(vF.x), vec2(12.9898, 78.233))) * 43758.5453), g = fract(h * 91.7);
          float glass = (1.0 - t.a) * smoothstep(0.0, 0.05, t.b - t.r);
          vec3 c = t.rgb * mix(0.72, 1.2, h);
          c = mix(c, vec3(0.80, 0.74, 0.62) * mix(0.75, 1.0, g), step(0.6, g) * step(1.0 - h * 0.75, f.y) * 0.9);
          c = mix(c, vec3(1.0, 0.72, 0.36), step(0.93, h) * 0.55);
          float fade = 1.0 - smoothstep(0.35, 0.9, max(fwidth(vT.x), fwidth(vT.y)));
          t.rgb = mix(t.rgb, c, glass * vary * fade);
        }
        float shine = 0.0;
        #ifdef MIRROR
        shine = (1.0 - t.a) * smoothstep(0.0, 0.05, t.b - t.r) * step(0.004, vary);      // window glass only
        #endif
        #ifdef GRAIN
        {      // close to your eyes the picture is stretched: its edges get crisper and the fine grain of the material shows (src/city/grain.js)
          vec2 gx = dFdx(vT), gy = dFdy(vT); float near = 1.0 - smoothstep(0.3, 1.15, max(length(gx), length(gy)) * float(textureSize(atlas, 0).x));
          if (near > 0.01 && vG.z != 0.0) {
            vec3 soft = textureLod(atlas, vec3(vT, floor(vF.x + 0.5)), 2.2).rgb; t.rgb = max(t.rgb + (t.rgb - soft) * 0.45 * near, t.rgb * 0.6);
            vec2 q = vT * vG.x, qx = gx * vG.x, qy = gy * vG.x; if (vG.y > 3.5) { q = q.yx; qx = qx.yx; qy = qy.yx; }
            vec4 g = textureGrad(grain, q, qx, qy); float k = vG.y < 0.5 ? g.r : vG.y < 1.5 || vG.y > 3.5 ? g.g : vG.y < 2.5 ? g.b : g.a;
            t.rgb *= 1.0 + (k - 0.5) * abs(vG.z) * near * (vG.z < 0.0 ? t.a : 1.0); }
        }
        #endif
        vec3 alb = t.rgb * mix(vec3(1.0), vC.rgb, t.a);
        vec3 n = normalize(vN);
        #ifdef TWO
        if (!gl_FrontFacing) n = -n;      // leaves: seen from both sides
        #endif
        vec2 sh = sunShade(vP, n);
        float contact = mix(1.0, mix(0.74, 1.0, smoothstep(-0.1, 3.2, vP.y)), 1.0 - abs(n.y));      // soft dark at street level on walls
        ${DAY ? /* glsl */`float self = vF.y / 255.0; float lamp = step(0.004, self) * step(self, 0.11); self = mix(self, min(1.0, self * mix(7.0, 1.0, step(0.001, vE.y))), night) * (1.0 - lamp);
        vec3 col = alb * mix(islandLight(n, sh) * contact * mix(0.35, 1.0, vC.a), vec3(1.15 + 0.55 * night), self);
        col += vec3(1.0, 0.70, 0.38) * lamp * night;      // glow up to 0.1 = a window that is lit at night only
        if (night > 0.01 && vE.x + vE.y > 0.0) {      // the city lights up: rooms behind the windows, shop windows, signs
          if (vE.x > 0.0) {
            vec2 cell = floor(vT), f = fract(vT); vec3 own = floor(vC.rgb * 31.0 + 0.5); float h = fract(sin(dot(cell + floor(vF.x) + own.xy * 3.0 + own.z, vec2(12.9898, 78.233))) * 43758.5453), g = fract(h * 91.7), on = rooms * vE.x;
            float glass = (1.0 - t0.a) * smoothstep(0.0, 0.05, t0.b - t0.r), fade = 1.0 - smoothstep(0.35, 0.9, max(fwidth(vT.x), fwidth(vT.y)));
            vec3 room = mix(vec3(1.0, 0.50, 0.17), vec3(0.62, 0.78, 0.95), step(0.9, g)) * (0.30 + 0.62 * fract(g * 17.3)) * mix(0.55, 1.1, f.y) * (0.75 + 0.5 * t0.g);
            float lit = mix(on * 0.8, step(1.0 - on, h) * 0.92, fade); col *= 1.0 - 0.5 * glass * night; col = mix(col, mix(vec3(0.62, 0.36, 0.15), room * 1.15, fade), glass * night * lit);
          }
          col += t0.rgb * (1.0 - t0.a) * vE.y * night;
        }` : /* glsl */`vec3 col = alb * mix(islandLight(n, sh) * contact * mix(0.35, 1.0, vC.a), vec3(1.15), vF.y / 255.0);`}
        #ifdef MIRROR
        if (shine > 0.02) {      // a painted sky in the glass: no extra picture of the city is drawn, so it costs almost nothing
          vec3 V = normalize(vP - cameraPosition); { vec2 k = floor(vT); float far = 1.0 - smoothstep(0.15, 0.5, max(fwidth(vT.x), fwidth(vT.y))); n = normalize(n + far * 0.035 * (fract(sin(vec3(dot(k, vec2(12.99, 78.23)), dot(k, vec2(39.35, 11.14)), dot(k, vec2(73.16, 52.24)))) * 43758.5) - 0.5)); } vec3 R = reflect(V, n);      // every pane hangs a little differently
          float up = R.y, fr = 0.16 + 0.5 * pow(1.0 - abs(dot(V, n)), 3.0);
          vec3 sky = mix(vec3(0.62, 0.78, 0.86), vec3(0.16, 0.42, 0.74), smoothstep(-0.02, 0.6, up)); sky = mix(vec3(0.34, 0.42, 0.47), sky, smoothstep(-0.25, 0.02, up));
          // the town across the street as a soft outline, standing still while you walk by
          float az = atan(R.x, R.z) * 11.0, id = floor(az), e = abs(fract(az) - 0.5), top = 0.05 + 0.30 * fract(sin(id * 12.9898) * 43758.5453), soft = max(0.012, fwidth(up)); sky = mix(sky, vec3(0.30, 0.39, 0.47) + 0.10 * fract(id * 0.37), (1.0 - smoothstep(top - soft, top + soft, up)) * smoothstep(0.5, 0.46, e) * 0.75);
          sky += vec3(1.0, 0.85, 0.6) * pow(max(dot(R, sunDir), 0.0), 60.0) * 1.2 * sh.x${DAY ? ' * step(0.3, sunCol.r)' : ''};${DAY ? ' sky *= dayTone;' : ''} col = mix(col, sky, shine * fr);
        }
        #endif
        col = islandFog(col, distance(vP, cameraPosition));
        outColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`.replace('#include <colorspace_fragment>', 'outColor = linearToOutputTexel(outColor);'),
  });
  return m;
}

/** Shadow picture from finished geometry. builders = [{pos, idx, fx}], step = metres per pixel. */
export function bakeShade(builders, step = 0.5, parts = false) {
  const W = Math.round(AREA.w / step), D = Math.round(AREA.d / step), H = new Float32Array(W * D).fill(-4);
  for (const b of builders) {
    const P = b.pos, I = b.idx, F = b.fx;
    for (let i = 0; i < I.length; i += 3) {
      const a = I[i], c = I[i + 1], e = I[i + 2]; if (F[a * 4 + 3] >= 128) continue;
      const ya = P[a * 3 + 1], yc = P[c * 3 + 1], ye = P[e * 3 + 1]; if (ya < 0.4 && yc < 0.4 && ye < 0.4) continue;
      const xa = (P[a * 3] - AREA.x0) / step, xc = (P[c * 3] - AREA.x0) / step, xe = (P[e * 3] - AREA.x0) / step, za = (P[a * 3 + 2] - AREA.z0) / step, zc = (P[c * 3 + 2] - AREA.z0) / step, ze = (P[e * 3 + 2] - AREA.z0) / step;
      const det = (zc - ze) * (xa - xe) + (xe - xc) * (za - ze); if (Math.abs(det) < 1e-7) continue;      // upright walls: their roof covers them
      const x0 = Math.max(0, Math.ceil(Math.min(xa, xc, xe) - 0.5)), x1 = Math.min(W - 1, Math.floor(Math.max(xa, xc, xe) - 0.5)), z0 = Math.max(0, Math.ceil(Math.min(za, zc, ze) - 0.5)), z1 = Math.min(D - 1, Math.floor(Math.max(za, zc, ze) - 0.5));
      for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
        const X = x + 0.5, Z = z + 0.5, u = ((zc - ze) * (X - xe) + (xe - xc) * (Z - ze)) / det, v = ((ze - za) * (X - xe) + (xa - xe) * (Z - ze)) / det;
        if (u < -0.001 || v < -0.001 || u + v > 1.001) continue;
        const y = u * ya + v * yc + (1 - u - v) * ye, k = z * W + x; if (y > H[k]) H[k] = y;
      }
    }
  }
  if (!parts) return shadePicture(W, D, sweep(H, W, D, step), nearDark(H, W, D, step));
  return { H, W, D, B: nearDark(H, W, D, step) };
}
function sweep(H, W, D, step) {
  // sweep away from the sun, column by column (the sun is mostly west, so columns run west to east)
  const S = new Float32Array(W * D).fill(-4), dz = SUN.z / SUN.x, drop = (step * SUN.y) / Math.abs(SUN.x);      // per column: shift in z, loss of height
  for (let c = -W; c < D + W; c++) {                                          // one sun ray line at a time: crisp edges, no smearing
    let top = -4;
    for (let x = 0; x < W; x++) { const z = Math.round(c + dz * x); if (z < 0 || z >= D) { top = Math.max(-4, top - drop); continue; } const k = z * W + x; S[k] = top; top = Math.max(-4, Math.max(top, H[k]) - drop); }
  }
  return S;
}
function nearDark(H, W, D, step) {
  // nearby-building darkness: heights blurred over ~9 m
  const B = H.map((v) => Math.max(0, Math.min(v, 45))), R = Math.round(9 / step), tmp = new Float32Array(W * D);
  for (let pass = 0; pass < 2; pass++) {
    for (let z = 0; z < D; z++) { let s = 0; for (let x = -R; x < W; x++) { if (x + R < W) s += B[z * W + x + R]; if (x - R - 1 >= 0) s -= B[z * W + x - R - 1]; if (x >= 0) tmp[z * W + x] = s / (2 * R + 1); } }
    for (let x = 0; x < W; x++) { let s = 0; for (let z = -R; z < D; z++) { if (z + R < D) s += tmp[(z + R) * W + x]; if (z - R - 1 >= 0) s -= tmp[(z - R - 1) * W + x]; if (z >= 0) B[z * W + x] = s / (2 * R + 1); } }
  }
  return B;
}
function shadePicture(W, D, S, B) {
  const out = new Uint16Array(W * D * 2), hf = THREE.DataUtils.toHalfFloat; for (let i = 0; i < W * D; i++) { out[i * 2] = hf(S[i]); out[i * 2 + 1] = hf(B[i]); }
  const t = new THREE.DataTexture(out, W, D, THREE.RGFormat, THREE.HalfFloatType); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  return t;
}
