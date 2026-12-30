// Island city rendering from the generated data (cityGen.js).
// Buildings / props / decorations are instanced per chunk (chunks.js, hidden beyond the fog);
// ground pieces, road marks, cylinders, awnings, billboards and all jungle pieces are one instanced
// mesh each. About 3 draw calls per visible chunk + ~20 for the rest.

import * as THREE from 'three';
import { unitBox, buildingMaterial, propMaterial, slabMaterial } from '../render/cityMaterials.js';
import { billboardAtlas, awningTexture, signAtlas, SIGNS } from '../render/cityTextures.js';
import { buildJungle, buildTrees, buildClouds } from '../render/jungle.js';
import { createChunks } from './chunks.js';
import { groundPaint, softLook } from '../render/softLook.js';
import { outline } from './cityGen.js';
import { grainTexture } from '../render/realLook.js';
import { buildLandmarks } from '../render/landmarksView.js';
import { loadCityArt } from '../render/cityArt.js';
import { withoutArtZones } from './artZones.js';

/** Flat ground piece in the island's shape (grow = metres added around the city area). */
function shapeGeo(S, grow, hole) {
  const sh = new THREE.Shape(outline(S, grow).map(([x, z]) => new THREE.Vector2(x, -z)));
  if (hole !== undefined) sh.holes.push(new THREE.Path(outline(S, hole).map(([x, z]) => new THREE.Vector2(x, -z)).reverse()));
  return new THREE.ShapeGeometry(sh, 2).rotateX(-Math.PI / 2);
}

const artEnabled = (cfg) => !(typeof location !== 'undefined' && /[?&]art=0(?![\w-])/.test(location.search || '')) && cfg.art && cfg.art.length;   // ?art=0 = old look, to compare
const _m = new THREE.Matrix4(), _c = new THREE.Color(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();

function boxMesh(items, geo, mat, extra) {
  const mesh = new THREE.InstancedMesh(geo, mat, items.length);
  items.forEach((b, i) => {
    _m.makeScale(b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z);
    _m.setPosition((b.min.x + b.max.x) / 2, b.min.y, (b.min.z + b.max.z) / 2);
    mesh.setMatrixAt(i, _m);
    mesh.setColorAt(i, _c.setHex(b.color));
    if (extra) extra(b, i);
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingSphere();
  return mesh;
}

export function buildCityView(scene, city, cfg) {
  const group = new THREE.Group();
  scene.add(group);
  // Blender art zones: the model draws these spots; the code-drawn pieces there are left out (collision unchanged)
  const art = artEnabled(cfg) ? cfg.art : [];
  city = withoutArtZones(city, art);
  loadCityArt(group, art);

  // --- ocean, beach, grass (the physics ground is y = 0 everywhere) ---
  const ocean = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000).rotateX(-Math.PI / 2),
    new THREE.MeshPhongMaterial({ color: 0x1f9be0, specular: 0xbfe6ff, shininess: 60, emissive: 0x06304a }));
  // layers are far apart or pushed back in depth (polygonOffset) so they never flicker into each other
  ocean.position.y = -0.45;
  {   // moving water: two drifting samples of the grain texture = small waves, darker deep patches, sparkles
    const om = ocean.material, wt = { value: 0 };
    om.onBeforeCompile = (sh) => {
      sh.uniforms.grainTex = { value: grainTexture() }; sh.uniforms.wTime = wt;
      sh.vertexShader = 'varying vec2 vSeaXZ;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vSeaXZ = (modelMatrix * vec4(transformed, 1.0)).xz;');
      sh.fragmentShader = 'uniform sampler2D grainTex; uniform float wTime; varying vec2 vSeaXZ;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  {
    vec3 a = texture2D(grainTex, vSeaXZ / 9.0 + vec2(wTime * 0.013, wTime * 0.007)).rgb;
    vec3 b = texture2D(grainTex, vSeaXZ / 13.0 - vec2(wTime * 0.009, -wTime * 0.011)).rgb;
    vec3 d = texture2D(grainTex, vSeaXZ / 140.0).rgb;
    float w = (a.r + b.r) * 0.5;
    diffuseColor.rgb *= (0.86 + w * 0.3) * mix(0.88, 1.08, d.g);
    diffuseColor.rgb += vec3(0.9, 0.97, 1.0) * smoothstep(0.78, 0.9, a.r * b.r * 1.6) * 0.35 * (1.0 - smoothstep(30.0, 160.0, length(vSeaXZ - cameraPosition.xz)));
  }`);
    };
    om.customProgramCacheKey = () => 'sea';
    ocean.onBeforeRender = () => { wt.value = performance.now() / 1000; };
  }
  const layer = (mat, k) => { mat.polygonOffset = true; mat.polygonOffsetFactor = k; mat.polygonOffsetUnits = k * 2; return mat; };
  const S = city.shape, B = S.beach;
  // real height steps (small polygon offsets only: big ones push the beach under the sea when seen from far away)
  const foamMat = new THREE.MeshBasicMaterial({ color: 0xe9f7ff }), sandMat = groundPaint(new THREE.MeshLambertMaterial({ color: 0xf2d79b }), 'sand');
  const foam = new THREE.Mesh(shapeGeo(S, B + 5, B - 1), foamMat);
  foam.position.y = -0.32;
  const sand = new THREE.Mesh(shapeGeo(S, B), sandMat);
  sand.position.y = -0.17;
  const grass = new THREE.Mesh(shapeGeo(S, 10), groundPaint(new THREE.MeshLambertMaterial({ color: 0x6cc04a }), 'grass'));
  grass.position.y = -0.04;
  group.add(ocean, foam, sand, grass);
  for (const it of city.islets) {   // sand islet with a ring of foam
    const f = new THREE.Mesh(new THREE.RingGeometry(it.r - 1, it.r + 4, 40).rotateX(-Math.PI / 2), foamMat); f.position.set(it.x, -0.32, it.z);
    const s = new THREE.Mesh(new THREE.CircleGeometry(it.r, 40).rotateX(-Math.PI / 2), sandMat); s.position.set(it.x, -0.17, it.z);
    group.add(f, s);
  }

  // --- buildings, props, decorations: per chunk ---
  const chunks = createChunks(cfg.size, cfg.chunkSize);
  for (const b of city.buildings) chunks.add('buildings', b);
  for (const p of city.props) chunks.add('props', p);
  // small details (fence bars, AC units, planks, signs' frames...) live in smaller pieces shown only near you
  const detail = createChunks(cfg.size, 112);
  for (const d of city.deco) detail.add('deco', d);
  chunks.build(group, {
    buildings: (items) => {
      const geo = unitBox(false);
      const style = new Float32Array(items.length * 4), extra = new Float32Array(items.length * 4);
      const mesh = boxMesh(items, geo, buildingMaterial(), (b, i) => { style.set(b.style, i * 4); extra.set(b.extra, i * 4); });
      geo.setAttribute('aStyle', new THREE.InstancedBufferAttribute(style, 4));
      geo.setAttribute('aExtra', new THREE.InstancedBufferAttribute(extra, 4));
      return mesh;
    },
    props: (items) => boxMesh(items, unitBox(true), propMaterial()),
  });

  // --- trees: 4 big pieces (few draw calls; the camera skips pieces behind you) ---
  const treeChunks = createChunks(cfg.size, 280);
  for (const t of city.trees) treeChunks.add('trees', { min: { x: t.x, z: t.z }, max: { x: t.x, z: t.z }, ...t });
  treeChunks.build(group, { trees: (items) => { const g = new THREE.Group(); buildTrees(g, items); g.children.forEach((m) => m.computeBoundingSphere && m.computeBoundingSphere()); return g; } });

  // --- flat pieces: streets, sidewalks, grass, roof gardens; road marks ---
  const slabs = city.slabs.map((s) => ({ min: { x: s.x0, y: s.y0, z: s.z0 }, max: { x: s.x1, y: s.y0 + s.h, z: s.z1 }, color: s.color }));
  group.add(boxMesh(slabs, unitBox(false), slabMaterial()));
  if (city.marks.length) {
    const geo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    const marks = new THREE.InstancedMesh(geo, groundPaint(new THREE.MeshLambertMaterial({ color: 0xffffff }), 'marks'), city.marks.length);
    city.marks.forEach((k, i) => {
      _m.makeScale(k.x1 - k.x0, 1, k.z1 - k.z0); _m.setPosition((k.x0 + k.x1) / 2, 0.09, (k.z0 + k.z1) / 2);
      marks.setMatrixAt(i, _m); marks.setColorAt(i, _c.setHex(k.color));
    });
    marks.computeBoundingSphere();
    group.add(marks);
  }

  // --- cylinders and cones: big ones (tanks, fountain, lighthouse) everywhere; small ones (bins, hydrants,
  //     bollards, barrels, lamp heads, cones) only near you, with the other small details ---
  const cylGeo = new THREE.CylinderGeometry(1, 1, 1, 10).translate(0, 0.5, 0);
  const coneGeo = new THREE.ConeGeometry(1, 1, 10).translate(0, 0.5, 0);
  const lampGeo = new THREE.CylinderGeometry(1, 0.7, 1, 8).translate(0, 0.5, 0);
  const cylMat = softLook(new THREE.MeshLambertMaterial({ color: 0xffffff }), { key: 'cyl', rim: 0.25 });
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xfff1b8 });
  const cylMesh = (list, geo, mat, parent, colored = true) => {
    if (!list.length) return null;
    const mesh = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach((k, i) => { _m.makeScale(k.r, k.h, k.r); _m.setPosition(k.x, k.y0, k.z); mesh.setMatrixAt(i, _m); if (colored) mesh.setColorAt(i, _c.setHex(k.color)); });
    mesh.computeBoundingSphere();
    if (parent) parent.add(mesh);
    return mesh;
  };
  const isSmall = (k) => k.r < 1 && !(k.lamp && k.r > 1.5);
  const bigCyls = city.cyls.filter((k) => !isSmall(k));
  cylMesh(bigCyls.filter((k) => !k.cone && !k.lamp), cylGeo, cylMat, group);
  cylMesh(bigCyls.filter((k) => k.cone), coneGeo, cylMat, group);
  cylMesh(bigCyls.filter((k) => k.lamp), lampGeo, lampMat, group, false);
  for (const k of city.cyls) if (isSmall(k)) detail.add('cyls', { min: { x: k.x, z: k.z }, max: { x: k.x, z: k.z }, ...k });
  detail.build(group, {
    deco: (items) => boxMesh(items, unitBox(true), propMaterial()),
    cyls: (items) => {
      const g = new THREE.Group();
      cylMesh(items.filter((k) => !k.cone && !k.lamp), cylGeo, cylMat, g);
      cylMesh(items.filter((k) => k.cone), coneGeo, cylMat, g);
      cylMesh(items.filter((k) => k.lamp), lampGeo, lampMat, g, false);
      return g;
    },
  });

  // --- awnings: striped, sloping out from the wall ---
  if (city.awnings.length) {
    const tex = awningTexture();
    const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0, 0.5), new THREE.MeshLambertMaterial({ map: tex }), city.awnings.length);
    city.awnings.forEach((a, i) => {
      // local +z points away from the wall; tilt down 22°
      const yaw = a.axis === 'x' ? (a.facing > 0 ? Math.PI / 2 : -Math.PI / 2) : (a.facing > 0 ? 0 : Math.PI);
      _e.set(0.38, yaw, 0, 'YXZ'); _q.setFromEuler(_e);
      const mid = (a.a + a.b) / 2;
      _p.set(a.axis === 'x' ? a.at : mid, a.y, a.axis === 'x' ? mid : a.at);
      _m.compose(_p, _q, _s.set(a.b - a.a, 0.1, a.depth));
      mesh.setMatrixAt(i, _m); mesh.setColorAt(i, _c.setHex(a.color));
    });
    mesh.computeBoundingSphere();
    group.add(mesh);
  }

  // --- billboards: one atlas, 8 cartoon ads ---
  if (city.billboards.length) {
    const geo = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
    const rect = new Float32Array(city.billboards.length * 4);
    const mat = new THREE.MeshLambertMaterial({ map: billboardAtlas(), emissive: 0x333333 });
    mat.onBeforeCompile = (sh) => {
      sh.vertexShader = 'attribute vec4 aUvRect;\n' + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n  vMapUv = vMapUv * aUvRect.zw + aUvRect.xy;');
    };
    const mesh = new THREE.InstancedMesh(geo, mat, city.billboards.length);
    city.billboards.forEach((b, i) => {
      const yaw = b.axis === 'x' ? (b.facing > 0 ? Math.PI / 2 : -Math.PI / 2) : (b.facing > 0 ? 0 : Math.PI);
      _e.set(0, yaw, 0); _q.setFromEuler(_e);
      _p.set(b.axis === 'x' ? b.p : b.mid, b.y, b.axis === 'x' ? b.mid : b.p);
      _m.compose(_p, _q, _s.set(b.w, b.h, 1));
      mesh.setMatrixAt(i, _m);
      const col = b.design % 2, row = Math.floor(b.design / 2);
      rect.set([col * 0.5, 1 - (row + 1) * 0.25, 0.5, 0.25], i * 4);
    });
    geo.setAttribute('aUvRect', new THREE.InstancedBufferAttribute(rect, 4));
    mesh.computeBoundingSphere();
    group.add(mesh);
  }

  // --- signs: shop signs, HOTEL boards, STOP / crossing / BUS, graffiti, posters (one atlas, cut-out) ---
  if (city.signs && city.signs.length) {
    const map = signAtlas();
    const geo = new THREE.PlaneGeometry(1, 1);
    const rect = new Float32Array(city.signs.length * 4);
    const mat = new THREE.MeshLambertMaterial({ map, alphaTest: 0.5, emissive: 0x2a2a2a, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
    mat.onBeforeCompile = (sh) => {
      sh.vertexShader = 'attribute vec4 aUvRect;\n' + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n  vMapUv = vMapUv * aUvRect.zw + aUvRect.xy;');
    };
    mat.customProgramCacheKey = () => 'signs';
    const mesh = new THREE.InstancedMesh(geo, mat, city.signs.length);
    city.signs.forEach((s, i) => {
      _e.set(0, s.yaw, s.roll || 0, 'YXZ'); _q.setFromEuler(_e);
      _m.compose(_p.set(s.x, s.y, s.z), _q, _s.set(s.w, s.h, 1));
      mesh.setMatrixAt(i, _m);
      rect.set(SIGNS[s.design] || [0, 0, 0.01, 0.01], i * 4);
    });
    geo.setAttribute('aUvRect', new THREE.InstancedBufferAttribute(rect, 4));
    mesh.computeBoundingSphere();
    group.add(mesh);
  }

  // --- jungle: vines, ropes, tire swings (trees are in the chunks); clouds ---
  buildJungle(group, city);
  const landmarks = buildLandmarks(group, city);   // monorail, trains, Ferris wheel, stadium, airfield, waterfall
  if (cfg.skyPicture === false) buildClouds(group, cfg.seed, city.islandRadius * 2);   // clouds are painted into the sky picture

  return {
    group,
    update(p) { landmarks.update(); detail.update(p, cfg.detailDist || 140); return chunks.update(p, cfg.fogFar + 10); },
  };
}
