// Web visuals: rope ribbon (a thin flat strip that always faces your eyes, so it reads well in VR;
// sags when slack, straight + brighter + thinner when tight; bends round every corner the rope wraps),
// anchor splat, aim reticle, and a quick "miss" strand that retracts. All pre-allocated, no per-frame
// allocation. One draw call per web.

import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { MAX_WRAPS } from '../physics/ropeWrap.js';
import { createWebShot } from './webShot.js';
import { createAimMark } from './aimMark.js';
import { createWebHang } from './webHang.js';
import { cordWide, webMaterial, webStrip, layStrip, NET_LIFT } from './webLook.js';

const SEG = 28;                       // samples on the free (swinging) part of the rope
const HAND_PTS = 5;                   // the web inside the fist: loose end (3), middle of the fist, where it leaves the fist
const MAXP = HAND_PTS + SEG + 1 + MAX_WRAPS + 1;  // + every wrap corner + the anchor
const W_THIN = 0.007;                 // v57 (user: "thin, not heavy and fat")
const W_SLACK = 0.028, W_TIGHT = 0.018; // ribbon width (m)
const C_SLACK = new THREE.Color(0xd8d8d8), C_TIGHT = new THREE.Color(0xffffff);
const MISS_TIME = 0.18;
const DROP_SEG = 10;                  // v30: points on a let-go (falling) web

const _h = { x: 0, y: 0, z: 0 };

export function createWebViews(scene) {
  const slim = CONFIG.features?.webSlim && CONFIG.features.webComic && !CONFIG.v27Mode ? CONFIG.featureValues.webSlim : null;   // v80: a thinner web
  const toon = CONFIG.features?.webToon && !CONFIG.v27Mode ? { ...CONFIG.featureValues.webToon, ...(CONFIG.features.webComic ? CONFIG.featureValues.webComic : null), ...slim } : null;   // v71: round, braided, shaded webs
  const make = () => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MAXP * 2 * 3), 3));
    const idx = [];
    for (let k = 0; k < MAXP - 1; k++) { const a = 2 * k; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    geo.setIndex(idx);
    const line = toon ? webStrip(scene, MAXP, webMaterial(toon, toon.toonPitch)) : new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xf0f0f0, side: THREE.DoubleSide }));
    line.frustumCulled = false; line.visible = false;
    line.userData.pts = new Float32Array(MAXP * 3);
    if (!toon) scene.add(line);

    const splat = new THREE.Mesh(new THREE.IcosahedronGeometry(0.18, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    splat.visible = false;
    scene.add(splat);

    const reticle = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0x5cff8a, fog: false, depthTest: false }));
    reticle.renderOrder = 10; reticle.visible = false;
    scene.add(reticle);

    const missGeo = new THREE.BufferGeometry();
    missGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
    const miss = toon ? webStrip(scene, 2, webMaterial(toon)) : new THREE.Line(missGeo, new THREE.LineBasicMaterial({ color: 0xbbbbbb }));
    miss.frustumCulled = false; miss.visible = false;
    if (!toon) scene.add(miss);

    // v30: a web let go by a pull falls away and fades (its stuck end stays, the free end drops)
    const dropGeo = new THREE.BufferGeometry();
    dropGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((DROP_SEG + 1) * 3), 3));
    const drop = new THREE.Line(dropGeo, new THREE.LineBasicMaterial({ color: 0xf0f0f0, transparent: true, opacity: 1 }));
    drop.frustumCulled = false; drop.visible = false;
    scene.add(drop);
    // v68 pullSharp: the web that comes off your hand in a pull: the same ribbon, it whips loose toward the wall, thins and fades
    const off = toon ? webStrip(scene, MAXP, webMaterial(toon, toon.toonPitch)) : new THREE.Mesh(geo.clone(), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, transparent: true, forceSinglePass: true, depthWrite: false }));
    off.frustumCulled = false; off.visible = false; off.userData.pts = new Float32Array(MAXP * 3);
    if (!toon) scene.add(off);
    return { off, offT: 1, offTime: 1, line, splat, reticle, miss, age: 0, missT: 0, missDir: new THREE.Vector3(),
      drop, dropT: 1, dropTime: 1, dropA: new THREE.Vector3(), dropH: new THREE.Vector3() };
  };
  const views = [make(), make()], seen = [null, null];
  // v64 webShow: net, strands and pulse (webShot.js)
  const S0 = CONFIG.featureValues.webSwish;
  const show = CONFIG.features?.webShow && CONFIG.features?.webSwish && !CONFIG.v27Mode ? createWebShot(scene, { ...CONFIG.featureValues.webShow, ...slim, showFly: (d) => Math.min(S0.swishFlyMax, d / S0.swishSpeed) }, toon) : null;

  const on = (name) => CONFIG.features?.[name] && !CONFIG.v27Mode;
  const mark = on('aimMark') ? createAimMark(scene, CONFIG.featureValues.aimMark, on('markTwin') ? CONFIG.featureValues.markTwin : null) : null, H = CONFIG.featureValues.webHang, hang = on('webHang') && toon ? createWebHang(scene, H, toon) : null;   // v77
  const lastEye = { x: 0, y: 0, z: 0 };
  /** v77: you let go of web w by yourself: it stays hanging on the building. False: not switched on (the old falling line). */
  function showHang(w, hand) { if (!hang) return false; hang.drop(w.visualAnchor, w.normal, hand, lastEye); return true; }

  /** v30: the web of hand i was let go by a pull: it falls from `hand` and fades over `time` s. */
  function showDrop(i, anchor, hand, time = 0.7) {
    const v = views[i];
    v.dropT = 0; v.dropTime = time;
    v.dropA.set(anchor.x, anchor.y, anchor.z); v.dropH.set(hand.x, hand.y, hand.z);
  }

  /** v68: the web of hand i came off it in a pull: it whips loose from `hand` and fades within `time` s. */
  function showOff(i, anchor, hand, time) {
    const v = views[i]; v.offT = 0; v.offTime = time;
    v.dropA.set(anchor.x, anchor.y, anchor.z); v.dropH.set(hand.x, hand.y, hand.z);
  }

  /** Start the retracting miss strand for hand i. */
  function showMiss(i, dir) {
    views[i].missT = MISS_TIME;
    views[i].missDir.set(dir.x, dir.y, dir.z);
  }

  /**
   * webs[i], hands[i], handWorld[i] = {x,y,z} world hand pos, targets[i] = hit or null (aim preview),
   * eye = camera world position (to size the reticle). holds[i] (optional) = { on, pts: 5 world points as
   * 15 numbers } = how the monkey's fist holds the web (playerModel.js); the rope then starts at the fist.
   */
  function update(dt, webs, handWorld, targets, eye, holds = null) {
    lastEye.x = eye.x; lastEye.y = eye.y; lastEye.z = eye.z; if (hang) hang.update(dt, eye); let edge = -1;
    for (let i = 0; i < 2; i++) {
      const v = views[i], w = webs[i], hold = holds && holds[i].on ? holds[i].pts : null;
      let h = handWorld[i];
      v.age = w.active ? v.age + dt : 0;

      // Rope
      v.line.visible = v.splat.visible = w.active;
      if (w.active) {
        if (hold) { _h.x = hold[12]; _h.y = hold[13]; _h.z = hold[14]; h = _h; }
        const ax = w.visualAnchor.x, ay = w.visualAnchor.y, az = w.visualAnchor.z;
        // free part: hand → last wrap corner (or the web spot)
        const nw = w.nWraps || 0, end = nw > 0 ? w.wraps[nw - 1].p : w.visualAnchor;
        const dx = end.x - h.x, dy = end.y - h.y, dz = end.z - h.z;
        const d = Math.hypot(dx, dy, dz);
        const honest = CONFIG.features?.trueWeb && !CONFIG.v27Mode;   // v57: always a thin straight line
        const sag = honest || w.taut ? 0 : Math.min(4, Math.max(0, w.length - d) * CONFIG.webSag + 0.05 * d * CONFIG.webSag);
        const pts = v.line.userData.pts;
        // v61 webSwish (user 7:04 "they got like the swish thing … when it's attaching it's keeping things straight"): it flies out
        // as a curl and pulls straight. Only drawn: the web holds you from the first moment.
        const S = CONFIG.features?.webSwish && !CONFIG.v27Mode && !w.onWeapon ? CONFIG.featureValues.webSwish : null;
        const fly = S ? Math.min(S.swishFlyMax, d / S.swishSpeed) : CONFIG.webShootTime;   // s until it reaches the wall
        const out = fly > 0 ? Math.min(1, v.age / fly) : 1, curl = S && v.age < S.swishTime ? Math.min(S.swishSize, d * 0.03) * (1 - v.age / S.swishTime) ** 2 : 0;
        const hl = Math.hypot(dx, dz) || 1, sx = -dz / hl, sz = dx / hl, ux = -dx * dy / hl / d, uy = hl / d, uz = -dz * dy / hl / d;   // sideways / up, across the web
        v.splat.visible = out >= 1 && !show;
        if (show) show.held(i, w, h, dx, dy, dz, d, v.age, out, Math.hypot(ax - eye.x, ay - eye.y, az - eye.z), eye);
        // v77: a web that goes tight shivers for a moment, like a plucked string
        if (hang) { v.felt = v.felt ?? 0; if (w.tension > v.felt + 12) { v.shiver = Math.min(1, (w.tension - v.felt) / 30); v.shiverT = 0; } v.felt += (w.tension - v.felt) * Math.min(1, dt * 5); v.shiverT = (v.shiverT ?? 9) + dt; }
        const shake = hang && v.shiverT < H.trembleTime * 3 ? d * H.trembleWide * v.shiver * Math.exp(-v.shiverT / H.trembleTime) * Math.sin(v.shiverT * H.trembleSpeed) : 0;
        let n = 0;
        if (hold) for (; n < HAND_PTS; n++) { pts[3 * n] = hold[3 * n]; pts[3 * n + 1] = hold[3 * n + 1]; pts[3 * n + 2] = hold[3 * n + 2]; }
        for (let k = hold ? 1 : 0; k <= SEG; k++, n++) {
          const t = k / SEG * out, a = curl > 0 ? S.swishTurns * 6.283 * t * d / 20 - v.age * S.swishSpin : 0, c = curl > 0 ? curl * Math.min(1, t * d / 2) * (out < 1 ? 1 : Math.min(1, (1 - t) * 6)) : 0, p = Math.sin(a) * c + shake * Math.sin(Math.PI * t), q = Math.cos(a) * c;
          pts[3 * n] = h.x + dx * t + sx * p + ux * q; pts[3 * n + 1] = h.y + dy * t - sag * 4 * t * (1 - t) + uy * q; pts[3 * n + 2] = h.z + dz * t + sz * p + uz * q;
        }
        // still part, lying against the buildings: corner → corner → web spot
        for (let k = nw - 2; k >= -1 && out >= 1; k--, n++) {
          const q = k >= 0 ? w.wraps[k].p : w.visualAnchor;
          pts[3 * n] = q.x; pts[3 * n + 1] = q.y; pts[3 * n + 2] = q.z;
        }
        if (toon && show && show.views[i].stuck && !w.onWeapon) {   // v71: the web ends in the knot of the star, not behind it
          const s = show.views[i].size * NET_LIFT + 0.04, m = nw ? n - 1 : 0;
          for (let k = m; k < n; k++) { const f = nw ? s : s * (k / (n - 1)) ** 2; pts[3 * k] += w.normal.x * f; pts[3 * k + 1] += w.normal.y * f; pts[3 * k + 2] += w.normal.z * f; }
        }
        const tight = w.taut ? 1 : 0;
        ribbon(v.line, pts, n, eye, honest ? W_THIN * (w.onWeapon ? 0.6 : 1) : W_SLACK + (W_TIGHT - W_SLACK) * tight, show ? show.pulseAt(v.age, d) : -1);
        if (!toon) v.line.material.color.copy(C_SLACK).lerp(C_TIGHT, tight);
        v.splat.position.set(ax, ay, az);
      } else { v.felt = 0; v.shiverT = 9; if (show) { if (hang && v.hung) { show.views[i].net.visible = false; v.hung = false; } show.free(i, dt); } }

      // Aim reticle (only when this hand has no web)
      const tg = targets[i];
      if (mark && mark.update(i, dt, w.active && !w.onWeapon ? null : tg, eye)) edge = i;
      v.reticle.visible = !mark && !w.active && !!tg;
      if (v.reticle.visible) {
        v.reticle.position.set(tg.point.x, tg.point.y, tg.point.z);
        const de = Math.hypot(tg.point.x - eye.x, tg.point.y - eye.y, tg.point.z - eye.z);
        v.reticle.scale.setScalar(Math.max(0.04, de * 0.008));
      }

      // Miss strand: shoots out then retracts
      if (v.missT > 0) {
        v.missT -= dt;
        const f = Math.max(0, v.missT / MISS_TIME);
        const L = CONFIG.webMaxRange * 0.5 * Math.sin(f * Math.PI);
        const p = v.miss.geometry.attributes.position;
        if (!toon) { p.setXYZ(0, h.x, h.y, h.z); p.setXYZ(1, h.x + v.missDir.x * L, h.y + v.missDir.y * L, h.z + v.missDir.z * L); }
        if (toon) { const q = v.miss.userData.pts; q[0] = h.x; q[1] = h.y; q[2] = h.z; q[3] = h.x + v.missDir.x * L; q[4] = h.y + v.missDir.y * L; q[5] = h.z + v.missDir.z * L; layStrip(v.miss, q, 2, eye, (k, e) => toon.toonTail * Math.max(1, e * 0.07)); }
        p.needsUpdate = true;
        v.miss.visible = true;
      } else v.miss.visible = false;

      // v68: the web that came off your hand in a pull
      v.off.visible = v.offT < v.offTime;
      if (v.off.visible) {
        const f = v.offT / v.offTime, A = v.dropA, H = v.dropH;
        if (f < 0.4) H.set(h.x, h.y, h.z);   // it slips off the hand, then you fly away from it
        const dx = A.x - H.x, dy = A.y - H.y, dz = A.z - H.z, d = Math.hypot(dx, dy, dz) || 1, hl = Math.hypot(dx, dz) || 1;
        const sx = -dz / hl, sz = dx / hl, ux = -dx * dy / hl / d, uy = hl / d, uz = -dz * dy / hl / d, from = 0.05 + 0.45 * f * f, wave = Math.min(0.5, d * 0.03) * Math.min(1, f * 3), pts = v.off.userData.pts;
        for (let k = 0; k <= SEG; k++) {   // k = 0: the loose end, SEG: on the wall
          const t = k / SEG, q = from + (1 - from) * t, a = t * 9 - f * 7, c = wave * (1 - t) * (1 - t), p = Math.sin(a) * c, u = Math.cos(a) * c - c;
          pts[3 * k] = H.x + dx * q + sx * p + ux * u; pts[3 * k + 1] = H.y + dy * q + uy * u; pts[3 * k + 2] = H.z + dz * q + sz * p + uz * u;
        }
        ribbon(v.off, pts, SEG + 1, eye, W_THIN * (toon ? 1.6 : 3) * (1 - 0.7 * f));   // thicker for this moment, so you see it go
        if (toon) v.off.material.uniforms.opacity.value = 1 - f * f; else v.off.material.opacity = 1 - f * f;
        v.offT += dt;
      }

      // Dropped web (v30): free end falls under gravity, the strand sags and fades out
      if (v.dropT < v.dropTime) {
        v.dropT += dt;
        const f = Math.min(1, v.dropT / v.dropTime), fall = 0.5 * 9.8 * v.dropT * v.dropT;
        const p = v.drop.geometry.attributes.position, A = v.dropA, H = v.dropH;
        for (let k = 0; k <= DROP_SEG; k++) {
          const t = k / DROP_SEG;   // 0 = stuck end, 1 = free end
          p.setXYZ(k, A.x + (H.x - A.x) * t, A.y + (H.y - A.y) * t - fall * t * t - 1.5 * f * 4 * t * (1 - t), A.z + (H.z - A.z) * t);
        }
        p.needsUpdate = true;
        v.drop.material.opacity = 1 - f;
        v.drop.visible = f < 1;
      } else v.drop.visible = false;
    }
    if (mark) { for (let i = 0; i < 2; i++) seen[i] = webs[i].active && !webs[i].onWeapon ? null : targets[i]; mark.together(dt, seen, eye); }   // v100
    return edge;   // v77: the hand whose mark just caught a building's edge (a light tick in that hand), -1 = none
  }

  /** Fill a camera-facing strip through pts[0..n-1] (width wd); unused quads collapse to nothing. */
  function ribbon(mesh, pts, n, eye, wd, pulse = -1) {   // pulse 0…1: a thicker bead there (v64)
    if (toon) return layStrip(mesh, pts, n, eye, (j, e) => cordWide(toon, e) * wd / W_THIN * (toon.comicNet ? Math.min(1, 0.35 + j * 0.33) : 1) * (pulse >= 0 ? 1 + (toon.slimPulse ?? 2) * Math.exp(-(((j / (n - 1) - pulse) / 0.05) ** 2)) : 1));
    const p = mesh.geometry.attributes.position, a = p.array, hw = wd / 2;
    for (let k = 0; k < MAXP; k++) {
      const j = Math.min(k, n - 1), i0 = Math.max(0, j - 1), i1 = Math.min(n - 1, j + 1);
      const x = pts[3 * j], y = pts[3 * j + 1], z = pts[3 * j + 2];
      const tx = pts[3 * i1] - pts[3 * i0], ty = pts[3 * i1 + 1] - pts[3 * i0 + 1], tz = pts[3 * i1 + 2] - pts[3 * i0 + 2];
      const ex = eye.x - x, ey = eye.y - y, ez = eye.z - z;
      let sx = ty * ez - tz * ey, sy = tz * ex - tx * ez, sz = tx * ey - ty * ex;
      const sl = Math.hypot(sx, sy, sz) || 1;
      // a little wider far away, so a 60 m web stays visible (about 1.5 px minimum)
      const f = hw * Math.max(1, Math.hypot(ex, ey, ez) * 0.04) * (pulse >= 0 ? 1 + 4 * Math.exp(-(((j / (n - 1) - pulse) / 0.05) ** 2)) : 1) / sl;
      sx *= f; sy *= f; sz *= f;
      a[6 * k] = x - sx; a[6 * k + 1] = y - sy; a[6 * k + 2] = z - sz;
      a[6 * k + 3] = x + sx; a[6 * k + 4] = y + sy; a[6 * k + 5] = z + sz;
    }
    p.needsUpdate = true;
  }

  return { update, showMiss, showDrop, showOff, showHang: (i, w, hand) => { const ok = showHang(w, hand); views[i].hung = ok; return ok; }, mark, hang };
}
