// Draws the two weapons with loose parts: the slingshot (fork, two bands, pouch, ball) and the nunchucks (two sticks, chain links).
// It cuts the finished models into their pieces, so they look exactly as before. Rules: slingshot.js, nunchucks.js, carry.js.
import { FORK, POUCH } from './slingshot.js';
import { HALF } from './nunchucks.js';

/** The separate pieces of a model: { list (corners), min, max }. */
function piecesOf(geo) {
  const p = geo.attributes.position, idx = geo.index, up = new Map(), key = (i) => `${Math.round(p.getX(i) * 1e4)},${Math.round(p.getY(i) * 1e4)},${Math.round(p.getZ(i) * 1e4)}`, root = (k) => { while (up.get(k) !== k) { up.set(k, up.get(up.get(k))); k = up.get(k); } return k; }, keys = [];
  for (let i = 0; i < p.count; i++) { keys[i] = key(i); up.set(keys[i], keys[i]); }
  for (let t = 0; t < idx.count; t += 3) { const a = root(keys[idx.getX(t)]); up.set(root(keys[idx.getX(t + 1)]), a); up.set(root(keys[idx.getX(t + 2)]), a); }
  const out = new Map(); for (let t = 0; t < idx.count; t += 3) { const k = root(keys[idx.getX(t)]); let o = out.get(k); if (!o) out.set(k, o = { list: [], min: [9, 9, 9], max: [-9, -9, -9] }); for (let c = 0; c < 3; c++) { const i = idx.getX(t + c), v = [p.getX(i), p.getY(i), p.getZ(i)]; o.list.push(i); for (let a = 0; a < 3; a++) { o.min[a] = Math.min(o.min[a], v[a]); o.max[a] = Math.max(o.max[a], v[a]); } } }
  return [...out.values()];
}

/** sling, chuck = the values of the two switches or null. */
export function createMoving(THREE, scene, models, mat, sling, chuck) {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), P = V(), D = V(), E = V(), S = V(), Z = V(0, 0, 1), Y = V(0, 1, 0), ONE = V(1, 1, 1);
  const part = (geo, l) => { const g = new THREE.BufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.setIndex(l.flatMap((o) => o.list)); return g; };
  const shows = (H) => H.name === 'slingshot' && !!sling || H.name === 'nunchucks' && !!H.chuck;

  // --- slingshot ---
  const slings = []; if (sling) {
    const geo = models.slingshot, l = piecesOf(geo), isBall = (o) => o.min[2] > 0.09 && o.max[2] < 0.13 && o.max[0] - o.min[0] < 0.032, isPouch = (o) => o.min[2] > 0.115 && !isBall(o), isBand = (o) => o.min[2] < 0.02 && o.max[2] > 0.1;
    const wood = part(geo, l.filter((o) => !isBall(o) && !isPouch(o) && !isBand(o))), ball = part(geo, l.filter(isBall)), pouch = part(geo, l.filter(isPouch)), bands = [-1, 1].map((x) => part(geo, l.filter((o) => isBand(o) && (o.min[0] + o.max[0]) * x > 0)));
    for (let i = 0; i < 2; i++) {
      const g = new THREE.Group(), add = (x, name) => { const m = new THREE.Mesh(x, mat); m.frustumCulled = false; m.matrixAutoUpdate = false; m.name = name; g.add(m); return m; }; g.visible = false; g.name = 'slingshot'; scene.add(g);
      slings.push({ g, wood: add(wood, 'fork'), ball: add(ball, 'ball'), pouch: add(pouch, 'pouch'), bands: bands.map((b) => add(b, 'band')) });
    }
  }
  // how the model lies when nobody pulls
  const tip = [-1, 1].map((x) => V(x * 0.051, 0.142, 0.008)), end = [-1, 1].map((x) => V(x * 0.016, 0.124, 0.124)), restDir = V(FORK.x - POUCH.x, FORK.y - POUCH.y, FORK.z - POUCH.z).normalize(), home = V(POUCH.x, POUCH.y, POUCH.z);
  const undo = tip.map((t, i) => { const d = end[i].clone().sub(t), l = d.length(); return { m: new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(d.divideScalar(l), Z)).multiply(new THREE.Matrix4().makeTranslation(-t.x, -t.y, -t.z)), l }; });
  const pl = V(), dir = V(), turn = new THREE.Quaternion();
  function drawSling(o, k, p, q) {
    const B = k.band; o.g.position.copy(p); o.g.quaternion.copy(q); o.g.visible = true; Q.copy(q).invert(); pl.set(B.p.x - p.x, B.p.y - p.y, B.p.z - p.z).applyQuaternion(Q); dir.set(FORK.x, FORK.y, FORK.z).sub(pl);
    if (dir.lengthSq() < 1e-6 || B.by < 0 && dir.dot(restDir) < 0.02) turn.identity(); else turn.setFromUnitVectors(restDir, dir.normalize());   // the pouch faces the fork
    const place = M.compose(pl, turn, ONE); o.pouch.matrix.copy(place).multiply(back); o.ball.matrix.copy(o.pouch.matrix); o.ball.visible = B.by >= 0 || B.free > sling.slingBall;
    for (let i = 0; i < 2; i++) {   // each band from its tip to its side of the pouch: longer = thinner
      E.copy(end[i]).sub(home).applyQuaternion(turn).add(pl).sub(tip[i]); const l = Math.max(E.length(), 1e-4), thin = Math.min(1.15, Math.max(0.55, Math.sqrt(undo[i].l / l))); o.bands[i].matrix.compose(tip[i], Q2.setFromUnitVectors(Z, E.divideScalar(l)), S.set(thin, thin, l / undo[i].l)).multiply(undo[i].m);
    }
  }
  const back = new THREE.Matrix4().makeTranslation(-home.x, -home.y, -home.z);

  // --- nunchucks: all sticks in one draw call, all chain links in another ---
  let sticks = null, links = null; const LINKS = 7, MOST = 20;
  if (chuck) {
    const l = piecesOf(models.nunchucks), stick = part(models.nunchucks, l.filter((o) => o.min[2] > -0.03 && o.max[2] < 0.03 && o.max[1] < 0.135));
    sticks = new THREE.InstancedMesh(stick, mat, MOST * 2); links = new THREE.InstancedMesh(new THREE.TorusGeometry(0.0088, 0.0031, 6, 10).scale(0.8, 1.45, 1), new THREE.MeshLambertMaterial({ color: 0xb9c4d0, emissive: 0x2a3038 }), MOST * LINKS);
    for (const [m, name] of [[sticks, 'nunchuck sticks'], [links, 'nunchuck chain']]) { m.count = 0; m.visible = false; m.frustumCulled = false; m.name = name; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); }
  }
  let n = 0; const A = V(), T = V(), mid = V(), a = V(), b = V(), quarter = new THREE.Quaternion().setFromAxisAngle(Y, Math.PI / 2);
  /** p, q = the stick in the hand, C = the free one. */
  function drawChuck(p, q, C) {
    if (n >= MOST) return; Q.set(q.x, q.y, q.z, q.w); sticks.setMatrixAt(n * 2, M.compose(P.set(p.x, p.y, p.z), Q, ONE)); A.set(0, HALF - 0.004, 0).applyQuaternion(Q).add(P);
    Q.set(C.q.x, C.q.y, C.q.z, C.q.w); sticks.setMatrixAt(n * 2 + 1, M.compose(P.set(C.c.x, C.c.y, C.c.z), Q, ONE)); T.set(0, HALF - 0.004, 0).applyQuaternion(Q).add(P);
    const d = A.distanceTo(T), slack = Math.sqrt(Math.max(0, chuck.chuckChain ** 2 - d * d)) * 0.75; mid.addVectors(A, T).multiplyScalar(0.5); mid.y -= slack; if (mid.y < A.y - 0.5) mid.y = A.y;   // a slack chain hangs through
    const at = (t, o) => o.set(0, 0, 0).addScaledVector(A, (1 - t) * (1 - t)).addScaledVector(mid, 2 * t * (1 - t)).addScaledVector(T, t * t);
    for (let k = 0; k < LINKS; k++) { at(k / LINKS, a); at((k + 1) / LINKS, b); D.subVectors(b, a); const l = D.length(); if (l > 1e-5) Q.setFromUnitVectors(Y, D.divideScalar(l)); if (k % 2) Q.multiply(quarter); links.setMatrixAt(n * LINKS + k, M.compose(P.addVectors(a, b).multiplyScalar(0.5), Q, S.set(1, Math.min(1, Math.max(0.5, l * LINKS / chuck.chuckChain)), 1))); }
    n++;
  }

  /** Every picture. holds = where the monkey's hands have the weapons (inGame.js), items = the loose ones. */
  function update(carry, holds, items) {
    n = 0;
    for (let i = 0; i < 2; i++) {
      const k = carry.slots[i], H = k.H, f = holds[i].on && holds[i].set ? holds[i] : null, p = f ? f.p2 : H.p, q = f ? f.q2 : H.q; if (sling) { if (H.name === 'slingshot') drawSling(slings[i], k, p, q); else slings[i].g.visible = false; } if (H.chuck && !H.chuck.fresh) drawChuck(p, q, H.chuck);
    }
    if (!chuck) return; for (const i of items) if (i.chuck && !i.dead) drawChuck(i.p, i.q, i.chuck);
    sticks.visible = links.visible = n > 0; sticks.count = n * 2; links.count = n * LINKS; if (n) { sticks.instanceMatrix.needsUpdate = true; links.instanceMatrix.needsUpdate = true; }
  }
  return { update, shows };
}
