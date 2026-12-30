// Lobby rendering: the monkey clubhouse. Soft wooden room (painted plank textures, no image files),
// practice course, tutorial signs, 3D map table of the island, mirror, settings buttons, portal arch.
// About 30 draw calls; the city is hidden while you are here.

import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { unitBox, propMaterial } from '../render/cityMaterials.js';
import { createPortal } from '../render/portal.js';
import { buildJungle, buildTrees } from '../render/jungle.js';
import { drawCityMap } from './mapBoard.js';
import { outline } from './cityGen.js';
import { pressedButton } from './lobbyLayout.js';

const _m = new THREE.Matrix4(), _c = new THREE.Color();

function boxes(items, mat) {
  const mesh = new THREE.InstancedMesh(unitBox(true), mat, items.length);
  items.forEach((b, i) => {
    _m.makeScale(b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z);
    _m.setPosition((b.min.x + b.max.x) / 2, b.min.y, (b.min.z + b.max.z) / 2);
    mesh.setMatrixAt(i, _m); mesh.setColorAt(i, _c.setHex(b.color));
  });
  mesh.computeBoundingSphere();
  return mesh;
}

function canvasTex(w, h, draw, repeat) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}
const rnd = (() => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();

/** Wooden planks: boards of slightly different warm browns, soft grooves, wood grain, nail dots. */
function planks(g, w, h, base = [176, 122, 74], boards = 8, vertical = false) {
  const bw = (vertical ? w : h) / boards;
  for (let i = 0; i < boards; i++) {
    const k = 0.88 + rnd() * 0.22, col = `rgb(${base.map((v) => Math.min(255, Math.round(v * k))).join(',')})`;
    const r = vertical ? [i * bw, 0, bw, h] : [0, i * bw, w, bw];
    g.fillStyle = col; g.fillRect(...r);
    g.globalAlpha = 0.12; g.strokeStyle = '#5a3418'; g.lineWidth = 2;   // grain
    for (let j = 0; j < 6; j++) {
      g.beginPath();
      const o = (j + 0.5) / 6 * bw, ph = rnd() * 6;
      for (let t = 0; t <= 1.001; t += 0.05) {
        const a = t * (vertical ? h : w), d = o + Math.sin(ph + t * 9) * 3;
        if (vertical) (t ? g.lineTo(r[0] + d, a) : g.moveTo(r[0] + d, a)); else (t ? g.lineTo(a, r[1] + d) : g.moveTo(a, r[1] + d));
      }
      g.stroke();
    }
    g.globalAlpha = 0.45; g.fillStyle = '#4a2a12';   // groove
    if (vertical) g.fillRect(r[0], 0, 3, h); else g.fillRect(0, r[1], w, 3);
    g.globalAlpha = 0.6; g.fillStyle = '#3b2412';     // nails
    for (const t of [0.08, 0.92]) for (const q of [0.3, 0.7]) {
      g.beginPath();
      if (vertical) g.arc(r[0] + q * bw, t * h, 3, 0, 7); else g.arc(t * w, r[1] + q * bw, 3, 0, 7);
      g.fill();
    }
    g.globalAlpha = 1;
  }
}

/** A painted window: sky, sea, the long island with its tower in the distance, palm leaves in front. */
function windowView(g, w, h) {
  const sky = g.createLinearGradient(0, 0, 0, h * 0.62);
  sky.addColorStop(0, '#2f86e0'); sky.addColorStop(1, '#cfeaff');
  g.fillStyle = sky; g.fillRect(0, 0, w, h);
  g.fillStyle = '#ffffff';
  for (const [cx, cy, s] of [[0.2, 0.18, 1], [0.7, 0.12, 0.8], [0.88, 0.3, 0.6]]) for (let k = 0; k < 4; k++) { g.beginPath(); g.arc((cx + k * 0.035 * s) * w, (cy + (k % 2) * 0.02) * h, 0.045 * s * w, 0, 7); g.fill(); }
  g.fillStyle = '#1f9be0'; g.fillRect(0, h * 0.62, w, h);
  g.fillStyle = '#f2d79b'; g.fillRect(w * 0.08, h * 0.6, w * 0.84, h * 0.035);
  for (let i = 0; i < 26; i++) {   // skyline: low in the west (left), a mountain of towers in the east (right)
    const x = w * (0.1 + i * 0.031), t = i / 25, bh = h * (0.03 + t * t * 0.2 + rnd() * 0.03);
    g.fillStyle = ['#f07b5a', '#3fb6b2', '#f4c542', '#5aa9e6', '#a98fd8', '#7fb0d9'][i % 6];
    g.fillRect(x, h * 0.6 - bh, w * 0.026, bh);
  }
  g.fillStyle = '#6fb3e8'; g.fillRect(w * 0.83, h * 0.6 - h * 0.36, w * 0.035, h * 0.36);   // the giant tower
  g.fillStyle = '#4fae3a'; g.beginPath(); g.arc(w * 0.847, h * 0.24, w * 0.04, 0, 7); g.fill();
  g.fillStyle = '#3f9a34';   // palm leaves around the frame
  for (const [x, y, a] of [[0, 0, 0.6], [w, 0, 2.5], [0, h, -0.6], [w, h, -2.5]]) for (let k = -2; k <= 2; k++) {
    g.save(); g.translate(x, y); g.rotate(a + k * 0.28); g.beginPath(); g.ellipse(w * 0.16, 0, w * 0.17, h * 0.035, 0, 0, 7); g.fill(); g.restore();
  }
  g.lineWidth = w * 0.045; g.strokeStyle = '#7d5230'; g.strokeRect(0, 0, w, h);   // frame + cross bars
  g.lineWidth = w * 0.02; g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.moveTo(0, h * 0.45); g.lineTo(w, h * 0.45); g.stroke();
}

/** Wooden sign board: rounded plank, big bold text with an outline, accent stripe. */
function signTexture(lines, accent, w, h) {
  const W = 1024, H = Math.round(1024 * h / w);
  return canvasTex(W, H, (g) => {
    const r = Math.min(W, H) * 0.12;
    g.fillStyle = '#2a170a'; g.beginPath(); g.roundRect(0, 0, W, H, r); g.fill();
    g.save(); g.beginPath(); g.roundRect(10, 10, W - 20, H - 20, r * 0.85); g.clip();
    planks(g, W, H, [196, 140, 86], Math.max(2, Math.round(H / 110)));
    g.restore();
    g.fillStyle = accent; g.fillRect(28, H - 34, W - 56, 12);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const n = lines.length, big = Math.min(H / (n + 0.6) * 0.95, 150);
    lines.forEach((t, i) => {
      const size = i === 0 ? big : big * 0.62;
      g.font = `900 ${Math.round(size)}px system-ui, sans-serif`;
      let s = size;
      while (g.measureText(t).width > W * 0.9 && s > 10) { s -= 4; g.font = `900 ${Math.round(s)}px system-ui, sans-serif`; }
      const y = n === 1 ? H / 2 - 6 : H * (0.36 + i * 0.36 / (n - 0.5));
      g.lineJoin = 'round'; g.lineWidth = s * 0.16; g.strokeStyle = '#2a170a'; g.strokeText(t, W / 2, y);
      g.fillStyle = i === 0 ? '#fff6dc' : accent; g.fillText(t, W / 2, y);
    });
  });
}

function card(c) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(c.w, c.h), new THREE.MeshBasicMaterial({ map: signTexture(c.lines, c.accent, c.w, c.h), fog: false }));
  mesh.position.set(c.x, c.y, c.z);
  mesh.rotation.y = c.yaw;
  return mesh;
}

/** The island in miniature on the map table (about 1 : 150). */
function miniIsland(city, table) {
  const g = new THREE.Group();
  const S = city.shape, span = (S.A + S.beach) * 2 + 30, k = (table.w - 0.5) / span;
  g.position.set(table.x, table.y + 0.01, table.z);
  g.scale.set(k, k, k);
  const flat = (pts, color, y) => {
    const sh = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)));
    const m = new THREE.Mesh(new THREE.ShapeGeometry(sh, 2).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color, emissive: 0x222222 }));
    m.position.y = y; g.add(m);
  };
  const sea = new THREE.Mesh(new THREE.PlaneGeometry((table.w - 0.2) / k, (table.d - 0.2) / k).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x2aa7e8, emissive: 0x0a3050 }));
  g.add(sea);
  flat(outline(S, S.beach), 0xf2d79b, 0.4);
  flat(outline(S, 10), 0x6cc04a, 0.8);
  for (const it of city.islets) { const m = new THREE.Mesh(new THREE.CircleGeometry(it.r, 24).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0xf2d79b })); m.position.set(it.x, 0.4, it.z); g.add(m); }
  // streets + blocks (ground slabs), buildings (their own colors), trees as green dots
  const ground = city.slabs.filter((s) => s.y0 === 0 && (s.x1 - s.x0) * (s.z1 - s.z0) > 30);
  const gm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), new THREE.MeshLambertMaterial({ color: 0xffffff }), ground.length);
  ground.forEach((s, i) => { _m.makeScale(s.x1 - s.x0, 1.2, s.z1 - s.z0); _m.setPosition((s.x0 + s.x1) / 2, 0.9, (s.z0 + s.z1) / 2); gm.setMatrixAt(i, _m); gm.setColorAt(i, _c.setHex(s.color)); });
  g.add(gm);
  const bm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x1a1a1a }), city.buildings.length);
  city.buildings.forEach((b, i) => { _m.makeScale(b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z); _m.setPosition((b.min.x + b.max.x) / 2, b.min.y + 1.5, (b.min.z + b.max.z) / 2); bm.setMatrixAt(i, _m); bm.setColorAt(i, _c.setHex(b.color)); });
  g.add(bm);
  const trees = city.trees.filter((t, i) => t.kind !== 'fern' && t.kind !== 'rock' && t.kind !== 'bush' && i % 2 === 0);
  const tm = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ color: 0x3f9a34 }), trees.length);
  trees.forEach((t, i) => { _m.makeScale(3, 3, 3); _m.setPosition(t.x, t.y + 4, t.z); tm.setMatrixAt(i, _m); });
  g.add(tm);
  // pins: where you arrive, the giant tower
  const pin = (x, y, z, color, h) => {
    const p = new THREE.Mesh(new THREE.ConeGeometry(5, h, 10).rotateX(Math.PI).translate(0, h / 2, 0), new THREE.MeshBasicMaterial({ color }));
    p.position.set(x, y, z); g.add(p);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(7, 12, 8), new THREE.MeshBasicMaterial({ color }));
    ball.position.set(x, y + h + 4, z); g.add(ball);
  };
  if (city.spawn) pin(city.spawn.x, city.spawn.y + 2, city.spawn.z, 0xff4f7a, 40);
  const T = city.landmarks.tower;
  if (T) pin(T.x, T.h + 2, T.z, 0xffd23f, 30);
  return g;
}

export function buildLobbyView(scene, lobby, city, cfg = {}) {
  const group = new THREE.Group();
  scene.add(group);
  const B = lobby.bounds, W = B.x1 - B.x0, D = B.z1 - B.z0, cx = (B.x0 + B.x1) / 2, cz = (B.z0 + B.z1) / 2;
  const lit = (opts) => new THREE.MeshLambertMaterial({ emissive: 0x3a2a1a, ...opts });   // warm indoor glow so no wall is gloomy

  // solid pieces + small decorations (soft rounded boxes, like the city)
  const solid = boxes(lobby.parts, propMaterial()); group.add(solid);
  const small = boxes(lobby.deco, propMaterial()); group.add(small);

  // floor, walls, ceiling: painted wood
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2), lit({ map: canvasTex(1024, 1024, (g, w, h) => planks(g, w, h, [184, 126, 76], 8), [W / 6, D / 6]) }));
  floor.position.set(cx, 0.012, cz); group.add(floor);
  const wallTex = canvasTex(1024, 1024, (g, w, h) => {
    planks(g, w, h, [150, 100, 60], 10, true);
    g.fillStyle = 'rgba(70,40,18,0.55)'; g.fillRect(0, h * 0.62, w, h * 0.05);   // chair rail
    g.fillStyle = 'rgba(255,230,180,0.08)'; g.fillRect(0, 0, w, h * 0.62);
  }, [1, 1]);
  const wallMat = lit({ map: wallTex });
  for (const [x, z, ry, len] of [[B.x0 + 0.21, cz, Math.PI / 2, D], [B.x1 - 0.21, cz, -Math.PI / 2, D], [cx, B.z0 + 0.21, 0, W], [cx, B.z1 - 0.21, Math.PI, W]]) {
    const t = wallTex.clone(); t.repeat.set(len / 7, B.H / 7); t.needsUpdate = true;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(len, B.H), wallMat.clone()); m.material.map = t;
    m.position.set(x, B.H / 2, z); m.rotation.y = ry; group.add(m);
  }
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, D).rotateX(Math.PI / 2), lit({ map: canvasTex(512, 512, (g, w, h) => planks(g, w, h, [120, 80, 48], 6), [W / 8, D / 8]) }));
  ceil.position.set(cx, B.H - 0.01, cz); group.add(ceil);

  // painted windows with the island in the distance (south + west walls, up high)
  const winTex = canvasTex(512, 512, windowView);
  const wins = [[B.x0 + 0.24, 9.5, cz - 14, Math.PI / 2], [B.x0 + 0.24, 9.5, cz + 2, Math.PI / 2], [cx - 12, 9, B.z1 - 0.24, Math.PI], [cx + 12, 9, B.z1 - 0.24, Math.PI], [cx, 9, B.z1 - 0.24, Math.PI]];
  const win = new THREE.InstancedMesh(new THREE.PlaneGeometry(5, 5), new THREE.MeshBasicMaterial({ map: winTex, fog: false }), wins.length);
  wins.forEach(([x, y, z, ry], i) => { _m.makeRotationY(ry); _m.setPosition(x, y, z); win.setMatrixAt(i, _m); });
  group.add(win);

  // lanterns hanging from the beams (warm glow), with a cord
  const lampGeo = new THREE.CylinderGeometry(0.32, 0.26, 0.7, 10);
  const lamps = new THREE.InstancedMesh(lampGeo, new THREE.MeshBasicMaterial({ color: 0xffd98a, fog: false }), lobby.lamps.length);
  const caps = new THREE.InstancedMesh(new THREE.ConeGeometry(0.42, 0.3, 10), new THREE.MeshLambertMaterial({ color: 0x6e4526 }), lobby.lamps.length);
  lobby.lamps.forEach((l, i) => { _m.makeTranslation(l.x, l.y, l.z); lamps.setMatrixAt(i, _m); _m.makeTranslation(l.x, l.y + 0.5, l.z); caps.setMatrixAt(i, _m); });
  group.add(lamps, caps);
  buildJungle(group, { vines: lobby.vines, ropes: [...lobby.ropes, ...lobby.lamps.map((l) => [l.x, B.H - 1.3, l.z, l.x, l.y + 0.6, l.z])], tires: lobby.tires });
  buildTrees(group, lobby.trees);

  // signs
  for (const c of lobby.cards) group.add(card(c));

  // map table: the island in 3D + the flat map on the wall behind it
  group.add(miniIsland(city, lobby.table));
  const bd = lobby.board;
  const board = new THREE.Mesh(new THREE.PlaneGeometry(bd.w, bd.h), new THREE.MeshBasicMaterial({ map: drawCityMap(city), fog: false }));
  board.rotation.y = Math.PI / 2; board.position.set(bd.x + 0.2, bd.y + bd.h / 2, bd.z);
  group.add(board);

  // mirror (only drawn when you are near it: it costs a second picture of the room)
  const mr = lobby.mirror;
  let mirror = null;
  if (cfg.mirror !== false) {
    mirror = new Reflector(new THREE.PlaneGeometry(mr.w, mr.h), { textureWidth: 512, textureHeight: 736, color: 0xc8d4dc, clipBias: 0.003 });
    mirror.rotation.y = Math.PI / 2;
    mirror.position.set(mr.x + 0.2, mr.y + mr.h / 2, mr.z);
    group.add(mirror);
  }

  // settings buttons: big round caps on posts + a label above each
  const settings = loadSettings();
  const btnMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 0.22, 20), new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x333333 }), lobby.buttons.length);
  const labels = lobby.buttons.map((b) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.5), new THREE.MeshBasicMaterial({ fog: false }));
    m.rotation.y = Math.PI / 2; m.position.set(b.x - 0.4, b.y + 0.75, b.z);
    group.add(m);
    return m;
  });
  const hooks = {};
  const state = { sound: settings.sound, buzz: settings.buzz, hud: true };
  const LEVEL = ['OFF', 'LOW', 'HIGH'];
  function paintButtons() {
    lobby.buttons.forEach((b, i) => {
      const on = b.id === 'hud' ? state.hud : state[b.id] > 0;
      _m.makeScale(b.r, 1, b.r); _m.setPosition(b.x, b.y + 0.11 - (pressed[b.id] ? 0.07 : 0), b.z);
      btnMesh.setMatrixAt(i, _m); btnMesh.setColorAt(i, _c.setHex(on ? 0x5fd35a : 0xe0453a));
      const txt = b.id === 'hud' ? `HUD ${state.hud ? 'ON' : 'OFF'}` : `${b.id === 'sound' ? 'SOUND' : 'BUZZ'} ${LEVEL[state[b.id]]}`;
      const old = labels[i].material.map;
      labels[i].material.map = signTexture([txt], on ? '#5fd35a' : '#e0453a', 1.4, 0.5);
      labels[i].material.needsUpdate = true;
      if (old) old.dispose();
    });
    btnMesh.instanceMatrix.needsUpdate = true; if (btnMesh.instanceColor) btnMesh.instanceColor.needsUpdate = true;
  }
  const pressed = {};
  paintButtons();
  group.add(btnMesh);
  applySettings(state, cfg);

  function press(id, hand) {
    if (id === 'sound' || id === 'buzz') state[id] = (state[id] + 2) % 3;   // HIGH → LOW → OFF → HIGH
    else if (id === 'hud') { state.hud = !state.hud; if (hooks.toggleHud) hooks.toggleHud(); }
    applySettings(state, cfg);
    saveSettings(state);
    if (hooks.pulse) hooks.pulse(hand, 0.6, 60);
  }

  const portal = createPortal(group, lobby.portal, 'CITY →', [0x5fd35a, 0x2f86e0]);
  return {
    group,
    setHooks(h) { Object.assign(hooks, h); },
    update(t, p, hands) {
      portal.update(t);
      if (mirror) mirror.visible = !!p && Math.abs(p.x - mr.x) < 12 && Math.abs(p.z - mr.z) < 9;
      if (!hands) return;
      let changed = false;
      for (const b of lobby.buttons) {
        const now = hands.some((h) => pressedButton([b], h) === b.id);
        if (now && !pressed[b.id]) { press(b.id, hands.findIndex((h) => pressedButton([b], h) === b.id)); changed = true; }
        if (now !== !!pressed[b.id]) changed = true;
        pressed[b.id] = now;
      }
      if (changed) paintButtons();
    },
  };
}

// --- settings that live in the lobby (sound, buzz); kept between visits (localStorage) ---
const KEY = 'skylineSwing.lobbySettings';
function loadSettings() {
  try { const s = JSON.parse(localStorage.getItem(KEY) || '{}'); return { sound: [0, 1, 2].includes(s.sound) ? s.sound : 2, buzz: [0, 1, 2].includes(s.buzz) ? s.buzz : 2 }; } catch { return { sound: 2, buzz: 2 }; }
}
function saveSettings(s) { try { localStorage.setItem(KEY, JSON.stringify({ sound: s.sound, buzz: s.buzz })); } catch { /* private mode */ } }
function applySettings(s, cfg) {
  const root = cfg.root;
  if (!root) return;
  if (root._baseVolume === undefined) { root._baseVolume = root.audioVolume; root._baseHaptics = root.hapticsStrength; }
  root.audioVolume = root._baseVolume * [0, 0.45, 1][s.sound];
  root.hapticsStrength = root._baseHaptics * [0, 0.5, 1][s.buzz];
}
