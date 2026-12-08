import { resetGorillaState } from './physics/gorilla.js';
// Entry: renderer, scene, input (VR or desktop), physics (physics/step.js), webs, render loop.

import * as THREE from 'three';
import { VRButton } from 'three/addons/webxr/VRButton.js';
import { CONFIG } from './config.js';
import { createRig, createHand, respawnRig } from './rig.js';
import { setupXR } from './xr.js';
import { createGrid, raycast } from './physics/collision.js';
import { createWeb, attachWeb, detachWeb, findWebTarget } from './physics/web.js';
import { createSimState, runFrame } from './physics/step.js';
import { v3, len } from './physics/vec.js';
import { arenaBoxes } from './world/arenaLayout.js';
import { buildArena } from './world/arena.js';
import { buildSky } from './render/sky.js';
import { createHandViews } from './render/hands.js';
import { createWebViews } from './render/webs.js';
import { createPerfHud } from './render/perfHud.js';
import { createDesktopMode } from './debug/desktopMode.js';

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
const boxes = arenaBoxes();
buildArena(scene, boxes);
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
const xrInput = setupXR(renderer, rigGroup, handsBySide, {
  onGripConnected: (side, grip) => { if (side === 'left') grip.add(hud.panel); },
});
const handViews = createHandViews(scene, rigGroup, hands);
const webViews = createWebViews(scene);
const desktop = createDesktopMode(renderer.domElement, camera, rig, hands);

// Gorilla body height: the tracking space is lowered by bodyLower so that your hands, hanging
// relaxed at your sides, rest on the floor (a bit into it → they hold your body up, like GT).
// Measured at VR start and whenever you press A. If both hands are hanging down, their real height
// is used; otherwise it's estimated from your eye height (relaxed hands ≈ half your eye height).
let bodyLower = 0, needCalibrate = false;

function measureBodyLower(eyeY, old) {
  let lower = eyeY * (1 - CONFIG.bodyHeightRatio);              // estimate from eye height
  if (hands[0].connected && hands[1].connected) {
    const hy = Math.min(hands[0].gripPos.y, hands[1].gripPos.y) + old; // real hand height
    if (hy < eyeY * 0.6) lower = hy + CONFIG.handsIntoFloor;     // arms are hanging → use them
  }
  return Math.max(0, Math.min(lower, eyeY - CONFIG.minEyeHeight));
}

function respawn() {
  respawnRig(rig, CONFIG.spawn, hands);
  resetGorillaState(sim.gorilla);
  webs.forEach(detachWeb);
}

renderer.xr.addEventListener('sessionstart', () => { needCalibrate = true; respawn(); document.body.classList.add('in-vr'); });
renderer.xr.addEventListener('sessionend', () => {
  document.body.classList.remove('in-vr');
  bodyLower = 0;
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
        attachWeb(w, targets[i].point, chest, CONFIG, world.groundY, sim.headLocal.y - CONFIG.chestOffset, targets[i].normal);
        xrInput.pulse(h.side, 0.7, 40);
      } else {
        webViews.showMiss(i, h.aimDir);
        xrInput.pulse(h.side, 0.15, 15);
      }
    }
    if (h.triggerReleased && w.active) { detachWeb(w); xrInput.pulse(h.side, 0.2, 15); }
  }
  // light continuous rumble while reeling
  reelBuzzT -= frameDt;
  if (reelBuzzT <= 0) {
    reelBuzzT = 0.06;
    for (let i = 0; i < 2; i++) if (webs[i].active && hands[i].gripDown) xrInput.pulse(hands[i].side, 0.15, 60);
  }
}

// --- Loop ---
const clock = new THREE.Clock();

renderer.setAnimationLoop(() => {
  const frameDt = Math.min(clock.getDelta(), 0.1);
  const inXR = renderer.xr.isPresenting;

  // 1) Input → shared hand state
  let actions = { respawn: false, toggleHud: false };
  if (inXR) {
    if (rightHand.primaryPressed) needCalibrate = true;  // A also re-measures your height (stand straight, arms relaxed)
    xrInput.update(bodyLower);
    if (needCalibrate && camera.position.y > 0.8) {
      const old = bodyLower;
      bodyLower = CONFIG.autoBodyHeight ? measureBodyLower(camera.position.y, old) : 0;
      for (const h of hands) h.gripPos.y -= bodyLower - old;
      needCalibrate = false;
    }
    actions.respawn = rightHand.primaryPressed;     // A
    actions.toggleHud = leftHand.secondaryPressed;  // Y (wrist menu arrives in Milestone 5)
    sim.headLocal.x = camera.position.x; sim.headLocal.y = camera.position.y - bodyLower; sim.headLocal.z = camera.position.z;
  } else {
    actions = desktop.update(frameDt);
    sim.headLocal.x = 0; sim.headLocal.y = CONFIG.desktopEyeHeight; sim.headLocal.z = 0;
  }
  if (actions.respawn) respawn();
  if (actions.toggleHud) hud.toggle();

  updateWebs(frameDt);

  // 2) Physics at a fixed rate (same code the Node tests run)
  const t0 = performance.now();
  if (!inXR && desktop.noclip) { rig.velocity.x = rig.velocity.y = rig.velocity.z = 0; }
  else runFrame(sim, frameDt);
  const physicsMs = performance.now() - t0;
  if (rig.position.y < CONFIG.fallRespawnY) respawn();

  // Hand-hit haptics: stronger for harder hits
  for (let i = 0; i < 2; i++) {
    const h = hands[i];
    const now = clock.elapsedTime;
    if (h.contact && !wasContact[i] && now - lastTap[i] > CONFIG.tapCooldown) {
      xrInput.pulse(h.side, Math.min(1, 0.15 + h.hitSpeed / 4), 25);
      lastTap[i] = now;
    }
    wasContact[i] = h.contact;
  }

  // 3) Sync visuals
  rigGroup.position.set(rig.position.x, rig.position.y - (inXR ? bodyLower : 0), rig.position.z);
  sky.dome.position.copy(rigGroup.position);
  for (let i = 0; i < 2; i++) {
    if (hands[i].contact) { handWorld[i].x = hands[i].anchor.x; handWorld[i].y = hands[i].anchor.y; handWorld[i].z = hands[i].anchor.z; }
    else {
      handWorld[i].x = rig.position.x + hands[i].gripPos.x;
      handWorld[i].y = rig.position.y + hands[i].gripPos.y;
      handWorld[i].z = rig.position.z + hands[i].gripPos.z;
    }
  }
  handViews.update(handWorld);
  const eye = { x: rig.position.x + sim.headLocal.x, y: rig.position.y + sim.headLocal.y, z: rig.position.z + sim.headLocal.z };
  webViews.update(frameDt, webs, handWorld, targets, eye);
  hud.update(frameDt, physicsMs, renderer.info, inXR, `speed ${len(rig.velocity).toFixed(1)} m/s`);

  renderer.render(scene, camera);
});

// Debug handle for the browser console (e.g. window.game.rig.position)
window.game = { CONFIG, rig, hands, webs, world, renderer, scene, sim, desktop };
