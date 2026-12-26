// The weapons in the running game: loads the models when you first look at the weapons page, draws them, plays them, buzzes.
// Rules of taking and letting go: carry.js. Rules of shooting: combat.js. Costs nothing until you take the first weapon.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { raycast, queryGrid } from '../physics/collision.js';
import { createCombat } from './combat.js';
import { CONFIG } from '../config.js';
import { featureOn } from '../physics/features.js';
import { createCarry } from './carry.js';
import { createFetch } from './fetch.js';
import { createFolk } from '../render/folk.js';
import { createFx, createHeld } from './fx.js';
import { createWeaponSounds } from './sounds.js';
import { SOUNDS } from './soundList.js';
import { GRIPS } from './grips.js';

const DIR = 'assets/weapons/', STEP = 1 / 120;

export function createArms(scene, hands, world, C, pulse, warm = null, tell = () => {}) {
  const ways = featureOn(CONFIG, 'weaponHold') ? CONFIG.featureValues.weaponHold : null, real = [0, 1].map(() => ({ x: 0, y: 0, z: 0 })), _w = { x: 0, y: 0, z: 0 };   // v86: other ways to hold
  const eye = new THREE.Vector3(), use = [false, false], sizes = {}, _ray = {};
  const ray = (o, d, max) => { const h = raycast(world.grid, o, d, max, world.groundY, _ray); return h ? { t: h.t, n: { x: h.normal.x, y: h.normal.y, z: h.normal.z }, box: h.boxIndex >= 0 ? world.grid.boxes[h.boxIndex] : null } : null; };
  const _ids = [], _near = [], near = (x, z, r) => { _ids.length = 0; _near.length = 0; const l = queryGrid(world.grid, x - r, z - r, x + r, z + r, _ids) || _ids; for (const k of l) _near.push(world.grid.boxes[k]); return _near; };
  const files = Object.fromEntries(SOUNDS.flatMap((s) => s.files).map((f) => [f, () => fetch(DIR + 'sounds/' + f).then((r) => { if (!r.ok) throw new Error(f); return r.arrayBuffer(); })]));
  const snd = createWeaponSounds({ volume: C.volume, ear: () => eye, files }), buzz = { shoot: (e) => [Math.min(1, 0.3 + e.W.kick * 0.35), 35], clash: () => [0.7, 35], hit: (e) => (e.hand ? [0.9, 45] : null), loaded: () => [0.3, 20], arm: () => [0.4, 30], quake: () => [1, 80] };
  let fx = null, held = null, models = null, asked = null, wanted = null, shown = null, clock = 0, awake = 0, loudness = 1; const last = { x: 0, y: 0, z: 0, on: false }, move = { x: 0, y: 0, z: 0 }, turnQ = new THREE.Quaternion(), tilt = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0);

  const combat = createCombat({ boxes: world.grid.boxes, sizes, ray, drop: featureOn(CONFIG, 'weaponDrop') ? C.drop : null, floor: world.groundY, near, pan: ways, on(e) {
    if (fx) fx.on(e); snd.on(e); if (e.type === 'catch') carry.caught(e.at);
    const b = buzz[e.type]?.(e), i = e.hand ? carry.hands.indexOf(e.hand) : e.type === 'clash' ? carry.hands.findIndex((H) => H.W === e.W) : -1; if (b && i >= 0) pulse(hands[i].side, b[0], b[1]);
  } });
  const carry = createCarry(combat, C, ways), folk = featureOn(CONFIG, 'testFolk') && featureOn(CONFIG, 'testCity') ? createFolk(scene, combat, CONFIG.featureValues.testFolk, featureOn(CONFIG, 'folkTalk') ? CONFIG.featureValues.folkTalk : null) : null; folk?.ready.then(() => warm?.());

  // v84: the web that pulls a loose weapon into your hand
  const fetching = featureOn(CONFIG, 'webFetch') ? createFetch(combat, carry, CONFIG.featureValues.webFetch, (what, i, item) => { const b = { stick: [0.7, 40], tug: [0.5, 30], pull: [0.9, 60] }[what]; if (b) pulse(hands[i].side, b[0], b[1]); tell(what, i, item); }, featureOn(CONFIG, 'pullFree') ? CONFIG.featureValues.pullFree : null) : null, tags = fetching ? [0, 1].map(() => makeTag(scene)) : null;

  /** Fetches the 50 models (once). Called when the weapons page opens, so they are there when you press. */
  function load() {
    if (asked) return asked;
    asked = Promise.all([new GLTFLoader().loadAsync(DIR + 'weapons.glb'), fetch(DIR + 'weapons.json').then((r) => r.json())]).then(([g, info]) => {
      for (const i of info) sizes[i.name] = i;
      const m = {}; let mat = null; g.scene.traverse((o) => { if (o.isMesh) { const s = GRIPS[o.name]?.size, a = o.geometry.attributes.position; if (s) { o.geometry.scale(s, s, s); for (const k of ['min', 'max']) sizes[o.name][k] = sizes[o.name][k].map((x) => x * s); } m[o.name] = o.geometry; o.geometry.computeBoundingBox(); if (sizes[o.name]) { const p = new Float32Array(a.count * 3); for (let k = 0; k < a.count; k++) { p[k * 3] = a.getX(k); p[k * 3 + 1] = a.getY(k); p[k * 3 + 2] = a.getZ(k); } sizes[o.name].pos = p; } mat ||= new THREE.MeshLambertMaterial({ map: o.material.map, vertexColors: true }); } });
      models = m; fx = createFx(THREE, scene, { models, mat, eye: () => eye }); held = carry.hands.map(() => createHeld(THREE, scene, models, mat));
      shown = new THREE.Mesh(models.glock, mat); shown.visible = false; scene.add(shown);
      warm?.();   // the graphics chip gets everything ready now, not in the middle of the first shot
      if (wanted) { carry.spawn(wanted.name, wanted.p, wanted.yaw); wanted = null; }
    }).catch((e) => { asked = null; wanted = null; console.warn('weapons did not load', e); });
    return asked;
  }
  /** The menu: this weapon, there (rig-local). */
  function spawn(name, p, yaw) { snd.start(); snd.loud(loudness); if (models) carry.spawn(name, p, yaw); else { wanted = { name, p, yaw }; load(); } return true; }

  /** Before the webs. webs = the two webs, menuHand = the hand that holds the menu board or -1. */
  function input(origin, vel, webs, menuHand, onBoard) {
    for (let i = 0; i < 2; i++) { carry.slots[i].web = webs[i].active; if (carry.input(i, hands[i], { busy: webs[i].active, taken: menuHand === i, origin, vel })) pulse(hands[i].side, 0.6, 35); use[i] = carry.use[i]; if (fetching) fetching.input(i, hands[i], !use[i] && !webs[i].active && menuHand !== i && !onBoard?.[i], Math.hypot(vel.x, vel.y, vel.z)); }
  }

  // What each hand holds, for the monkey's hand (playerModel.js): it closes round the weapon and writes back where the weapon then is.
  // q = how the weapon should be turned; kick / load = recoil and reloading (hand and weapon move together); set = the hand has answered;
  // p1, q1 = the weapon without recoil (shots and hits), p2, q2 = as it is drawn.
  const holds = [0, 1].map(() => ({ on: false, name: null, gun: false, grip: null, q: new THREE.Quaternion(), kick: 0, load: 0, pull: 0, slide: 0, turn: 0, set: false, p1: new THREE.Vector3(), q1: new THREE.Quaternion(), p2: new THREE.Vector3(), q2: new THREE.Quaternion() }));
  /** Before the monkey is drawn. at = the two hands in the world: a second hand on a weapon is moved onto it (only drawn there). */
  function pose(at) {
    if (at) for (let i = 0; i < 2; i++) { real[i].x = at[i].x; real[i].y = at[i].y; real[i].z = at[i].z; }
    for (let i = 0; i < 2; i++) {
      const h = hands[i], H = carry.hands[i], W = H.W, o = holds[i]; o.set = false; o.on = !!(W && models && h.turn); if (!o.on) continue;
      o.name = H.name; o.slide = carry.slots[i].slide; o.turn = carry.slots[i].turn; o.gun = W.use === 'gun'; o.grip = featureOn(CONFIG, 'weaponGrip') ? GRIPS[H.name] : null; carry.stand(i, turnOf(h, W, o.q), real); o.on = !!o.grip;
      const two = carry.slots[1 - i].help === carry.slots[i]; if (two && at) { carry.secondAt(1 - i, o.q, real[i], _w); if (Math.hypot(_w.x - real[1 - i].x, _w.y - real[1 - i].y, _w.z - real[1 - i].z) > ways.holdLose) { carry.lose(1 - i); pulse(hands[1 - i].side, 0.3, 20); } else Object.assign(at[1 - i], _w); }
      o.kick = Math.min(H.recoil, 3) * (two ? ways.holdKick : 1); o.load = H.load > 0 ? Math.sin(Math.min(1, H.load / W.reload) * Math.PI) : 0; o.pull = o.gun ? h.trigger : 0;
    }
    return holds;
  }
  // guns shoot where the hand points (like the webs); the rest stands in the fist
  function turnOf(h, W, out) {
    if (W?.use === 'gun') return out.copy(h.turn).multiply(tilt.setFromAxisAngle(X, C.gunTilt));
    return h.gripTurn ? out.copy(h.gripTurn).multiply(tilt.setFromAxisAngle(X, C.fistTilt + (featureOn(CONFIG, 'weaponGrip') ? C.fistLean : 0))) : out.copy(h.turn).multiply(tilt.setFromAxisAngle(X, C.deskTilt));
  }

  /** After the movement and after the monkey's hands. origin = your body as it is drawn, at = the two hands in the world, onMenu[i] = this hand points at the board, you = for the monkeys (render/folk.js). */
  function update(dt, origin, at, head, onMenu, you) {
    if (you) for (let i = 0; i < 2; i++) you.hands[i] = hands[i].connected && !use[i] ? at[i] : null;
    move.x = last.on ? origin.x - last.x : 0; move.y = last.on ? origin.y - last.y : 0; move.z = last.on ? origin.z - last.z : 0; last.x = origin.x; last.y = origin.y; last.z = origin.z; last.on = true;
    const near = !!folk && Math.hypot(head.x, head.y, head.z) < CONFIG.featureValues.testFolk.awake;   // the monkeys live only while you are around
    if (models) awake = carry.idle() ? awake - dt : C.linger;
    if (awake <= 0 || !models) { if (near) { clock = Math.min(clock + dt, 0.1); while (clock >= STEP) { clock -= STEP; combat.step(STEP); } folk.update(dt, head, you); } return; }   // nothing out: no work at all (first the smoke clears)
    eye.set(head.x, head.y, head.z);
    for (let i = 0; i < 2; i++) {
      const h = hands[i], o = holds[i], fist = o.on && o.set; if (h.turn) carry.stand(i, turnOf(h, carry.hands[i].W, turnQ), real);
      if (fetching) { const k = fetching.hands[i]; if (k.item) turnOf(h, k.item.W, turnQ); fetching.hold(i, h, dt, at[i], turnQ, you ? you.vel : move); if (carry.hands[i].W && !use[i]) use[i] = true; }
      carry.hold(i, h, dt, fist ? o.p1 : at[i], fist ? o.q1 : turnQ, h.triggerDown && !onMenu[i], move);
      if (carry.slots[i].flipped) { carry.slots[i].flipped = false; pulse(h.side, 0.45, 25); }
    }
    clock = Math.min(clock + dt, 0.1); while (clock >= STEP) { clock -= STEP; combat.step(STEP); } if (near) folk.update(dt, head, you); if (fetching) fetching.follow(at);
    const old = carry.floatFor(dt), f = carry.float; if (old) fx.on({ type: 'poof', at: { x: origin.x + old.p.x, y: origin.y + old.p.y, z: origin.z + old.p.z } });
    shown.visible = !!f;
    if (f) {   // floating: sways softly, a bit bigger when a hand can take it
      const s = sizes[f.name], ready = carry.atFloat(hands[0], origin) || carry.atFloat(hands[1], origin), big = Math.min(1, f.t / 0.18) * (ready ? 1.15 : 1);
      shown.geometry = models[f.name]; shown.scale.setScalar(Math.max(0.001, big)); shown.rotation.set(0, f.yaw + Math.sin(f.t * 1.1) * 0.22, 0);
      eyeMid.set((s.min[0] + s.max[0]) / 2, (s.min[1] + s.max[1]) / 2, (s.min[2] + s.max[2]) / 2).multiplyScalar(big).applyQuaternion(shown.quaternion);
      shown.position.set(origin.x + f.p.x, origin.y + f.p.y + Math.sin(f.t * 2.2) * 0.012, origin.z + f.p.z).sub(eyeMid);
    }
    for (let i = 0; i < 2; i++) held[i].update(carry.hands[i], dt, false, holds[i].on && holds[i].set ? holds[i] : null);
    if (tags) for (let i = 0; i < 2; i++) { const k = fetching.hands[i], n = k.aim || (!k.pulled && k.item); tags[i].show(n && !(i && n === (fetching.hands[0].aim || fetching.hands[0].item)) ? n : null, eye); }
    fx.update(dt, combat, carry.hands); snd.update(carry.hands, combat);
  }
  const eyeMid = new THREE.Vector3();
  function loud(k) { loudness = k; snd.loud(k); }
  return { use, holds, pose, load, spawn, input, update, loud, combat, carry, folk, fetching, get ready() { return !!models; } };
}

/** The little sign over a weapon that your web can pull: PULL, or PULL HARD when it is stuck. Always equally big in your view. */
function makeTag(scene) {
  const signs = ['PULL', 'PULL HARD'].map((text) => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 80; const x = c.getContext('2d'); x.fillStyle = 'rgba(22, 13, 43, 0.82)'; x.beginPath(); x.roundRect(4, 4, 248, 56, 16); x.fill(); x.beginPath(); x.moveTo(116, 60); x.lineTo(140, 60); x.lineTo(128, 76); x.fill();
    x.fillStyle = '#fff'; x.font = '900 38px "Arial Black", Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 128, 33, 236); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: signs[0], transparent: true, depthTest: false, depthWrite: false, fog: false })); s.center.set(0.5, 0); s.renderOrder = 11; s.visible = false; s.name = 'pull sign'; scene.add(s);
  return { show(i, eye) { s.visible = !!i; if (!i) return; const d = Math.max(0.6, Math.hypot(i.p.x - eye.x, i.p.y - eye.y, i.p.z - eye.z)), map = signs[i.stuck ? 1 : 0]; s.material.map = map; s.position.set(i.p.x, i.p.y + 0.06 + d * 0.012, i.p.z); s.scale.set(d * 0.11, d * 0.034, 1); } };
}
