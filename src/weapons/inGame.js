// The weapons in the running game: loads the models when you first look at the weapons page, draws them, plays them, buzzes.
// Rules of taking and letting go: carry.js. Rules of shooting: combat.js. Costs nothing until you take the first weapon.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { raycast } from '../physics/collision.js';
import { createCombat } from './combat.js';
import { createCarry } from './carry.js';
import { createFx, createHeld } from './fx.js';
import { createWeaponSounds } from './sounds.js';
import { SOUNDS } from './soundList.js';

const DIR = 'assets/weapons/', STEP = 1 / 120;

export function createArms(scene, hands, world, C, pulse, warm = null) {
  const eye = new THREE.Vector3(), use = [false, false], sizes = {}, _ray = {};
  const ray = (o, d, max) => { const h = raycast(world.grid, o, d, max, world.groundY, _ray); return h ? { t: h.t, n: { x: h.normal.x, y: h.normal.y, z: h.normal.z }, box: h.boxIndex >= 0 ? world.grid.boxes[h.boxIndex] : null } : null; };
  const files = Object.fromEntries(SOUNDS.flatMap((s) => s.files).map((f) => [f, () => fetch(DIR + 'sounds/' + f).then((r) => { if (!r.ok) throw new Error(f); return r.arrayBuffer(); })]));
  const snd = createWeaponSounds({ volume: C.volume, ear: () => eye, files }), buzz = { shoot: (e) => [Math.min(1, 0.3 + e.W.kick * 0.35), 35], clash: () => [0.7, 35], hit: (e) => (e.hand ? [0.9, 45] : null), loaded: () => [0.3, 20], arm: () => [0.4, 30], quake: () => [1, 80] };
  let fx = null, held = null, models = null, asked = null, wanted = null, shown = null, clock = 0, awake = 0, loudness = 1; const last = { x: 0, y: 0, z: 0, on: false }, move = { x: 0, y: 0, z: 0 }, turnQ = new THREE.Quaternion(), tilt = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0);

  const combat = createCombat({ boxes: world.grid.boxes, sizes, ray, on(e) {
    if (fx) fx.on(e); snd.on(e); if (e.type === 'catch') carry.caught(e.at);
    const b = buzz[e.type]?.(e), i = e.hand ? carry.hands.indexOf(e.hand) : e.type === 'clash' ? carry.hands.findIndex((H) => H.W === e.W) : -1; if (b && i >= 0) pulse(hands[i].side, b[0], b[1]);
  } });
  const carry = createCarry(combat, C);

  /** Fetches the 50 models (once). Called when the weapons page opens, so they are there when you press. */
  function load() {
    if (asked) return asked;
    asked = Promise.all([new GLTFLoader().loadAsync(DIR + 'weapons.glb'), fetch(DIR + 'weapons.json').then((r) => r.json())]).then(([g, info]) => {
      for (const i of info) sizes[i.name] = i;
      const m = {}; let mat = null; g.scene.traverse((o) => { if (o.isMesh) { m[o.name] = o.geometry; o.geometry.computeBoundingBox(); mat ||= new THREE.MeshLambertMaterial({ map: o.material.map, vertexColors: true }); } });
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
  function input(origin, vel, webs, menuHand) {
    for (let i = 0; i < 2; i++) { carry.slots[i].web = webs[i].active; if (carry.input(i, hands[i], { busy: webs[i].active, taken: menuHand === i, origin, vel })) pulse(hands[i].side, 0.6, 35); use[i] = carry.use[i]; }
  }

  /** After the movement. origin = your body as it is drawn, at = the two hands in the world, onMenu[i] = this hand points at the board. */
  function update(dt, origin, at, head, onMenu) {
    move.x = last.on ? origin.x - last.x : 0; move.y = last.on ? origin.y - last.y : 0; move.z = last.on ? origin.z - last.z : 0; last.x = origin.x; last.y = origin.y; last.z = origin.z; last.on = true;
    if (!models) return;
    awake = carry.idle() ? awake - dt : C.linger; if (awake <= 0) return;   // nothing out: no work at all (first the smoke clears)
    eye.set(head.x, head.y, head.z);
    for (let i = 0; i < 2; i++) {
      const h = hands[i], W = carry.hands[i].W;   // guns shoot where the hand points (like the webs); the rest stands in the fist
      if (h.turn) { if (W?.use === 'gun') turnQ.copy(h.turn).multiply(tilt.setFromAxisAngle(X, C.gunTilt)); else if (h.gripTurn) turnQ.copy(h.gripTurn).multiply(tilt.setFromAxisAngle(X, C.fistTilt)); else turnQ.copy(h.turn).multiply(tilt.setFromAxisAngle(X, C.deskTilt)); }
      carry.hold(i, h, dt, at[i], turnQ, h.triggerDown && !onMenu[i], move);
    }
    clock = Math.min(clock + dt, 0.1); while (clock >= STEP) { clock -= STEP; combat.step(STEP); }
    const old = carry.floatFor(dt), f = carry.float; if (old) fx.on({ type: 'poof', at: { x: origin.x + old.p.x, y: origin.y + old.p.y, z: origin.z + old.p.z } });
    shown.visible = !!f;
    if (f) {   // floating: sways softly, a bit bigger when a hand can take it
      const s = sizes[f.name], ready = carry.atFloat(hands[0], origin) || carry.atFloat(hands[1], origin), big = Math.min(1, f.t / 0.18) * (ready ? 1.15 : 1);
      shown.geometry = models[f.name]; shown.scale.setScalar(Math.max(0.001, big)); shown.rotation.set(0, f.yaw + Math.sin(f.t * 1.1) * 0.22, 0);
      eyeMid.set((s.min[0] + s.max[0]) / 2, (s.min[1] + s.max[1]) / 2, (s.min[2] + s.max[2]) / 2).multiplyScalar(big).applyQuaternion(shown.quaternion);
      shown.position.set(origin.x + f.p.x, origin.y + f.p.y + Math.sin(f.t * 2.2) * 0.012, origin.z + f.p.z).sub(eyeMid);
    }
    for (let i = 0; i < 2; i++) held[i].update(carry.hands[i], dt, false);
    fx.update(dt, combat, carry.hands); snd.update(carry.hands, combat);
  }
  const eyeMid = new THREE.Vector3();
  function loud(k) { loudness = k; snd.loud(k); }
  return { use, load, spawn, input, update, loud, combat, carry, get ready() { return !!models; } };
}
