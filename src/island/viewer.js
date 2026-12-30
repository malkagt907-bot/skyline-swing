// Stand-alone viewer: fly round the island in a normal browser. Also used by tools/islandShot.mjs.
// Normal use: walk like in a block game (walker.js). With ?nohud the camera is fixed for screenshots.
// ?mods=a,b  only build those modules   ?prefab=a,b  showroom   ?cam=x,y,z,tx,ty,tz   ?nohud   ?tex=256   ?all=1 everything near
import * as THREE from 'three';
import { World } from './world.js';
import { plan } from './modules.js';
import { buildIslandView } from './view.js';
import { makeWalker, BODY } from './walker.js';

const Q = new URLSearchParams(location.search), $ = (id) => document.getElementById(id);
const SPOTS = [
  ['Whole island', [-560, 330, 560, -40, 0, 0]], ['Arrival roof', [-46, 26, 104, 200, 60, -60]], ['Street level', [-9, 2, 60, 120, 14, 38]], ['Main avenue', [-95, 22, 41, 300, 40, 25]],
  ['Giant tower and fountain', [205, 6, 14, 360, 80, 0]], ['Downtown', [180, 70, -150, 330, 40, 0]], ['Stadium', [122, 34, 40, 168, 2, 92]], ['Building site and crane', [-10, 45, -30, 60, 20, -92]],
  ['Lagoon park', [-190, 14, 14, -60, 2, -4]], ['Fair', [-190, 20, 24, -285, 8, 0]], ['West shore and lighthouse', [-560, 20, 60, -440, 8, -10]], ['Docks', [-60, 24, -300, -110, 0, -190]],
  ['Airfield', [-200, 34, 320, -320, 0, 235]], ['Cliffs and waterfall', [575, 20, 70, 470, 8, 0]], ['Lobby', [0, 1.8, 922, 0, 2, 900]],
];
// places to stand: feet x, y (the highest floor at or under it), z, then what you look at. true = start flying
const WALK = [
  ['Start roof', [-35, 24, 92, 300, 60, -10]], ['Street and shops', [-20, 1, 53, 60, 8, 48]], ['Lagoon park', [-160, 1, 2, -90, 6, 0]], ['Fair', [-212, 1, 0, -270, 8, 0]], ['Fountain and Giant Tower', [226, 1, 0, 360, 55, 0]],
  ['Stadium', [150, 1, 51, 165, 4, 90]], ['Inside the stadium', [165, 1, 92, 120, 8, 95]], ['Building site', [14, 1, -50, 60, 14, -90]], ['Downtown', [300, 1, 40, 420, 40, 44]], ['Docks', [-90, 1, -205, -90, 2, -240]], ['Beach and lighthouse', [-470, 1, 34, -490, 10, 10]],
  ['Airfield', [-262, 1, 215, -340, 4, 240]], ['Waterfall', [478, 1, 62, 486, 6, 20]], ['Lobby', [0, 1, 921, 0, 2, 900]], ['Fly over the island', [-430, 150, 330, 0, 0, 0], true],
];
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: Q.has('shot') });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.setSize(innerWidth, innerHeight); document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.1, 3000); scene.background = new THREE.Color(0xbfe3f2);
let yaw = 0, pitch = 0; camera.rotation.order = 'YXZ';
const goTo = ([x, y, z, tx, ty, tz]) => { camera.position.set(x, y, z); yaw = Math.atan2(x - tx, z - tz); pitch = Math.atan2(ty - y, Math.hypot(tx - x, tz - z)); };
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

await new Promise((r) => setTimeout(r, 30));
const t0 = performance.now(), world = new World(), show = Q.get('prefab'), only = Q.get('mods') ? Q.get('mods').split(',') : null;
if (show) {
  world.run(plan([])); const names = show === '*' ? [...world.prefabs.keys()] : show.split(',').flatMap((n) => (n.endsWith('*') ? [...world.prefabs.keys()].filter((k) => k.startsWith(n.slice(0, -1))) : [n])), gap = +Q.get('gap') || 8, per = +Q.get('per') || 6;
  for (let i = -4; i < 5; i++) for (let j = -4; j < 5; j++) world.base(i * 16, j * 16).quad([i * 16, 0, j * 16 + 16], [i * 16 + 16, 0, j * 16 + 16], [i * 16 + 16, 0, j * 16], [i * 16, 0, j * 16], { t: 'sidewalk', c: 0xbab4a8 });
  names.forEach((n, i) => world.put(n, ((i % per) - (Math.min(per, names.length) - 1) / 2) * gap, 0, -Math.floor(i / per) * gap, +Q.get('ry') || 0));
  goTo([0, 6, 16, 0, 1.5, -4]);
} else { world.run(plan(only)); goTo(SPOTS[0][1]); }
const look3 = { texSize: +Q.get('tex') || 512, nearScale: Q.has('all') ? 99 : 1 };
const tBuild = performance.now() - t0, view = buildIslandView(scene, world, look3);
if (Q.get('cam')) goTo(Q.get('cam').split(',').map(Number));
if (Q.get('fov')) { camera.fov = +Q.get('fov'); camera.updateProjectionMatrix(); }
$('load').remove(); if (world.errors) $('err').textContent = world.errors.join('\n');
if (world.missing.size) console.warn('missing prefabs: ' + [...world.missing].join(', '));

const keys = {}, el = renderer.domElement, shot = Q.has('nohud') || !!show, T = world.data.traffic, N = world.data.npcs, me = makeWalker(world.boxes, () => [...(T ? T.getBoxes() : []), ...(N ? N.getBoxes() : [])]);
let drag = null, playing = shot, eyeY = 0, lastSpace = -9, lastW = -9, dash = false, bob = 0, time = 0, n = 0, acc = 0, quality = 0;
const locked = () => document.pointerLockElement === el, look = (dx, dy) => { yaw -= dx * 0.0024; pitch = Math.max(-1.55, Math.min(1.55, pitch - dy * 0.0024)); };
const stand = ([x, y, z, tx, ty, tz]) => { me.p.flying = false; me.place(x, y, z); goTo([me.p.x, me.p.y + BODY.eye, me.p.z, tx, ty, tz]); eyeY = me.p.y; };
function play() { playing = true; $('ui').hidden = true; $('cross').hidden = false; $('tip').hidden = false; try { const r = el.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch (e) { /* no mouse lock here: drag to look */ } }
function pause() { if (shot) return; playing = false; $('ui').hidden = false; $('cross').hidden = true; for (const k in keys) keys[k] = false; if (locked()) document.exitPointerLock(); }
addEventListener('keydown', (e) => {
  if (['Space', 'ArrowUp', 'ArrowDown', 'Tab'].includes(e.code)) e.preventDefault(); if (e.repeat) return; keys[e.code] = true; const now = performance.now() / 1000;
  if (e.code === 'Escape' || e.code === 'KeyE') { if (playing) pause(); else if (e.code === 'KeyE') play(); return; } if (!playing) return;
  if (e.code === 'KeyF' || (e.code === 'Space' && now - lastSpace < 0.3)) { me.p.flying = !me.p.flying; me.p.vy = 0; if (me.p.flying) me.p.y += 0.1; lastSpace = -9; } else if (e.code === 'Space') lastSpace = now;
  if (e.code === 'KeyW') { if (now - lastW < 0.3) dash = true; lastW = now; } if (e.code === 'KeyR') stand(WALK[0][1]);
});
addEventListener('keyup', (e) => { keys[e.code] = false; if (e.code === 'KeyW') dash = false; }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; dash = false; });
document.addEventListener('pointerlockchange', () => { if (!locked() && playing && !shot) pause(); });
addEventListener('mousemove', (e) => { if (locked()) look(e.movementX, e.movementY); else if (drag && playing) { look((e.clientX - drag[0]) * 1.8, (e.clientY - drag[1]) * 1.8); drag = [e.clientX, e.clientY]; } });
el.addEventListener('mousedown', (e) => { if (!playing) return; drag = [e.clientX, e.clientY]; if (!locked() && !shot) play(); }); addEventListener('mouseup', () => { drag = null; });
if (!shot) {
  const ui = $('ui'); $('stat').hidden = false; ui.hidden = false; stand(WALK[0][1]);
  ui.innerHTML = '<h1>Jungle City Island</h1><button id="go">Play</button><p><b>Mouse</b> look &nbsp; <b>W A S D</b> walk &nbsp; <b>Space</b> jump<br><b>Shift</b> run &nbsp; <b>Space twice</b> or <b>F</b> fly, then <b>Space</b> up, <b>C</b> down<br><b>Esc</b> or <b>E</b> this menu &nbsp; <b>R</b> back to the start roof</p><h2>Go to</h2><div id="spots"></div>';
  $('go').onclick = () => play();
  for (const [name, c, fly] of WALK) { const q = document.createElement('button'); q.textContent = name; q.onclick = () => { if (fly) { goTo(c); Object.assign(me.p, { x: c[0], y: c[1] - BODY.eye, z: c[2], vy: 0, flying: true, onGround: false }); eyeY = me.p.y; } else stand(c); play(); }; $('spots').append(q); }
}
const clock = new THREE.Clock(), car = { x: 0, y: 0, z: 0 }, input = { x: 0, y: 0, z: 0, jump: false, run: false };
function walk(dt) {
  const r = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0), s = Math.sin(yaw), c = Math.cos(yaw), P = me.p;
  input.x = r * c - f * s; input.z = -r * s - f * c; input.jump = !!keys.Space; input.y = (keys.Space ? 1 : 0) - (keys.KeyC ? 1 : 0); input.run = !!(keys.ShiftLeft || keys.ShiftRight || dash);
  if (playing) me.update(dt, input); else if (!P.flying) me.update(dt, { x: 0, y: 0, z: 0 });
  if (P.y < -60) stand(WALK[0][1]);
  eyeY += (P.y - eyeY) * (P.onGround && Math.abs(P.y - eyeY) < 0.8 ? Math.min(1, dt * 16) : 1);                 // steps feel smooth, falling stays exact
  const moving = playing && P.onGround && (r || f); bob += moving ? dt * (input.run ? 13 : 9) : 0; camera.position.set(P.x, eyeY + BODY.eye + (moving ? Math.sin(bob) * 0.025 : 0), P.z);
  const fov = 70 + (input.run && (r || f) && playing ? 7 : 0); if (Math.abs(camera.fov - fov) > 0.05) { camera.fov += (fov - camera.fov) * Math.min(1, dt * 8); camera.updateProjectionMatrix(); }
  const nc = Math.max(0.1, Math.min(P.flying ? 2.5 : 0.45, me.clearance(camera.position.y) * 0.42)); if (Math.abs(nc - camera.near) > camera.near * 0.06) { camera.near = nc; camera.updateProjectionMatrix(); }      // far walls stop shimmering
  if (T) { car.x = P.x; car.y = P.y; car.z = P.z; T.setPlayer(car); } if (N) N.setPlayer(P);
}
/** Slow computer: first fewer pixels, then detail drawn less far away. */
function adapt(fps) { const q = fps < 34 ? Math.min(4, quality + 1) : fps > 57 ? Math.max(0, quality - 0.25) : quality; if (Math.floor(q) !== Math.floor(quality)) { const i = Math.floor(q); renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5) * [1, 0.85, 0.7, 0.7, 0.6][i]); renderer.setSize(innerWidth, innerHeight); if (!Q.has('all')) look3.nearScale = [1, 1, 0.85, 0.55, 0.35][i]; } quality = q; }
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05); time += dt; if (!shot) walk(dt);
  camera.rotation.set(pitch, yaw, 0); camera.updateMatrixWorld(); view.update(time, dt, camera); renderer.render(scene, camera);
  n++; acc += dt; if (acc > 1) { const fps = n / acc; if (!shot) { $('stat').textContent = Math.round(fps) + ' fps' + (me.p.flying ? ' · flying' : ''); if (time > 4) adapt(fps); } n = 0; acc = 0; }
  window.__frames = (window.__frames || 0) + 1;
}
renderer.setAnimationLoop(frame);
window.island = { me, stand, WALK, keys, play, pause, world, view, camera, goTo, renderer, scene, SPOTS };
window.__info = () => ({ errors: world.errors || [], missing: [...world.missing], draws: renderer.info.render.calls, tris: renderer.info.render.triangles, buildMs: Math.round(tBuild), ...Object.fromEntries(Object.entries(view.timing).map(([k, x]) => [k, Math.round(x)])), total: world.boxes.length, stats: world.stats });
