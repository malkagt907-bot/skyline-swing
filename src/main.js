import { resetGorillaState } from './physics/gorilla.js';
// Entry: renderer, scene, input (VR or desktop), physics (physics/step.js), webs, render loop.

import * as THREE from 'three';
import { VRButton } from 'three/addons/webxr/VRButton.js';
import { CONFIG } from './config.js';
import { createRig, createHand, respawnRig } from './rig.js';
import { featureOn } from './physics/features.js';
import { setupXR } from './xr.js';
import { createGrid, raycast } from './physics/collision.js';
import { createWeb, attachWeb, detachWeb, releaseWeb, findWebTarget } from './physics/web.js';
import { createSimState, resetMotion, runFrame } from './physics/step.js';
import { v3, len } from './physics/vec.js';
import { arenaBoxes } from './world/arenaLayout.js';
import { buildArena } from './world/arena.js';
import { cityBoxes } from './world/testCity.js';
import { buildCity } from './world/cityView.js';
import { buildSky } from './render/sky.js';
import { createHandViews } from './render/hands.js';
import { createWebViews } from './render/webs.js';
import { createWebDetails } from './render/webDetails.js';
import { createPerfHud } from './render/perfHud.js';
import { BUILD } from './version.js';
import { modeLabel } from './physics/features.js';
import { createDesktopMode } from './debug/desktopMode.js';
import { createAudio } from './audio.js';
import { createWind } from './render/wind.js';
import { freshHead, frameSeconds } from './xrFrame.js';

// --- Renderer ---
const renderer = new THREE.WebGLRenderer({ antialias: CONFIG.antialias, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.xr.enabled = true;
renderer.xr.setReferenceSpaceType('local-floor');
renderer.xr.setFramebufferScaleFactor(CONFIG.framebufferScale);
renderer.xr.setFoveation(CONFIG.foveation);
document.body.appendChild(renderer.domElement);
document.body.appendChild(VRButton.createButton(renderer));

// --- Scene ---
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(75, innerWidth / innerHeight, 0.05, 600);
const rigGroup = new THREE.Group();  // moves with the physics rig; camera + controllers live inside
rigGroup.add(camera);
scene.add(rigGroup);

const sky = buildSky(scene);
const city = featureOn(CONFIG, 'testCity');   // v73: the big test city with streets (off, or ?mode=v27: the old street)
const boxes = city ? cityBoxes() : arenaBoxes();
if (city) { buildCity(scene, boxes); scene.fog.near = CONFIG.featureValues.testCity.cityFogNear; scene.fog.far = CONFIG.featureValues.testCity.cityFogFar; } else buildArena(scene, boxes);
const world = { grid: createGrid(boxes, 8), groundY: 0 };
const webRaycast = (o, d, m, out) => raycast(world.grid, o, d, m, null, out); // webs stick to buildings, not the floor

// --- Player ---
const rig = createRig(CONFIG.spawn);
const leftHand = createHand('left', CONFIG.handVelocitySmoothingFrames);
const rightHand = createHand('right', CONFIG.handVelocitySmoothingFrames);
const hands = [leftHand, rightHand];
const handsBySide = { left: leftHand, right: rightHand };
const webs = [createWeb('left'), createWeb('right')];
const sim = createSimState(rig, hands, webs, world, CONFIG);
const targets = [null, null];
const targetHits = [{}, {}];
const handWorld = [v3(), v3()];
const wasContact = [false, false];
const lastTap = [-1, -1];   // time of last hand-tap pulse (s), for the cooldown
let reelBuzzT = 0;

const hud = createPerfHud(document.getElementById('hud'));
{ const b = document.getElementById('build'); if (b) b.textContent = BUILD; }
const xrInput = setupXR(renderer, rigGroup, handsBySide, {
  onGripConnected: (side, grip) => { if (side === 'left') grip.add(hud.panel); },
});
const handViews = createHandViews(scene, rigGroup, hands);
const webViews = createWebViews(scene);
const details = featureOn(CONFIG, 'webDetails') ? createWebDetails(scene, CONFIG.featureValues.webDetails, featureOn(CONFIG, 'webToon') ? CONFIG.featureValues.webToon : null, featureOn(CONFIG, 'windFlow')) : null;   // v60
const wind = featureOn(CONFIG, 'windFlow') ? createWind(scene, CONFIG.featureValues.windFlow) : null;   // v71
const desktop = createDesktopMode(renderer.domElement, camera, rig, hands);

// Gorilla body = torso only (no legs): the tracking space is lowered by bodyLower so your hands,
// hanging relaxed at your sides, rest on the floor. Your standing eye height is tracked as the
// HIGHEST your head has been (so putting the headset on while bent over, or crouching, can't make
// you tall). A resets it (stand straight). Relaxed hands hang at ~54% of eye height.
let bodyLower = 0, standEye = 0;

function bodyLowerFor(eyeY) {
  return Math.max(0, Math.min(eyeY * (1 - CONFIG.bodyHeightRatio), eyeY - CONFIG.minEyeHeight));
}

// Wrist HUD extra lines (built only when the HUD redraws): mode, speed, and the v29 speed ledger =
// how hard each part of the movement is changing your speed right now, in g (9.8 m/s²).
function hudExtra() {
  let t = `${modeLabel(CONFIG)}\nspeed ${len(rig.velocity).toFixed(1)} m/s · eye ${(renderer.xr.isPresenting ? standEye - bodyLower : CONFIG.desktopEyeHeight).toFixed(2)} m`;
  const L = sim.ledger;
  if (L) { const g = (x) => (x / 9.8).toFixed(1); t += `\nweb ${g(L.web)} pull ${g(L.pull)} rel ${g(L.rel)}\nhand ${g(L.hand)} hit ${g(L.hit)} grav ${g(L.grav)}`; }
  return t;
}

function respawn() {
  respawnRig(rig, CONFIG.spawn, hands);
  resetGorillaState(sim.gorilla);
  webs.forEach(detachWeb);
  resetMotion(sim);   // a pull, jump, release boost / lift in progress does not carry over
  audio?.respawn();
}

// --- Sound (browsers only allow it after a press) ---
const audio = createAudio();
for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, () => audio.start(), { capture: true });
addEventListener('keydown', (e) => { if (e.code === 'KeyM') audio.setOn(!audio.isOn()); });   // sound on/off
const _feet = v3(), _down = v3(0, -1, 0), _floor = { t: 0, point: v3(), normal: v3() };   // for the landing sound: how far below you the ground is
const groundBelow = () => {
  if (rig.grounded || rig.velocity.y > -1) return Infinity;
  _feet.x = rig.position.x + sim.headLocal.x; _feet.y = rig.position.y + 0.3; _feet.z = rig.position.z + sim.headLocal.z;
  return raycast(world.grid, _feet, _down, 45, world.groundY, _floor) ? Math.max(0, _floor.t - 0.3) : Infinity;
};
const _tens = [0, 0]; let pullBuzzT = 0;
renderer.xr.addEventListener('sessionstart', () => { audio.start(); });
renderer.xr.addEventListener('sessionstart', () => { standEye = 0; respawn(); document.body.classList.add('in-vr'); });
renderer.xr.addEventListener('sessionend', () => {
  document.body.classList.remove('in-vr');
  bodyLower = 0; standEye = 0;
  hands.forEach((h) => { h.connected = false; });
  desktop.resetCamera();
});

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

// --- Webs: aim preview, fire, release ---
function updateWebs(frameDt) {
  for (let i = 0; i < 2; i++) {
    const h = hands[i], w = webs[i];
    targets[i] = h.connected && !w.active
      ? findWebTarget(webRaycast, h.aimOrigin, h.aimDir, CONFIG.webMaxRange, CONFIG.aimAssistAngle, targetHits[i])
      : null;
    if (h.triggerPressed && !w.active) {
      if (targets[i]) {
        const chest = v3(rig.position.x + sim.headLocal.x, rig.position.y + sim.headLocal.y - CONFIG.chestOffset, rig.position.z + sim.headLocal.z);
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
    if (h.triggerReleased && w.active) { if (details) webViews.showDrop(i, w.visualAnchor, handWorld[i], sim.cfg.pullDropTime); releaseWeb(w, rig.velocity, sim.cfg, rig); xrInput.pulse(h.side, 0.2, 15); audio.release(); }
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
const _headFwd = new THREE.Vector3();

const _xrTime = { last: 0 };
renderer.setAnimationLoop((time, frame) => {
  const inXR = renderer.xr.isPresenting, measured = Math.min(clock.getDelta(), 0.1), fresh = featureOn(CONFIG, 'armTrue');
  const frameDt = inXR && fresh ? frameSeconds(_xrTime, frame, time, measured) : (_xrTime.last = 0, measured);
  if (inXR && fresh) freshHead(frame, renderer.xr.getReferenceSpace(), camera);   // v71: hands and head of the same moment

  // 1) Input → shared hand state
  let actions = { respawn: false, toggleHud: false };
  if (inXR) {
    // v43 swingJump: A / X in the air with a web on is the swing jump (physics), not respawn / height reset
    const jumpA = featureOn(sim.cfg, 'swingJump') && !rig.grounded && (webs[0].active || webs[1].active);
    if (rightHand.primaryPressed && !jumpA) standEye = 0;       // A also re-measures your height (stand straight)
    xrInput.update(bodyLower);
    if (camera.position.y > standEye && camera.position.y > 0.5) {
      standEye = camera.position.y;
      const old = bodyLower;
      bodyLower = CONFIG.autoBodyHeight ? bodyLowerFor(standEye) : 0;
      for (const h of hands) h.gripPos.y -= bodyLower - old;
    }
    actions.respawn = rightHand.primaryPressed && !jumpA;     // A (in the air on a web: swing jump)
    actions.toggleHud = leftHand.secondaryPressed;  // Y (wrist menu arrives in Milestone 5)
    sim.headLocal.x = camera.position.x; sim.headLocal.y = camera.position.y - bodyLower; sim.headLocal.z = camera.position.z;
  } else {
    actions = desktop.update(frameDt);
    sim.headLocal.x = 0; sim.headLocal.y = CONFIG.desktopEyeHeight; sim.headLocal.z = 0;
  }
  camera.getWorldDirection(_headFwd); sim.headFwd.x = _headFwd.x; sim.headFwd.y = _headFwd.y; sim.headFwd.z = _headFwd.z;   // where you look (pull-back: throw vs swing pull)
  if (actions.respawn) respawn();
  if (actions.toggleHud) hud.toggle();

  updateWebs(frameDt);

  // 2) Physics at a fixed rate (same code the Node tests run)
  const t0 = performance.now();
  if (!inXR && desktop.noclip) { rig.velocity.x = rig.velocity.y = rig.velocity.z = 0; }
  else runFrame(sim, frameDt);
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
    const i = sim.nextEvent; webViews.showDrop(i, sim.nextFrom, handWorld[i], sim.cfg.pullDropTime);
    xrInput.pulse(hands[i].side, 0.5, 35); audio.shoot(); audio.attach();
  }
  if (sim.dropEvent >= 0) {   // v30 pullHand: the let-go web falls away and fades (from where it was stuck to your hand)
    for (let i = 0; i < 2; i++) if (sim.dropEvent === 2 || sim.dropEvent === i) { if (sim.dropPull) webViews.showOff(i, sim.dropped[i], handWorld[i], sim.cfg.aimPullFade); else webViews.showDrop(i, sim.dropped[i], handWorld[i], sim.cfg.pullDropTime); }
  }
  const physicsMs = performance.now() - t0;
  if (rig.position.y < CONFIG.fallRespawnY) respawn();
  // Drawn body position: smoothed between physics steps (no judder); exact when not simulating.
  const rp = (!inXR && desktop.noclip) ? rig.position : sim.renderPos;
  if (rp !== rig.position && Math.abs(rp.y - rig.position.y) + Math.abs(rp.x - rig.position.x) + Math.abs(rp.z - rig.position.z) > 2) rp.x = rig.position.x, rp.y = rig.position.y, rp.z = rig.position.z;  // (respawn: no smear)

  // Hand-hit haptics: stronger for harder hits
  for (let i = 0; i < 2; i++) {
    const h = hands[i];
    const now = clock.elapsedTime;
    if (h.contact && !wasContact[i] && now - lastTap[i] > CONFIG.tapCooldown) {
      xrInput.pulse(h.side, Math.min(1, 0.15 + h.hitSpeed / 4), 25);
      audio.slap(h.hitSpeed);
      lastTap[i] = now;
    }
    wasContact[i] = h.contact;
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
    }
  }
  handViews.update(handWorld);
  const eye = { x: rp.x + sim.headLocal.x, y: rp.y + sim.headLocal.y, z: rp.z + sim.headLocal.z };
  webViews.update(frameDt, webs, handWorld, targets, eye);
  if (details) details.update(frameDt, webs, handWorld, rig.velocity, eye, sim.handPull && !sim.handPull.quiet ? 1 : 0);
  if (wind) wind.update(frameDt, rig.velocity, eye, sim.handPull && !sim.handPull.quiet ? 1 : 0);
  hud.update(frameDt, physicsMs, renderer.info, inXR, hudExtra);

  renderer.render(scene, camera);
});

// Debug handle for the browser console (e.g. window.game.rig.position)
window.game = { CONFIG, rig, hands, webs, world, renderer, scene, sim, desktop, details, wind, camera };
