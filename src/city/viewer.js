// Stand-alone viewer of the big city (same as src/island/viewer.js, other map). Also used by tools/islandShot.mjs page=city.html.
// Normal use: walk like in a block game (walker.js). With ?nohud the camera is fixed for screenshots.
// ?mods=a,b  only build those modules   ?prefab=a,b  showroom   ?cam=x,y,z,tx,ty,tz   ?nohud   ?tex=256   ?all=1 everything near
import * as THREE from 'three';
import { makeSoundscape } from './soundscape.js';
import { createCitySounds } from '../citySounds.js';
import { makeMaterialAt } from './materials.js';
import { CityWorld as World } from './world.js';
import { plan } from './modules.js';
import { buildCityView } from './view.js';
import { turns } from '../turns.js'; turns.open();
import { loadBaked } from './bake.js'; await loadBaked();
import { makeWalker, BODY } from '../island/walker.js';
import { ground } from './ground.js';
import { SPOTS, WALK } from './places.js';
import { clock as clockText } from './day.js';
import { makeSplash } from './splash.js';
import { makeTeleporter, twoLevels, lost } from './lobby/teleport.js';
import { loadWind, startWind } from '../windLoad.js';
import { makeHolds } from './lobby/grab.js';
import { LOBBY } from './lobby/plan.js';

const Q = new URLSearchParams(location.search), $ = (id) => document.getElementById(id);
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: Q.has('shot') });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.setSize(innerWidth, innerHeight); document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.1, 12000); scene.background = new THREE.Color(0xbfe3f2);
let yaw = 0, pitch = 0; camera.rotation.order = 'YXZ';
const goTo = ([x, y, z, tx, ty, tz]) => { camera.position.set(x, y, z); yaw = Math.atan2(x - tx, z - tz); pitch = Math.atan2(ty - y, Math.hypot(tx - x, tz - z)); };
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

/** Loading picture: a bar and which part is being built. */
const tell = (part, what) => { $('part').textContent = what; $('bar').style.width = Math.round(part * 100) + '%'; return new Promise((r) => setTimeout(r, 20)); };
await tell(0.02, 'the plan');
const t0 = performance.now(), world = new World(), show = Q.get('prefab'), only = Q.get('mods') ? Q.get('mods').split(',') : null;
if (show) {
  world.run(plan([])); const names = show === '*' ? [...world.prefabs.keys()] : show.split(',').flatMap((n) => (n.endsWith('*') ? [...world.prefabs.keys()].filter((k) => k.startsWith(n.slice(0, -1))) : [n])), gap = +Q.get('gap') || 8, per = +Q.get('per') || 6;
  for (let i = -4; i < 5; i++) for (let j = -4; j < 5; j++) world.base(i * 16, j * 16).quad([i * 16, 0, j * 16 + 16], [i * 16 + 16, 0, j * 16 + 16], [i * 16 + 16, 0, j * 16], [i * 16, 0, j * 16], { t: 'sidewalk', c: 0xbab4a8 });
  names.forEach((n, i) => world.put(n, ((i % per) - (Math.min(per, names.length) - 1) / 2) * gap, 0, -Math.floor(i / per) * gap, +Q.get('ry') || 0));
  goTo([0, 6, 16, 0, 1.5, -4]);
} else {      // step by step, so the page can tell how far it is
  const steps = plan(only), NAMES = { water: 'the sea', roads: 'the streets', houses: 'the houses', towers: 'the towers', rail: 'the railway', sites: 'the building sites', trees: 'the climbing trees', park: 'the park', harbor: 'the harbour', bridges: 'the bridges', streets: 'lamps and benches', lobby: 'the tree house', cars: 'the cars', people: 'the monkeys', unflicker: 'the last touches' }; let seen = 0;
  for (let i = 0; i < steps.length; i++) { const now = performance.now(), name = NAMES[steps[i][0].split(':')[0]]; if (name && now - seen > 120) { await tell(i / steps.length * 0.6, name); seen = performance.now(); } world.run([steps[i]]); }
  goTo(SPOTS[0][1]); await tell(0.65, 'the paint');
}
const shotLight = Q.has('shot') ? 14.6 : undefined, look3 = { texSize: +Q.get('tex') || 512, aniso: 8, nearScale: Q.has('all') ? 99 : 1, holes: Q.has('holes'), noGrain: Q.has('nograin'), hour: Q.get('hour') ? +Q.get('hour') : shotLight, still: Q.has('shot') };
const tBuild = performance.now() - t0, view = buildCityView(scene, world, look3); view.renderer = renderer;
if (Q.get('cam')) goTo(Q.get('cam').split(',').map(Number));
if (Q.get('fov')) { camera.fov = +Q.get('fov'); camera.updateProjectionMatrix(); }
const drops = makeSplash(THREE, scene, view.material.uniforms);
$('load').remove(); if (world.errors) $('err').textContent = world.errors.join('\n');
if (world.missing.size) console.warn('missing prefabs: ' + [...world.missing].join(', '));

const keys = {}, el = renderer.domElement, shot = Q.has('nohud') || !!show, T = world.data.traffic, N = world.data.npcs, me = twoLevels((g) => makeWalker(world.boxes, () => [...(T ? T.getBoxes() : []), ...(N ? N.getBoxes() : []), ...(world.data.moving || []).flatMap((m) => m())], g), ground), portals = makeTeleporter(world.data.teleports || []);
let drag = null, playing = shot, eyeY = 0, lastSpace = -9, lastW = -9, dash = false, bob = 0, time = 0, n = 0, acc = 0, quality = 0;
const locked = () => document.pointerLockElement === el, look = (dx, dy) => { yaw -= dx * 0.0024; pitch = Math.max(-1.55, Math.min(1.55, pitch - dy * 0.0024)); };
const stand = ([x, y, z, tx, ty, tz]) => { me.p.flying = false; me.place(x, y, z); goTo([me.p.x, me.p.y + BODY.eye, me.p.z, tx, ty, tz]); eyeY = me.p.y; portals.arrived(); };
/** Through a portal: the picture is white for a moment, then clears softly. */
const white = $('white'), through = (t) => { white.style.transition = 'none'; white.style.opacity = 1; stand(t.to); void white.offsetWidth; requestAnimationFrame(() => requestAnimationFrame(() => { white.style.transition = 'opacity .7s ease-out'; white.style.opacity = 0; })); };
/** Sound starts with the first click (browsers ask for that). M = on / off. */
let ctx = null, master = null, scape = null, wind = null, fast = 0, past = [0, 0, 0], muted = false, stride = 0, lastX = 0, lastZ = 0, lean = 0, grip = []; const VOLUME = 0.7;
function sound() { if (shot) return; if (!ctx) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ctx = new A(); master = ctx.createGain(); master.gain.value = VOLUME; master.connect(ctx.destination); scape = makeSoundscape(world, createCitySounds(ctx, master)); scape.body = true; scape.onSplash = drops.at; startWind(loadWind(), ctx, master).then((f) => { wind = f; }); window.island.scape = scape; window.island.audio = ctx; } if (ctx.state !== 'running') ctx.resume().catch(() => {}); }
/** How fast the day goes: real (2 hours a day) or quick, to watch it. T = change. */
const PACE = [['Speed: normal', 1], ['Speed: fast', 60]]; let paceNow = 0;
function pace() { paceNow = 1 - paceNow; view.day.speed = PACE[paceNow][1]; const b = $('pace'); if (b) b.textContent = PACE[paceNow][0]; }
function mute() { muted = !muted; if (master) master.gain.setTargetAtTime(muted ? 0 : VOLUME, ctx.currentTime, 0.05); const b = $('snd'); if (b) b.textContent = 'Sound: ' + (muted ? 'off' : 'on'); }
/** This walker has no hands: feet, landings and walking into a wall stand in for them. */
function feet(dt, moving) {
  const P = me.p, v = Math.hypot(P.x - past[0], P.y - past[1], P.z - past[2]) / Math.max(dt, 1e-3); past = [P.x, P.y, P.z]; if (v < 80) fast += (v - fast) * Math.min(1, dt * 12);      // faster than that = a portal
  window.island.speed = fast; if (wind) wind(playing ? fast : 0); if (!scape) return; scape.update(dt, { x: camera.position.x, y: camera.position.y, z: camera.position.z, yaw }); if (!playing) return;
  const wet = scape.paddle('body', P.x, P.y, P.z, dt, 0, true); if (P.onGround && input.jump && !wet) scape.touch(P.x, P.y, P.z, 0, 1, 0, null, 2.2);      // you push yourself off
  if (P.onGround || !P.flying) scape.fall(P.x, P.y, P.z, P.onGround, P.vy, P.onGround ? 0 : me.below()); else scape.fall(P.x, P.y, P.z, false, 0, Infinity, true);
  const push = Math.hypot(input.x, input.z), went = Math.hypot(P.x - lastX, P.z - lastZ); lastX = P.x; lastZ = P.z; lean = push > 0.1 && went < dt * 0.6 ? lean + dt : 0;
  if (moving && !wet && went > dt * 0.6 && Math.floor(bob / Math.PI) !== stride) { stride = Math.floor(bob / Math.PI); scape.touch(P.x, P.y, P.z, 0, 1, 0, null, input.run ? 2.2 : 1.1, stride % 2 ? 1 : -1); }
  // pushing against a wall: both hands take hold of it, one after the other; walking away lets go
  if (lean > 0.06 && !grip.length && !(N && N.list.some((o) => Math.abs(o.x - P.x) < 1.2 && Math.abs(o.z - P.z) < 1.2 && Math.abs(o.y - P.y) < 2))) { const dx = input.x / push, dz = input.z / push; for (const k of [-1, 1]) { const at = [P.x + dx * 0.4 - dz * 0.25 * k, P.y + 1.2, P.z + dz * 0.4 + dx * 0.25 * k, -dx, 0, -dz, null, k]; grip.push(k); setTimeout(() => { if (grip.includes(k)) scape.stick(...at); }, k < 0 ? 0 : 110); } }
  if (grip.length && (push < 0.1 || went > dt * 1.5)) { for (const k of grip) scape.letGo(k); grip = []; }
}
function play() { sound(); playing = true; $('ui').hidden = true; $('cross').hidden = false; $('tip').hidden = false; try { const r = el.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch (e) { /* no mouse lock here: drag to look */ } }
function pause() { if (shot) return; playing = false; if (ctx) ctx.suspend().catch(() => {}); $('ui').hidden = false; $('cross').hidden = true; for (const k in keys) keys[k] = false; if (locked()) document.exitPointerLock(); }
addEventListener('keydown', (e) => {
  if (['Space', 'ArrowUp', 'ArrowDown', 'Tab'].includes(e.code)) e.preventDefault(); if (e.repeat) return; keys[e.code] = true; const now = performance.now() / 1000;
  if (e.code === 'Escape' || e.code === 'KeyE') { if (playing) pause(); else if (e.code === 'KeyE') play(); return; } if (!playing) return;
  if (e.code === 'KeyF' || (e.code === 'Space' && now - lastSpace < 0.3)) { me.p.flying = !me.p.flying; me.p.vy = 0; if (me.p.flying) me.p.y += 0.1; lastSpace = -9; } else if (e.code === 'Space') lastSpace = now;
  if (e.code === 'KeyM') mute(); if (e.code === 'KeyT') pace(); if (e.code === 'KeyW') { if (now - lastW < 0.3) dash = true; lastW = now; } if (e.code === 'KeyR') stand(WALK[0][1]);
});
addEventListener('keyup', (e) => { keys[e.code] = false; if (e.code === 'KeyW') dash = false; }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; dash = false; });
document.addEventListener('pointerlockchange', () => { if (!locked() && playing && !shot) pause(); });
addEventListener('mousemove', (e) => { if (locked()) look(e.movementX, e.movementY); else if (drag && playing) { look((e.clientX - drag[0]) * 1.8, (e.clientY - drag[1]) * 1.8); drag = [e.clientX, e.clientY]; } });
/** Mall: what the cross in the middle points at gets its name; a click chooses it or takes it off. */
const closet = world.data.lobby && world.data.lobby.closet, ahead = new THREE.Vector3();
function point() { if (!closet) return; closet.target = null; if (playing && camera.position.y < LOBBY.below) closet.aim(camera.position, camera.getWorldDirection(ahead)); }
let told = 0; function choose() { if (!closet || !closet.target) return; const s = closet.target, words = closet.choose(); world.data.lobby.pressed(s); if (scape) scape.touch(s.btn.x, s.btn.y + LOBBY.y, s.btn.z, 0, 1, 0, null, 2); if (words) { $('tip').textContent = words + (closet.bag.length && camera.position.y < LOBBY.y + 4.5 ? `  ·  Bag: ${closet.bag.length}, try it on upstairs at the mirror` : ''); clearTimeout(told); told = setTimeout(() => { $('tip').textContent = TIP; }, 5000); } }
el.addEventListener('mousedown', (e) => { if (!playing) return; if (e.button === 0 && locked()) choose(); drag = [e.clientX, e.clientY]; if (!locked() && !shot) play(); }); addEventListener('mouseup', () => { drag = null; });
if (!shot) {
  const ui = $('ui'); $('stat').hidden = false; ui.hidden = false; stand(WALK[0][1]);
  ui.innerHTML = '<h1>Jungle City</h1><button id="go">Play</button><p><b>Mouse</b> look &nbsp; <b>W A S D</b> walk &nbsp; <b>Space</b> jump<br><b>Shift</b> run &nbsp; <b>Space twice</b> or <b>F</b> fly, then <b>Space</b> up, <b>C</b> down<br><b>Esc</b> or <b>E</b> this menu &nbsp; <b>R</b> back to the lobby &nbsp; <b>M</b> sound &nbsp; <b>T</b> fast time<br>Walk into a glowing <b>portal</b> to travel &nbsp; <b>Click</b> press a button in the mall</p><button id="snd">Sound: on</button><h2>Time of day: <span id="now"></span></h2><div id="hours"></div><h2>Go to</h2><div id="spots"></div>';
  $('now').textContent = clockText(view.day.hour); $('go').onclick = () => play(); $('snd').onclick = mute;
  for (const [name, h] of [['Sunrise', 6.3], ['Morning', 9], ['Noon', 12.5], ['Afternoon', 16], ['Sunset', 18.8], ['Night', 22]]) { const q = document.createElement('button'); q.textContent = name; q.onclick = () => { view.day.set(h); play(); }; $('hours').append(q); }
  { const q = document.createElement('button'); q.id = 'pace'; q.onclick = pace; $('hours').append(q); q.textContent = PACE[0][0]; }
  for (const [name, c, fly] of WALK) { const q = document.createElement('button'); q.textContent = name; q.onclick = () => { if (fly) { goTo(c); Object.assign(me.p, { x: c[0], y: c[1] - BODY.eye, z: c[2], vy: 0, flying: true, onGround: false }); eyeY = me.p.y; portals.arrived(); } else stand(c); play(); }; $('spots').append(q); }
}
/** The lobby: hang on bars, climb walls with holds, bounce, slide. */
const holds = world.data.lobby ? makeHolds(world.data.lobby.grabs, LOBBY.y) : null, TIP = $('tip').textContent; let hung = false; if (holds) { holds.onGrab = (p) => scape && scape.touch(p[0], p[1] + 0.05, p[2], 0, 1, 0, null, 2); holds.onBounce = (x, y, z) => scape && scape.touch(x, y, z, 0, 1, 0, null, 2.4); }
const clock = new THREE.Clock(), car = { x: 0, y: 0, z: 0 }, input = { x: 0, y: 0, z: 0, jump: false, run: false };
function walk(dt) {
  const r = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0), s = Math.sin(yaw), c = Math.cos(yaw), P = me.p;
  input.x = r * c - f * s; input.z = -r * s - f * c; input.jump = !!keys.Space; input.y = (keys.Space ? 1 : 0) - (keys.KeyC ? 1 : 0); input.run = !!(keys.ShiftLeft || keys.ShiftRight || dash);
  if (playing) { if (holds) { holds.step(dt, me, input); if (holds.hanging !== hung) { hung = holds.hanging; $('tip').textContent = hung ? 'You are hanging!  W: next bar  ·  Space: let go' : TIP; } } else me.update(dt, input); } else if (!P.flying) me.update(dt, { x: 0, y: 0, z: 0 });
  if (lost(P.y)) stand(WALK[0][1]); else { const t = portals.step(dt, P.x, P.y, P.z); if (t) { through(t); if (scape) scape.portal(); } }
  eyeY += (P.y - eyeY) * (P.onGround && Math.abs(P.y - eyeY) < 0.8 ? Math.min(1, dt * 16) : 1);                 // steps feel smooth, falling stays exact
  const moving = playing && P.onGround && (r || f); bob += moving ? dt * (input.run ? 13 : 9) : 0; camera.position.set(P.x, eyeY + BODY.eye + (moving ? Math.sin(bob) * 0.025 : 0), P.z);
  feet(dt, moving);
  const fov = 70 + (input.run && (r || f) && playing ? 7 : 0); if (Math.abs(camera.fov - fov) > 0.05) { camera.fov += (fov - camera.fov) * Math.min(1, dt * 8); camera.updateProjectionMatrix(); }
  const nc = Math.max(0.1, Math.min(P.flying ? 2.5 : 0.45, me.clearance(camera.position.y) * 0.42)); if (Math.abs(nc - camera.near) > camera.near * 0.06) { camera.near = nc; camera.updateProjectionMatrix(); }      // far walls stop shimmering
  if (T) { car.x = P.x; car.y = P.y; car.z = P.z; T.setPlayer(car); } if (N) N.setPlayer(P);
}
/** Slow computer: first fewer pixels, then detail drawn less far away. */
let calm = 0, drops0 = 0;
function adapt(fps) { calm = fps > 57 ? calm + 1 : 0; if (fps < 34) drops0++; const q = fps < 34 ? Math.min(4, quality + 1) : calm > 15 && drops0 < 3 ? ((calm = 0), Math.max(0, Math.floor(quality - 1))) : quality; if (Math.floor(q) !== Math.floor(quality)) { const i = Math.floor(q); renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5) * [1, 0.85, 0.7, 0.7, 0.6][i]); renderer.setSize(innerWidth, innerHeight); if (!Q.has('all')) look3.nearScale = [1, 1, 0.85, 0.55, 0.35][i]; } quality = q; }
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05); time += dt; if (!shot) walk(dt);
  camera.rotation.set(pitch, yaw, 0); camera.updateMatrixWorld(); if (!shot) point(); view.update(time, dt, camera); drops.update(time); renderer.render(scene, camera);
  n++; acc += dt; if (acc > 1) { const fps = n / acc; if (!shot) { $('now').textContent = clockText(view.day.hour); $('stat').textContent = clockText(view.day.hour) + ' · ' + Math.round(fps) + ' fps' + (me.p.flying ? ' · flying' : ''); if (time > 4) adapt(fps); } n = 0; acc = 0; }
  window.__frames = (window.__frames || 0) + 1;
}
renderer.setAnimationLoop(frame);
window.island = { materialAt: makeMaterialAt(world), me, stand, WALK, keys, play, pause, world, view, camera, goTo, renderer, scene, SPOTS, holds, closet, choose };
window.__info = () => ({ errors: world.errors || [], missing: [...world.missing], draws: renderer.info.render.calls, tris: renderer.info.render.triangles, buildMs: Math.round(tBuild), ...Object.fromEntries(Object.entries(view.timing).map(([k, x]) => [k, Math.round(x)])), total: world.boxes.length, stats: world.stats });
