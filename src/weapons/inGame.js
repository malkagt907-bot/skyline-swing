// The weapons in the running game: loads the models when you first look at the weapons page, draws them, plays them, buzzes.
// Rules of taking and letting go: carry.js. Rules of shooting: combat.js. Costs nothing until you take the first weapon.
import { marked } from '../marks.js';
import { kickFlow } from './kick.js';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { raycast, queryGrid } from '../physics/collision.js';
import { createCombat } from './combat.js';
import { CONFIG } from '../config.js';
import { featureOn } from '../physics/features.js';
import { createCarry } from './carry.js';
import { copyOf } from './copy.js';
import { createMoving } from './moving.js';
import { createFetch } from './fetch.js';
import { createContact } from './contact.js';
import { createGrab } from './grab.js';
import { createFolk } from '../render/folk.js';
import { createFx, createHeld, goreMats } from './fx.js';
import { createWeaponSounds } from './sounds.js';
import { SOUNDS } from './soundList.js';
import { GRIPS } from './grips.js';
import { twoWebs } from '../physics/goTo.js';

const values = (name) => (featureOn(CONFIG, name) ? CONFIG.featureValues[name] : null);
const DIR = 'assets/weapons/', STEP = 1 / 120;

export function createArms(scene, hands, world, C, pulse, warm = null, tell = () => {}) {
  const ways = values('weaponHold'), sling = values('slingPull'), chuck = values('chuckSwing'), real = [0, 1].map(() => ({ x: 0, y: 0, z: 0 })), _w = { x: 0, y: 0, z: 0 };   // v86: other ways to hold
  const eye = new THREE.Vector3(), use = [false, false], sizes = {}, _ray = {};
  const ray = (o, d, max) => { const h = raycast(world.grid, o, d, max, world.uneven ? null : world.groundY, _ray); return h ? { t: h.t, n: { x: h.normal.x, y: h.normal.y, z: h.normal.z }, box: h.boxIndex >= 0 ? world.grid.boxes[h.boxIndex] : null } : null; };
  const _ids = [], _near = [], near = (x, z, r) => { _ids.length = 0; _near.length = 0; const l = queryGrid(world.grid, x - r, z - r, x + r, z + r, _ids) || _ids; for (const k of l) _near.push(world.grid.boxes[k]); return _near; };
  const files = Object.fromEntries(SOUNDS.flatMap((s) => s.files).map((f) => [f, () => fetch(DIR + 'sounds/' + f).then((r) => { if (!r.ok) throw new Error(f); return r.arrayBuffer(); })]));
  const snd = createWeaponSounds({ volume: C.volume, ear: () => eye, files, ground: world.materialAt || null }), buzz = { shoot: (e) => [Math.min(1, 0.3 + e.W.kick * 0.35), 35], clash: () => [0.7, 35], hit: (e) => (e.hand ? [0.9, 45] : null), loaded: () => [0.3, 20], arm: () => [0.4, 30], quake: () => [1, 80] };
  let moving = null, buzzT = 0, fx = null, held = null, models = null, asked = null, wanted = null, shown = null, clock = 0, awake = 0, loudness = 1; const last = { x: 0, y: 0, z: 0, on: false }, move = { x: 0, y: 0, z: 0 }, turnQ = new THREE.Quaternion(), tilt = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0);

  const on = (k) => featureOn(CONFIG, k), body = copyOf(CONFIG.featureValues, { stab: on('folkBlade') && on('folkStab'), heavy: on('folkHeavy'), stay: on('folkStay'), blood: on('folkBlade') && on('folkBlood'), soak: on('folkSoak'), through: on('folkThrough'), firm: on('folkFirm'), smooth: on('bladeSmooth'), deep: on('throwDeep'), flow: on('bladeFlow') }), doll = on('folkHitbox') && on('folkDoll') ? body.doll : null, grabs = doll && values('folkGrab');   // v89: monkeys like dolls
  const combat = createCombat({ boxes: world.grid.boxes, sizes, ray, drop: featureOn(CONFIG, 'weaponDrop') ? C.drop : null, floor: world.uneven ? null : world.groundY, near, pan: ways, chuck, doll, blade: doll && on('folkBlade') ? body.blade : null, hands: grabs, on(e) {
    if (fx) fx.on(e); snd.on(e); if (e.type === 'catch') carry.caught(e.at);
    if (e.type === 'boom' && e.look === 'rocket') tell('blast', -1, e);      // v116: the bazooka at the floor throws you up (physics/blast.js)
    if (e.type === 'shoot' && e.draw !== undefined) { const o = carry.hands.indexOf(e.hand); pulse(hands[1 - o].side, 0.4 + 0.6 * e.draw, 30); pulse(hands[o].side, 0.3 + 0.6 * e.draw, 45); return; }   // the band snaps: both hands feel it
    const b = buzz[e.type]?.(e), i = e.hand ? carry.hands.indexOf(e.hand) : e.type === 'clash' ? carry.hands.findIndex((H) => H.W === e.W) : -1; if (b && i >= 0) pulse(hands[i].side, b[0], b[1]);
  } });
  const carry = createCarry(combat, C, ways, sling), folk = featureOn(CONFIG, 'testFolk') && (world.uneven ? !!world.pool : featureOn(CONFIG, 'testCity')) ? createFolk(scene, combat, CONFIG.featureValues.testFolk, featureOn(CONFIG, 'folkTalk') ? CONFIG.featureValues.folkTalk : null, featureOn(CONFIG, 'folkHuman') ? { ...CONFIG.featureValues.folkHuman, hitQuiet: on('folkQuiet') } : null, Math.random, world.pool || null) : null; folk?.ready.then(() => { warm?.(); if (on('noFreeze')) load(); });   // v95: the weapons too are there before you need them

  const two = twoWebs(CONFIG), soft = on('smoothPull'); let blooded = null;
  /** v95: what is not in the scene yet but will be drawn (render/warmUp.js). */
  const later = () => ({ more: models ? [...Object.values(models).map((geometry) => ({ geometry, material: shown.material })), ...(blooded ? [{ geometry: models.katana, material: blooded }] : [])] : [], shapes: folk && folk.all.length ? folk.later() : [] });
  const grab = grabs ? createGrab(combat, grabs, (what, i) => { const b = { grab: [0.7, 40], throw: [0.5, 30], drop: [0.2, 15], slip: [0.4, 40] }[what]; pulse(hands[i].side, b[0], b[1]); if (what === 'grab') { snd.start(); snd.loud(loudness); } }, on('folkPalm') ? { ...CONFIG.featureValues.folkPalm, fist: ['index', 'middle', 'pinky', 'thumb'].flatMap((k) => CONFIG.handClosed[k]) } : null, on('folkLoose'), two) : null, lays = grab && on('folkPalm') ? grab.hands.map((k) => k.lay) : null, rings = grab ? [0, 1].map(() => makeRing(scene)) : null, empty = [false, false];
  const contact = grab && on('folkSolid') ? createContact(combat, sizes, CONFIG.featureValues.folkSolid) : null;   // v91: weapons do not go through monkeys
  // v84: the web that pulls a loose weapon into your hand
  const pulls = featureOn(CONFIG, 'pullSounds');
  const fetching = featureOn(CONFIG, 'webFetch') ? createFetch(combat, carry, CONFIG.featureValues.webFetch, (what, i, item, yank) => { const b = { feel: [0.2, 12], stick: [0.7, 40], tug: [0.5, 30], pull: [0.9, 60], go: [1, 90] }[what]; if (b) pulse(hands[i].side, b[0], b[1]); const s = item?.body && pulls ? { stick: 'web', pull: 'yank', go: 'flyto', tug: 'yank' }[what] : null; if (s) snd.on({ type: s, at: { ...item.p } }); if (what !== 'feel') tell(what, i, item, yank); }, featureOn(CONFIG, 'pullFree') ? CONFIG.featureValues.pullFree : null, grab ? values('folkPull') : null, grab, grab ? two : null) : null, tags = fetching ? [0, 1].map(() => makeTag(scene)) : null;

  /** Fetches the 50 models (once). Called when the weapons page opens, so they are there when you press. */
  function load() {
    if (asked) return asked;
    asked = Promise.all([new GLTFLoader().loadAsync(marked(DIR + 'weapons.glb')), fetch(DIR + 'weapons.json').then((r) => r.json())]).then(([g, info]) => {
      for (const i of info) sizes[i.name] = i;
      const m = {}; let mat = null; g.scene.traverse((o) => { if (o.isMesh) { const s = GRIPS[o.name]?.size, a = o.geometry.attributes.position; if (s) { o.geometry.scale(s, s, s); for (const k of ['min', 'max']) sizes[o.name][k] = sizes[o.name][k].map((x) => x * s); } m[o.name] = o.geometry; o.geometry.computeBoundingBox(); if (sizes[o.name]) { const p = new Float32Array(a.count * 3); for (let k = 0; k < a.count; k++) { p[k * 3] = a.getX(k); p[k * 3 + 1] = a.getY(k); p[k * 3 + 2] = a.getZ(k); } sizes[o.name].pos = p; } mat ||= new THREE.MeshLambertMaterial({ map: o.material.map, vertexColors: true }); } });
      models = m; const gory = body.blade.stainMost && doll ? goreMats(mat) : null; blooded = gory && gory('katana', 1); fx = createFx(THREE, scene, { models, mat, eye: () => eye, gory, soak: gory && on('folkSoak') ? body.blade : null, smooth: !!doll && !!body.blade.steadyDraw, flash: on('shotFlow') ? CONFIG.featureValues.shotFlow.flashFor : 0, under: (p) => combat.bodies.floorUnder(p.x, p.y + 0.1, p.z) }); held = carry.hands.map(() => createHeld(THREE, scene, models, mat, gory)); if (sling || chuck) moving = createMoving(THREE, scene, models, mat, sling, chuck);
      shown = new THREE.Mesh(models.glock, mat); shown.visible = false; scene.add(shown);
      warm?.();   // the graphics chip gets everything ready now, not in the middle of the first shot
      if (wanted) { carry.spawn(wanted.name, wanted.p, wanted.yaw); wanted = null; }
    }).catch((e) => { asked = null; wanted = null; console.warn('weapons did not load', e); });
    return asked;
  }
  /** The menu: this weapon, there (rig-local). */
  function spawn(name, p, yaw) { snd.start(); snd.loud(loudness); if (models) carry.spawn(name, p, yaw); else { wanted = { name, p, yaw }; load(); } return true; }

  /** Before the webs. webs = the two webs, menuHand = the hand that holds the menu board or -1. */
  function input(origin, vel, webs, menuHand, onBoard, look = null) {
    if (fetching) fetching.see(look);
    for (let i = 0; i < 2; i++) { carry.slots[i].web = webs[i].active; if (carry.input(i, hands[i], { busy: webs[i].active || !!grab?.holds(i), taken: menuHand === i, board: !!onBoard?.[i], origin, vel })) pulse(hands[i].side, 0.6, 35); use[i] = carry.use[i]; if (grab) { empty[i] = !use[i] && !webs[i].active && menuHand !== i && !onBoard?.[i] && !(fetching && fetching.hands[i].item && !(fetching.hands[i].item.body && on('folkTwoWebs'))); if (grab.input(i, hands[i], empty[i], vel)) empty[i] = false; use[i] ||= grab.holds(i); } if (fetching) fetching.input(i, hands[i], !use[i] && !webs[i].active && menuHand !== i && !onBoard?.[i], Math.hypot(vel.x, vel.y, vel.z)); }
  }

  // What each hand holds, for the monkey's hand (playerModel.js): it closes round the weapon and writes back where the weapon then is.
  // q = how the weapon should be turned; kick / load = recoil and reloading (hand and weapon move together); set = the hand has answered;
  // p1, q1 = the weapon without recoil (shots and hits), p2, q2 = as it is drawn.
  const kickC = featureOn(CONFIG, 'shotFlow') ? CONFIG.featureValues.shotFlow : null; let poseAt = 0;
  const holds = [0, 1].map(() => ({ on: false, name: null, gun: false, grip: null, q: new THREE.Quaternion(), kick: 0, load: 0, pull: 0, slide: 0, turn: 0, set: false, p1: new THREE.Vector3(), q1: new THREE.Quaternion(), p2: new THREE.Vector3(), q2: new THREE.Quaternion() }));
  /** Before the monkey is drawn. at = the two hands in the world: a second hand on a weapon is moved onto it (only drawn there). */
  function pose(at) {
    const t = performance.now() / 1000, dtPose = Math.min(0.05, Math.max(0, t - poseAt)); poseAt = t;
    if (at) for (let i = 0; i < 2; i++) { real[i].x = at[i].x; real[i].y = at[i].y; real[i].z = at[i].z; }
    if (lays && at) for (let i = 0; i < 2; i++) grab.rest(i, at[i], empty[i]);
    for (let i = 0; i < 2; i++) {
      const h = hands[i], H = carry.hands[i], W = H.W, o = holds[i]; o.set = false; o.on = !!(W && models && h.turn); if (!o.on) { if (carry.slots[i].pull >= 0 && at) carry.pullAt(i, at); second(i, h, o); continue; }
      o.name = H.name; o.slide = carry.slots[i].slide; o.turn = carry.slots[i].turn; o.gun = W.use === 'gun'; o.grip = featureOn(CONFIG, 'weaponGrip') ? GRIPS[H.name] : null; carry.stand(i, turnOf(h, W, o.q), real); o.on = !!o.grip;
      const two = carry.slots[1 - i].help === carry.slots[i]; if (two && at) { carry.secondAt(1 - i, o.q, real[i], _w, real[1 - i]); if (Math.hypot(_w.x - real[1 - i].x, _w.y - real[1 - i].y, _w.z - real[1 - i].z) > ways.holdLose) { carry.lose(1 - i); pulse(hands[1 - i].side, 0.3, 20); } else Object.assign(at[1 - i], _w); }
      { const k = Math.min(H.recoil, 3) * (two ? ways.holdKick : 1); o.kick = kickC ? kickFlow(o.kick, k, dtPose, kickC) : k; } o.load = H.load > 0 ? Math.sin(Math.min(1, H.load / W.reload) * Math.PI) : 0; o.pull = o.gun ? h.trigger : 0;
    }
    return holds;
  }
  /** The second hand on the free nunchuck stick: its fist closes round it like the first. */
  function second(i, h, o) {
    const k = carry.slots[i]; if (!k.help || !k.help.H.chuck || !models || !h.turn) return; const W = k.help.H.W; o.grip = featureOn(CONFIG, 'weaponGrip') ? GRIPS[W.name] : null; if (!o.grip) return;
    o.on = true; o.name = W.name; o.gun = false; o.slide = o.turn = o.kick = o.load = o.pull = 0; turnOf(h, W, o.q);
  }
  // guns shoot where the hand points (like the webs); the rest stands in the fist
  function turnOf(h, W, out) {
    if (W?.use === 'gun') return out.copy(h.turn).multiply(tilt.setFromAxisAngle(X, C.gunTilt));
    return h.gripTurn ? out.copy(h.gripTurn).multiply(tilt.setFromAxisAngle(X, C.fistTilt + (featureOn(CONFIG, 'weaponGrip') ? C.fistLean : 0))) : out.copy(h.turn).multiply(tilt.setFromAxisAngle(X, C.deskTilt));
  }

  /** The big city: where you point and where things fly, the crowd's monkeys there get real bodies (src/city/crowdPool.js). */
  const _lines = [], _points = [], hooked = (n) => !!fetching && fetching.hands.some((k) => k.item?.npc === n || k.aim?.npc === n);
  function aims(head, fwd) {
    _lines.length = _points.length = 0; const P = world.pool.sizes;
    for (let i = 0; i < 2; i++) { const h = hands[i], gun = carry.hands[i].W?.use === 'gun'; if (h.connected && h.aimOrigin && (gun || !use[i])) _lines.push({ o: h.aimOrigin, d: h.aimDir, far: gun ? P.gunFar : P.aimFar, wide: gun ? P.gunWide : P.aimWide }); }
    for (const s of combat.shots) { const l = Math.hypot(s.vel.x, s.vel.y, s.vel.z); if (l > 1) _lines.push({ o: s.p, d: { x: s.vel.x / l, y: s.vel.y / l, z: s.vel.z / l }, far: Math.min(P.gunFar, l * 0.5), wide: 0.05 }); if (s.T.boom) _points.push({ x: s.p.x, y: s.p.y, z: s.p.z, r: s.T.boom + 1 }); }
    for (const t of combat.items) { if (t.fuse !== undefined) _points.push({ x: t.p.x, y: t.p.y, z: t.p.z, r: (t.W.boom || 3) + 1 }); if (t.stuck || t.rest) continue; const l = Math.hypot(t.vel.x, t.vel.y, t.vel.z); if (l > 2) _lines.push({ o: t.p, d: { x: t.vel.x / l, y: t.vel.y / l, z: t.vel.z / l }, far: l, wide: 0.15 }); }
    world.pool.look(head, fwd, _lines, _points, hooked);
  }

  /** After the movement and after the monkey's hands. origin = your body as it is drawn, at = the two hands in the world, onMenu[i] = this hand points at the board, you = for the monkeys (render/folk.js). */
  function update(dt, origin, at, head, onMenu, you) {
    if (you) for (let i = 0; i < 2; i++) you.hands[i] = hands[i].connected && !use[i] ? at[i] : null;
    move.x = last.on ? origin.x - last.x : 0; move.y = last.on ? origin.y - last.y : 0; move.z = last.on ? origin.z - last.z : 0; last.x = origin.x; last.y = origin.y; last.z = origin.z; last.on = true;
    const far = CONFIG.featureValues.testFolk.awake, near = !!folk && (world.pool ? world.pool.near() : Math.hypot(head.x, head.y, head.z) < far || !!grab && combat.npcs.some((n) => n.held || n.web || Math.hypot(n.p.x - head.x, n.p.z - head.z) < 30));   // the monkeys live only while you are around
    if (world.pool && folk && you) aims(head, you.fwd);
    if (models) awake = carry.idle() ? awake - dt : C.linger;
    if (awake <= 0 || !models) {
      if (near) { if (grab) for (let i = 0; i < 2; i++) { turnOf(hands[i], null, turnQ); if (hands[i].turn && fetching) fetching.hold(i, hands[i], dt, at[i], turnQ, you ? you.vel : move); bodyHand(i, dt, at[i]); } eye.set(head.x, head.y, head.z); clock = Math.min(clock + dt, 0.1); while (clock >= STEP) { clock -= STEP; combat.step(STEP); } folk.update(dt, head, you, clock); if (grab) { if (fetching) fetching.follow(at, soft ? clock : 0); signs(); } if (pulls) snd.update(carry.hands, combat); }
      if (fx && fx.busy()) fx.update(dt, combat, carry.hands, soft ? clock : 0);   // what a thrown monkey starts (dust, words) goes on and ends too
      return;
    }   // nothing out: no work at all (first the smoke clears)
    eye.set(head.x, head.y, head.z);
    for (let i = 0; i < 2; i++) {
      const h = hands[i], o = holds[i], fist = o.on && o.set; if (h.turn) carry.stand(i, turnOf(h, carry.hands[i].W || carry.slots[i].help?.H.W, turnQ), real);
      if (fetching) { const k = fetching.hands[i]; if (k.item) turnOf(h, k.item.W, turnQ); fetching.hold(i, h, dt, at[i], turnQ, you ? you.vel : move); if (carry.hands[i].W && !use[i]) use[i] = true; }
      if (grab) bodyHand(i, dt, at[i]);
      carry.hold(i, h, dt, fist ? o.p1 : at[i], fist ? o.q1 : turnQ, h.triggerDown && !onMenu[i], move);
      if (carry.slots[i].flipped) { carry.slots[i].flipped = false; pulse(h.side, 0.45, 25); }
    }
    carry.draw(dt, real); buzzT -= dt; for (let i = 0; i < 2; i++) { const o = carry.slots[i].pull; if (o < 0 || buzzT > 0) continue; buzzT = 0.05; const u = carry.slots[o].band.u, k = sling.slingBuzz[0] + (sling.slingBuzz[1] - sling.slingBuzz[0]) * u; pulse(hands[i].side, k, 60); pulse(hands[o].side, k * 0.4, 60); }   // the further you pull, the more it trembles
    clock = Math.min(clock + dt, 0.1); while (clock >= STEP) { clock -= STEP; combat.step(STEP); } if (near) { folk.update(dt, head, you, clock); if (contact) contact.update(dt, carry.hands); } if (fetching) fetching.follow(at, soft ? clock : 0);
    const old = carry.floatFor(dt), f = carry.float; if (old) fx.on({ type: 'poof', at: { x: origin.x + old.p.x, y: origin.y + old.p.y, z: origin.z + old.p.z } });
    shown.visible = !!f;
    if (f) {   // floating: sways softly, a bit bigger when a hand can take it
      const s = sizes[f.name], ready = carry.atFloat(hands[0], origin) || carry.atFloat(hands[1], origin), big = Math.min(1, f.t / 0.18) * (ready ? 1.15 : 1);
      shown.geometry = models[f.name]; shown.scale.setScalar(Math.max(0.001, big)); shown.rotation.set(0, f.yaw + Math.sin(f.t * 1.1) * 0.22, 0);
      eyeMid.set((s.min[0] + s.max[0]) / 2, (s.min[1] + s.max[1]) / 2, (s.min[2] + s.max[2]) / 2).multiplyScalar(big).applyQuaternion(shown.quaternion);
      shown.position.set(origin.x + f.p.x, origin.y + f.p.y + Math.sin(f.t * 2.2) * 0.012, origin.z + f.p.z).sub(eyeMid);
    }
    for (let i = 0; i < 2; i++) held[i].update(carry.hands[i], dt, !!moving && moving.shows(carry.hands[i]), holds[i].on && holds[i].set ? holds[i] : null);
    if (moving) moving.update(carry, holds, combat.items);
    signs();
    fx.update(dt, combat, carry.hands, soft ? clock : 0); snd.update(carry.hands, combat);
  }
  /** Hand i and the monkeys: turnQ = how it is turned now. */
  function bodyHand(i, dt, at) { if (grab.holds(i)) { use[i] = true; empty[i] = false; if (hands[i].turn) turnOf(hands[i], null, turnQ); } grab.hold(i, hands[i], dt, at, hands[i].turn ? turnQ : null, empty[i]); }
  const webbed = (i) => fetching.hands[i].aim || fetching.hands[i].item;
  function signs() {
    if (rings) for (let i = 0; i < 2; i++) { const s = grab.hands[i].near; rings[i].show(s.on && empty[i] ? s : null, eye); }
    if (tags) for (let i = 0; i < 2; i++) { const k = fetching.hands[i], n0 = k.aim || (!k.pulled && k.item), n = n0 && two?.landFast && n0.npc && Math.hypot(n0.npc.p.x - eye.x, n0.npc.p.y - eye.y, n0.npc.p.z - eye.z) < 1.6 ? null : n0; tags[i].show(n && !(i && n === (fetching.hands[0].aim || fetching.hands[0].item)) ? n : null, eye, !!two?.front && !!n?.body && !(webbed(0) === n && webbed(1) === n)); }
  }
  const eyeMid = new THREE.Vector3();
  function loud(k) { loudness = k; snd.loud(k); }
  /** For the keyboard test keys (desktopMode.js): which hand holds which of the two, and where the slingshot's pouch is (rig-local). */
  const _pouch = { x: 0, y: 0, z: 0 }; function toTry() { const n = (name) => carry.hands.findIndex((H) => H.name === name), i = sling ? n('slingshot') : -1; if (i >= 0) { const r = carry.pouchRest(i); _pouch.x = r.x - last.x; _pouch.y = r.y - last.y; _pouch.z = r.z - last.z; } return { sling: i, pouch: _pouch, chuck: chuck ? n('nunchucks') : -1 }; }
  return { two, later, wake: () => { snd.start(); snd.loud(loudness); }, toTry, use, lays, holds, pose, load, spawn, input, update, loud, combat, carry, folk, fetching, grab, get ready() { return !!models; } };
}

/** The little sign on the very spot of a monkey that your hand would take: a white ring and GRAB. */
function makeRing(scene) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const x = c.getContext('2d'); x.lineWidth = 7; x.strokeStyle = 'rgba(22, 13, 43, 0.75)'; x.beginPath(); x.arc(64, 64, 55, 0, 7); x.stroke(); x.lineWidth = 5; x.strokeStyle = '#fff'; x.beginPath(); x.arc(64, 64, 55, 0, 7); x.stroke();
  x.font = '900 30px "Arial Black", Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 7; x.lineJoin = 'round'; x.strokeStyle = 'rgba(22, 13, 43, 0.85)'; x.strokeText('GRAB', 64, 66, 92); x.fillStyle = '#fff'; x.fillText('GRAB', 64, 66, 92);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false, fog: false })); s.renderOrder = 11; s.visible = false; s.name = 'grab sign'; scene.add(s);
  return { show(p, eye) { s.visible = !!p; if (!p) return; const d = Math.max(0.3, Math.hypot(p.x - eye.x, p.y - eye.y, p.z - eye.z)); s.position.set(p.x, p.y, p.z); s.scale.setScalar(0.03 + d * 0.075); } };
}

/** The little sign over a weapon that your web can pull: PULL, or PULL HARD when it is stuck. Always equally big in your view. */
function makeTag(scene) {
  const signs = ['PULL', 'PULL HARD', 'FLY THERE'].map((text) => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 80; const x = c.getContext('2d'); x.fillStyle = 'rgba(22, 13, 43, 0.82)'; x.beginPath(); x.roundRect(4, 4, 248, 56, 16); x.fill(); x.beginPath(); x.moveTo(116, 60); x.lineTo(140, 60); x.lineTo(128, 76); x.fill();
    x.fillStyle = '#fff'; x.font = '900 38px "Arial Black", Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 128, 33, 236); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: signs[0], transparent: true, depthTest: false, depthWrite: false, fog: false })); s.center.set(0.5, 0); s.renderOrder = 11; s.visible = false; s.name = 'pull sign'; scene.add(s);
  return { show(i, eye, fly) { s.visible = !!i; if (!i) return; const d = Math.max(0.6, Math.hypot(i.p.x - eye.x, i.p.y - eye.y, i.p.z - eye.z)), map = signs[fly ? 2 : i.stuck ? 1 : 0]; s.material.map = map; s.position.set(i.p.x, i.p.y + 0.06 + d * 0.012, i.p.z); s.scale.set(d * 0.11, d * 0.034, 1); } };
}
