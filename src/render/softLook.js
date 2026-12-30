// "Soft 3D cartoon" look shared by the city, to match the player character (rounded, smooth, glossy-soft):
//   - box: rounded edges on instanced axis-aligned unit boxes (unitBox: x,z in -0.5..0.5, y in 0..1), made by
//     bending the normal near each edge (no extra triangles, no extra draw calls). Bevel radius in metres.
//   - rim: soft light around silhouettes (fresnel), like the character's studio light.
// Works on MeshLambertMaterial, also on top of another onBeforeCompile (it is chained).

import { grainTexture } from './realLook.js';

const RIM = 'vec3(1.0, 0.96, 0.88)';

export function softLook(m, { key, box = false, bevel = 0.5, rim = 0.2 } = {}) {
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    if (prev) prev.call(m, sh, r);
    sh.uniforms.uBevel = { value: bevel };
    sh.uniforms.uRim = { value: rim };
    if (box) {
      sh.vertexShader = 'varying vec3 vBoxLocal; varying vec3 vBoxSize; varying vec3 vBoxN;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  vBoxLocal = position; vBoxN = objectNormal; vBoxSize = vec3(1.0);
  #ifdef USE_INSTANCING
    vBoxSize = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
  #endif`);
      sh.fragmentShader = 'uniform float uBevel; varying vec3 vBoxLocal; varying vec3 vBoxSize; varying vec3 vBoxN;\n' + sh.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  {
    vec3 q = (vBoxLocal - vec3(0.0, 0.5, 0.0)) * vBoxSize;
    vec3 d = vBoxSize * 0.5 - abs(q);
    float br = max(0.001, min(uBevel, 0.35 * min(vBoxSize.x, min(vBoxSize.y, vBoxSize.z))));
    vec3 k = 1.0 - smoothstep(0.0, br, d);
    vec3 bend = k * k * sign(q) * (1.0 - abs(vBoxN));
    normal = normalize(mat3(viewMatrix) * normalize(vBoxN + bend * 1.4));
  }`);
    }
    sh.fragmentShader = 'uniform float uRim;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `{
    float fres = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
    outgoingLight += ${RIM} * pow(fres, 3.0) * uRim * (0.5 + 0.5 * diffuseColor.rgb);
  }
  #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'soft-' + key;
  return m;
}

/** Ground surfaces with real detail from one small tiling texture (realLook.js grainTexture), picked by the
 *  surface colour: asphalt grit + worn patches, paving stones on sidewalks and plazas, grass blades + dry
 *  patches, sand grain + wind ripples. Fades to the plain colour far away (no shimmer). */
export function groundPaint(m, key) {
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    if (prev) prev.call(m, sh, r);
    sh.uniforms.grainTex = { value: grainTexture() };
    sh.vertexShader = 'varying vec2 vGroundXZ;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  {
    vec4 gp = vec4(transformed, 1.0);
    #ifdef USE_INSTANCING
      gp = instanceMatrix * gp;
    #endif
    vGroundXZ = (modelMatrix * gp).xz;
  }`);
    sh.fragmentShader = 'uniform sampler2D grainTex;\nvarying vec2 vGroundXZ;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  {
    vec2 p = vGroundXZ;
    vec3 c = diffuseColor.rgb;
    float lum = dot(c, vec3(0.3, 0.55, 0.15)), sat = max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b));
    float green = step(c.r, c.g * 0.8) * step(c.b, c.g);
    float water = step(c.r * 1.6, c.b) * step(c.g, c.b);
    float sandy = step(c.b * 1.25, c.r) * (1.0 - green);
    float grey = (1.0 - green) * (1.0 - water) * step(sat, 0.12);
    float asphalt = grey * step(lum, 0.3);
    float plaza = sandy * step(sat, 0.28);   // light warm stone = plaza paving, not sand
    float paint = grey * step(0.78, lum);   // road paint: worn, a bit see-through
    float paving = grey * (1.0 - asphalt) * (1.0 - paint) + plaza;
    sandy *= 1.0 - plaza;
    vec3 gF = texture2D(grainTex, p / 3.0).rgb;    // fine grain, every 3 m
    vec3 gB = texture2D(grainTex, p / 47.0).rgb;   // big patches
    vec3 gS = texture2D(grainTex, p / 3.2 + 0.37).rgb;   // paving stones (0.8 m)
    float fineK = 1.0 + (gF.r - 0.5) * 0.5;
    float bigK = 1.0 + (gB.g - 0.5) * 0.28;
    vec3 col = c * bigK;
    float track = smoothstep(0.35, 0.65, gB.r) * 0.12;   // darker worn lanes / patches
    col = mix(col, col * fineK * (1.0 + (gF.g - 0.5) * 0.3) * (1.0 - track) * (0.97 + step(0.985, gF.r) * 0.35), asphalt);
    col = mix(col, c * (0.72 + gS.b * 0.42) * (1.0 + (gF.r - 0.5) * 0.1) * mix(1.0, bigK, 0.5), paving);
    vec3 grass = c * (0.82 + gF.r * 0.32) * mix(vec3(1.0), vec3(1.12, 1.05, 0.75), smoothstep(0.55, 0.8, gB.g));   // blades + dry patches
    col = mix(col, grass, green);
    float rip = sin(p.x * 1.7 + p.y * 0.6 + gB.r * 6.0) * 0.5 + 0.5;
    col = mix(col, c * (0.9 + rip * 0.08 + gF.r * 0.1) * mix(1.0, bigK, 0.4), sandy);   // sand: wind ripples + grain
    col = mix(col, c * (0.78 + gF.r * 0.3) * (1.0 - smoothstep(0.62, 0.8, gB.r) * 0.25), paint);
    float far = smoothstep(25.0, 140.0, length(p - cameraPosition.xz));   // plain colour far away
    diffuseColor.rgb = mix(col, c * mix(1.0, bigK, 0.6), far);
  }`);
  };
  const prevKey = m.customProgramCacheKey;
  m.customProgramCacheKey = () => 'ground-' + key + (prevKey ? prevKey.call(m) : '');
  return m;
}
