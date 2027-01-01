import { resetGorillaState } from './physics/gorilla.js';
// Entry: renderer, scene, input (VR or desktop), physics (physics/step.js), webs, render loop.

import * as THREE from 'three';
import { VRButton } from 'three/addons/webxr/VRButton.js';
import { CONFIG } from './config.js';
import { createRig, createHand, respawnRig } from './rig.js';
import { featureOn } from './physics/features.js';
import { onFace } from './physics/wallHand.js';
import { startBlast } from './physics/blast.js';
import { makeBodyFit, resetFit, stepBodyFit } from './physics/bodyFit.js';
import { setupXR } from './xr.js';
import { createGrid, raycast } from './physics/collision.js';
import { createWeb, attachWeb, detachWeb, releaseWeb, findWebTarget, landingSpot, createLanding } from './physics/web.js';
import { createSimState, resetMotion, runFrame } from './physics/step.js';
import { startGo, startTug } from './physics/goTo.js';
import { v3, len } from './physics/vec.js';
import { arenaBoxes } from './world/arenaLayout.js';
import { buildArena } from './world/arena.js';
import { cityBoxes } from './world/testCity.js';
import { buildCity } from './world/cityView.js';
import { buildSky } from './render/sky.js';
import { createHandViews } from './render/hands.js';
import { createCitySounds, CITY_LEVELS } from './citySounds.js';
import { createPlayerModel, FP_LAYER } from './render/playerModel.js';
import { heldKind } from './weapons/bodyGrip.js';
import { buildMirror } from './render/mirror.js';
import { createWebViews } from './render/webs.js';
import { createWebDetails } from './render/webDetails.js';
import { createPerfHud } from './render/perfHud.js';
import { BUILD } from './version.js';
import { modeLabel } from './physics/features.js';
import { createDesktopMode } from './debug/desktopMode.js';
import { createAudio } from './audio.js';
import { createAudio as createSynth } from './audioSynth.js';
import { createWind } from './render/wind.js';
import { MARKS } from './marks.js';
import { turns } from './turns.js';
import { freshHead, frameSeconds, lessSharp, startFacing } from './xrFrame.js';
import { warmDraw } from './render/warmUp.js';
import { createMic } from './voice/mic.js';
import { createMenuBoard } from './ui/menu.js';
import { createMap, rangeOf } from './ui/mapCore.js';
import { readCity } from './ui/mapFromScene.js';
import { cityPlaces } from './ui/cityPlaces.js';
import { createWorldPicture } from './ui/mapPicture.js';
import { createMarkBeam } from './ui/markBeam.js';
import { loadSettings, saveSettings, heard } from './ui/settings.js';
import { roomFor, weaponSpot } from './ui/menuCore.js';
import { createMenuSounds } from './ui/menuSounds.js';
import { createArms } from './weapons/inGame.js';

// --- Renderer ---
const renderer = new THREE.WebGLRenderer({ antialias: CONFIG.antialias, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.debug.checkShaderErrors = /[?&]check=1/.test(location.search);   // asking a new shader for its errors stops everything until it is built (v111); ?check=1 asks
renderer.setSize(innerWidth, innerHeight);
renderer.xr.enabled = true;
renderer.xr.setReferenceSpaceType('local-floor');
renderer.xr.setFramebufferScaleFactor(/[?&]map=test|[?&]mode=v27/.test(location.search) || !featureOn(CONFIG, 'bigMap') ? CONFIG.framebufferScale : CONFIG.framebufferCity);
renderer.xr.setFoveation(CONFIG.foveation);
document.body.appendChild(renderer.domElement);
document.body.appendChild(VRButton.createButton(renderer));

/** What is hidden needs no place in the world: three.js worked out hundreds of hidden parts (menu, weapons, effects) in every picture. The moment something is shown its whole branch is worked out anew (v111). */
{ const O = THREE.Object3D.prototype, place = O.updateMatrixWorld; O.updateMatrixWorld = function (force) { if (this.visible === false && this.parent) { this.matrixWorldNeedsUpdate = true; return; } place.call(this, force); }; }

// --- Scene ---
const scene = new THREE.Scene();  scene.matrixAutoUpdate = false;
const camera = new THREE.PerspectiveCamera(75, innerWidth / innerHeight, 0.05, 600);
const rigGroup = new THREE.Group();  // moves with the physics rig; camera + controllers live inside
rigGroup.add(camera);
scene.add(rigGroup);

const wantsMap = new URLSearchParams(location.search).get('map') || (featureOn(CONFIG, 'bigMap') ? 'big' : 'test');
const big = wantsMap === 'big' && !CONFIG.v27Mode ? await (await import('./city/inGame.js')).buildBigCity(scene, renderer, camera) : null;   // the big city (src/city/inGame.js); ?map=test: the small test city
const sky = big ? { dome: new THREE.Object3D() } : buildSky(scene), spawn = big ? big.spawn : CONFIG.spawn;
const city = !big && featureOn(CONFIG, 'testCity');   // v73: the big test city with streets (off, or ?mode=v27: the old street)
const boxes = big ? big.houses : city ? cityBoxes() : arenaBoxes();
if (big) { /* it draws itself */ } else if (city) { buildCity(scene, boxes); scene.fog.near = CONFIG.featureValues.testCity.cityFogNear; scene.fog.far = CONFIG.featureValues.testCity.cityFogFar; } else buildArena(scene, boxes);
const world = big ? big.world : { grid: createGrid(boxes, 8), groundY: 0 }, webGrid = big ? big.webs : world.grid;
const webRaycast = (o, d, m, out) => raycast(webGrid, o, d, m, null, out); // webs stick to buildings, not the floor

// --- Player ---
const rig = createRig(spawn);
const leftHand = createHand('left', CONFIG.handVelocitySmoothingFrames);
const rightHand = createHand('right', CONFIG.handVelocitySmoothingFrames);
const hands = [leftHand, rightHand];
const handsBySide = { left: leftHand, right: rightHand };
const webs = [createWeb('left'), createWeb('right')];
const sim = createSimState(rig, hands, webs, world, CONFIG);
const targets = [null, null];
const targetHits = [{}, {}];
const landings = [createLanding(), createLanding()], marks = [null, null];   // v77: where each web would really stick
const handWorld = [v3(), v3()];
camera.layers.enable(FP_LAYER);           // you see your own (headless) body; the mirror sees the full one
const headQuat = new THREE.Quaternion();   // your head's world rotation (for the monkey's head)
const wasContact = [false, false];
// what the monkey's hands need to know for their animation (render only)
const tailFrom = [v3(), v3()];   // where the loose web tails start
const handFx = { vel: rig.velocity, webs: [webs[0], webs[1]], grabs: [0, 1].map(() => ({ on: false, p: v3(), n: v3() })) };
const _surf = {}, _into = v3();
// Grip holds a surface: find the exact spot on it (the physics hand is a ball that can hover up to 13 cm off it)
function updateGrabs() {
  for (let i = 0; i < 2; i++) {
    const h = hands[i], g = handFx.grabs[i], on = h.connected && h.grabbing && h.contact;
    if (on && !g.on) {
      const n = h.normal; _into.x = -n.x; _into.y = -n.y; _into.z = -n.z;
      const hit = raycast(world.grid, h.anchor, _into, 0.3, world.groundY, _surf), d = hit ? hit.t : CONFIG.handRadius;
      g.n.x = n.x; g.n.y = n.y; g.n.z = n.z;
      g.p.x = h.anchor.x - n.x * d; g.p.y = h.anchor.y - n.y * d; g.p.z = h.anchor.z - n.z * d;
    }
    g.on = on;
  }
}
const lastTap = [-1, -1];   // time of last hand-tap pulse (s), for the cooldown
let reelBuzzT = 0;

let store = null; try { store = globalThis.localStorage; } catch { /* blocked: settings last until you leave */ }
const settings = loadSettings(featureOn(CONFIG, 'menu') ? store : null);   // (without the menu: untouched) what the player set in the menu
const hud = createPerfHud(document.getElementById('hud'));
{ const b = document.getElementById('build'); if (b) b.textContent = BUILD; }
const grips = { left: null, right: null };
/** The numbers sit on the wrist of the other hand: your main hand is the one that holds weapons. */
function wearNumbers() { const g = grips[settings.hand === 'left' ? 'right' : 'left']; if (g) g.add(hud.panel); }
const xrInput = setupXR(renderer, rigGroup, handsBySide, {
  onGripConnected: (side, grip) => {
    if (CONFIG.playerModel) { grip.children[0].visible = false; player.setGrip(side, grip); }  // [0] = controller model (xr.js); the monkey hand replaces it
    grips[side] = grip; wearNumbers();
  },
});
const handViews = createHandViews(scene, rigGroup, hands);
const player = CONFIG.playerModel ? createPlayerModel(scene, hands) : null;   // the monkey (render only)
if (CONFIG.playerModel && CONFIG.mirror.on && !big) buildMirror(scene);              // test mirror: see yourself
const webViews = createWebViews(scene);
const details = featureOn(CONFIG, 'webDetails') ? createWebDetails(scene, CONFIG.featureValues.webDetails, featureOn(CONFIG, 'webToon') ? CONFIG.featureValues.webToon : null, featureOn(CONFIG, 'windFlow')) : null;   // v60
const wind = featureOn(CONFIG, 'windFlow') ? createWind(scene, featureOn(CONFIG, 'windCalm') ? { ...CONFIG.featureValues.windFlow, ...CONFIG.featureValues.windCalm } : CONFIG.featureValues.windFlow) : null;   // v71
const desktop = createDesktopMode(renderer.domElement, camera, rig, hands);

// Gorilla body = torso only (no legs): the tracking space is lowered by bodyLower so your hands,
// hanging relaxed at your sides, rest on the floor. Your standing eye height is tracked as the
// HIGHEST your head has been (so putting the headset on while bent over, or crouching, can't make
// you tall). A resets it (stand straight). Relaxed hands hang at ~54% of eye height.
let bodyLower = 0, standEye = 0; const fit = featureOn(CONFIG, 'bodyFit') ? makeBodyFit() : null;

function bodyLowerFor(eyeY) {
  return Math.max(0, Math.min(eyeY * (1 - CONFIG.bodyHeightRatio), eyeY - CONFIG.minEyeHeight));
}

// Wrist HUD extra lines (built only when the HUD redraws): mode, speed, and the v29 speed ledger =
// how hard each part of the movement is changing your speed right now, in g (9.8 m/s²).
function hudExtra() {
  let t = `${modeLabel(CONFIG)}\nspeed ${len(rig.velocity).toFixed(1)} m/s · eye ${(renderer.xr.isPresenting ? standEye - bodyLower : CONFIG.desktopEyeHeight).toFixed(2)} m`;
  if (big && big.sharp && renderer.xr.isPresenting) t += `\nsharp ${Math.round(big.sharp * CONFIG.framebufferCity * 100)} %  details ${Math.round((big.detail || 1) * 100)} %`;      // v116: what src/city/pace.js is doing, so that "blurry" can be told in numbers
  const L = sim.ledger;
  if (L) { const g = (x) => (x / 9.8).toFixed(1); t += `\nweb ${g(L.web)} pull ${g(L.pull)} rel ${g(L.rel)}\nhand ${g(L.hand)} hit ${g(L.hit)} grav ${g(L.grav)}`; }
  if (mic) t += `\nmic ${mic.state === 'on' ? (mic.voice.talking ? (mic.voice.loud > 0.75 ? 'LOUD' : mic.voice.loud < 0.2 ? 'quiet' : 'talking') : 'on, silent') : mic.state}`;
  return t;
}

/** v116 rocketJump: the bazooka explodes near you: you are thrown away from it, mostly up. A wall in between protects. */
const _blastHit = { t: 0, point: v3(), normal: v3() };
function rocketJump(at) {
  const V = featureOn(CONFIG, 'rocketJump') && CONFIG.featureValues.rocketJump; if (!V) return; const c = v3(rig.position.x + sim.headLocal.x, rig.position.y + sim.headLocal.y - CONFIG.chestOffset, rig.position.z + sim.headLocal.z), b = startBlast(at, c, rig.velocity, V); if (!b) return;
  const d = v3(at.x - c.x, at.y - c.y, at.z - c.z), l = len(d) || 1; d.x /= l; d.y /= l; d.z /= l; if (l > 0.6 && raycast(world.grid, c, d, l - 0.4, world.uneven ? null : world.groundY, _blastHit)) return;
  sim.blast = b; sim.zipGhostT = Math.max(sim.zipGhostT, V.blastFree); sim.goTo = sim.airTug = null; rig.grounded = false; for (const h of hands) xrInput.pulse(h.side, 1, 180); audio.pull();
}

function respawn() {
  respawnRig(rig, spawn, hands); if (big) { big.arrived(); world.groundY = spawn.y - 0.02; }
  resetGorillaState(sim.gorilla);
  webs.forEach(detachWeb);
  resetMotion(sim);   // a pull, jump, release boost / lift in progress does not carry over
  audio?.respawn(!!big?.byPortal); if (big) { if (big.byPortal) big.scape?.portal(); big.byPortal = false; }   // a portal has its own sound
}

/** v79: where the web leaves hand i: the monkey's fist while it holds one, else the hand itself. */
const _ends = [v3(), v3()];
function webEnd(i) {
  const H = player && player.ready && CONFIG.handAnim.on ? player.webHolds[i] : null; if (!H || !H.on) return handWorld[i];
  const e = _ends[i]; e.x = H.pts[12]; e.y = H.pts[13]; e.z = H.pts[14]; return e;
}

// --- Sound (browsers only allow it after a press) ---
const audio = featureOn(CONFIG, 'realSound') ? createAudio() : { slap() {}, jump() {}, drop() {}, respawn() {}, ...createSynth() };   // recorded sounds, or the ones made in code (up to v82)
if (big) audio.materials?.();   // hands sound like what they touch
const mic = player && CONFIG.voice.on ? createMic(CONFIG.voice) : null;   // your voice moves the monkey's mouth
for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, () => { audio.start(); mic?.wake(); }, { capture: true });
const _feet = v3(), _down = v3(0, -1, 0), _floor = { t: 0, point: v3(), normal: v3() };   // for the landing sound: how far below you the ground is
const groundBelow = () => {
  if (rig.grounded || rig.velocity.y > -1) return Infinity;
  _feet.x = rig.position.x + sim.headLocal.x; _feet.y = rig.position.y + 0.3; _feet.z = rig.position.z + sim.headLocal.z;
  return raycast(world.grid, _feet, _down, 45, world.groundY, _floor) ? Math.max(0, _floor.t - 0.3) : Infinity;
};
const _tens = [0, 0]; let pullBuzzT = 0;
renderer.xr.addEventListener('sessionstart', () => { audio.start(); mic?.wake(); });
renderer.xr.addEventListener('sessionstart', () => { const s = renderer.xr.getSession(), hz = CONFIG.frameRate, list = s.supportedFrameRates; if (big && s.updateTargetFrameRate && list && [...list].includes(hz)) s.updateTargetFrameRate(hz).catch(() => {}); });   // the big city: 72 steady pictures instead of 90 that are half missed
renderer.xr.addEventListener('sessionstart', () => { if (big) startFacing(renderer.xr, big.face); standEye = 0; renderer.xr.getReferenceSpace()?.addEventListener?.('reset', () => { standEye = 0; }); respawn(); document.body.classList.add('in-vr'); });
renderer.xr.addEventListener('sessionend', () => {
  document.body.classList.remove('in-vr');
  bodyLower = 0; standEye = 0;
  hands.forEach((h) => { h.connected = false; });
  desktop.resetCamera();
});

// --- The menu board (Y or B; Y on the keyboard). It never touches the movement: it only takes the Trigger / Grip of a hand that is on it. ---
const arms = featureOn(CONFIG, 'menu') && featureOn(CONFIG, 'weapons') ? createArms(scene, hands, world, CONFIG.weapons, xrInput.pulse, () => { const ready = renderer.compileAsync(scene, camera); if (featureOn(CONFIG, 'noFreeze')) ready.then(() => { const l = arms.later(); warmDraw(renderer, scene, camera, l.more, l.shapes); }); return ready; },
  (what, i, item, yank) => {
    if (what === 'blast') return rocketJump(item.at);
    if (what === 'pull' && yank && !rig.grounded && !hands[0].contact && !hands[1].contact) { const r = rig.position, l = sim.headLocal; sim.airTug = startTug({ x: r.x + l.x, y: r.y + l.y - CONFIG.chestOffset, z: r.z + l.z }, item.npc.p, rig.velocity, yank, arms.two); }   // v101: in the air it draws you a little closer too
    if (what === 'stick') { audio.shoot(); if (!item?.body || !featureOn(CONFIG, 'pullSounds')) audio.attach(); } else if (what === 'pull') audio.pull();
    else if (what === 'go') { if (arms.two.goSteep) webs.forEach((w, j) => { if (w.active) { webViews.showHang(j, w, webEnd(j)); w.active = false; } }); const r = rig.position, l = sim.headLocal; sim.goTo = startGo(item.npc.p, { x: r.x + l.x, y: r.y + l.y - CONFIG.chestOffset, z: r.z + l.z }, arms.two, l.y - CONFIG.chestOffset, () => (item.npc.state === 'stand' ? item.npc.ground || 0 : Math.max(world.groundY, item.npc.p.y - 0.4))); if (sim.goTo && arms.two.goHard) { sim.goTo.hard = item.npc.yank || 1; sim.goTo.npc = item.npc; } audio.pull(); }   // v94: you fly to it
  }) : null;   // the menu's weapons; the sounds of the web that pulls one into your hand
if (arms) desktop.tools(arms.toTry);
if (arms && featureOn(CONFIG, 'noFreeze')) { for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, arms.wake, { capture: true }); renderer.xr.addEventListener('sessionstart', arms.wake); }   // v95: the weapons' sounds start with the game, not in the middle of your first grab
const youLook = { head: sim.headLocal, fwd: sim.headFwd };
const drawnWebs = [webs[0], webs[1]];   // what is drawn in each hand: its building web, or the web on a loose weapon (v84)
const drawnAt = v3(spawn.x, spawn.y, spawn.z), _menuRay = {};   // drawnAt: where your body was drawn (the hands' rays start there)
/** Metres from your eyes to the first wall along d. */
const freeAlong = (d, far) => raycast(world.grid, v3(drawnAt.x + sim.headLocal.x, drawnAt.y + sim.headLocal.y, drawnAt.z + sim.headLocal.z), d, far, null, _menuRay)?.t ?? Infinity;
function spawnWeapon(name) {   // it appears next to you, on the side of your main hand
  const s = weaponSpot(menu.state, sim.headLocal, sim.headFwd, settings.hand, CONFIG.menu, freeAlong); return arms.spawn(name, s.p, s.yaw);
}
// the monkeys: how you meet them (v84), their voices go through the sound group 'people'
let voices = null;
const you = { vel: rig.velocity, hands: [null, null], fwd: sim.headFwd, touched: (i, v) => { xrInput.pulse(hands[i].side, Math.min(0.8, 0.25 + v / 8), 30); },
  voices() { const b = !voices && audio.bus(); if (b && b.city) voices = createCitySounds(b.ctx, b.city, { ...CITY_LEVELS, voice: CONFIG.featureValues.folkTalk.voice }); return voices; } };
const loudest = CONFIG.audioVolume ?? CONFIG.audio?.volume ?? 1;   // 'Everything' at 100%: the weapons have their own way to the speakers
const sounds = heard((id) => (id === 'weapons' ? !!arms : audio.setVolume(id, settings[id]) !== false), big ? [] : CONFIG.menu.noSoundYet);
function applySetting(id) {
  if (id === 'numbers') hud.setVisible(settings.numbers);
  else if (id === 'hand') wearNumbers();
  else if (id === 'buzz') CONFIG.hapticsStrength = settings.buzz;
  else audio.setVolume(id, settings[id]);
  if (arms && (id === 'all' || id === 'weapons')) arms.loud(loudest * settings.all * settings.weapons);
}
const menuSounds = createMenuSounds(audio);
const map = createMap(rangeOf(boxes), boxes, big ? big.places : city ? cityPlaces(CONFIG.spawn) : []);   // the map page: made from the buildings that are really here
const menu = featureOn(CONFIG, 'menu') ? createMenuBoard(scene, hands, CONFIG.menu, settings, {
  ...menuSounds, pulse: xrInput.pulse, changed: applySetting, save: (s) => saveSettings(store, s), ...(arms ? { spawn: spawnWeapon, arms: arms.load } : {}),
}, map, () => createWorldPicture(boxes, map.range, big ? undefined : readCity(scene, boxes)), sounds) : null;
if (menu) setTimeout(menu.prepare, 400);   // the map's picture is ready before you put the headset on
const markBeam = menu ? createMarkBeam(scene, CONFIG.menu) : null, _eye = v3();
if (menu) Object.keys(settings).forEach(applySetting);
const onWeapon = [null, null], markSpot = [0, 1].map(() => ({ point: null, corner: false, big: 1.5 }));   // v86: the crosshair sits on the weapon that the web will take
const fullHand = [false, false], gripWas = [0, 0], holdKind = [null, null];
const menuBusy = [false, false];
const _above = v3(), floorUnder = (p) => {   // looked for from a little above: in one picture the board may already be just under the ground
  _above.x = p.x; _above.y = Math.max(p.y, world.groundY) + 0.6; _above.z = p.z; const hit = raycast(world.grid, _above, _down, 4, world.groundY, _menuRay); return hit ? _above.y - hit.t : -1e9;
};
function menuButton() {
  menu.button(sim.headLocal, sim.headFwd, drawnAt, rig.velocity, roomFor(sim.headLocal, sim.headFwd, CONFIG.menu, freeAlong));
}

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

// --- Webs: aim preview, fire, release ---
const shop = big ? big.shop({ pressed: (i) => { xrInput.pulse(hands[i].side, 0.6, 40); audio.slap(1.5, 'metal'); } }) : null, shopFull = [false, false];   // the buttons of the mall
function updateWebs(frameDt) {
  if (shop) { for (let i = 0; i < 2; i++) shopFull[i] = webs[i].active || !!menu && (menu.use[i] || !!arms && arms.use[i]); shop.step(hands, handWorld, shopFull, rig.position.y); }
  for (let i = 0; i < 2; i++) {
    const h = hands[i], w = webs[i];
    const onMenu = !!menu && (menu.use[i] || !!arms && (arms.use[i] || !!arms.fetching && arms.fetching.busy[i])) || !!shop && shop.busy[i];   // this hand is on the menu board or holds a weapon: no web, no aim mark
    targets[i] = h.connected && !w.active && !onMenu
      ? findWebTarget(webRaycast, h.aimOrigin, h.aimDir, big ? CONFIG.webMaxRangeCity : CONFIG.webMaxRange, CONFIG.aimAssistAngle, targetHits[i])
      : null;
    const chest = v3(rig.position.x + sim.headLocal.x, rig.position.y + sim.headLocal.y - CONFIG.chestOffset, rig.position.z + sim.headLocal.z);
    marks[i] = targets[i] ? landingSpot(targets[i].point, targets[i].normal, chest, sim.cfg, rig.velocity, rig.grounded, sim.headFwd, world.grid, landings[i]) : null;
    if (h.triggerPressed && !w.active && !onMenu) {
      if (targets[i]) {
        attachWeb(w, targets[i].point, chest, sim.cfg, world.groundY, sim.headLocal.y - CONFIG.chestOffset, targets[i].normal, rig.velocity, rig.grounded, sim.headFwd, world.grid);
        xrInput.pulse(h.side, 0.7, 40);
        audio.shoot(); audio.attach();
        if (details) details.shot(i, handWorld[i]);
      } else {
        webViews.showMiss(i, h.aimDir);
        audio.miss();
        xrInput.pulse(h.side, 0.15, 15);
      }
    }
    if (h.triggerReleased && w.active) { if (!webViews.showHang(i, w, webEnd(i)) && details) webViews.showDrop(i, w.visualAnchor, webEnd(i), sim.cfg.pullDropTime); releaseWeb(w, rig.velocity, sim.cfg, rig); xrInput.pulse(h.side, 0.2, 15); audio.release(); }
  }
  // rumble while a web pulls you (stronger pull = stronger buzz)
  reelBuzzT -= frameDt;
  if (reelBuzzT <= 0) {
    reelBuzzT = 0.06;
    for (let i = 0; i < 2; i++) {
      if (!webs[i].active) continue;
      // pulling: buzz with the pull; otherwise buzz with how hard the rope is pulling on you (a catch,
      // a tight swing). Just hanging (~14 m/s²) does not buzz.
      const k = sim.pulls[i] > 0 ? 0.15 + 0.35 * sim.pulls[i] : featureOn(sim.cfg, 'trueWeb') ? Math.min(0.5, 0.03 + webs[i].tension / 110)   // v57: you always feel the web stretch
        : Math.min(0.5, Math.max(0, (webs[i].tension - 17) / 90));
      if (k > 0) xrInput.pulse(hands[i].side, k, 60);
    }
  }
  for (let i = 0; i < 2; i++) _tens[i] = webs[i].active ? webs[i].tension : 0;
  audio.update(len(rig.velocity), _tens, rig.grounded, rig.velocity.y, groundBelow());
}

// --- Loop ---
const clock = new THREE.Clock();
const _headFwd = new THREE.Vector3(), _ear = new THREE.Vector3();

const _xrTime = { last: 0 }; let edgeBlur = -1;
renderer.setAnimationLoop((time, frame) => {
  const inXR = renderer.xr.isPresenting, measured = Math.min(clock.getDelta(), 0.1), fresh = featureOn(CONFIG, 'armTrue');
  const frameDt = inXR && fresh ? frameSeconds(_xrTime, frame, time, measured) : (_xrTime.last = 0, measured);
  if (inXR && fresh) { freshHead(frame, renderer.xr.getReferenceSpace(), camera); if (big && big.sharp) { lessSharp(frame, renderer.xr.getReferenceSpace(), big.sharp); const f = CONFIG.foveationCity; if (f !== edgeBlur) renderer.xr.setFoveation(edgeBlur = f); } }   // v71: hands and head of the same moment

  // 1) Input → shared hand state
  let actions = { respawn: false, toggleHud: false };
  if (inXR) {
    // v43 swingJump: A / X in the air with a web on is the swing jump (physics), not respawn / height reset
    const jumpA = featureOn(sim.cfg, 'swingJump') && !rig.grounded && (webs[0].active || webs[1].active);
    if (rightHand.primaryPressed && !jumpA) standEye = 0;       // A also re-measures your height (stand straight)
    const fits = fit && CONFIG.autoBodyHeight; if (fits) { if (!standEye) resetFit(fit); bodyLower = stepBodyFit(fit, camera.position.y, frameDt, bodyLowerFor, CONFIG.featureValues.bodyFit.bodyFit); standEye = fit.stand; }
    xrInput.update(bodyLower);
    if (!fits && camera.position.y > standEye && camera.position.y > 0.5) {
      standEye = camera.position.y;
      const old = bodyLower;
      bodyLower = CONFIG.autoBodyHeight ? bodyLowerFor(standEye) : 0;
      for (const h of hands) h.gripPos.y -= bodyLower - old;
    }
    actions.respawn = rightHand.primaryPressed && !jumpA;     // A (in the air on a web: swing jump)
    if (menu) actions.menu = leftHand.secondaryPressed || rightHand.secondaryPressed;   // Y or B: the menu board
    else actions.toggleHud = leftHand.secondaryPressed;
    sim.headLocal.x = camera.position.x; sim.headLocal.y = camera.position.y - bodyLower; sim.headLocal.z = camera.position.z;
  } else {
    actions = desktop.update(frameDt);
    sim.headLocal.x = 0; sim.headLocal.y = CONFIG.desktopEyeHeight; sim.headLocal.z = 0;
  }
  camera.getWorldDirection(_headFwd); sim.headFwd.x = _headFwd.x; sim.headFwd.y = _headFwd.y; sim.headFwd.z = _headFwd.z;   // where you look (pull-back: throw vs swing pull)
  if (actions.respawn) respawn();
  if (actions.toggleHud) hud.toggle();
  if (menu) {
    if (!inXR) { drawnAt.x = rig.position.x; drawnAt.y = rig.position.y; drawnAt.z = rig.position.z; }
    if (actions.menu) menuButton();
    menuBusy[0] = webs[0].active; menuBusy[1] = webs[1].active; menu.input(drawnAt, rig.velocity, menuBusy);
    if (arms) arms.input(drawnAt, rig.velocity, webs, menu.hand, menu.use, youLook);
  }

  updateWebs(frameDt);

  // 2) Physics at a fixed rate (same code the Node tests run)
  const t0 = performance.now();
  for (let i = 0; i < 2; i++) {   // the hand with the board or a weapon in it does not also hold a wall
    const h = hands[i]; fullHand[i] = !!menu && (menu.hand === i || !!arms && arms.use[i]); if (fullHand[i]) { gripWas[i] = h.grip; h.grip = 0; h.gripDown = false; }
  }
  if (big) big.before(frameDt, rig.position); if (big?.ride) big.ride.before(rig, sim.headLocal);
  if (!inXR && desktop.noclip) { rig.velocity.x = rig.velocity.y = rig.velocity.z = 0; }
  else runFrame(sim, frameDt);
  if (big?.ride) { const p = big.ride.after(rig, sim.headLocal, hands[0].contact || hands[1].contact || webs[0].taut || webs[1].taut); if (p) { big.scape?.touch(p[0], p[1], p[2], 0, 1, 0, null, 2.4); xrInput.pulse('left', 0.5, 60); xrInput.pulse('right', 0.5, 60); } }
  for (let i = 0; i < 2; i++) if (fullHand[i]) { hands[i].grip = gripWas[i]; hands[i].gripDown = true; }
  if (sim.zipEvent >= 0) {   // a web throw happened (pull-back): a firm buzz on the hand(s), the release sound
    for (let i = 0; i < 2; i++) if (sim.zipEvent === 2 || sim.zipEvent === i) xrInput.pulse(hands[i].side, sim.zipKind === 'swing' ? (sim.cfg.aimPullHit ? 1 : 0.5) : 0.8, sim.zipKind === 'swing' ? 50 : 70);
    if (sim.handPull && sim.handPull.aim360) audio.pull(); else audio.release();
  }
  if (sim.handPull && sim.handPull.aim360 && !sim.handPull.quiet && (pullBuzzT -= frameDt) <= 0) {   // v66: you feel the pull in your hand for as long as it carries you
    pullBuzzT = 0.05; for (const i of sim.handPull.hands) xrInput.pulse(hands[i].side, 0.8, 60);
  }
  if (sim.jumpEvent) audio.jump();
  if (sim.dropEvent >= 0) audio.drop();
  if (sim.nextEvent >= 0) {   // v54 webNext: the web you hold shot on to the next building: the old line falls away, a new shot
    const i = sim.nextEvent; webViews.showDrop(i, sim.nextFrom, webEnd(i), sim.cfg.pullDropTime);
    xrInput.pulse(hands[i].side, 0.5, 35); audio.shoot(); audio.attach();
  }
  if (sim.dropEvent >= 0) {   // v30 pullHand: the let-go web falls away and fades (from where it was stuck to your hand)
    for (let i = 0; i < 2; i++) if (sim.dropEvent === 2 || sim.dropEvent === i) { if (sim.dropPull) webViews.showOff(i, sim.dropped[i], webEnd(i), sim.cfg.aimPullFade); else webViews.showDrop(i, sim.dropped[i], webEnd(i), sim.cfg.pullDropTime); }
  }
  const physicsMs = performance.now() - t0;
  if (big ? big.after(frameDt, rig.position, sim.headLocal) : rig.position.y < CONFIG.fallRespawnY) respawn();
  // Drawn body position: smoothed between physics steps (no judder); exact when not simulating.
  const rp = (!inXR && desktop.noclip) ? rig.position : sim.renderPos;
  if (rp !== rig.position && Math.abs(rp.y - rig.position.y) + Math.abs(rp.x - rig.position.x) + Math.abs(rp.z - rig.position.z) > 2) rp.x = rig.position.x, rp.y = rig.position.y, rp.z = rig.position.z;  // (respawn: no smear)

  if (sim.goTo?.touch && !sim.goTo.heard) { sim.goTo.heard = true; const o = sim.goTo.npc; if (o && o.state === 'stand' && !o.child) { const x = o.p.x - rig.position.x - sim.headLocal.x, z = o.p.z - rig.position.z - sim.headLocal.z, d = Math.hypot(x, z) || 1; o.bendV.x += x / d * arms.two.goRock; o.bendV.z += z / d * arms.two.goRock; } if (featureOn(CONFIG, 'pullSounds')) audio.slap(5); for (const h of hands) xrInput.pulse(h.side, 0.5, 45); }   // v99: your feet touch down in front of the monkey
  // Hand-hit haptics: stronger for harder hits
  for (let i = 0; i < 2; i++) {
    const h = hands[i];
    const now = clock.elapsedTime;
    const on = h.contact || !!h.stroke;      // stroke: sliding along a wall at speed (v114)
    if (on && !wasContact[i] && now - lastTap[i] > CONFIG.tapCooldown) {
      xrInput.pulse(h.side, Math.min(1, 0.15 + h.hitSpeed / 4), 25);
      const of = big ? big.world.materialAt(h.anchor, h.normal) : null; if (of === 'water') big.scape?.splash(h.anchor.x, h.anchor.y, h.anchor.z, h.hitSpeed, false, i ? 1 : -1); else if (of !== 'monkey') audio.slap(h.hitSpeed, of);
      lastTap[i] = now;
    }
    wasContact[i] = on;
  }

  // 3) Sync visuals
  rigGroup.position.set(rp.x, rp.y - (inXR ? bodyLower : 0), rp.z);
  sky.dome.position.copy(rigGroup.position);
  for (let i = 0; i < 2; i++) {
    if (hands[i].contact) { handWorld[i].x = hands[i].anchor.x; handWorld[i].y = hands[i].anchor.y; handWorld[i].z = hands[i].anchor.z; }
    else {
      handWorld[i].x = rp.x + hands[i].gripPos.x;
      handWorld[i].y = rp.y + hands[i].gripPos.y;
      handWorld[i].z = rp.z + hands[i].gripPos.z;
      if (hands[i].off || hands[i].skim) onFace(handWorld[i], hands[i].off || hands[i].skim);      // v114: inside a wall on its way back: drawn on the wall's face
    }
  }
  if (menu) { drawnAt.x = rp.x; drawnAt.y = rp.y; drawnAt.z = rp.z; menu.update(frameDt, drawnAt, floorUnder, sim.headLocal, sim.headFwd);
    _eye.x = drawnAt.x + sim.headLocal.x; _eye.y = drawnAt.y + sim.headLocal.y; _eye.z = drawnAt.z + sim.headLocal.z; markBeam.update(frameDt, map.mark, _eye, world.groundY, menu.state.mode !== 'closed'); }
  if (arms && arms.fetching) for (let i = 0; i < 2; i++) onWeapon[i] = arms.lays && arms.grab.holds(i) ? false : arms.fetching.marked(i);
  handViews.update(handWorld, onWeapon);
  const eye = { x: rp.x + sim.headLocal.x, y: rp.y + sim.headLocal.y, z: rp.z + sim.headLocal.z };
  if (mic) handFx.voice = mic.update(frameDt);
  if (arms) { handFx.arms = arms.pose(handWorld); for (let i = 0; i < 2; i++) holdKind[i] = heldKind(!!arms.grab && arms.grab.holds(i), arms.carry.hands[i].W?.use, arms.use[i]); handFx.holds = holdKind; handFx.lays = arms.lays; }
  if (arms && arms.fetching) for (let i = 0; i < 2; i++) { const w = arms.fetching.hands[i].web; handFx.webs[i] = drawnWebs[i] = w.active && !webs[i].active ? w : webs[i]; }
  if (player) { camera.getWorldQuaternion(headQuat); updateGrabs(); player.update(frameDt, eye, sim.headFwd, headQuat, handWorld, inXR, handFx); }
  if (arms) arms.update(frameDt, rp, handWorld, eye, menu.use, you);   // after the monkey: the weapon sits in the hand as it is drawn in this very picture
  const holds = player && player.ready && CONFIG.handAnim.on ? player.webHolds : null;
  if (arms && arms.fetching) for (let i = 0; i < 2; i++) { const n = arms.fetching.marked(i); if (n) { markSpot[i].point = n.p; markSpot[i].item = n; markSpot[i].held = !arms.fetching.hands[i].aim; marks[i] = markSpot[i]; } }
  const edge = webViews.update(frameDt, drawnWebs, handWorld, marks, eye, holds); if (edge >= 0) xrInput.pulse(hands[edge].side, 0.12, 12);
  if (details) {   // the loose tail hangs from the web's end under the monkey's fist
    for (let i = 0; i < 2; i++) { const on = holds && holds[i].on, p = on ? holds[i].pts : null, h = handWorld[i], t = tailFrom[i]; t.x = on ? p[0] : h.x; t.y = on ? p[1] : h.y; t.z = on ? p[2] : h.z; }
    details.update(frameDt, drawnWebs, tailFrom, rig.velocity, eye, sim.handPull && !sim.handPull.quiet ? 1 : 0);
  }
  if (wind) wind.update(frameDt, rig.velocity, eye, sim.handPull && !sim.handPull.quiet ? 1 : 0);
  hud.update(frameDt, physicsMs, renderer.info, inXR, hudExtra);

  if (big) { big.dress(player, webs[0].active || !!menu && menu.hand === 0 || !!arms && arms.use[0]); big.draw(frameDt, camera); big.hear(audio, frameDt, camera.getWorldPosition(_ear), Math.atan2(-sim.headFwd.x, -sim.headFwd.z)); }
  renderer.render(scene, camera);
});

// Debug handle for the browser console (e.g. window.game.rig.position)
window.game = { CONFIG, audio, rig, hands, webs, world, renderer, scene, sim, marks, webViews, desktop, details, wind, camera, player, mic, menu, settings, map, markBeam, arms, big };
turns.open();   // v108: what the start did not need is downloaded now, one after the other
// The game runs: now the files of older versions may go (sw.js), calmly in the background.
setTimeout(() => { const c = navigator.serviceWorker?.controller; if (c) c.postMessage({ tidy: performance.getEntriesByType('resource').map((r) => r.name).filter((u) => u.startsWith(location.origin) && /[?&]k=/.test(u)), big: MARKS }); }, 20000);
