// v64 (switch webShow; user: "make the web look cooler when it's getting out"): the show round a web shot. Visual only, no physics.
//  1. a small net flies at the tip, opening and spinning;
//  2. two extra strands twist round the web on the way out and melt into it;
//  3. the net slaps flat onto the wall as a spider web, with a small bounce; it stays while you hold and fades after you let go;
//  4. a bright pulse runs back down the web to your hand (drawn by webs.js: pulseAt).
// Everything is allocated once: 2 draw calls per hand.

import * as THREE from 'three';
import { webMaterial, webStrip, layStrip, toonNet, netSize } from './webLook.js';

const SEG = 24, SPOKES = 9, RINGS = 4;

/** A spider web, about 1 m in radius, in the XY plane, its middle pulled out toward +Z (so it also shows on a wall you see from the side): thin strips, uneven on purpose, threads sagging between the spokes. */
function netGeometry(seed) {
  let r = seed; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  const pos = [], idx = [], lift = (x, y) => 0.55 * Math.max(0, 1 - Math.hypot(x, y)) ** 2;
  const strip = (ax, ay, bx, by, wd) => {
    const l = Math.hypot(bx - ax, by - ay) || 1, x = -(by - ay) / l * wd, y = (bx - ax) / l * wd, o = pos.length / 3;
    const za = lift(ax, ay), zb = lift(bx, by); pos.push(ax - x, ay - y, za, ax + x, ay + y, za, bx - x, by - y, zb, bx + x, by + y, zb); idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
  };
  const sp = []; for (let k = 0; k < SPOKES; k++) sp.push([(k + (rnd() - 0.5) * 0.45) / SPOKES * Math.PI * 2, 0.75 + rnd() * 0.45]);
  for (const [a, l] of sp) strip(0, 0, Math.cos(a) * l, Math.sin(a) * l, 0.022);
  for (let q = 1; q <= RINGS; q++) for (let k = 0; k < SPOKES; k++) {
    const [a, la] = sp[k], [b0, lb] = sp[(k + 1) % SPOKES], b = k === SPOKES - 1 ? b0 + Math.PI * 2 : b0, f = q / (RINGS + 0.6), m = (a + b) / 2, rm = f * (la + lb) / 2 * 0.8;
    const x = Math.cos(m) * rm, y = Math.sin(m) * rm;
    strip(Math.cos(a) * la * f, Math.sin(a) * la * f, x, y, 0.015); strip(x, y, Math.cos(b) * lb * f, Math.sin(b) * lb * f, 0.015);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); return g;
}

export function createWebShot(scene, cfg, toon = null) {   // toon: v71 webToon values = round shaded threads
  const Z = new THREE.Vector3(0, 0, 1), dir = new THREE.Vector3(), spin = new THREE.Quaternion();
  const make = (k) => {
    const net = toon ? new THREE.Mesh(toon.comicNet ? toonNet(7919 + 104729 * k, 8, 3, 1.35) : toonNet(7919 + 104729 * k), webMaterial(toon)) : new THREE.Mesh(netGeometry(7919 + 104729 * k), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, forceSinglePass: true, side: THREE.DoubleSide, depthWrite: false }));
    net.visible = false; net.frustumCulled = false; scene.add(net);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SEG * 2 * 2 * 3), 3));
    const strands = toon ? webStrip(scene, SEG + 1, webMaterial(toon), 2) : new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false }));
    strands.visible = false; strands.frustumCulled = false; if (!toon) scene.add(strands);
    return { net, strands, gone: 1e9, stuck: false, size: 1, turn: 0 };
  };
  const views = [make(0), make(1)];

  /** Hand i holds a web: h = hand, (dx, dy, dz) = hand to web end, d = its length, age = s since the shot, out = share it has flown (1 = there), eyeD = m from your eyes to the spot. */
  const fade = (m, o) => { if (toon) m.material.uniforms.opacity.value = o; else m.material.opacity = o; };
  const wideStrand = (k, e) => toon.toonTail * Math.max(1, e * 0.07) * Math.min(1, 0.25 + k / 5, 0.2 + (SEG - k) / 5);   // thin at both ends
  function held(i, w, h, dx, dy, dz, d, age, out, eyeD, eye) {
    const v = views[i], flew = Math.max(0, age - cfg.showFly(d)), a = w.visualAnchor;
    v.gone = 0; v.quick = !!w.onWeapon;
    v.net.visible = true; fade(v.net, 1);
    if (out < 1) {                                       // flying: a small net at the tip, opening and spinning
      dir.set(dx, dy, dz).divideScalar(d || 1);
      v.turn = age * cfg.showSpin; v.stuck = false;
      v.net.position.set(h.x + dx * out, h.y + dy * out, h.z + dz * out);
      v.net.quaternion.setFromUnitVectors(Z, dir).multiply(spin.setFromAxisAngle(Z, v.turn));
      v.net.scale.setScalar(cfg.showTip * (0.25 + 0.75 * out) * Math.max(1, d * out * 0.09));
    } else {                                             // on the wall: slaps flat, a little too big, then settles
      if (!v.stuck || w.onWeapon) { v.stuck = true;   // (on a weapon it gets smaller as that comes to you)
        v.size = toon ? netSize(toon, eyeD) * (w.net ?? 1) : Math.min(cfg.showNetMax, Math.max(cfg.showNet, eyeD * 0.07)); }
      dir.set(w.normal.x, w.normal.y, w.normal.z); if (dir.lengthSq() < 0.5) dir.set(0, 1, 0);
      const t = Math.min(1, flew / cfg.showSlap), grow = 1 - (1 - t) ** 3 + 0.35 * Math.sin(t * Math.PI) * (1 - t * 0.5);
      v.net.position.set(a.x + dir.x * 0.04, a.y + dir.y * 0.04, a.z + dir.z * 0.04);
      v.net.quaternion.setFromUnitVectors(Z, dir).multiply(spin.setFromAxisAngle(Z, v.turn));
      v.net.scale.setScalar(v.size * (0.35 + 0.65 * grow));
    }
    // the two strands: wide and twisting at first, melting into the web
    const left = 1 - age / cfg.showStrands;
    v.strands.visible = left > 0;
    if (left > 0) {
      const hl = Math.hypot(dx, dz) || 1, sx = -dz / hl, sz = dx / hl, ux = -dx * dy / hl / d, uy = hl / d, uz = -dz * dy / hl / d;
      const p = v.strands.geometry.attributes.position, b = toon ? v.strands.userData.pts : p.array, r = Math.min(cfg.showWide, d * 0.05) * left * left;
      for (let q = 0, o = 0; q < 2; q++) { if (toon) o = 0; for (let k = 0; k < (toon ? SEG + 1 : SEG); k++) for (let e = 0; e < (toon ? 1 : 2); e++, o += 3) {
        const t = (k + e) / SEG * out, c = r * Math.sin(Math.PI * (toon ? t / out : Math.min(1, t / out * 0.94 + 0.06))), f = cfg.showTwist * t * d / 20 * 6.283 - age * cfg.showSpin + q * Math.PI, m = Math.sin(f) * c, n = Math.cos(f) * c;
        b[o] = h.x + dx * t + sx * m + ux * n; b[o + 1] = h.y + dy * t + uy * n; b[o + 2] = h.z + dz * t + sz * m + uz * n;
      } if (toon) layStrip(v.strands, b, SEG + 1, eye, wideStrand, q); }
      p.needsUpdate = true; fade(v.strands, Math.min(1, left * 1.6));
    }
  }
  /** Hand i holds no web: the net on the wall fades. */
  function free(i, dt) {
    const v = views[i]; v.strands.visible = false; if (!v.net.visible) return;
    v.gone += dt; const f = 1 - v.gone / cfg.showFade; if (f <= 0 || !v.stuck || v.quick) {   // v86: no star left hanging in the air where a weapon was
      v.net.visible = false; return; }
    fade(v.net, f);
  }
  /** Where the bright pulse is on the web: 1 = at the wall … 0 = at your hand; -1 = none. */
  function pulseAt(age, d) { const t = (age - cfg.showFly(d)) / cfg.showPulse; return t >= 0 && t <= 1 ? 1 - t : -1; }
  return { held, free, pulseAt, views };
}
