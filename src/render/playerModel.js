// Player model: the user's monkey (assets/monkey.glb, rigid parts: Body, UpperArm, Forearm, Gauntlet, Hand
// per side). RENDER ONLY — never touches physics. Switch: CONFIG.playerModel (false = old wireframe hands).
//
// Every frame:
//  - Body (torso) sits under your head and turns with where you look (Gorilla Tag style). The head is
//    cut off in first person so it never blocks your view.
//  - Each hand is placed exactly on your controller (grip pose; on desktop the aim direction), and the
//    arm reaches it with 2-bone IK (shoulder → elbow → wrist, src/render/armIK.js). Too far = the arm
//    stretches a little (long gorilla arms) so it always stays connected.
//  - Fingers: the one-piece hand is skinned at load time (4 bones: wrist, fingers, index, thumb), so
//    Grip closes the fingers + thumb and Trigger bends the index finger.
// Cheap: 8 draw calls, ~24k triangles, one 2048 texture, no shadows, nothing allocated per frame.

import { marked } from '../marks.js';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { CONFIG } from '../config.js';
import { solveArm, elbowDir, rollWith, bodyYaw, followYaw } from './armIK.js';
import { createFace, stepFace } from './faceAnim.js';
import { closeHoles } from './closeHoles.js';
import { createHandAnim, stepHandAnim, wallCurls, WALL_POINT } from './handAnim.js';
import { buildPaw, rigPaw, buildSmoothPaw, buildSculptHand } from './paw.js';

// --- Facts about the model file (model space: meters, faces +Z, the monkey's LEFT arm is at +X) ---
const SHOULDER = [0.25, 0.45, 0];                 // Body 0.315 + UpperArm 0.135
const ELBOW_OFS = [0.145, -0.285, -0.005];        // shoulder → elbow (rest, arms hanging)
const WRIST_OFS = [0.07, -0.29, 0.055];           // elbow → wrist
const HEAD = [0, 0.787, 0.15];                    // the monkey's eyes (front of the head): your eyes go here
const BODY_Y = 0.315;                             // Body node height
const NECK = [0, 0.64, 0.02];                     // the head turns around this point
const LEAN = [0.05, 0.17], LEAN_FROM = 0.5, LEAN_ALL = 0.93;   // m the body goes down / back when you look down; from / all the way at this much down (sine)
const Y_PI = new THREE.Quaternion(0, 1, 0, 0);    // camera looks -Z, the model faces +Z
// Hand-local (left hand; x mirrored for the right): fingers point -Y, palm faces -X (body), thumb +Z.
const PALM = [0.0, -0.075, 0.012];                // where the controller sits in the hand (palm centre)
const REST = [0.42, -0.12, 0.1];                  // wrist of an arm that hangs relaxed
const KNUCKLE = [0.015, -0.12, 0.015];            // finger bend pivot (axis = Z)
const THUMB_BASE = [-0.03, -0.05, 0.05];          // thumb bend pivot (axis = Z)

const _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _inv = new THREE.Matrix4();
const _q = new THREE.Quaternion(), _qm = new THREE.Quaternion(), _qt = new THREE.Quaternion();
const _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _p = new THREE.Vector3();
const _d1 = new THREE.Vector3(), _n1 = new THREE.Vector3(), _b1 = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0), _zero = new THREE.Vector3();
const _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion(), _qid = new THREE.Quaternion(), _mr = new THREE.Matrix4();
const _np = new THREE.Vector3(), _nb = new THREE.Vector3(), _a2 = new THREE.Vector3(), _qh = new THREE.Quaternion();
const _qg = new THREE.Quaternion(), _gp = new THREE.Vector3();   // the weapon in the hand
const _qk = new THREE.Quaternion(), _mf = new THREE.Matrix4();
const _ik = { elbow: { x: 0, y: 0, z: 0 }, stretch: 1 };
const _S = { x: 0, y: 0, z: 0 }, _W = { x: 0, y: 0, z: 0 }, _pole = { x: 0, y: 0, z: 0 };
// Hand rest axes (model space) → WebXR grip axes. The spec: grip -Z runs along a held rod toward the
// thumb, +X out of the back of the right hand (-X for the left), +Y roughly toward the arm. So the
// extended fingers point -Y, the thumb -Z, the palm faces the body side: a 180° turn about Y, both sides.
const C_HAND = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().set(
  -1, 0, 0, 0,
  0, 1, 0, 0,
  0, 0, -1, 0,
  0, 0, 0, 1));
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Wind: moves only the loose parts (shirt hem, hair tuft, wrist fur tips), in the vertex shader (no CPU work).
const _windAmp = { value: 0 }, _windT = { value: 0 }, _windDir = { value: new THREE.Vector3() };
function addWind(mat, dirUniform, move) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uWindA = _windAmp; sh.uniforms.uWindT = _windT; sh.uniforms.uWindD = dirUniform;
    sh.vertexShader = 'uniform float uWindA, uWindT;\nuniform vec3 uWindD;\n' + (move === HAND_WIND ? 'attribute float sway;\n' : '')
      + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + move);
  };
  mat.customProgramCacheKey = () => (move === HAND_WIND ? 'handWind' : 'bodyWind');
  return mat;
}
// shirt: from the chest (y 0.36) down to the hem it flutters outward (never into the belly), most on the side the
// wind blows to; hair: the top few cm lean with the wind
const BODY_WIND = `{
  float r = length(position.xz);
  float hem = smoothstep(0.36, 0.22, position.y) * smoothstep(0.187, 0.2, r);
  vec3 o = vec3(position.x, 0.0, position.z) / max(r, 1e-3);
  float wv = 0.5 + 0.5 * sin(uWindT + position.x * 17.0 + position.z * 13.0 - position.y * 30.0);
  transformed += o * hem * uWindA * (0.026 * wv + 0.045 * max(0.0, dot(o, uWindD)));
  float hair = smoothstep(0.93, 1.0, position.y);
  transformed += hair * uWindA * (uWindD * 0.06 + vec3(sin(uWindT * 0.8), 0.0, cos(uWindT * 0.63)) * 0.018);
}`;
// The face (mirror body only). The file has a real mouth groove with a dark inside; the lower jaw turns down around a
// hinge below the ears, the mouth corners and the upper lip move, and the inside (dark, teeth, tongue) is painted by the
// place on the REST face, so it stays sharp when the groove stretches. No extra meshes, no CPU work per vertex.
//   d = height above the middle of the mouth line (m); the line dips a little at both sides
const _mouth = { value: new THREE.Vector4() }, _jaw = { value: 0 };   // jaw, smile, lip lift, round
const MOUTH_LINE = `float mouthD(vec3 p) { float a = (abs(p.x) - 0.05) / 0.018; return p.y - 0.6515 + 0.004 * exp(-a * a); }\n`;
const FACE_MOVE = `{
  float d = mouthD(position), ax = abs(position.x), sx = sign(position.x);
  float front = smoothstep(0.14, 0.25, position.z);
  float low = 1.0 - smoothstep(-0.0035, 0.0035, d);
  float th = uJaw * uMouth.x * low * front;
  vec2 r = position.yz - vec2(0.66, 0.12);
  transformed.yz += vec2(r.x * cos(th) - r.y * sin(th), r.x * sin(th) + r.y * cos(th)) - r;
  float inside = exp(-d * d / 6e-6) * smoothstep(0.192, 0.2, position.z) * (1.0 - smoothstep(0.07, 0.078, ax));
  transformed.z -= inside * 0.03 * uMouth.x;
  float qx = (ax - 0.072) / 0.026, qy = d / 0.026;
  float corner = exp(-qx * qx - qy * qy) * smoothstep(0.14, 0.2, position.z);
  transformed += corner * (uMouth.y * vec3(sx * 0.009, 0.026, -0.004) + uMouth.w * vec3(-sx * 0.03, -0.002, 0.014));
  float lips = exp(-d * d / 4e-4) * smoothstep(0.22, 0.27, position.z);
  transformed.z += lips * 0.012 * uMouth.w;
  transformed.y += smoothstep(0.0, 0.004, d) * (1.0 - smoothstep(0.004, 0.03, d)) * front * (1.0 - smoothstep(0.03, 0.07, ax)) * 0.007 * uMouth.z;
  vRest = position; vFace = transformed;
}`;
const FACE_PAINT = `{
  float d = mouthD(vRest), ax = abs(vRest.x);
  float open = smoothstep(0.03, 0.12, uMouth.x);
  float mouth = open * smoothstep(-0.0042, -0.0036, d) * (1.0 - smoothstep(0.0034, 0.0042, d)) * step(0.196, vRest.z) * (1.0 - smoothstep(0.074, 0.077, ax));
  vec3 c = vec3(0.045, 0.008, 0.01);
  // teeth hang from the upper lip, the tongue lies on the lower lip (measured on the moved face: clean edges)
  float a = (ax - 0.05) / 0.018, line = 0.6515 - 0.004 * exp(-a * a), x = abs(vFace.x);
  float th = uJaw * uMouth.x, gap = 0.15 * sin(th);
  float tooth = line + 0.0035 + 0.007 * uMouth.z - min(0.011, 0.3 * gap) * (1.0 - smoothstep(0.03, 0.06, x));
  float bottom = line - 0.0035 - gap, w = 0.036 * (1.0 - 0.3 * uMouth.w);
  vec2 q = vec2(x / w, (vFace.y - bottom) / (0.42 * gap + 1e-4));
  float tongue = 1.0 - smoothstep(0.95, 1.0, length(q));
  c = mix(c, vec3(0.62, 0.13, 0.14) * (1.0 - 0.3 * (1.0 - smoothstep(0.0, 0.003, x))) * (0.75 + 0.35 * clamp(q.y, 0.0, 1.0)), tongue);
  float teeth = smoothstep(-0.0004, 0.0004, vFace.y - tooth) * (1.0 - smoothstep(0.05, 0.053, x)) * smoothstep(0.12, 0.3, uMouth.x);
  c = mix(c, vec3(0.86, 0.82, 0.72), teeth);
  diffuseColor.rgb = mix(diffuseColor.rgb, c, mouth);
}`;
function addFace(mat) {
  const wind = mat.onBeforeCompile, key = mat.customProgramCacheKey;
  mat.onBeforeCompile = (sh) => {
    wind.call(mat, sh);
    sh.uniforms.uMouth = _mouth; sh.uniforms.uJaw = _jaw;
    sh.vertexShader = 'uniform vec4 uMouth;\nuniform float uJaw;\nvarying vec3 vRest, vFace;\n' + MOUTH_LINE + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + FACE_MOVE);
    sh.fragmentShader = 'uniform vec4 uMouth;\nuniform float uJaw;\nvarying vec3 vRest, vFace;\n' + MOUTH_LINE + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n' + FACE_PAINT);
  };
  mat.customProgramCacheKey = () => key.call(mat) + '+face';
  return mat;
}
const HAND_WIND = `{
  float q = sin(uWindT * 1.3 + position.x * 90.0 + position.z * 70.0);
  transformed += sway * uWindA * (normal * (0.002 + 0.0025 * q) + uWindD * 0.006);
}`;

/** Layer of the parts only the mirror sees (the head). The VR eyes use layers 0-2. */
export const MIRROR_LAYER = 5;
/** Layer of the parts only YOUR eyes see (the body without the head). main.js enables it on the camera. */
export const FP_LAYER = 7;

/** One material on a skinned and on a plain mesh makes three.js look its program up again in every picture (a tenth of the drawing time): the plain ones get a copy (v111). */
function split(root) {
  const skinned = new Set(), copies = new Map(); root.traverse((o) => { if (o.isSkinnedMesh) skinned.add(o.material); });
  root.traverse((o) => { const m = o.material; if (!o.isMesh || o.isSkinnedMesh || !skinned.has(m)) return; if (!copies.has(m)) { const c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; copies.set(m, c); } o.material = copies.get(m); });
}

export function createPlayerModel(scene, hands) {
  const root = new THREE.Group();          // model space; yaw + position follow your head
  root.visible = false;                    // until the file has loaded
  scene.add(root);
  const grips = { left: null, right: null };
  const arms = [];                         // [left, right]
  let yaw = 0, ready = false;
  let headBone = null, shoulderBones = null;                    // turns with your real head; the neck bends smoothly to follow
  const face = createFace();               // mouth + eyes, moved by your voice
  const eyes = [];                         // { mesh, pos } for blinking
  let effort = 0, breathT = 0;             // breathing: faster and deeper after moving fast
  const webHolds = [0, 1].map(() => ({ on: false, pts: new Float32Array(15) }));   // the web inside each fist (world), read by webs.js
  const wallPose = wallCurls(CONFIG.handAnim.wallBend, CONFIG.handAnim.wallTilt);
  const _lay = { c: null, s: [0, 0, 0, 0] };
  const _inp = { trigger: 0, grip: 0, web: false, tension: 0, grab: false };
  let blinkT = 0, nextBlink = 2, blinkDouble = false;

  new GLTFLoader().load(marked('./assets/monkey.glb?m=dec17'), (gltf) => {
    const src = gltf.scene;
    src.updateMatrixWorld(true);
    let map = null;
    const bodyObj = src.getObjectByName('Body');
    if (bodyObj && bodyObj.material.map) map = bodyObj.material.map;
    else src.traverse((o) => { if (o.isMesh && o.material.map) map = o.material.map; });
    const mat = new THREE.MeshLambertMaterial({ map });     // cheaper than PBR on Quest, same baked look
    const take = (name) => {
      const o = src.getObjectByName(name);
      const mesh = new THREE.Mesh(o.geometry, mat);
      mesh.matrixAutoUpdate = false; mesh.frustumCulled = false;
      root.add(mesh);
      return mesh;
    };
    // First person: the body without the head (layer FP_LAYER = only your own eyes see it).
    const bodyGeo = shortBody(src.getObjectByName('Body').geometry);   // shorter belly: stands above the floor
    // Mirror: the WHOLE body in one skinned piece (layer MIRROR_LAYER = only the mirror sees it).
    // Bones: body, head, left shoulder, right shoulder. Around the neck and the shoulders the weights
    // blend softly, so the neck bends with your head and the shoulder muscles move with your arms
    // (same texture, no gap, no seam).
    const bodyMat = CONFIG.life.wind ? addWind(new THREE.MeshLambertMaterial({ map }), _windDir, BODY_WIND) : mat;
    let faceMat = bodyMat;
    if (CONFIG.voice.on) { faceMat = new THREE.MeshLambertMaterial({ map }); if (CONFIG.life.wind) addWind(faceMat, _windDir, BODY_WIND); addFace(faceMat); }
    const full = skinNeck(bodyGeo, faceMat);
    full.layers.set(MIRROR_LAYER);
    root.add(full);
    headBone = full.skeleton.bones[1];
    shoulderBones = [full.skeleton.bones[2], full.skeleton.bones[3]];
    // First person: the same skinned body without the head (layer FP_LAYER = only your own eyes see it).
    const body = new THREE.SkinnedMesh(cutAbove(full.geometry, CONFIG.playerHeadCut), bodyMat);
    body.frustumCulled = false;
    body.layers.set(FP_LAYER);
    root.add(body);
    body.bind(full.skeleton, full.bindMatrix);
    for (const e of ['Eye_L', 'Eye_R']) {
      const o = src.getObjectByName(e);
      if (!o) continue;
      const m = new THREE.Mesh(o.geometry, mat);
      m.frustumCulled = false;
      m.position.setFromMatrixPosition(o.matrixWorld).sub(_v.set(NECK[0], NECK[1], NECK[2]));
      m.layers.set(MIRROR_LAYER);
      headBone.add(m);
      eyes.push({ mesh: m });
    }

    let pawMat = null, pawCol = null;
    const armMat = CONFIG.armMuscle ? new THREE.MeshLambertMaterial({ map, vertexColors: true }) : mat;   // muscle lines = vertex shading
    for (const [side, sx, tag] of [['left', 1, 'L'], ['right', -1, 'R']]) {
      const shoulder = new THREE.Vector3(SHOULDER[0] * sx, SHOULDER[1], SHOULDER[2]);
      const elbowOfs = new THREE.Vector3(ELBOW_OFS[0] * sx, ELBOW_OFS[1], ELBOW_OFS[2]);
      const wristOfs = new THREE.Vector3(WRIST_OFS[0] * sx, WRIST_OFS[1], WRIST_OFS[2]);
      const elbowRest = shoulder.clone().add(elbowOfs), wristRest = elbowRest.clone().add(wristOfs);
      // rest bend plane normal (the arm is slightly bent in the file) → keeps the elbow hinge consistent
      const restN = new THREE.Vector3().subVectors(wristRest, shoulder).cross(elbowOfs).normalize();
      const hObj = src.getObjectByName('Hand_' + tag);
      const fileK = CONFIG.pawFileScale;   // the paw in the file = the code paw × this (your Blender version)
      const hand = CONFIG.pawSmooth ? (CONFIG.handSculpt ? buildSculptHand : buildSmoothPaw)(sx, pawCol || (pawCol = pawColors(hObj.material.map, map, src.getObjectByName('UpperArm_' + tag).geometry)))
        : CONFIG.pawFromFile && fileK ? rigPaw(hObj.geometry, new THREE.MeshLambertMaterial({ map: hObj.material.map }), sx, fileK)
        : CONFIG.pawNew && fileK ? buildPaw(sx, hObj.geometry, pawMat || (pawMat = matchedPawMat(hObj.material.map, map, src.getObjectByName('UpperArm_' + tag).geometry)), fileK)
        : CONFIG.pawNew ? buildPaw(sx, hObj.geometry, mat) : skinHand(hObj.geometry, mat, sx);
      hand.matrixAutoUpdate = false; hand.frustumCulled = false;
      root.add(hand);
      const windDir = { value: new THREE.Vector3() };
      if (hand.setFingers && CONFIG.life.wind) addWind(hand.material, windDir, HAND_WIND);
      arms.push({
        anim: createHandAnim(sx > 0 ? 1 : 2), windDir, side1: 0, wallP: new THREE.Vector3(), wallN: new THREE.Vector3(), wallF: new THREE.Vector3(),
        swing: new THREE.Vector3(), held: 0, laid: 0, layF: new THREE.Vector3(0, 1, 0), heldQ: new THREE.Quaternion(), lastQ: new THREE.Quaternion(),
        side, sx, shoulder, L1: elbowOfs.length(), L2: wristOfs.length(),
        F1: restFrame(elbowOfs, restN), F2: restFrame(wristOfs, restN),
        d1: elbowOfs.clone().normalize(), d2: wristOfs.clone().normalize(),
        upper: skinShoulder(sculptArm(src.getObjectByName('UpperArm_' + tag).geometry, elbowOfs, sx, UPPER_MUSCLE), armMat, shoulder, elbowOfs, root), fore: skinElbow(sculptArm(src.getObjectByName('Forearm_' + tag).geometry, wristOfs, sx, FORE_MUSCLE), armMat, elbowRest, wristOfs, root), gaunt: lids(take('Gauntlet_' + tag)), hand,
        palm: new THREE.Vector3(PALM[0] * sx, PALM[1], PALM[2]).multiplyScalar(CONFIG.pawFromFile ? CONFIG.pawFileScale : 1),
        curl: { f: 0, i: 0, t: 0 }, roll: { at: 0, gap: 0, out: 0 }, rest: 1,
        elbowRest, shOfs: new THREE.Vector3(), foreM: new THREE.Matrix4(),
      });
    }
    split(root);
    ready = true;
  }, undefined, (e) => console.warn('player model failed to load, keeping simple hands', e));

  /** v91: a hand on a monkey (weapons/grab.js): the palm turns to the skin, the fingers point where yours point. p = your hand (model space). Answers where the palm then is. */
  function layHand(a, L, dt, hs, s, p) {
    a.laid += ((L.on ? 1 : 0) - a.laid) * (1 - Math.exp(-dt * CONFIG.featureValues.folkPalm.layIn)); if (a.laid < 0.003) a.laid = 0; else if (L.on && a.laid > 0.997) a.laid = 1;
    if (a.laid) {
      const n = (a.layN ||= new THREE.Vector3()).set(L.n.x, L.n.y, L.n.z), f = _v2.set(0, -1, 0).applyQuaternion(_q).applyQuaternion(root.quaternion).addScaledVector(a.layF, 0.25); f.addScaledVector(n, -f.dot(n)); if (f.lengthSq() < 1e-4) f.set(n.y, n.z, n.x).addScaledVector(n, -(n.y * n.x + n.z * n.y + n.x * n.z)); a.layF.copy(f.normalize());
      _d1.copy(n).multiplyScalar(a.sx); _n1.copy(f).negate(); _b1.crossVectors(_d1, _n1); _qt.setFromRotationMatrix(_m.makeBasis(_d1, _n1, _b1));   // world
      L.q.x = _qt.x; L.q.y = _qt.y; L.q.z = _qt.z; L.q.w = _qt.w; _q.slerp(_qt.premultiply(_qm), a.laid);
    }
    if (!L.on) { _qt.copy(root.quaternion).multiply(_q); L.q.x = _qt.x; L.q.y = _qt.y; L.q.z = _qt.z; L.q.w = _qt.w; }
    _v.copy(a.palm).multiplyScalar(hs).applyQuaternion(_q); if (a.laid) { _W.x = p.x - _v.x; _W.y = p.y - _v.y; _W.z = p.z - _v.z; }
    _v.set(WALL_POINT[0] * a.sx, WALL_POINT[1], WALL_POINT[2]).multiplyScalar(hs).applyQuaternion(_q); _v.x += _W.x; _v.y += _W.y; _v.z += _W.z; _v.applyMatrix4(root.matrix); L.pad.x = _v.x; L.pad.y = _v.y; L.pad.z = _v.z; L.k = hs * s; L.side = a.sx; L.set = true;
    _v.set(L.off.x, L.off.y, L.off.z).applyQuaternion(_qm).divideScalar(s); _W.x += _v.x; _W.y += _v.y; _W.z += _v.z;
  }

  /** XR: the controller grip object (its pose = your real hand). */
  function setGrip(side, grip) { grips[side] = grip; }

  /** eye = world eye position, headFwd = world look direction, headQuat = world head (camera) rotation,
   *  handWorld = [{x,y,z}] per hand. fx (optional) = { vel, webs, grabs } for the animations (main.js). */
  function update(dt, eye, headFwd, headQuat, handWorld, inXR, fx = null) {
    if (!ready) return;
    root.visible = true;
    const s = CONFIG.playerModelScale;
    // 1) body: yaw follows your look (fast, smooth), head centre on your eyes
    const target = bodyYaw(headFwd, _v.set(0, 1, 0).applyQuaternion(headQuat));   // model faces +Z
    if (target !== null) yaw = followYaw(yaw, target, 1 - Math.exp(-dt * CONFIG.playerBodyTurn));
    root.quaternion.setFromAxisAngle(_up, yaw);
    root.scale.setScalar(s);
    // head: turns with your real head (look around, up, down, tilt) around the neck. The body hangs
    // from the neck, so your eyes stay exactly at the monkey's eyes whatever way you look.
    _qt.copy(headQuat).multiply(Y_PI);                               // head rotation (world, model axes)
    _v.set(HEAD[0] - NECK[0], HEAD[1] - NECK[1], HEAD[2] - NECK[2]).multiplyScalar(s).applyQuaternion(_qt);
    _p.set(eye.x - _v.x, eye.y - _v.y + CONFIG.playerBodyDrop, eye.z - _v.z);   // neck (world)
    const lift = CONFIG.playerNeck;                                  // the neck: head sits this much higher
    // looking down, your eyes came into the monkey's chest and you looked into the hollow body: the body leans back from under them
    const low = smooth(LEAN_FROM, LEAN_ALL, -headFwd.y), back = LEAN[1] * low, down = LEAN[0] * low;
    _v.set(NECK[0], NECK[1] + lift + down, NECK[2] + back).multiplyScalar(s).applyQuaternion(root.quaternion);
    root.position.copy(_p).sub(_v);
    root.updateMatrix();
    _inv.copy(root.matrix).invert();
    _qm.copy(root.quaternion).invert();
    _qt.premultiply(_qm);                                            // head rotation relative to the body
    headBone.position.set(NECK[0], NECK[1] + lift + down, NECK[2] + back);
    headBone.quaternion.copy(_qt);
    // blink: every few seconds (random), sometimes twice; the eyes squash shut for ~0.15 s
    blinkT += dt;
    if (blinkT > nextBlink) { blinkT = 0; nextBlink = blinkDouble ? 0.25 : CONFIG.playerBlinkEvery * (0.5 + Math.random()); blinkDouble = !blinkDouble && Math.random() < 0.2; }
    const shut = blinkT < 0.15 ? Math.sin(blinkT / 0.15 * Math.PI) : 0;
    if (CONFIG.voice.on) {
      stepFace(face, fx ? fx.voice : null, CONFIG.face, dt);
      _mouth.value.set(face.jaw, face.smile, face.lift, face.round); _jaw.value = CONFIG.face.jaw;
    }
    const big = Math.max(1, face.eyes);
    for (const e of eyes) e.mesh.scale.set(big, face.eyes * (1 - 0.96 * shut), 1);

    // small life: breathing (chest + shoulders) and the wind
    const speed = fx ? Math.hypot(fx.vel.x, fx.vel.y, fx.vel.z) : 0;
    effort += (Math.min(1, speed / 12) - effort) * (1 - Math.exp(-dt * (speed / 12 > effort ? 0.8 : 0.25)));
    breathT += dt * Math.PI * 2 * (0.27 + 0.4 * effort);
    const breath = Math.sin(breathT) * (0.7 + 0.8 * effort) * CONFIG.life.breath;
    const chest = headBone.parent.skeleton.bones[0];
    chest.scale.set(1 + 0.016 * breath, 1 + 0.004 * breath, 1 + 0.03 * breath);
    const wind = CONFIG.life.wind * Math.min(1.3, 0.3 + speed / 14);
    _windAmp.value += (wind - _windAmp.value) * (1 - Math.exp(-dt * 6));
    _windT.value = (_windT.value + dt * (2.2 + 16 * Math.min(1, speed / 16))) % 6283.185;
    if (fx) _windDir.value.set(-fx.vel.x, -fx.vel.y, -fx.vel.z).divideScalar(Math.max(8, speed)).applyQuaternion(_qm);

    for (let i = 0; i < 2; i++) {
      const a = arms[i], h = hands[i];
      // controller gone (asleep, out of sight, not there yet): the arm hangs down relaxed until it is back. It used to vanish and left a cut-off
      // shoulder. A hand that still holds something (web, weapon, wall, monkey) stays where it was.
      const gone = !h.connected, busy = fx && (fx.webs[i].active || fx.grabs[i].on || (fx.arms && fx.arms[i].on) || (fx.lays && fx.lays[i].on));
      a.rest += ((gone && !busy ? 1 : 0) - a.rest) * (1 - Math.exp(-dt * (gone ? 6 : 25))); if (a.rest < 0.003) a.rest = 0; else if (a.rest > 0.997) a.rest = 1;
      // 2) hand orientation (world) → model space
      const grip = grips[a.side];
      if (inXR && grip) _q.copy(grip.quaternion);
      else _q.setFromRotationMatrix(_m.lookAt(_zero, _v2.set(h.aimDir.x, h.aimDir.y, h.aimDir.z), _up));
      _qt.setFromAxisAngle(_v.set(1, 0, 0), CONFIG.playerHandPitch);
      _q.multiply(_qt).multiply(C_HAND);
      _q.premultiply(_qm);                                         // model-space hand rotation
      const live = CONFIG.handAnim.on && a.hand.setFingers, an = a.anim, web = live && fx ? fx.webs[i] : null, gr = live && fx ? fx.grabs[i] : null;
      if (live) {
        const k = gone ? 0 : 1; _inp.trigger = h.trigger * k; _inp.grip = h.grip * k; _inp.thumb = h.thumb * k; _inp.indexTouch = h.indexTouch * k;
        if (fx && fx.holds && fx.holds[i]) { const soft = fx.holds[i] === 'body'; _inp.grip = _inp.thumb = soft ? 0.7 : 1; _inp.trigger = soft ? 0.65 : fx.holds[i] === 'gun' ? 0.3 + 0.15 * h.trigger : 1; }   // a fist round the weapon; on a gun the pointer lies on the trigger and squeezes it
        const hold = fx && fx.arms && fx.arms[i].on ? fx.arms[i] : null;
        _inp.pose = hold ? hold.grip : null; _inp.squeeze = hold ? hold.pull * CONFIG.weapons.squeeze : 0; if (hold) { _inp.trigger = 0; _inp.grip = 1; }
        const lay = fx && fx.lays && fx.holds[i] === 'body' && fx.lays[i].on ? fx.lays[i] : null; if (lay) { _inp.pose = _lay; _lay.c = lay.curls; }   // a hand on a monkey: every finger lies on its skin (weapons/bodyGrip.js)
        _inp.web = !!(web && web.active); _inp.grab = !!(gr && gr.on);
        _inp.tension = _inp.web ? THREE.MathUtils.clamp((web.tension - 10) / 40, 0, 1) : 0;
        stepHandAnim(an, _inp, CONFIG, wallPose, dt);
        // recoil: the hand flips up
        _q.multiply(_qt.setFromAxisAngle(_v.set(0, 0, 1), a.sx * an.kick * CONFIG.handAnim.kickRot));
        // holding a web: the fist turns a little so the web runs through it
        if (an.hold > 0.01 && _inp.web) {
          _swing(web, handWorld[i], _d1).applyQuaternion(_qm);        // rope direction (model space)
          _v2.set(0, 0, 1).applyQuaternion(_q);                       // thumb side of the fist
          a.side1 += ((_v2.dot(_d1) >= -0.15 ? 1 : -1) - a.side1) * (1 - Math.exp(-dt * 14));
          if (_d1.dot(_v2) < 0) _d1.negate();
          const ang = Math.acos(Math.min(1, _d1.dot(_v2)));
          if (ang > 1e-3) _q.premultiply(_qt.setFromAxisAngle(_b1.crossVectors(_v2, _d1).normalize(), Math.min(ang, CONFIG.handAnim.webTurn) * an.hold * smooth(1.6, 1.1, ang)));
        }
      }
      // a weapon in the hand: the hand turns to it, so that its handle lies in the fist and the barrel points where you point
      const arm = live && fx && fx.arms && fx.arms[i].on ? fx.arms[i] : null, CW = CONFIG.weapons;
      a.held += ((arm ? 1 : 0) - a.held) * (1 - Math.exp(-dt * CW.holdIn)); if (a.held < 0.002) a.held = 0; else if (arm && a.held > 0.995) a.held = 1;
      if (arm) { const g = arm.grip; _qg.set(g.q[0], g.q[1] * a.sx, g.q[2] * a.sx, g.q[3]); if (arm.turn) _qg.multiply(_qh.setFromAxisAngle(_v.set(1, 0, 0), arm.turn * Math.PI)); a.heldQ.copy(_qg).invert().premultiply(arm.q).premultiply(_qm).normalize(); }
      if (arm) _q.slerp(a.heldQ, a.held); else if (a.held) _q.slerp(_qt.copy(a.lastQ).premultiply(_qm), a.held);
      a.lastQ.copy(root.quaternion).multiply(_q);
      // 3) wrist target (model space) = hand position minus the palm offset
      _p.set(handWorld[i].x, handWorld[i].y, handWorld[i].z).applyMatrix4(_inv);
      const hs = CONFIG.playerHandSize;
      _v.copy(a.palm).multiplyScalar(hs).applyQuaternion(_q);
      _W.x = _p.x - _v.x; _W.y = _p.y - _v.y; _W.z = _p.z - _v.z;
      if (arm) {   // where the weapon then is: first without recoil (shots, hits), then hand and weapon kick and reload together
        const g = arm.grip, k = hs / 0.9; _gp.set(g.p[0] * a.sx, g.p[1], g.p[2]).multiplyScalar(k);
        arm.p1.copy(_gp).applyQuaternion(_q); arm.p1.x += _W.x; arm.p1.y += _W.y; arm.p1.z += _W.z; arm.p1.applyMatrix4(root.matrix); arm.q1.copy(a.lastQ).multiply(_qg); if (arm.slide) arm.p1.add(_v.set(0, -arm.slide, 0).applyQuaternion(arm.q1));   // held further up or down the handle
        const turn = arm.kick * CW.kickTurn - arm.load * CW.loadTurn, back = arm.kick * CW.kickBack / s, down = arm.load * CW.loadDown / s;
        _qt.copy(_qg).multiply(_qh.setFromAxisAngle(_v.set(1, 0, 0), turn)).multiply(_qk.copy(_qg).invert()); _q.multiply(_qt);   // turned in the weapon's own frame, around the palm
        _v.copy(a.palm).multiplyScalar(hs).applyQuaternion(_q); _W.x = _p.x - _v.x; _W.y = _p.y - _v.y; _W.z = _p.z - _v.z;
        _v.set(0, -down, back).applyQuaternion(_qt.copy(_q).multiply(_qg)); _W.x += _v.x; _W.y += _v.y; _W.z += _v.z;
        arm.p2.copy(_gp).applyQuaternion(_q); arm.p2.x += _W.x; arm.p2.y += _W.y; arm.p2.z += _W.z; arm.p2.applyMatrix4(root.matrix); arm.q2.copy(root.quaternion).multiply(_q).multiply(_qg); if (arm.slide) arm.p2.add(_v.set(0, -arm.slide, 0).applyQuaternion(arm.q2)); arm.set = true;
      } else if (live) {
        _v.set(0, 1, 0).applyQuaternion(_q).multiplyScalar(an.kick * CONFIG.handAnim.kickBack);   // recoil: jumps back
        _W.x += _v.x; _W.y += _v.y; _W.z += _v.z;
        // Grip on a wall: the hand lies on the real surface, palm to the wall, and stays planted while you move
        if (_inp.grab && an.grabAge === 0) {
          a.wallP.copy(gr.p); a.wallN.copy(gr.n);
          const f = a.wallF.set(0, -1, 0).applyQuaternion(_q).multiplyScalar(0.7);                // where your fingers point,
          f.add(_v2.set(_W.x - a.shoulder.x, _W.y - a.shoulder.y, _W.z - a.shoulder.z).normalize().multiplyScalar(0.5)).applyQuaternion(root.quaternion);   // along your arm,
          f.y += 0.5 * (1 - Math.abs(gr.n.y));                                                     // and up the wall
          f.addScaledVector(a.wallN, -f.dot(a.wallN));
          if (f.lengthSq() < 1e-4) f.set(headFwd.x, 0.3, headFwd.z).addScaledVector(a.wallN, -(headFwd.x * gr.n.x + 0.3 * gr.n.y + headFwd.z * gr.n.z));
          f.normalize();
        }
        if (fx && fx.lays) layHand(a, fx.lays[i], dt, hs, s, _p);
        if (an.wall > 0) {
          const t = CONFIG.handAnim.wallTilt, c = Math.cos(t), s1 = Math.sin(t);
          _v.copy(a.wallN).applyQuaternion(_qm); _v2.copy(a.wallF).applyQuaternion(_qm);            // normal, fingers (model space)
          _d1.copy(_v).multiplyScalar(c).addScaledVector(_v2, s1).multiplyScalar(a.sx);             // hand X (back of the hand)
          _n1.copy(_v).multiplyScalar(s1).addScaledVector(_v2, -c);                                  // hand Y (to the wrist)
          _b1.crossVectors(_d1, _n1);
          _qt.setFromRotationMatrix(_m.makeBasis(_d1, _n1, _b1));
          _v.copy(a.wallP).applyMatrix4(_inv).sub(_v2.set(WALL_POINT[0] * a.sx, WALL_POINT[1], WALL_POINT[2]).multiplyScalar(hs).applyQuaternion(_qt));
          _q.slerp(_qt, an.wall);
          _W.x += (_v.x - _W.x) * an.wall; _W.y += (_v.y - _W.y) * an.wall; _W.z += (_v.z - _W.z) * an.wall;
        }
        a.windDir.value.copy(_windDir.value).applyQuaternion(_qt.copy(_q).invert());
      }
      if (a.rest) { _q.slerp(_qid, a.rest); _W.x += (REST[0] * a.sx - _W.x) * a.rest; _W.y += (REST[1] - _W.y) * a.rest; _W.z += (REST[2] - _W.z) * a.rest; }
      // shoulder joint moves with the arm like a real one: lifts (shrug) when the arm goes up, comes forward
      // when you reach forward, goes back when you pull back. Smoothed so it never jitters.
      _v.set(_W.x - a.shoulder.x, _W.y - a.shoulder.y, _W.z - a.shoulder.z).normalize();
      const [shUp, shFwd, shBack] = CONFIG.playerShoulderMove;
      _v2.set(0, shUp * Math.max(0, _v.y + 0.2) / 1.2, _v.z > 0 ? shFwd * _v.z : shBack * _v.z);
      a.shOfs.lerp(_v2, 1 - Math.exp(-dt * 18));
      _S.x = a.shoulder.x + a.shOfs.x; _S.y = a.shoulder.y + a.shOfs.y + 0.006 * breath; _S.z = a.shoulder.z + a.shOfs.z;
      elbowDir(_S, _W, a.sx, _pole);                                  // elbow points out, down and back, without flips
      const armK = CONFIG.playerArmLength;                            // longer arms than the file (gorilla)
      solveArm(_S, _W, a.L1 * armK, a.L2 * armK, _pole, CONFIG.playerArmStretch, _ik);
      const E = _ik.elbow;
      // Straight wrist: your controller's angle shows where your real forearm is, so pull the elbow
      // toward the spot straight behind the paw (wrist − paw's forearm axis × forearm length). Then the
      // paw sits straight on the arm whichever way you turn the controller.
      _a2.copy(a.d2).applyQuaternion(_q);                            // forearm direction if rigid with the paw
      const fs = CONFIG.playerWristStraight, fl = a.L2 * armK;
      E.x += (_W.x - _a2.x * fl - E.x) * fs;
      E.y += (_W.y - _a2.y * fl - E.y) * fs;
      E.z += (_W.z - _a2.z * fl - E.z) * fs;
      // Hinge (elbow bend axis): the real bend when the elbow is clearly bent, the pole when the arm is
      // nearly straight (no flips), always on the pole's side so the arm never rolls over.
      _np.set(_W.x - _S.x, _W.y - _S.y, _W.z - _S.z).cross(_v.set(_pole.x, _pole.y, _pole.z)).normalize();
      _v.set(E.x - _S.x, E.y - _S.y, E.z - _S.z).normalize();
      _nb.set(_W.x - E.x, _W.y - E.y, _W.z - E.z).normalize();
      _nb.crossVectors(_v, _nb);                                    // length = sin(bend angle)
      const bend = smooth(0.05, 0.3, _nb.length());
      if (_nb.dot(_np) < 0) _nb.negate();
      _n1.copy(_np).multiplyScalar(1 - bend).addScaledVector(_nb.normalize(), bend);
      if (_n1.lengthSq() < 1e-8) _n1.copy(_np);
      _n1.normalize();
      // 4) upper arm: shoulder → elbow, forearm + gauntlet: elbow → wrist (stretched to always meet)
      // shoulder: the shoulder muscles (body) + the top of the arm turn part of the way with the arm,
      // around the shoulder joint, so the whole shoulder moves up/down/forward/back with your arm.
      _d1.set(E.x - _S.x, E.y - _S.y, E.z - _S.z).normalize();
      _v.copy(_n1).addScaledVector(_d1, -_n1.dot(_d1)).normalize();
      _v2.crossVectors(_d1, _v);
      _mr.makeBasis(_d1, _v, _v2).multiply(a.F1);                    // arm rotation from its rest pose
      _qa.setFromRotationMatrix(_mr);
      _qb.slerpQuaternions(_qid, _qa, CONFIG.playerShoulderFollow);
      const sb = shoulderBones[i];
      sb.matrix.makeTranslation(_S.x, _S.y, _S.z).multiply(_mr.makeRotationFromQuaternion(_qb))
        .multiply(_m.makeTranslation(-a.shoulder.x, -a.shoulder.y, -a.shoulder.z));
      sb.matrixWorldNeedsUpdate = true;
      const ub0 = a.upper.skeleton.bones[0];
      ub0.matrix.copy(sb.matrix);
      ub0.matrixWorldNeedsUpdate = true;
      // upper arm = bone 1 of the shoulder skin (its top follows the shoulder bone, so no hard edge)
      const ub = a.upper.skeleton.bones[1];
      boneMatrix(ub.matrix, _S, _d1.set(E.x - _S.x, E.y - _S.y, E.z - _S.z), _n1, a.F1, a.d1, a.L1);
      ub.matrix.multiply(_m.makeTranslation(-a.shoulder.x, -a.shoulder.y, -a.shoulder.z));
      ub.matrixWorldNeedsUpdate = true;
      _b1.set(E.x, E.y, E.z);
      // forearm + cuff: point elbow → wrist, and TWIST with the paw (turn the controller = the forearm
      // and cuff turn with it, like a real wrist). Hinge-roll and paw-roll are blended by playerForearmTwist.
      boneMatrix(a.foreM, _b1, _d1.set(_W.x - E.x, _W.y - E.y, _W.z - E.z), _n1, a.F2, a.d2, a.L2);
      _qk.setFromRotationMatrix(_mf.extractRotation(_m));            // hinge rotation (left in _m by boneMatrix)
      _qh.setFromUnitVectors(_a2, _d1).multiply(_q);                 // paw rotation, swung to point at the wrist
      // a wrist bent far over gives no clear twist, so the forearm stops following it (no sudden flips)
      _qh.multiply(_qt.copy(_qk).invert());                          // = a turn around the forearm
      _qk.premultiply(_qt.setFromAxisAngle(_d1, rollWith(a.roll, 2 * Math.atan2(_qh.x * _d1.x + _qh.y * _d1.y + _qh.z * _d1.z, _qh.w), CONFIG.playerForearmTwist * smooth(-0.2, 0.5, _a2.dot(_d1)), dt)));
      _mf.makeRotationFromQuaternion(_qk).multiply(_m2);             // rotation · (stretch + thickness)
      a.foreM.copy(_mf).setPosition(E.x, E.y, E.z);
      a.gaunt.matrix.copy(a.foreM);
      // soft elbow: forearm skin = bone 0 (the upper arm, near the elbow) + bone 1 (the forearm)
      const fb = a.fore.skeleton.bones;
      fb[0].matrix.copy(ub.matrix); fb[1].matrix.copy(a.foreM).multiply(_m.makeTranslation(-a.elbowRest.x, -a.elbowRest.y, -a.elbowRest.z));
      fb[0].matrixWorldNeedsUpdate = fb[1].matrixWorldNeedsUpdate = true;
      a.upper.skeleton.bones[2].matrix.copy(fb[1].matrix); a.upper.skeleton.bones[2].matrixWorldNeedsUpdate = true;
      a.hand.matrix.compose(_v.set(_W.x, _W.y, _W.z), _q, _v2.set(hs, hs, hs));
      if (a.hand.setForearm) {                                        // the paw's wrist skin lines up with the arm
        const len = _d1.set(_W.x - E.x, _W.y - E.y, _W.z - E.z).length();
        a.hand.setForearm(_d1.divideScalar(len || 1).applyQuaternion(_qk.copy(_q).invert()), len / (a.L2 * armK));
      }
      a.gaunt.matrixWorldNeedsUpdate = a.hand.matrixWorldNeedsUpdate = true;
      // 5) fingers: grip closes the hand, trigger bends the index (smoothed so tracking noise can't flick them)
      if (live) { a.hand.setFingers(an.c, an.s); holdWeb(i, a, web, fx, handWorld[i], dt); continue; }
      const k = 1 - Math.exp(-dt * CONFIG.pawSpeed);
      a.curl.f += (h.grip - a.curl.f) * k;
      a.curl.i += (Math.max(h.trigger, h.grip * 0.8) - a.curl.i) * k;
      a.curl.t += (h.grip - a.curl.t) * k;
      if (a.hand.pose) { a.hand.pose(a.curl.i, a.curl.f, a.curl.t); continue; }
      const b = a.hand.skeleton.bones;
      b[1].rotation.z = -a.sx * THREE.MathUtils.lerp(-0.7, 0.55, a.curl.f);
      b[2].rotation.z = -a.sx * THREE.MathUtils.lerp(-0.7, 0.65, a.curl.i);
      b[3].rotation.z = a.sx * THREE.MathUtils.lerp(-0.35, 0.6, a.curl.t);
    }
  }

  // direction the web leaves the hand (world, unit): to the last corner it bends round, or the web spot
  function _swing(w, from, out) {
    const e = w.nWraps > 0 ? w.wraps[w.nWraps - 1].p : w.visualAnchor;
    return out.set(e.x - from.x, e.y - from.y, e.z - from.z).normalize();
  }
  // The web inside the fist, 5 world points: loose end (3) → middle of the fist → where it leaves the fist.
  // While shooting it comes out under the wrist; as the hand closes it slides into the fist.
  const GRIP = [-0.029, -0.094, 0.009], WRIST = [-0.036, -0.02, 0.004];
  function holdWeb(i, a, web, fx, hw, dt) {
    const H = webHolds[i]; H.on = !!(web && web.active);
    if (!H.on) { a.swing.set(0, 0, 0); return; }
    const q = a.anim.hold, P = H.pts, s = CONFIG.playerModelScale, side = a.side1;
    const put = (j, x, y, z) => { _v.set(x * a.sx, y, z).applyMatrix4(a.hand.matrix).applyMatrix4(root.matrix); P[j * 3] = _v.x; P[j * 3 + 1] = _v.y; P[j * 3 + 2] = _v.z; };
    const gx = WRIST[0] + (GRIP[0] - WRIST[0]) * q, gy = WRIST[1] + (GRIP[1] - WRIST[1]) * q, gz = WRIST[2] + (GRIP[2] - WRIST[2]) * q;
    put(3, gx, gy, gz); put(4, gx, gy, gz + 0.055 * side * q); put(2, gx, gy, gz - 0.05 * side * q);
    // loose end: hangs down and trails behind when you move
    _v2.set(-fx.vel.x * 0.05, -1 - fx.vel.y * 0.05, -fx.vel.z * 0.05).normalize();
    a.swing.lerp(_v2, 1 - Math.exp(-dt * 9));
    const L = 0.05 * q * s, wob = Math.sin(_windT.value * 0.9 + i) * 0.012 * q * _windAmp.value;
    for (let j = 1; j >= 0; j--) { const k = 2 - j; P[j * 3] = P[6] + a.swing.x * L * k + wob * k; P[j * 3 + 1] = P[7] + a.swing.y * L * k; P[j * 3 + 2] = P[8] + a.swing.z * L * k + wob * k; }
  }

  /** Where things sit that you wear (playerWear.js): [part, its place in the monkey file]. eyesOnly = the layer of the body without a head. */
  const wearAt = () => ({ head: [headBone, NECK], body: [root, [0, 0, 0]], wrist: [arms[0].gaunt, arms[0].elbowRest.toArray()], hand: [arms[0].hand, [arms[0].elbowRest.x + WRIST_OFS[0], arms[0].elbowRest.y + WRIST_OFS[1], arms[0].elbowRest.z + WRIST_OFS[2]]], whole: headBone.parent, eyesOnly: FP_LAYER });
  return { root, webHolds, setGrip, update, wearAt, get ready() { return ready; } };
}

// Paw colours for the smooth paw: fur = the average arm fur in the body texture, skin = the skin
// patch of your paw texture, brightened the same way (so both sit right next to the arm).
function pawColors(pawMap, bodyMap, armGeo) {
  const out = { fur: new THREE.Color(CONFIG.pawFur), skin: new THREE.Color(CONFIG.pawSkin) };
  try {
    const avg = (img, pick) => {
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
      const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0);
      const d = x.getImageData(0, 0, img.width, img.height).data, s = [0, 0, 0]; let n = 0;
      pick((u, v) => { const i = ((Math.min(img.height - 1, v * img.height | 0)) * img.width + Math.min(img.width - 1, u * img.width | 0)) * 4; s[0] += d[i]; s[1] += d[i + 1]; s[2] += d[i + 2]; n++; });
      return s.map((q) => q / Math.max(1, n) / 255);
    };
    const patch = (img, R) => avg(img, (f) => { for (let a = 0; a < 20; a++) for (let b = 0; b < 20; b++) f(R[0] + (R[2] - R[0]) * a / 20, R[1] + (R[3] - R[1]) * b / 20); });
    const uv = armGeo.attributes.uv;
    const arm = avg(bodyMap.image, (f) => { for (let i = 0; i < uv.count; i++) f(uv.getX(i), uv.getY(i)); });
    out.fur.setRGB(arm[0], arm[1], arm[2], THREE.SRGBColorSpace);
    if (pawMap && pawMap.image) {
      const fur = patch(pawMap.image, CONFIG.pawFurUV), skin = patch(pawMap.image, CONFIG.pawSkinUV);
      const k = (arm[0] + arm[1] + arm[2]) / Math.max(1e-3, fur[0] + fur[1] + fur[2]);
      out.skin.setRGB(...skin.map((q) => Math.min(1, q * k)), THREE.SRGBColorSpace);
    }
  } catch (e) { console.warn('paw colours: using defaults', e); }
  const lift = 1 / 0.92;                                  // the fur noise darkens by ~8% on average
  out.fur.multiplyScalar(lift); out.skin.multiplyScalar(lift);
  return out;
}

// Paw material: your paw texture, tinted so its fur has the same colour as the arm fur in the body
// texture (measured once at load: average arm texel vs average of the paw's fur patch).
function matchedPawMat(pawMap, bodyMap, armGeo) {
  const mat = new THREE.MeshLambertMaterial({ map: pawMap });
  try {
    const avg = (img, pick) => {
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
      const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0);
      const d = x.getImageData(0, 0, img.width, img.height).data, s = [0, 0, 0]; let n = 0;
      pick((u, v) => { const i = ((Math.min(img.height - 1, v * img.height | 0)) * img.width + Math.min(img.width - 1, u * img.width | 0)) * 4; s[0] += d[i]; s[1] += d[i + 1]; s[2] += d[i + 2]; n++; });
      return s.map((q) => q / Math.max(1, n));
    };
    const uv = armGeo.attributes.uv;
    const arm = avg(bodyMap.image, (f) => { for (let i = 0; i < uv.count; i++) f(uv.getX(i), uv.getY(i)); });
    const R = CONFIG.pawFurUV;
    const fur = avg(pawMap.image, (f) => { for (let a = 0; a < 20; a++) for (let b = 0; b < 20; b++) f(R[0] + (R[2] - R[0]) * a / 20, R[1] + (R[3] - R[1]) * b / 20); });
    // colours in the texture are sRGB; the material colour multiplies in linear light
    const lin = (q) => Math.pow(q / 255, 2.2);
    mat.color.setRGB(...arm.map((q, i) => THREE.MathUtils.clamp(lin(q) / Math.max(1e-3, lin(fur[i])), 0.4, 3)));
  } catch (e) { console.warn('paw colour match skipped', e); }
  return mat;
}

/** The cracks in the wrist armour get lids (closeHoles.js), each in the colour of the armour next to it. */
function lids(mesh) {
  const g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry, p = g.attributes.position.array, { tris } = closeHoles(p, Uint32Array.from({ length: p.length / 3 }, (_, i) => i)); if (!tris.length) return mesh;
  const n = p.length / 3, out = new THREE.BufferGeometry(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (const [k, at] of Object.entries(g.attributes)) { const s = at.itemSize, arr = new Float32Array((n + tris.length * 3) * s); for (let i = 0; i < n * s; i++) arr[i] = at.array[i]; tris.forEach((t, j) => t.forEach((v, e) => { const from = k === 'position' ? v : t[0]; for (let q = 0; q < s; q++) arr[(n + j * 3 + e) * s + q] = at.array[from * s + q]; })); out.setAttribute(k, new THREE.BufferAttribute(arr, s)); }
  tris.forEach((t, j) => { a.fromArray(p, t[0] * 3); b.fromArray(p, t[1] * 3).sub(a); c.fromArray(p, t[2] * 3).sub(a); b.cross(c).normalize(); for (let e = 0; e < 3; e++) b.toArray(out.attributes.normal.array, (n + j * 3 + e) * 3); });
  mesh.geometry = out; return mesh;
}
// Rest frame of a bone: columns (bone dir, hinge normal, dir × normal), as a Matrix4 (transposed later).
function restFrame(dir, n) {
  const d = dir.clone().normalize();
  const nn = n.clone().addScaledVector(d, -n.dot(d)).normalize();
  const b = new THREE.Vector3().crossVectors(d, nn);
  return new THREE.Matrix4().makeBasis(d, nn, b).transpose();     // = inverse (orthonormal)
}

// out = T(pivot) · R · Stretch, where R turns the rest frame onto (dir, n) and Stretch lengthens the
// mesh along its rest bone direction so it reaches |dir|.
function boneMatrix(out, pivot, dir, n, restInv, restDir, len) {
  const L = dir.length() || 1e-6;
  dir.divideScalar(L);
  _v.copy(n).addScaledVector(dir, -n.dot(dir)).normalize();
  _v2.crossVectors(dir, _v);
  _m.makeBasis(dir, _v, _v2).multiply(restInv);                  // rotation
  // scale = thickness t across the bone, L/len along it (stretch to reach). A longer (stretched) arm
  // also gets thicker, so it keeps its shape instead of turning into a thin stick.
  const t = CONFIG.playerArmThickness * Math.pow(L / len, CONFIG.playerArmBulk), k = L / len - t;
  const x = restDir.x, y = restDir.y, z = restDir.z;
  _m2.set(
    t + k * x * x, k * x * y, k * x * z, 0,
    k * y * x, t + k * y * y, k * y * z, 0,
    k * z * x, k * z * y, t + k * z * z, 0,
    0, 0, 0, 1);
  out.multiplyMatrices(_m, _m2).setPosition(pivot.x, pivot.y, pivot.z);
}

// Copy of a geometry without the triangles whose centre is above y (the head, in first person).
// above = true keeps only those triangles instead (the head, for the mirror).
function cutAbove(geo, y, above = false) {
  const pos = geo.attributes.position, idx = geo.index.array, keep = [];
  for (let t = 0; t < idx.length; t += 3) {
    const cy = (pos.getY(idx[t]) + pos.getY(idx[t + 1]) + pos.getY(idx[t + 2])) / 3;
    if ((cy <= y) !== above) keep.push(idx[t], idx[t + 1], idx[t + 2]);
  }
  const g = geo.clone();
  g.setIndex(keep);
  return g;
}

// The model's hand is one rigid piece. Give it 4 bones so the fingers can move:
// 0 wrist (palm), 1 middle/ring/little fingers, 2 index, 3 thumb. Weights blend softly → no cracks.
function skinHand(geo, mat, sx) {
  const pos = geo.attributes.position, n = pos.count;
  const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  for (let v = 0; v < n; v++) {
    const x = pos.getX(v) * sx, y = pos.getY(v), z = pos.getZ(v);
    const fingers = smooth(-0.1, -0.135, y);
    const index = fingers * smooth(0.032, 0.05, z);
    const thumb = (1 - fingers) * smooth(-0.033, -0.05, x) * smooth(-0.02, -0.04, y);
    si.set([0, 1, 2, 3], v * 4);
    sw.set([Math.max(0, 1 - fingers - thumb), fingers - index, index, thumb], v * 4);
  }
  const g = geo.clone();
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  const wrist = new THREE.Bone(), fing = new THREE.Bone(), index = new THREE.Bone(), thumb = new THREE.Bone();
  fing.position.set(KNUCKLE[0] * sx, KNUCKLE[1], KNUCKLE[2]);
  index.position.copy(fing.position);
  thumb.position.set(THUMB_BASE[0] * sx, THUMB_BASE[1], THUMB_BASE[2]);
  wrist.add(fing, index, thumb);
  const mesh = new THREE.SkinnedMesh(g, mat);
  mesh.add(wrist);
  mesh.bind(new THREE.Skeleton([wrist, fing, index, thumb]));
  return mesh;
}

// The whole Body (torso + head) as a skinned mesh in model space with 2 bones: 0 body, 1 head (pivot
// NECK). Head weight blends in over the neck (y 0.57 → 0.65), the chin (front, low) is all head, and
// the shoulders stay all body. Bound at rest, so moving/turning bone 1 bends a smooth neck.
function skinNeck(geo, mat) {
  const g = geo.clone();
  g.translate(0, BODY_Y, 0);
  const pos = g.attributes.position, n = pos.count;
  const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  const [sx0, sx1] = CONFIG.playerShoulderZone;
  for (let v = 0; v < n; v++) {
    const xs = pos.getX(v), x = Math.abs(xs), y = pos.getY(v), z = pos.getZ(v);
    const shoulders = Math.max(1 - smooth(0.17, 0.23, x), smooth(0.64, 0.68, y));
    // shoulder muscle: outer sides of the upper chest/back → follows that arm's shoulder bone
    const ws = smooth(sx0, sx1, x) * smooth(0.28, 0.42, y) * (1 - smooth(0.6, 0.68, y));
    const wh = Math.min(1 - ws, Math.max(smooth(0.57, 0.65, y) * shoulders, smooth(0.56, 0.6, y) * smooth(0.17, 0.22, z)));
    si.set([0, 1, xs > 0 ? 2 : 3, 0], v * 4);
    sw.set([1 - wh - ws, wh, ws, 0], v * 4);
  }
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  const bodyB = new THREE.Bone(), headB = new THREE.Bone(), shL = new THREE.Bone(), shR = new THREE.Bone();
  headB.position.set(NECK[0], NECK[1], NECK[2]);
  shL.matrixAutoUpdate = shR.matrixAutoUpdate = false;           // set every frame (identity = rest)
  const mesh = new THREE.SkinnedMesh(g, mat);
  mesh.frustumCulled = false;
  mesh.add(bodyB, headB, shL, shR);
  mesh.bind(new THREE.Skeleton([bodyB, headB, shL, shR]));
  return mesh;
}

// Shorter torso (Gorilla Tag style): everything below the chest (model y < BELLY_TOP) is pressed up by
// CONFIG.playerBellySquash, so the bottom of the monkey ends above the floor instead of in it.
// Shoulders, arms, neck and head are untouched. Body-node space (model y - BODY_Y).
const BELLY_TOP = 0.42;
function shortBody(geo) {
  const g = geo.clone(), pos = g.attributes.position, top = BELLY_TOP - BODY_Y, k = CONFIG.playerBellySquash;
  for (let v = 0; v < pos.count; v++) {
    const y = pos.getY(v);
    if (y < top) pos.setY(v, top - (top - y) * k);
  }
  pos.needsUpdate = true;
  return g;
}

// Muscle shape for an arm piece: pushes the surface in/out around the bone and darkens the lines between
// muscles. shape(d, A) → [radius ×, line 0..1]; d = m along the bone, A = angle (0 = front, + = outside).
const hump = (x, at, w) => Math.exp(-(((x - at) / w) ** 2));
const around = (A, at, w) => { const q = Math.atan2(Math.sin(A - at), Math.cos(A - at)); return Math.exp(-((q / w) ** 2)); };
const ELBOW_THIN = 1.0;                            // both pieces meet at the elbow with this ×
const UPPER_MUSCLE = (d, A) => {
  const on = smooth(0.03, 0.09, d), L = 0.32;
  const biceps = around(A, 0, 0.95) * hump(d, 0.17, 0.065), triceps = around(A, Math.PI, 1.0) * hump(d, 0.145, 0.075);
  const line = (around(A, 1.55, 0.3) + around(A, -1.55, 0.3)) * hump(d, 0.18, 0.075);
  return [1 + on * (0.15 * biceps + 0.12 * triceps - 0.13 * line - 0.06) - (0.94 - ELBOW_THIN) * smooth(L - 0.1, L - 0.02, d), on * line];
};
const FORE_MUSCLE = (d, A) => {
  const belly = hump(d, 0.06, 0.06), lines = (around(A, 0.75, 0.24) + around(A, 2.75, 0.24) + around(A, -1.5, 0.24)) * smooth(0.02, 0.07, d) * (1 - smooth(0.12, 0.19, d));
  return [ELBOW_THIN - 0.3 * (1 - smooth(-0.025, 0.04, d)) + 0.06 * belly * smooth(-0.02, 0.03, d) - 0.2 * smooth(0.06, 0.16, d) - 0.1 * lines, lines];
};
function sculptArm(geo, boneOfs, sx, shape) {
  if (!CONFIG.armMuscle) return geo;
  const g = geo.clone(), pos = g.attributes.position, n = pos.count, d1 = boneOfs.clone().normalize();
  const Z = new THREE.Vector3(0, 0, 1).addScaledVector(d1, -d1.z).normalize(), X = new THREE.Vector3().crossVectors(d1, Z);
  if (X.x * sx < 0) X.negate();                    // X = away from the body on both arms
  const v = new THREE.Vector3(), col = new Float32Array(n * 3), k = CONFIG.armMuscle;
  for (let i = 0; i < n; i++) {
    v.fromBufferAttribute(pos, i);
    const d = v.dot(d1), [r, line] = shape(d, Math.atan2(v.dot(X), v.dot(Z))), q = 1 + (r - 1) * k;
    v.addScaledVector(d1, -d).multiplyScalar(q).addScaledVector(d1, d);
    pos.setXYZ(i, v.x, v.y, v.z);
    col.fill(1 - 0.38 * k * Math.min(1, line), i * 3, i * 3 + 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  // smooth normals for the new shape (points that share a place share the normal, so texture seams stay invisible)
  g.computeVertexNormals();
  const nr = g.attributes.normal, at = new Map(), key = (i) => Math.round(pos.getX(i) * 2e4) + ',' + Math.round(pos.getY(i) * 2e4) + ',' + Math.round(pos.getZ(i) * 2e4);
  for (let i = 0; i < n; i++) { const q = key(i); if (!at.has(q)) at.set(q, new THREE.Vector3()); at.get(q).add(v.fromBufferAttribute(nr, i)); }
  for (let i = 0; i < n; i++) { v.copy(at.get(key(i))).normalize(); nr.setXYZ(i, v.x, v.y, v.z); }
  return g;
}

// Upper arm as a skinned mesh in model space with 2 bones: 0 = the body (never moves), 1 = the arm.
// The top of the arm (the shoulder cap, first ~12 cm down from the shoulder joint) blends from body to
// arm, so when you raise or spread your arms the shoulder bends and stretches with them, like the neck,
// instead of a rigid arm piece sticking out of the body with a hard edge.
function skinShoulder(geo, mat, shoulder, elbowOfs, root) {
  const g = geo.clone();
  const dir = elbowOfs.clone().normalize(), L = elbowOfs.length();
  const pos = g.attributes.position, n = pos.count;
  const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  for (let v = 0; v < n; v++) {
    const d = pos.getX(v) * dir.x + pos.getY(v) * dir.y + pos.getZ(v) * dir.z;   // distance down the arm
    const w = smooth(CONFIG.playerShoulderBlend[0], CONFIG.playerShoulderBlend[1], d);
    const wf = 0.5 * smooth(L - CONFIG.playerElbowBlend, L + 0.035, d);           // elbow end shares the forearm
    si.set([0, 1, 2, 0], v * 4);
    sw.set([1 - w, w - wf, wf, 0], v * 4);
  }
  g.translate(shoulder.x, shoulder.y, shoulder.z);
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  const b0 = new THREE.Bone(), b1 = new THREE.Bone(), b2 = new THREE.Bone();
  b0.matrixAutoUpdate = b1.matrixAutoUpdate = b2.matrixAutoUpdate = false;
  const mesh = new THREE.SkinnedMesh(g, mat);
  mesh.frustumCulled = false;
  mesh.add(b0, b1, b2);
  root.add(mesh);
  mesh.bind(new THREE.Skeleton([b0, b1, b2]));
  return mesh;
}

// Forearm as a skinned mesh in model space: bone 0 = the upper arm, bone 1 = the forearm. Its elbow end
// (first few cm) shares the upper arm's bone, so the elbow bends as one soft joint: the two arm pieces
// never poke through each other.
const ARM_IN = 0.22, ARM_END = 0.285;               // m from the elbow (wrist = 0.30, cuff = 0.15..0.29)
function skinElbow(geo, mat, elbowRest, wristOfs, root) {
  const g = geo.clone();
  const dir = wristOfs.clone().normalize();
  const pos = g.attributes.position, n = pos.count;
  const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  for (let v = 0; v < n; v++) {
    let d = pos.getX(v) * dir.x + pos.getY(v) * dir.y + pos.getZ(v) * dir.z;     // distance from the elbow
    if (CONFIG.pawSmooth && d > ARM_IN) {                                         // the arm tapers and ends inside the cuff;
      const dd = Math.min(d, ARM_END), k = 1 - 0.3 * smooth(ARM_IN, ARM_END, d);  // from there the paw's own wrist skin goes on
      const m = dd - d * k;
      pos.setXYZ(v, pos.getX(v) * k + dir.x * m, pos.getY(v) * k + dir.y * m, pos.getZ(v) * k + dir.z * m);
      d = dd;
    }
    const wu = 0.5 * (1 - smooth(-0.025, CONFIG.playerElbowBlend, d));
    si.set([0, 1, 0, 0], v * 4);
    sw.set([wu, 1 - wu, 0, 0], v * 4);
  }
  g.translate(elbowRest.x, elbowRest.y, elbowRest.z);
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  const b0 = new THREE.Bone(), b1 = new THREE.Bone();
  b0.matrixAutoUpdate = b1.matrixAutoUpdate = false;
  const mesh = new THREE.SkinnedMesh(g, mat);
  mesh.frustumCulled = false;
  mesh.add(b0, b1);
  root.add(mesh);
  mesh.bind(new THREE.Skeleton([b0, b1]));
  return mesh;
}
