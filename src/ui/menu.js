// The menu board you see: a rounded wooden board with a warm painted front, leaves on its corners and a rope handle.
// The rules (where it is, throwing, pressing) are in menuCore.js and menuPages.js; this file draws and listens to the hands.
// Closed it costs nothing. Open: 5 to 7 draw calls; the picture is only painted again when something on it changes.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createMenu, openMenu, stepMenu, rayOnBoard, onBoard, onHandle, handAtHandle, handleY, grab, letGo, drop, isOpen, triggerIsOurs } from './menuCore.js';
import { setZoom, setWorld, whereYouAre, lookAt, toPoint, inArea, dragStart, dragTo, dragEnd } from './mapCore.js';
import { paintMap, createWorldPicture } from './mapPicture.js';
import { PICTURE } from './weaponList.js';
import { parts, partAt, press, takes, turnTo, toPicture, NOTE, W, H } from './menuPages.js';

const COL = { cream: '#fff3d6', cream2: '#ffe3ad', ink: '#4a2c17', soft: '#8a6242', row: '#ffffff', leaf: '#4fae4a', leafDark: '#2f8a3f', yellow: '#ffc93c', blue: '#3f97d6', groove: '#e9cf9f' };
const FONT = '"Arial Rounded MT Bold", ui-rounded, "Nunito", "Roboto", "Segoe UI", sans-serif';

function roundedShape(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s;
}
/** One colour per point with soft light from above and the front painted in: always bright and readable, also at night. */
function painted(geo, hex) {
  const g = geo.index ? geo.toNonIndexed() : geo, c = new THREE.Color(hex), N = g.attributes.normal, n = N.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const k = 0.68 + 0.36 * Math.max(0, N.getX(i) * -0.2 + N.getY(i) * 0.72 + N.getZ(i) * 0.66) - 0.14 * Math.max(0, -N.getY(i)); a[i * 3] = c.r * k; a[i * 3 + 1] = c.g * k; a[i * 3 + 2] = c.b * k; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); g.deleteAttribute('normal'); return g;
}
function leaf(len, wide) {
  const g = new THREE.SphereGeometry(0.5, 10, 8); g.scale(wide, len, 0.016); g.translate(0, len / 2, 0); return g;
}

function buildFrame(C) {
  const out = [], add = (g, hex) => out.push(painted(g, hex)), edge = 0.028;
  const wood = new THREE.ExtrudeGeometry(roundedShape(C.width + edge * 2 - 0.02, C.height + edge * 2 - 0.02, 0.055), { depth: 0.012, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 4, curveSegments: 10 });
  wood.translate(0, 0, -0.026); add(wood, 0xb9793f);
  // two ropes hold the handle, a round wooden bar with metal caps like the monkey's cuffs
  const hy = handleY(C), top = -C.height / 2 - 0.02, long = top - hy;
  for (const s of [-1, 1]) {
    const rope = new THREE.CylinderGeometry(0.0075, 0.0075, long, 8); rope.translate(s * C.handleLength * 0.36, hy + long / 2, -0.012); add(rope, 0xe0bd84);
    const cap = new THREE.CapsuleGeometry(0.0235, 0.02, 5, 12); cap.rotateZ(Math.PI / 2); cap.translate(s * (C.handleLength / 2 - 0.01), hy, -0.012); add(cap, 0x7d8fa3);
  }
  const bar = new THREE.CapsuleGeometry(0.019, C.handleLength - 0.05, 6, 12); bar.rotateZ(Math.PI / 2); bar.translate(0, hy, -0.012); add(bar, 0xc98544);
  // leaves on two corners
  for (const [x, y, a, l, w, hex] of [[-1, 1, 0.95, 0.12, 0.05, 0x4fae4a], [-1, 1, 1.75, 0.1, 0.045, 0x2f8a3f], [-1, 1, 0.2, 0.1, 0.045, 0x3c9c45], [1, 1, -0.95, 0.1, 0.045, 0x4fae4a], [1, 1, -0.1, 0.085, 0.04, 0x2f8a3f]]) {
    const g = leaf(l, w); g.rotateZ(a); g.translate(x * (C.width / 2 + 0.005), y * (C.height / 2 + 0.008), 0.006); add(g, hex);
  }
  const g = mergeGeometries(out); out.forEach((o) => o.dispose()); return g;
}

function buildFront(C) {
  const g = new THREE.ShapeGeometry(roundedShape(C.width, C.height, 0.045), 10), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / C.width + 0.5, p.getY(i) / C.height + 0.5);
  return g;
}

function paint(c, list, s, note, map, picture, photos, toast) {
  const box = (x, y, w, h, r, fill) => { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  const text = (t, x, y, size, color, align = 'left') => { c.font = `bold ${size}px ${FONT}`; c.textAlign = align; c.textBaseline = 'middle'; c.fillStyle = color; c.fillText(t, x, y); };
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, COL.cream); g.addColorStop(1, COL.cream2); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.globalAlpha = 0.12; c.fillStyle = COL.leafDark;   // big quiet leaves behind everything
  for (const [x, y, a, l] of [[1090, 760, -0.6, 330], [1150, 700, -1.2, 300], [30, 780, 0.8, 260]]) { c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.ellipse(0, -l / 2, l * 0.2, l / 2, 0, 0, 7); c.fill(); c.restore(); }
  c.globalAlpha = 1; if (note) text(note, W / 2, 460, 92, COL.soft, 'center');
  for (const p of list) {
    const my = p.y + p.h / 2;
    if (p.type === 'tab') {
      box(p.x, p.y + 8, p.w, p.h, 40, p.on ? '#d99a1c' : '#7a4f2c'); box(p.x, p.y, p.w, p.h - 4, 40, p.on ? COL.yellow : '#a8713f'); text(p.label, p.x + p.w / 2, my, 44, p.on ? COL.ink : '#fff3d6', 'center'); continue;
    }
    if (p.type === 'close') {   // a round red button with a fat white X
      const x = p.x + p.w / 2, r = p.w / 2 - 4, q = r * 0.36; for (const [y, f] of [[my + 6, '#a82a35'], [my - 2, '#ff5a5f']]) { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
      c.strokeStyle = '#ffffff'; c.lineWidth = 17; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - q, my - 2 - q); c.lineTo(x + q, my - 2 + q); c.moveTo(x + q, my - 2 - q); c.lineTo(x - q, my - 2 + q); c.stroke(); continue;
    }
    if (p.type === 'weapon') {
      box(p.x, p.y + 6, p.w, p.h - 6, 28, '#e3c48c'); box(p.x, p.y, p.w, p.h - 6, 28, '#fffaf0'); const { i } = p.weapon, { w, h, columns } = PICTURE;
      if (photos) c.drawImage(photos, (i % columns) * w, Math.floor(i / columns) * h, w, h, p.x + 7, p.y + 8, 188, 117.5);
const cut = p.label.lastIndexOf(' '), mx = p.x + p.w / 2; c.font = `bold 32px ${FONT}`; const size = Math.min(32, Math.floor(32 * (p.w - 16) / c.measureText(p.label).width));
      if (size >= 28 || cut < 0) text(p.label, mx, p.y + 151, Math.max(20, size), COL.ink, 'center'); else { text(p.label.slice(0, cut), mx, p.y + 137, 28, COL.ink, 'center'); text(p.label.slice(cut + 1), mx, p.y + 163, 28, COL.ink, 'center'); }   // long names: two lines, always big enough to read
      continue;
    }
    if (p.type === 'map') { box(p.x - 8, p.y - 8, p.w + 16, p.h + 16, 40, '#a8713f'); if (picture) paintMap(c, map, picture); else box(p.x, p.y, p.w, p.h, 34, COL.groove); continue; }
    if (p.type === 'button') { box(p.x, p.y + 8, p.w, p.h - 8, 34, '#2a6fa6'); box(p.x, p.y, p.w, p.h - 8, 34, COL.blue); if (p.small) { const cut = p.label.lastIndexOf(' '); const z = p.w < 150 ? 27 : 36; text(p.label.slice(0, cut), p.x + p.w / 2, my - 3 - z * 0.58, z, '#ffffff', 'center'); text(p.label.slice(cut + 1), p.x + p.w / 2, my - 3 + z * 0.58, z, '#ffffff', 'center'); } else text(p.label, p.x + p.w / 2, my - 2, p.label.length > 1 ? 46 : 84, '#ffffff', 'center'); continue; }
    box(p.x, p.y, p.w, p.h, Math.min(34, p.h / 2), 'rgba(255,255,255,0.62)'); text(p.label, p.x + 30, p.note ? my - 18 : my + 2, 46, COL.ink); if (p.note) text(p.note, p.x + 30, my + 28, 27, COL.soft);
    const v = s[p.id];
    if (p.type === 'choice') { for (const o of p.options) { const on = v === o.value; box(o.x, my - 40, o.w, 80, 38, on ? COL.yellow : '#e3c48c'); text(o.label, o.x + o.w / 2, my + 2, 44, on ? COL.ink : COL.soft, 'center'); } continue; }
    if (p.type === 'slider') {
      const x = p.from + (p.to - p.from) * v; box(p.from - 18, my - 18, p.to - p.from + 36, 36, 18, COL.groove); if (v > 0) box(p.from - 18, my - 18, x - p.from + 36, 36, 18, COL.leaf);
      c.fillStyle = 'rgba(74,44,23,0.25)'; const r = Math.min(33, p.h / 2 - 5); c.beginPath(); c.arc(x, my + 5, r, 0, 7); c.fill(); c.fillStyle = COL.yellow; c.beginPath(); c.arc(x, my, r, 0, 7); c.fill();
      text(v > 0 ? Math.round(v * 100) + '%' : 'Off', p.x + p.w - 22, my + 2, 44, COL.soft, 'right');
    } else {
      const x = p.x + p.w - 190; box(x, my - 36, 158, 72, 36, v ? COL.leaf : '#c9b593'); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(v ? x + 122 : x + 36, my, 29, 0, 7); c.fill(); text(v ? 'On' : 'Off', x - 26, my + 2, 44, COL.soft, 'right');
    }
  }
  if (toast) { c.font = `bold 44px ${FONT}`; const long = c.measureText(toast).width, size = Math.min(44, 44 * (W - 170) / long), w = long * size / 44 + 90, x = Math.min(700, W - 40 - w / 2); box(x - w / 2, 640, w, 96, 48, COL.ink); text(toast, x, 690, size, '#fff3d6', 'center'); }
}

/**
 * hooks: { click(), open(), land(), pulse(side, strength, ms), changed(id, settings), save(settings) }
 * hooks.spawn(name): gives you this weapon (true = done). Left out while the weapons are not in the game: the page says so.
 * settings: the object from settings.js; the menu writes into it.
 * sounds: the volume groups that can be heard now (settings.js heard()).
 * map: from mapCore.js; mapPicture(): the world's picture (mapPicture.js), asked for once, by prepare() or the first time the board is there; it is drawn a little in every picture of the game.
 */
export function createMenuBoard(scene, hands, C, settings, hooks, map, mapPicture, sounds) {
  // everything is built and placed on a board 0.74 m wide; big = how much bigger it really is
  const big = C.width / 0.74, B = { ...C, width: 0.74, height: C.height / big, handleDrop: C.handleDrop / big, handleLength: C.handleLength / big };
  const m = createMenu(), root = new THREE.Group(), canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d'), tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const frame = new THREE.Mesh(buildFrame(B), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false }));
  const front = new THREE.Mesh(buildFront(B), new THREE.MeshBasicMaterial({ map: tex, fog: false, toneMapped: false }));
  // the part you point at glows: one soft rounded box, never a new picture
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { size: { value: new THREE.Vector2(1, 1) }, r: { value: 0.024 } },
    vertexShader: 'varying vec2 u; void main(){ u = uv - 0.5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec2 u; uniform vec2 size; uniform float r; void main(){ vec2 q = abs(u) * size - size * 0.5 + r; float d = length(max(q, 0.0)) - r; float a = 1.0 - smoothstep(-0.002, 0.0, d); gl_FragColor = vec4(1.0, 0.95, 0.6, a * (0.22 + 0.7 * smoothstep(-0.009, -0.004, d))); }' }));
  glow.position.z = 0.003; glow.renderOrder = 1;
  const dots = hands.map(() => { const d = new THREE.Mesh(new THREE.CircleGeometry(0.0085, 20), new THREE.MeshBasicMaterial({ color: 0xe4572e, fog: false, toneMapped: false })); d.position.z = 0.006; return d; });
  // you on the map: a white and blue arrow of its own, so the picture is not painted again while you fly
  const arrow = (size, color, z) => { const s = new THREE.Shape(); s.moveTo(0, size); s.quadraticCurveTo(size * 0.55, -size * 0.2, size * 0.75, -size * 0.8); s.quadraticCurveTo(0, -size * 0.35, -size * 0.75, -size * 0.8); s.quadraticCurveTo(-size * 0.55, -size * 0.2, 0, size); const a = new THREE.Mesh(new THREE.ShapeGeometry(s, 6), new THREE.MeshBasicMaterial({ color, fog: false, toneMapped: false })); a.position.z = z; return a; };
  const you = new THREE.Group(), seen = new THREE.Mesh(new THREE.CircleGeometry(0.085, 20, Math.PI / 2 - 0.55, 1.1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false,   // the fan in front of you: where you look
    vertexShader: 'varying float d; void main(){ d = length(position.xy) / 0.085; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying float d; void main(){ gl_FragColor = vec4(1.0, 1.0, 1.0, 0.75 * (1.0 - d)); }' }));
  seen.position.z = 0.0025; seen.renderOrder = 1; you.add(seen, arrow(0.03, 0xffffff, 0.003), arrow(0.0215, 0x1f74e0, 0.0045));
  root.add(frame, front, glow, you, ...dots); root.visible = false; scene.add(root); root.traverse((o) => { o.frustumCulled = false; });

  let picture = null, coming = false, fresh = 0, photos = null, asked = false, arms = { group: 'guns', page: 0 }, set = { group: 'sound', sounds }, toast = '', toastFor = 0, page = 'map', list = parts(page, false, arms, set), dirty = true, wait = 0, over = -1, overPart = null, unsaved = false;
  const slide = [null, null], taken = [false, false], gripWas = [false, false], began = [false, false], use = [false, false], hits = [null, null], local = [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }], holder = { p: null, q: null }, me = { x: 0, y: 0, z: 0 }, here = {}, _at = {};

  /** The world's picture: for the big city its plan is loaded first. */
  const prepare = () => {
    if (picture || coming) return; coming = true; const p = mapPicture(); if (!p.plan) { picture = p; return; }
    p.plan.then((plan) => { setWorld(map, plan); picture = createWorldPicture(plan.boxes, plan.range, plan); goHere(); dirty = true; }, () => { coming = false; });
  };
  const goHere = () => { whereYouAre(map, me.x, me.y, me.z, here); lookAt(map, here.x, here.z); };
  const relist = () => { list = parts(page, !!map.mark, arms, set); };
  const say = (t) => { toast = t; toastFor = 2.2; dirty = true; };
  function photosPlease() {   // the 50 pictures are only fetched when you first open the page
    if (asked) return; asked = true; const img = new Image(); img.onload = () => { photos = img; dirty = true; }; img.onerror = () => { asked = false; }; img.src = PICTURE.url;
  }
  function act(part, x) {
    const was = { ...settings }, r = press(part, x, settings, list);
    if (r.page && r.page !== page) { page = r.page; if (page === 'weapons') hooks.arms?.(); toast = ''; dirty = true; if (page === 'map') goHere(); relist(); }
    if (r.group && r.group !== set.group) { set.group = r.group; toast = ''; dirty = true; relist(); }
    if (r.arms) { arms = turnTo(arms, r.arms); dirty = true; relist(); }
    if (r.weapon) { if (!hooks.spawn) say('Weapons come into the game soon'); else if (hooks.spawn(r.weapon.name)) say(r.weapon.title + ': take it with Grip'); }
    if (r.map) {
      if (r.map === 'zoomIn' || r.map === 'zoomOut') setZoom(map, map.step + (r.map === 'zoomIn' ? 1 : -1)); else if (r.map === 'findMe') { goHere(); if (here.away) say('You are in the lobby'); } else if (r.map === 'unmark') map.mark = null;
      dirty = true; relist();
    }
    if (r.set) for (const id of r.set) if (settings[id] !== was[id]) { dirty = unsaved = true; hooks.changed(id, settings); }
  }
  const keep = () => { if (unsaved) { unsaved = false; hooks.save(settings); } };

  /** It falls down by itself, a little away from you. to = that direction. */
  function fall(to, origin, vel) { const k = C.dropPush, l = Math.hypot(to.x, to.z) || 1; drop(m, { x: vel.x + to.x / l * k, y: vel.y + k * 0.6, z: vel.z + to.z / l * k }, origin, C); slide[0] = slide[1] = map.drag = overPart = null; keep(); }

  /** Y / B: opens it in front of you; open already: it drops by itself. room = free metres ahead. */
  function button(eye, look, origin, vel, room) {
    if (isOpen(m)) { fall(look, origin, vel); return; }
    if (m.mode === 'falling') m.mode = 'closed';
    openMenu(m, eye, look, C, room); hooks.open(); me.x = origin.x + eye.x; me.y = origin.y; me.z = origin.z + eye.z; goHere(); if (page === 'map') dirty = true;
  }

  /**
   * Before the webs are fired. busy[i] = this hand has a web on (its Trigger and Grip belong to the web).
   * Sets use[i] = the menu has this hand: no web may be shot with it. A Trigger that was pressed on the board belongs to it until it is let go:
   * else the gun in your hand would fire when the board falls away, or when your hand slips off it.
   */
  function input(origin, vel, busy) {
    over = -1; for (let i = 0; i < 2; i++) use[i] = triggerIsOurs(began, i, hands[i]);
    if (!isOpen(m)) { slide[0] = slide[1] = null; map.drag = null; taken[0] = taken[1] = false; for (let i = 0; i < 2; i++) gripWas[i] = hands[i].gripDown; overPart = null; return; }
    let part = null;
    for (let i = 0; i < 2; i++) {
      const h = hands[i], gripNew = h.gripDown && !gripWas[i], o = local[i]; gripWas[i] = h.gripDown; hits[i] = null; if (!h.gripDown) taken[i] = false;
      if (!h.connected || busy[i]) { if (slide[i]?.type === 'map') map.drag = null; else if (slide[i]) keep(); slide[i] = null; if (m.hand === i) { letGo(m, origin, vel, C); keep(); } continue; }
      if (m.hand === i) {
        use[i] = true; if (h.gripDown) continue;
        hooks.pulse(h.side, 0.3, 20); letGo(m, origin, vel, C); keep(); if (!isOpen(m)) return; continue;
      }
      o.x = h.aimOrigin.x - origin.x; o.y = h.aimOrigin.y - origin.y; o.z = h.aimOrigin.z - origin.z;
      const hit = rayOnBoard(m, o, h.aimDir), board = onBoard(hit, C), touch = handAtHandle(m, h.gripPos, C), handle = touch || onHandle(hit, C);   // a hand at the handle takes it, wherever it points
      if (gripNew && handle && m.hand < 0 && m.size === 1) { slide[i] = null; if (map.drag) map.drag = null; grab(m, i, { p: h.gripPos, q: h.turn }, C); taken[i] = use[i] = true; hooks.pulse(h.side, 0.5, 30); hooks.click(); continue; }
      if (slide[i]?.type === 'map') {
        use[i] = true; const at = hit && toPicture(hit, C);
        if (h.triggerDown) { if (at && dragTo(map, at.x, at.y)) dirty = true; }
        else { slide[i] = null; if (dragEnd(map)) { hooks.click(); hooks.pulse(h.side, 0.5, 30); dirty = true; relist(); } }
      } else if (slide[i]) { use[i] = true; if (h.triggerDown && hit) act(slide[i], toPicture(hit, C).x); if (!h.triggerDown) { slide[i] = null; hooks.click(); keep(); } }
      if (!board && !handle) continue;
      use[i] = true; if (!board) continue;
      triggerIsOurs(began, i, h, true); hits[i] = hit; const at = toPicture(hit, C), p = partAt(list, at.x, at.y); if (p) { part = p; over = i; }
      if (h.triggerPressed && p?.type === 'map') { if (!map.drag) { dragStart(map, at.x, at.y); slide[i] = p; } }
      else if (h.triggerPressed && p?.type === 'close') { hooks.click(); hooks.pulse(h.side, 0.5, 30); fall(h.aimDir, origin, vel); return; }   // (this hand still belongs to the menu in this picture: no web)
      else if (h.triggerPressed && p && takes(p, at.x)) { hooks.click(); hooks.pulse(h.side, C.buzz, 15); act(p, at.x); if (p.type === 'slider') slide[i] = p; else keep(); }
    }
    if (part !== overPart && part && (!overPart || part.id !== overPart.id)) hooks.pulse(hands[over].side, C.buzz * 0.4, 8);
    overPart = part;
  }

  /** After the movement: where the board is now. origin = the rig as it is drawn, head / look = your head in it and where it looks. */
  function update(dt, origin, floorAt, head, look) {
    me.x = origin.x + head.x; me.y = origin.y; me.z = origin.z + head.z;
    if (picture?.work() && page === 'map' && (fresh -= dt) <= 0) { fresh = 0.2; dirty = true; }   // the map fills up while you look
    if (m.mode === 'closed') { if (root.visible) root.visible = false; return; }
    if (m.hand >= 0) { holder.p = hands[m.hand].gripPos; holder.q = hands[m.hand].turn; }
    const e = stepMenu(m, dt, m.hand >= 0 ? holder : null, floorAt, C); if (e === 'landed') hooks.land();
    const w = m.mode === 'falling'; root.visible = m.mode !== 'closed'; root.scale.setScalar(Math.max(0.001, m.size * m.fit * big));
    root.position.set(m.p.x + (w ? 0 : origin.x), m.p.y + (w ? 0 : origin.y), m.p.z + (w ? 0 : origin.z)); root.quaternion.set(m.q.x, m.q.y, m.q.z, m.q.w);
    for (let i = 0; i < 2; i++) { const on = isOpen(m) && !!hits[i]; dots[i].visible = on; if (on) { dots[i].position.x = hits[i].x / big; dots[i].position.y = hits[i].y / big; } }
    whereYouAre(map, me.x, me.y, me.z, here); you.visible = page === 'map' && !here.away && inArea(toPoint(map, here.x, here.z, _at, here.y), 14);
    if (you.visible) { you.position.set((_at.x / W - 0.5) * B.width, (0.5 - _at.y / H) * B.height, 0); you.rotation.z = Math.atan2(-look.x, -look.z); }
    glow.visible = isOpen(m) && !!overPart && overPart.type !== 'map';
    if (glow.visible) { const p = overPart, kx = B.width / W, ky = B.height / H; glow.material.uniforms.r.value = p.type === 'close' ? p.h * ky / 2 : 0.024; glow.scale.set(p.w * kx, p.h * ky, 1); glow.material.uniforms.size.value.set(p.w * kx, p.h * ky); glow.position.x = (p.x + p.w / 2 - W / 2) * kx; glow.position.y = (H / 2 - p.y - p.h / 2) * ky; }
    if (toast && (toastFor -= dt) <= 0) { toast = ''; dirty = true; }
    if (page === 'weapons') photosPlease();
    wait -= dt; if (dirty && wait <= 0) { dirty = false; wait = 0.05; if (!picture) prepare(); paint(ctx, list, settings, NOTE[page], map, picture, photos, toast); tex.needsUpdate = true; }   // while you slide: at most 20 pictures a second
  }
  /** The hand that holds the board, or -1 (its Grip must not also hold a wall). */
  return { state: m, root, use, button, input, update, prepare, get hand() { return m.hand; }, get page() { return page; }, isOpen: () => isOpen(m) };
}
