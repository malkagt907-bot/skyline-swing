// How weapons shoot, fly, hit and explode, and what happens to the monkeys and crates. PURE (no three.js), tested in Node.
// Numbers: specs.js. Pictures + sounds: everything that happens is told through on(event) (see fx.js, sounds.js).
// The game gives it: ray(origin, dir, max) for its own city, or just a list of boxes. It never touches the player's movement.
import { WEAPONS, SHOTS, RULES, canHurt } from './specs.js';
import { shapeOf, shapeOfBox, tumble } from './tumble.js';
import { createChuck, stepChuck, bump, points, HALF } from './nunchucks.js';
import { createBodies } from './bodies.js';
import { C as BC } from './doll.js';
import { rayVsBox, boxFaceNormal, sphereVsBox } from '../physics/collision.js';

const v = (x = 0, y = 0, z = 0) => ({ x, y, z });
const len = (a) => Math.hypot(a.x, a.y, a.z), clamp = (a, lo, hi) => Math.max(lo, Math.min(hi, a));
export const qAxis = (x, y, z, a) => { const s = Math.sin(a / 2); return { x: x * s, y: y * s, z: z * s, w: Math.cos(a / 2) }; };
export const qMul = (a, b) => ({ x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y, y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x, z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w, w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z });
export const qInv = (q) => ({ x: -q.x, y: -q.y, z: -q.z, w: q.w });
export const qRot = (q, p) => { const x = 2 * (q.y * p.z - q.z * p.y), y = 2 * (q.z * p.x - q.x * p.z), z = 2 * (q.x * p.y - q.y * p.x); return v(p.x + q.w * x + q.y * z - q.z * y, p.y + q.w * y + q.z * x - q.x * z, p.z + q.w * z + q.x * y - q.y * x); };
const qNorm = (q) => { const l = Math.hypot(q.x, q.y, q.z, q.w) || 1; q.x /= l; q.y /= l; q.z /= l; q.w /= l; return q; };
/** Shortest turn that brings unit vector a onto unit vector b. */
export const qFromTo = (a, b) => { const d = a.x * b.x + a.y * b.y + a.z * b.z; if (d < -0.9999) return Math.abs(a.y) < 0.9 ? qMul(qAxis(0, 1, 0, 0), qNorm({ x: -a.z, y: 0, z: a.x, w: 0 })) : { x: 1, y: 0, z: 0, w: 0 }; return qNorm({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x, w: 1 + d }); };
const spinQ = (q, w, dt) => { const a = len(w) * dt; return a < 1e-6 ? q : qNorm(qMul(qAxis(w.x * dt / a, w.y * dt / a, w.z * dt / a, a), q)); };
const mixQ = (a, b, t) => { const s = a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w < 0 ? -1 : 1; return qNorm({ x: a.x + (b.x * s - a.x) * t, y: a.y + (b.y * s - a.y) * t, z: a.z + (b.z * s - a.z) * t, w: a.w + (b.w * s - a.w) * t }); };

/** Closest points of segments p→p+d and a→a+e: writes s, t (0..1) and the distance. */
const C = { s: 0, t: 0, d: 0 };
function closest(px, py, pz, dx, dy, dz, ax, ay, az, ex, ey, ez) {
  const rx = px - ax, ry = py - ay, rz = pz - az, a = dx * dx + dy * dy + dz * dz, e = ex * ex + ey * ey + ez * ez, f = ex * rx + ey * ry + ez * rz, c = dx * rx + dy * ry + dz * rz, b = dx * ex + dy * ey + dz * ez, den = a * e - b * b;
  let s = a > 1e-9 && den > 1e-9 ? clamp((b * f - c * e) / den, 0, 1) : 0, t = (b * s + f) / e;
  if (t < 0) { t = 0; s = a > 1e-9 ? clamp(-c / a, 0, 1) : 0; } else if (t > 1) { t = 1; s = a > 1e-9 ? clamp((b - c) / a, 0, 1) : 0; }
  C.s = s; C.t = t; C.d = Math.hypot(rx + dx * s - ex * t, ry + dy * s - ey * t, rz + dz * s - ez * t);
}

const PANS = ['frying_pan', 'stop_sign', 'guitar', 'keyboard'];   // flat enough to catch a thrown blade
export function createCombat({ boxes = [], ray = null, on = () => {}, sizes = {}, random = Math.random, respawn = null, drop: loose = null, floor = 0, near = null, pan = null, chuck = null, doll = null, blade = null, hands = null } = {}) {
  const held = [], open = !!near && floor === null, crates = open ? [] : boxes, around = open ? near : () => boxes;   // open = the big city: 100,000 boxes and no flat floor, so only the boxes close by are asked; everywhere else exactly as before
  const npcs = [], shots = [], items = [], peels = [], S = { time: 0 };
  const rnd = (a) => (random() * 2 - 1) * a, G = RULES.gravity;
  const say = (type, o) => on({ type, ...o });
  const n0 = v();

  /** First wall, crate or floor on the way: { t, n, box } or null. */
  function cast(o, d, max) {
    if (ray) return ray(o, d, max);
    let best = null, t = max;
    if (d.y < 0 && o.y >= 0 && -o.y / d.y <= t) { t = -o.y / d.y; best = { t, n: v(0, 1, 0), box: null }; }
    for (const b of boxes) { if (b.gone) continue; const k = rayVsBox(o, d, b, t); if (k >= 0 && (k < t || !best)) { t = k; best = { t, n: v(), box: b }; } }
    if (best && best.box) boxFaceNormal(best.box, v(o.x + d.x * t, o.y + d.y * t, o.z + d.z * t), best.n);
    return best;
  }

  // loose weapons fall with their real shape (tumble.js); loose = CONFIG.weapons.drop, null = the old way (a small ball)
  const world = { floor, cast, near: near || ((x, z, r) => boxes.filter((b) => !b.gone && b.max.x > x - r && b.min.x < x + r && b.max.z > z - r && b.min.z < z + r)) };
  /** The outside of a weapon, measured once (size.pos = the points of its model). */
  function shapeFor(i) { if (i.shape) return i.shape; const s = sizeOf(i.name); s.shape ||= s.pos ? shapeOf(s.pos, i.c) : shapeOfBox(s.min, s.max, i.c); return (i.shape = s.shape); }
  function fall(i, dt) {
    const b = tumble(i, shapeFor(i), dt, G, world, loose); if (!b) return;
    const l = b.speed; if (b.box && l > 2) smashBox(b.box, (i.W.dmg || 10) * clamp(l / 12, 0, 1.4) * 0.6, v(-b.n.x, -b.n.y, -b.n.z));
    if (S.time - (i.rang || -1) > 0.09) { i.rang = S.time; say('bounce', { at: v(b.x, b.y, b.z), kind: i.name, speed: l }); }
  }

  // monkeys with a real body (bodies.js): only those that folk.js gives a skeleton. doll, blade, hands = CONFIG.featureValues.folkDoll, folkBlade, folkGrab or null
  const bodies = createBodies({ random, world, cast, say, time: () => S.time, G, npcs, gone: (n) => { for (const i of items) if (i.npc === n) i.dead = true; }, smash: (p, dmg, push) => { for (const b of crates) if (b.crate && !b.gone && p.x > b.min.x - 0.1 && p.x < b.max.x + 0.1 && p.y > b.min.y - 0.1 && p.y < b.max.y + 0.1 && p.z > b.min.z - 0.1 && p.z < b.max.z + 0.1) smashBox(b, dmg, push); } }, doll, blade, hands);
  /** Something of radius r goes p → p + d: does it meet n? Then C.s = how far (0..1), C.t > 0.8 = the head, C.part = which part of a real body. */
  function meets(n, x, y, z, dx, dy, dz, r) {
    if (n.body && (n.limps || n.state === 'stand')) { if (!bodies.hit(n, x, y, z, dx, dy, dz, r)) return false; C.s = BC.s; C.t = BC.head ? 1 : 0; C.part = BC.part; return true; }
    const u = upOf(n), e = n.h / 2 - n.r; closest(x, y, z, dx, dy, dz, n.p.x - u.x * e, n.p.y - u.y * e, n.p.z - u.z * e, u.x * e * 2, u.y * e * 2, u.z * e * 2); C.part = undefined; return C.d < n.r + r;
  }

  const low = (p) => { if (!open && !ray) return 0; const w = cast(v(p.x, p.y + 0.1, p.z), v(0, -1, 0), 30); return w ? p.y + 0.1 - w.t : p.y; };   // the floor under a point

  // ---- monkeys ---------------------------------------------------------------------------------------------
  function addNpc(o) {
    const h = o.h || 1.4, n = { name: 'dad_green', r: 0.2, speed: 0.8, ...o, h, home: o.y ? { x: o.x, y: o.y, z: o.z } : { x: o.x, z: o.z }, child: !canHurt(o.name || ''), q: qAxis(0, 1, 0, o.yaw || 0), yaw: o.yaw || 0 };
    fresh(n); npcs.push(n); if (o.rig) bodies.give(n, o.rig, o.size); return n;
  }
  /** The same body for somebody else (the big city's pool): it stands there now, whole and calm. o = { x, y, z, yaw } */
  function renew(n, o) { n.yaw = o.yaw; n.home0 = { x: o.x, y: o.y, z: o.z }; if (!n.body) n.home = { ...n.home0 }; fresh(n); if (!npcs.includes(n)) npcs.push(n); return n; }
  function leave(n) { const k = npcs.indexOf(n); if (k >= 0) npcs.splice(k, 1); for (const i of items) if (i.npc === n) i.dead = true; }
  function fresh(n) { n.ground = 0; if (n.body) bodies.fresh(n); n.ground = n.home.y || 0; Object.assign(n, { p: v(n.home.x, n.ground + n.h / 2, n.home.z), vel: v(), w: v(), hp: RULES.health, state: 'stand', t: 0, bend: v(), bendV: v(), squash: 0, soot: 0, dizzy: 0, spin: 0, freeze: 0, later: null, drag: null, scared: 0, goal: null, inside: null, cd: 0, age: 0, q: qAxis(0, 1, 0, n.yaw) }); }
  const upOf = (n) => qRot(n.q, v(0, 1, 0));

  function flop(n, push, at, part) {
    if (n.limps) return bodies.flop(n, push, at, part);
    if (n.state !== 'air') { n.state = 'air'; n.w = v(); }
    n.t = 0; n.freeze = 0; n.vel.x += push.x; n.vel.y = Math.max(n.vel.y, 0) + push.y; n.vel.z += push.z;
    const m = Math.hypot(n.vel.x, n.vel.z); if (m > 18) { n.vel.x *= 18 / m; n.vel.z *= 18 / m; }
    n.vel.y = Math.min(n.vel.y, 12);
    const r = v(at.x - n.p.x, at.y - n.p.y, at.z - n.p.z), k = 3.2;
    n.w.x += clamp((r.y * push.z - r.z * push.y) * k, -9, 9) + rnd(0.8); n.w.y += clamp((r.z * push.x - r.x * push.z) * k, -9, 9) + rnd(1.5); n.w.z += clamp((r.x * push.y - r.y * push.x) * k, -9, 9) + rnd(0.8);
    say('flop', { npc: n, at });
  }

  /** o = { dmg, push {x,y,z}, at {x,y,z}, blood, mess, special, speed, weapon, head } */
  function hurt(n, o) {
    if (n.state === 'gone') return false;
    n.scared = 4;
    if (n.child) {   // v116: Ben and Lulu have a body like everybody: they are knocked over, grabbed, pulled and thrown, and get up again. But nothing wounds them: no health lost, no blood, no blade goes in
      const p = len(o.push), k = Math.min(1, 5 / Math.max(p, 0.01)); if (o.calm || n.state !== 'stand' && n.t < 0.3) return true; if (!n.limps) { n.bendV.x += o.push.x * 0.5; n.bendV.z += o.push.z * 0.5; return true; }
      if (p < 1.2 && n.state === 'stand') { n.vel.x += o.push.x; n.vel.z += o.push.z; n.bendV.x += o.push.x; n.bendV.z += o.push.z; } else flop(n, v(o.push.x * k, Math.max(o.push.y * k, Math.min(p * 0.25, 1.5)), o.push.z * k), o.at || n.p, o.part); return true;
    }
    if (n.limps && blade && o.blood) { if ((!o.stab || o.calm) && o.bonk !== true) bodies.patch(n, o.at); if (blade.stainMost) { o.real = true; if (o.hand) o.hand.gore = Math.min(3, (o.hand.gore || 0) + 1); } else { o.blood = 0; o.patch = true; } }
    const was = n.hp; n.hp -= o.dmg * (o.head ? RULES.headBonus : 1);
    const dead = n.hp <= 0, sp = o.special, f = Math.hypot(o.push.x, o.push.z), power = len(o.push); if (S.time - (n.sumT ?? -9) > 0.03) n.sum = 0; n.sumT = S.time; n.sum += power;      // pellets of one blast add up
    say('hit', { npc: n, ...o, ko: dead && was > 0 });
    if (dead && was > 0) say('ko', { npc: n });
    if (o.calm) return true;   // a blade that is only pushed in knocks nobody about
    const C = n.limps && bodies.how.collapse, soft = C && (o.shot || o.cut || o.stab) && !o.big;   // v91: bullets and blades do not throw it back
    if (soft && sp !== 'late') {
      const d = len(o.dir || v()) > 0.1 ? o.dir : v(o.push.x / (power || 1), 0, o.push.z / (power || 1)), j = C.hitJerk * Math.sqrt(Math.min(power, 6)), body = Math.max(0, Math.min(C.hitBody * power, C.hitBodyMost - (n.sum - power) * C.hitBody));
      if (dead || n.state === 'air' || n.state === 'down' || n.state === 'rise' && o.shot || n.sum > RULES.flopPush) bodies.collapse(n, { dir: d, at: o.at, part: o.part, jerk: j, body });
      else if (n.state === 'stand') { const k = Math.min(1, 1.6 / Math.max(0.5, f)); n.vel.x += o.push.x * k * C.hitStep; n.vel.z += o.push.z * k * C.hitStep; n.bendV.x += o.push.x * k * C.hitLean; n.bendV.z += o.push.z * k * C.hitLean; }
      return true;
    }
    if (sp === 'late' && n.state === 'stand') { n.later = { t: 0.55, push: v(o.push.x * 0.8, 1.2, o.push.z * 0.8), at: o.at, soft: soft ? v(o.push.x / (f || 1), 0, o.push.z / (f || 1)) : null }; n.freeze = 0.55; return true; }
    if (sp === 'stop' && n.state === 'stand') { n.freeze = 1; n.later = { t: 1, push: v(o.push.x * 1.35, o.push.y + 1.5, o.push.z * 1.35), at: o.at }; say('stop', { npc: n }); return true; }
    if (sp === 'squash' && n.state === 'stand' && o.down) { n.squash = 1; n.dizzy = 2; if (dead) n.later = { t: 1.1, push: v(rnd(1), 1.5, rnd(1)), at: o.at }; say('squash', { npc: n }); return true; }
    if (sp === 'suck' && n.state === 'stand') { n.drag = { t: 0.8, push: o.push, tip: o.at }; say('suck', { npc: n, at: o.at }); return true; }
    if (sp === 'spin' && n.state === 'stand' && !dead) { n.spin = 26 * (o.push.x * (o.at.z - n.p.z) - o.push.z * (o.at.x - n.p.x) > 0 ? -1 : 1); n.dizzy = 2.5; n.vel.x += o.push.x * 0.4; n.vel.z += o.push.z * 0.4; return true; }
    if (sp === 'dizzy' && !dead) n.dizzy = 4;
    const low = sp === 'dizzy' && !dead && power < 6;
    if (dead || n.state === 'air' || n.state === 'down' || (n.sum > RULES.flopPush && !low)) { if (dead && power < 2) { const k = 2 / Math.max(power, 0.01); o.push.x *= k; o.push.z *= k; } flop(n, v(o.push.x, Math.max(o.push.y, power * 0.3 + (dead ? 0.8 : 0)), o.push.z), o.at, o.part); }
    else if (n.state === 'stand' || !n.limps) { const k = Math.min(1, 1.6 / Math.max(0.5, f)); n.vel.x += o.push.x * k * 0.7; n.vel.z += o.push.z * k * 0.7; n.bendV.x += o.push.x * 3.2 * k; n.bendV.z += o.push.z * 3.2 * k; }
    return true;
  }

  /** Nobody walks or is pushed onto the water (v115): it stops at the shore. wet(x, z, y) comes from the big city. */
  function shore(n, x, z) { if (!bodies.wet || !bodies.wet(n.p.x, n.p.z, n.ground) || bodies.wet(x, z, n.ground)) return; n.p.x = x; n.p.z = z; n.vel.x = n.vel.z = 0; if (n.goal) n.goal = { x, z, face: n.goal.face }; }
  /** You (or your hand) push a monkey: dir {x, z} = away from you, speed m/s, deep = m it stands in you, fall = hard enough to knock it over. No harm done. */
  function nudge(n, dir, speed, deep = 0, fall = false) {
    if (fall && n.state !== 'stand' && n.t < 0.5) return;      // one blow is one blow: as long as your arm still touched it, it was hit again in every picture, up to 18 m/s
    if (n.state === 'gone' || n.limps && n.state !== 'stand' && !fall) return;
    if (deep > 0 && !(n.limps && n.state !== 'stand')) { const x = n.p.x, z = n.p.z; n.p.x += dir.x * deep; n.p.z += dir.z * deep; walls(n, 0.2); shore(n, x, z); }
    if (fall) { flop(n, v(dir.x * Math.min(speed, 9) * 0.5, 1.2 + Math.min(speed, 12) * 0.08, dir.z * Math.min(speed, 9) * 0.5), v(n.p.x - dir.x * n.r, n.p.y + n.h * 0.2, n.p.z - dir.z * n.r)); return; }
    const along = n.vel.x * dir.x + n.vel.z * dir.z, more = Math.min(speed, 6) - along; if (more <= 0) return;      // it goes with you, never faster than you push
    n.vel.x += dir.x * more; n.vel.z += dir.z * more; if (n.state === 'stand') { n.bendV.x += dir.x * more * 0.9; n.bendV.z += dir.z * more * 0.9; }
  }

  const sway = () => bodies.how.two?.jigBend || doll?.firmBend || 9;   // 1/s: how fast a standing one stops swaying after a push (v96: it does not swing past)
  function stepNpc(n, dt) {
    n.age += dt; n.t += dt; n.cd -= dt; n.scared = Math.max(0, n.scared - dt); n.dizzy = Math.max(0, n.dizzy - dt); n.soot = Math.max(0, n.soot - dt * 0.12);
    if (n.duck) n.duck = Math.max(0, n.duck - dt);
    n.squash = n.squash > 0.001 ? (n.t, Math.max(0, n.squash - dt * (n.squash > 0.6 ? 0.45 : 3.5))) : 0;
    if (n.state === 'gone') { if (n.t > 1.2) { if (respawn) respawn(n); fresh(n); say('new', { npc: n }); } return; }
    if (n.later) { n.later.t -= dt; if (n.later.t <= 0) { const l = n.later; n.later = null; n.freeze = 0; n.squash = 0; if (l.soft) bodies.collapse(n, { dir: l.soft, at: l.at, jerk: 0.5, body: 0 }); else flop(n, l.push, l.at); return; } }
    if (n.freeze > 0) { n.freeze -= dt; return; }
    if (n.drag) {
      const d = n.drag; d.t -= dt; const w = d.hand && d.hand.tip; if (w) { n.p.x += (w.x - n.p.x) * Math.min(1, dt * 14); n.p.z += (w.z - n.p.z) * Math.min(1, dt * 14); }
      n.bend.x = Math.sin(S.time * 50) * 0.12; if (d.t <= 0) { n.drag = null; say('plop', { npc: n }); flop(n, v(d.push.x, 2.5, d.push.z), n.p); } return;
    }
    if (n.limps && n.state !== 'stand') { bodies.step(n, dt); return; }
    if (n.state === 'stand') {
      if (n.web) n.goal = bodies.how.two && bodies.eye.on ? { x: n.p.x, z: n.p.z, face: Math.atan2(bodies.eye.x - n.p.x, bodies.eye.z - n.p.z) } : null;
      if ((n.ground > 0.05 || open) && !n.led) { const y0 = bodies.floorUnder(n.p.x, n.p.y, n.p.z), y = open && y0 > n.ground - 0.25 ? n.ground + clamp(y0 - n.ground, -1.5 * dt, 1.5 * dt) : y0; if (y < n.ground - 0.25 && (n.limps || !n.child)) { flop(n, v(Math.sin(n.yaw) * 0.5, 0, Math.cos(n.yaw) * 0.5), n.p); return; } n.ground = y; }   // it got up on something high: one step too far and it falls
      for (const a of ['x', 'z']) { n.bendV[a] += (-120 * n.bend[a] - sway() * n.bendV[a]) * dt; n.bend[a] = clamp(n.bend[a] + n.bendV[a] * dt, -0.8, 0.8); }
      n.spin *= Math.exp(-1.1 * dt); if (Math.abs(n.spin) < 0.6) n.spin = 0; n.yaw += n.spin * dt;
      const g = n.goal; let sp = 0; n.moving = 0; n.backward = false;
      if (n.dizzy > 0 && !n.spin && !n.squash) { n.yaw += dt * 1.9; sp = 0.45; }
      else if (g && !n.spin && !n.squash) { const dx = g.x - n.p.x, dz = g.z - n.p.z, d = Math.hypot(dx, dz); if (d > 0.12 && g.back) { let a = g.face - n.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); n.yaw += clamp(a, -5 * dt, 5 * dt); n.moving = n.speed * g.back; n.backward = true; n.p.x += dx / d * n.moving * dt; n.p.z += dz / d * n.moving * dt; } else if (d > 0.12) { let a = Math.atan2(dx, dz) - n.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); n.yaw += clamp(a, -5 * dt, 5 * dt); if (Math.abs(a) < 1) sp = n.speed * (n.scared ? 2.4 : 1); } else if (g.face !== undefined) { let a = g.face - n.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); n.yaw += clamp(a, -4 * dt, 4 * dt); } }
      if (!n.backward) n.moving = sp; const k = Math.exp(-6 * dt); n.vel.x *= k; n.vel.z *= k; n.vel.y = 0;
      const x0 = n.p.x, z0 = n.p.z; n.p.x += (n.vel.x + Math.sin(n.yaw) * sp) * dt; n.p.z += (n.vel.z + Math.cos(n.yaw) * sp) * dt; n.p.y = n.ground + n.h / 2; n.q = qAxis(0, 1, 0, n.yaw); walls(n, 0.2); shore(n, x0, z0);
      for (const e of peels) if (e.t > 0.4 && Math.hypot(e.x - n.p.x, e.z - n.p.z) < 0.24 && Math.abs((e.y || 0) - n.ground) <= 0.4 && !n.child) { e.used = true; say('slip', { npc: n, at: v(e.x, n.ground + 0.05, e.z) }); const d = v(Math.sin(n.yaw), 0, Math.cos(n.yaw)); flop(n, v(d.x * 2.4, 3.4, d.z * 2.4), v(n.p.x, n.ground + 0.05, n.p.z)); n.hp = Math.max(n.hp, 1); n.w = v(-d.z * 8, 0, d.x * 8); break; }
      return;
    }
    if (n.state === 'air' || n.state === 'down') {
      n.vel.y -= G * dt; n.p.x += n.vel.x * dt; n.p.y += n.vel.y * dt; n.p.z += n.vel.z * dt; n.q = spinQ(n.q, n.w, dt); walls(n, 0.24);
      const u = upOf(n), e = Math.abs(u.y) * (n.h / 2 - n.r) + n.r;
      if (n.p.y < e) {
        if (n.vel.y < -1.6) { say('thud', { npc: n, at: v(n.p.x, 0.03, n.p.z), speed: -n.vel.y }); n.vel.y *= -0.34; const k = 0.72; n.vel.x *= k; n.vel.z *= k; } else n.vel.y = 0;
        n.p.y = e; const k = Math.exp(-3.4 * dt), k2 = Math.exp(-5 * dt); n.vel.x *= k; n.vel.z *= k; n.w.x *= k2; n.w.y *= k2; n.w.z *= k2;
        const h = Math.hypot(u.x, u.z) || 0.01, s = u.y * 26 * dt, ax = h > 0.05 ? u.x / h : 1, az = h > 0.05 ? u.z / h : 0; n.w.x += -(-az) * s; n.w.z += -ax * s;      // it tips over until it lies
        if (n.state === 'air' && Math.hypot(n.vel.x, n.vel.z) < 0.5 && Math.abs(u.y) < 0.3 && Math.abs(n.vel.y) < 0.4) { n.state = 'down'; n.t = 0; if (n.hp <= 0) say('stars', { npc: n }); }
      }
      if (n.state === 'down') {
        if (n.hp <= 0) { if (n.t > RULES.koTime) { say('poof', { npc: n, at: { ...n.p } }); n.state = 'gone'; n.t = 0; for (const i of items) if (i.npc === n) i.dead = true; } }
        else if (n.t > RULES.downTime) { n.state = 'rise'; n.t = 0; n.from = { ...n.q }; n.y0 = n.p.y; const f = qRot(n.q, v(0, 0, 1)), u2 = upOf(n); n.yaw = Math.abs(u2.y) < 0.9 ? Math.atan2(-u2.x * Math.sign(f.y || 1), -u2.z * Math.sign(f.y || 1)) : n.yaw; n.w = v(); }
      } else if (n.t > 8) { n.state = 'down'; n.t = 0; }
      return;
    }
    if (n.state === 'rise') { const k = clamp(n.t / 0.7, 0, 1), s = k * k * (3 - 2 * k); n.q = mixQ(n.from, qAxis(0, 1, 0, n.yaw), s); n.p.y = n.y0 + (n.h / 2 - n.y0) * s; n.vel = v(); if (k >= 1) { n.state = 'stand'; n.t = 0; n.bend = v(); n.bendV = v(); n.spin = 0; } }
  }
  function walls(n, r) {
    for (const b of around(n.p.x, n.p.z, r)) { if (b.gone) continue; const d = sphereVsBox(n.p, r, b, n0); if (d > 0) { n.p.x += n0.x * d; n.p.y += n0.y * d; n.p.z += n0.z * d; const k = n.vel.x * n0.x + n.vel.y * n0.y + n.vel.z * n0.z; if (k < 0) { if (k < -3) { say('thud', { npc: n, at: { ...n.p }, speed: -k }); if (b.crate) smashBox(b, -k * 14, n.vel); } n.vel.x -= n0.x * k * 1.35; n.vel.y -= n0.y * k * 1.35; n.vel.z -= n0.z * k * 1.35; } } }
  }
  function smashBox(b, dmg, push) { if (!b.crate || b.gone) return; b.hp = (b.hp ?? 60) - dmg; if (b.hp <= 0) { b.gone = true; b.back = 9; say('break', { box: b, push }); } }

  // ---- explosions ------------------------------------------------------------------------------------------
  function boom(at, R, dmg, push, look = 'boom') {
    say('boom', { at, R, look });
    for (const n of npcs) {
      const dx = n.p.x - at.x, dy = n.p.y - at.y, dz = n.p.z - at.z, d = Math.hypot(dx, dy, dz), k = clamp(1.15 - d / R, 0, 1); if (k <= 0 || n.state === 'gone') { if (d < R * 2) n.scared = 4; continue; }
      const w = cast(at, v(dx / d, dy / d, dz / d), d - 0.2); if (w && w.t > 0.25 && !(w.box && w.box.crate)) continue;      // a wall protects
      if (!n.child) n.soot = Math.max(n.soot, 0.35 + k * 0.6);
      const C = n.limps && bodies.how.collapse, p = C ? Math.min(push * k * C.boomPush, C.boomMost) : push * k; hurt(n, { dmg: dmg * k, push: v(dx / d * p, p * (C ? C.boomUp : 0.65) + (C ? 0.4 : 1), dz / d * p), at: v(n.p.x - dx / d * 0.2, n.p.y - 0.3, n.p.z - dz / d * 0.2), blood: 0 });
    }
    for (const b of crates) if (b.crate && !b.gone) { const c = v((b.min.x + b.max.x) / 2, (b.min.y + b.max.y) / 2, (b.min.z + b.max.z) / 2), d = Math.hypot(c.x - at.x, c.y - at.y, c.z - at.z); if (d < R) smashBox(b, dmg * (1.2 - d / R), v((c.x - at.x) / d * push, push * 0.6, (c.z - at.z) / d * push)); }
    for (const i of items) if (!i.dead) { const dx = i.p.x - at.x, dy = i.p.y - at.y + 0.3, dz = i.p.z - at.z, d = Math.hypot(dx, dy, dz) || 1; if (d < R) { if (i.fuse !== undefined) i.fuse = Math.min(i.fuse, 0.12); i.stuck = false; i.npc = null; const k = push * (1 - d / R) / d; i.rest = false; i.calm = 0; i.vel.x += dx * k; i.vel.y += dy * k + 1; i.vel.z += dz * k; i.w = v(rnd(12), rnd(12), rnd(12)); i.how = 'bounce'; } }
  }

  // ---- shots -----------------------------------------------------------------------------------------------
  function shoot(spec, at, dir, boss) {
    const T = SHOTS[spec.shot], a = spec.spread * Math.PI / 180, up = Math.abs(dir.y) > 0.9 ? v(1, 0, 0) : v(0, 1, 0);
    const X = v(dir.y * up.z - dir.z * up.y, dir.z * up.x - dir.x * up.z, dir.x * up.y - dir.y * up.x), l = len(X), rx = X.x / l, ry = X.y / l, rz = X.z / l, ux = ry * dir.z - rz * dir.y, uy = rz * dir.x - rx * dir.z, uz = rx * dir.y - ry * dir.x;
    for (let k = 0; k < spec.n; k++) {
      const r = Math.tan(a) * Math.sqrt(random()), g = random() * 6.2832, c = r * Math.cos(g), s = r * Math.sin(g), d = v(dir.x + rx * c + ux * s, dir.y + ry * c + uy * s, dir.z + rz * c + uz * s), m = len(d) / spec.speed;
      shots.push({ kind: spec.shot, T, spec, p: { ...at }, from: { ...at }, vel: v(d.x / m, d.y / m, d.z / m), t: 0, q: qFromTo(v(0, 0, -1), v(d.x / len(d), d.y / len(d), d.z / len(d))), w: rnd(1), size: boss ? boss.size : 1, dmg: boss ? boss.dmg : spec.dmg, push: boss ? boss.push : spec.push, left: T.bounce || 0, through: T.pierce || 0, hits: [] });
    }
  }
  /** The slingshot: at = the pouch, dir = through the fork, o = { speed, dmg, push, draw }, vel = your own speed. */
  function fling(hand, at, dir, o, vel) {
    const W = hand.W; shoot({ ...W, speed: o.speed, dmg: o.dmg, push: o.push }, at, dir, null); const s = shots[shots.length - 1]; s.vel.x += vel.x; s.vel.y += vel.y; s.vel.z += vel.z; hand.recoil = W.kick * o.draw;
    say('shoot', { hand, W, at: { ...at }, dir: { ...dir }, boss: false, draw: o.draw });
  }
  function endShot(s, at, n, npc) {
    s.dead = true;
    if (s.T.boom) { boom({ ...at }, s.T.boom, s.dmg * 1.1, s.push, s.kind); return; }
    if (s.T.splat) { say('splat', { at: { ...at }, n, color: s.T.splat, size: s.size, npc }); if ((random() < s.T.peel || s.size > 1) && peels.length < 14) peels.push({ x: at.x + rnd(0.2), y: low(at), z: at.z + (npc ? -0.5 : 0) * Math.sign(s.vel.z || 1) + rnd(0.1), t: 0 }); }
  }
  function stepShot(s, dt) {
    s.t += dt; if (s.t > s.T.life) { if (s.T.boom) endShot(s, s.p, v(0, 1, 0)); s.dead = true; return; }
    s.vel.y -= G * s.T.g * dt; if (s.T.speedUp) { const l = len(s.vel), k = 1 + s.T.speedUp * dt / l; s.vel.x *= k; s.vel.y *= k; s.vel.z *= k; }
    const l = len(s.vel), dx = s.vel.x * dt, dy = s.vel.y * dt, dz = s.vel.z * dt, d = v(s.vel.x / l, s.vel.y / l, s.vel.z / l), w = cast(s.p, d, l * dt + s.T.r), far = w ? w.t / (l * dt) : 1;
    let hit = null, at = 2, tt = 0, part;
    for (const n of npcs) {
      if (n.state === 'gone' || s.hits.includes(n)) continue; if (Math.abs(n.p.x - s.p.x) > l * dt + 1.2 || Math.abs(n.p.z - s.p.z) > l * dt + 1.2) continue;
      if (meets(n, s.p.x, s.p.y, s.p.z, dx, dy, dz, s.T.r * s.size) && C.s <= far && C.s < at) { at = C.s; hit = n; tt = C.t; part = C.part; }
    }
    if (hit) {
      const p = v(s.p.x + dx * at - d.x * 0.1, s.p.y + dy * at - d.y * 0.1, s.p.z + dz * at - d.z * 0.1); s.hits.push(hit);
      if (hit.child && !s.T.boom) { const q = Math.max(1.5, s.push); hurt(hit, { dmg: 0, push: v(d.x * q, d.y * q, d.z * q), at: p, part }); s.dead = true; return; }
      if (!s.T.boom || s.left < s.T.bounce || s.T.popOnHit) {
        if (!s.T.boom) hurt(hit, { dmg: s.dmg, push: v(d.x * s.push, d.y * s.push + (s.size > 1 ? 3 : 0), d.z * s.push), at: p, dir: d, shot: true, big: s.size > 1, blood: s.T.blood || 0, mess: s.T.splat ? 'banana' : null, bonk: s.kind === 'ball', head: tt > 0.8, weapon: s.spec.name, part });
      }
      if (s.T.stick) { const u = qInv(hit.q); items.push({ name: 'bolt', p: { ...p }, q: s.q, stuck: true, npc: hit, lp: qRot(u, v(p.x - hit.p.x, p.y - hit.p.y, p.z - hit.p.z)), lq: qMul(u, s.q), t: 0, life: 6, vel: v(), w: v() }); if (hit.limps) bodies.stick(items[items.length - 1], hit, p); s.dead = true; return; }
      if (s.through > 1) { s.through--; } else if (s.T.bounce && !s.T.boom) { s.vel.x *= -0.4; s.vel.z *= -0.4; s.vel.y = 2; s.hits.length = 0; s.hits.push(hit); if (--s.left < 0) s.dead = true; return; } else { endShot(s, p, v(-d.x, -d.y, -d.z), hit); return; }
    }
    if (w) {
      const p = v(s.p.x + d.x * w.t, s.p.y + d.y * w.t, s.p.z + d.z * w.t); if (w.box) smashBox(w.box, s.dmg, d);
      if (s.T.bounce && s.left > 0) { s.left--; const k = s.vel.x * w.n.x + s.vel.y * w.n.y + s.vel.z * w.n.z, b = 1.5; s.vel.x = (s.vel.x - w.n.x * k * b) * 0.82; s.vel.y = (s.vel.y - w.n.y * k * b) * 0.82; s.vel.z = (s.vel.z - w.n.z * k * b) * 0.82; s.p = v(p.x + w.n.x * 0.02, p.y + w.n.y * 0.02, p.z + w.n.z * 0.02); if (Math.abs(k) > 1) say('bounce', { at: p, kind: s.kind, speed: Math.abs(k) }); else if (len(s.vel) < 0.8) s.vel = v(0, 0.01, 0); return; }
      if (s.T.stick) { items.push({ name: 'bolt', p, q: s.q, stuck: true, on: w.box, t: 0, life: 8, vel: v(), w: v() }); say('stick', { at: p, n: w.n }); s.dead = true; return; }
      if (!s.T.boom && !s.T.splat) say('impact', { at: p, n: w.n, kind: s.kind, crate: !!(w.box && w.box.crate) }); endShot(s, p, w.n); return;
    }
    s.p.x += dx; s.p.y += dy; s.p.z += dz; if (s.T.g && s.T.look === 'bolt') s.q = qFromTo(v(0, 0, -1), d);
  }

  // ---- thrown things ---------------------------------------------------------------------------------------
  const sizeOf = (name) => sizes[name] || { min: [-0.05, -0.1, -0.1], max: [0.05, 0.3, 0.1] };
  function toss(hand, name, p, q, vel, armed) {
    const W = WEAPONS[name], T = W.throw, b = sizeOf(name), two = hand?.chuck || null, c = two ? v() : v(0, (b.min[1] + b.max[1]) / 2, (b.min[2] + b.max[2]) / 2), o = qRot(q, c), l = len(vel) || 1, d = v(vel.x / l, vel.y / l, vel.z / l);
    const side = Math.hypot(d.x, d.z) || 1, right = v(-d.z / side, 0, d.x / side);
    const i = { name, W, how: T.how, gore: hand?.gore || 0, hand, c, p: v(p.x + o.x, p.y + o.y, p.z + o.z), q, vel: { ...vel }, w: v(rnd(4), rnd(4), rnd(4)), t: 0, life: loose?.life ?? 9, hits: [], half: two ? HALF : (b.max[1] - b.min[1]) / 2 };
    if (two) { i.chuck = two; i.shape = STICK ||= shapeOfBox([-0.02, -HALF, -0.02], [0.02, HALF, 0.02], c); two.second = false; two.calm = 0; }
    if (T.how === 'stick') { if (T.spin) i.w = v(-right.x * T.spin, 0, -right.z * T.spin); else { i.q = qFromTo(v(0, 1, 0), d); i.w = v(); i.dart = true; } }
    if (T.how === 'star') { i.q = qMul(qFromTo(v(0, 1, 0), v(0, 1, 0)), qAxis(0, 0, 1, Math.PI / 2)); i.w = v(0, T.spin, 0); }
    if (T.how === 'boomerang') { i.q = qAxis(0, 0, 1, Math.PI / 2); i.w = v(0, T.spin, 0); i.out = 0.55; }
    if (W.use === 'bomb' && armed) i.fuse = typeof armed === 'number' ? armed : W.fuse;
    if (loose) { const l = len(o), h = l > 1e-6 && cast(p, v(o.x / l, o.y / l, o.z / l), l + 0.02); if (h) { const g = Math.max(0, h.t - 0.02); i.p = v(p.x + o.x / l * g, p.y + o.y / l * g, p.z + o.z / l * g); } i.q = { ...i.q }; }   // held through a wall: it starts on your side
    if (loose?.most && items.length >= loose.most) { const o = items.find((x) => !x.fetch && x.fuse === undefined && WEAPONS[x.name]); if (o) o.dead = true; }      // too many lie around: the oldest goes
    items.push(i); say('throw', { item: i }); return i;
  }
  let STICK = null;
  /** The other stick of loose nunchucks: swings on, falls, lies down, sleeps. */
  function stepLoose(i, dt) { const S = i.chuck; if (!i.rest) S.calm = 0; else if (S.calm > chuck.chuckCalm) return; stepChuck(S, i.p, i.q, dt, world, null, chuck); }
  /** What lies on something (or sticks in it) goes along with it: a car that drives off. Gone, or turned away under it: it falls. */
  function ride(i) {
    const b = i.on; if (!b) return; const x = (b.min.x + b.max.x) / 2, y = b.max.y, z = (b.min.z + b.max.z) / 2, w = b.max.x - b.min.x, o = i.seat;
    if (!o || o.b !== b) { i.seat = { b, x, y, z, w }; return; }
    if (!b.gone && b.tag !== 'boat' && x === o.x && y === o.y && z === o.z) return;   // (boats: new boxes every picture)
    if (b.gone || b.tag === 'boat' || Math.abs(w - o.w) > 0.3 || Math.hypot(x - o.x, y - o.y, z - o.z) > 3) { Object.assign(i, { on: null, seat: null, stuck: false, rest: false, calm: 0, dart: false, how: 'bounce' }); if (i.name === 'bolt') i.dead = true; return; }
    i.p.x += x - o.x; i.p.y += y - o.y; i.p.z += z - o.z; o.x = x; o.y = y; o.z = z;
  }
  function stepItem(i, dt) {
    if (i.rest || i.stuck && !i.npc && !i.inPan) ride(i);
    if (i.wound && !i.stuck) bodies.healed(i);
    i.t += dt; if (i.fuse !== undefined) { i.fuse -= dt; if (i.fuse <= 0) { i.dead = true; boom({ ...i.p }, i.W.boom, i.W.dmg, i.W.push, i.name); return; } }
    if (i.t > i.life && i.fuse === undefined && !i.fetch) { i.dead = true; say('fade', { at: { ...i.p } }); return; }
    if (i.fetch && i.fetch.free) {      // v87: a real throw towards your hand. The web only bends its way; let go (fetch.js) and it simply flies on
      const f = i.fetch, F = f.free, x = f.to.x - i.p.x, y = f.to.y - i.p.y, z = f.to.z - i.p.z, l = Math.hypot(x, y, z) || 1e-6; f.t += dt; f.v = Math.min(f.top, f.v + F.faster * dt); if (l < F.grab) { f.here = true; return; }
      const up = Math.min(F.loft, G * l / f.v / 2), k = 1 - Math.exp(-(F.turn + F.turnNear / Math.max(l, 0.3)) * dt);
      i.vel.x += (x / l * f.v + f.move.x - i.vel.x) * k; i.vel.y += (y / l * f.v + up + f.move.y - i.vel.y) * k; i.vel.z += (z / l * f.v + f.move.z - i.vel.z) * k;
      const s = len(i.vel) || 1e-6, d = v(i.vel.x / s, i.vel.y / s, i.vel.z / s), w = f.t > 0.08 && cast(i.p, d, s * dt + 0.02);
      if (w && w.t < l - 0.25 || f.t > 3) { i.fetch = null; if (w) { const b = i.vel.x * w.n.x + i.vel.y * w.n.y + i.vel.z * w.n.z; i.vel = v((i.vel.x - w.n.x * b * 1.3) * 0.5, (i.vel.y - w.n.y * b * 1.3) * 0.5, (i.vel.z - w.n.z * b * 1.3) * 0.5); } return; }
      const rx = (i.vel.x - f.move.x) * dt, ry = (i.vel.y - f.move.y) * dt, rz = (i.vel.z - f.move.z) * dt, q = clamp((x * rx + y * ry + z * rz) / (rx * rx + ry * ry + rz * rz || 1e-9), 0, 1);
      if (Math.hypot(x - rx * q, y - ry * q, z - rz * q) < F.grab) f.here = true;      // it went by the hand within this step
      i.p.x += i.vel.x * dt; i.p.y += i.vel.y * dt; i.p.z += i.vel.z * dt; i.q = f.q && l < F.fist ? mixQ(i.q, f.q, Math.min(1, dt * (4 + 6 / Math.max(l, 0.3)))) : spinQ(i.q, i.w, dt); return;
    }
    if (i.fetch) {      // on its way to your hand (fetch.js): faster and faster, turning into your fist; a wall in between stops it
      const f = i.fetch, x = f.to.x - i.p.x, y = f.to.y - i.p.y, z = f.to.z - i.p.z, l = Math.hypot(x, y, z) || 1e-6; f.t += dt; f.v = Math.min(f.top, f.v + 70 * dt); if (l < 0.14) { f.here = true; return; }
      const s = Math.min(l, f.v * dt), w = f.t > 0.08 && cast(i.p, v(x / l, y / l, z / l), s + 0.02); i.vel = v(x / l * f.v + f.move.x, y / l * f.v + f.move.y, z / l * f.v + f.move.z);
      if (w && w.t < l - 0.25 || f.t > 2.5) { i.fetch = null; const k = w ? i.vel.x * w.n.x + i.vel.y * w.n.y + i.vel.z * w.n.z : 0; if (w) i.vel = v((i.vel.x - w.n.x * k * 1.3) * 0.3, (i.vel.y - w.n.y * k * 1.3) * 0.3, (i.vel.z - w.n.z * k * 1.3) * 0.3); return; }
      i.p.x += x / l * s + f.move.x * dt; i.p.y += y / l * s + f.move.y * dt; i.p.z += z / l * s + f.move.z * dt; if (f.q) i.q = mixQ(i.q, f.q, Math.min(1, dt * (4 + 6 / Math.max(l, 0.3)))); return;
    }
    if (i.hover && !i.stuck) {      // v86: on a web, not pulled yet: it hangs in the air and sways a little
      const h = i.hover, k = Math.exp(-7 * dt); i.vel.x *= k; i.vel.z *= k; i.vel.y += ((h.y + Math.sin(i.t * 3) * 0.015 - i.p.y) * 90 - i.vel.y * 14) * dt; const l = len(i.vel) || 1e-6, w = cast(i.p, v(i.vel.x / l, i.vel.y / l, i.vel.z / l), l * dt + 0.08);
      if (w) i.vel = v(); else { i.p.x += i.vel.x * dt; i.p.y += i.vel.y * dt; i.p.z += i.vel.z * dt; } i.w.x *= k; i.w.y += (0.9 - i.w.y) * (1 - k); i.w.z *= k; i.q = spinQ(i.q, i.w, dt); return;
    }
    if (i.inPan) {      // v86: a blade that stuck in a pan goes along with it
      const H = i.inPan.H; if (H.name !== i.inPan.name) { Object.assign(i, { inPan: null, stuck: false, how: 'bounce', rest: false, calm: 0, t: 0 }); } else { const o = qRot(H.q, i.inPan.p); i.p = v(H.p.x + o.x, H.p.y + o.y, H.p.z + o.z); i.q = qMul(H.q, i.inPan.q); return; }
    }
    if (i.stuck) { const n = i.npc; if (n && i.wound) bodies.stuck(i); else if (n) { const o = qRot(n.q, i.lp); i.p = v(n.p.x + o.x, n.p.y + o.y, n.p.z + o.z); i.q = qMul(n.q, i.lq); } return; }
    if (loose && i.rest && i.how === 'bounce') { fall(i, dt); return; }
    if (pan && i.how === 'stick' && i.t > 0.12 && len(i.vel) > pan.holdPanFrom) for (const H of held) {
      if (!PANS.includes(H.name) || H === i.hand && i.t < 0.4) continue; const y = (H.W.from + H.W.to) / 2 + 0.02, o = qRot(H.q, v(0, y, 0)), c = v(H.p.x + o.x, H.p.y + o.y, H.p.z + o.z), l = len(i.vel), d = v(i.vel.x / l, i.vel.y / l, i.vel.z / l), x = c.x - i.p.x, y2 = c.y - i.p.y, z = c.z - i.p.z, t = clamp(x * d.x + y2 * d.y + z * d.z, 0, l * dt + i.half);
      if (Math.hypot(x - d.x * t, y2 - d.y * t, z - d.z * t) > pan.holdPan) continue; land(i, c, d, null); const u = qInv(H.q); i.inPan = { H, name: H.name, p: qRot(u, v(i.p.x - H.p.x, i.p.y - H.p.y, i.p.z - H.p.z)), q: qMul(u, i.q) }; say('stick', { at: c, n: v(-d.x, -d.y, -d.z), name: i.name }); say('clash', { at: c, W: H.W, speed: l }); return;
    }
    if (i.how === 'star') { let best = null, bd = 0.9; const l = len(i.vel); for (const n of npcs) { if (n.state === 'gone' || n.child || i.hits.length) continue; const dx = n.p.x - i.p.x, dy = n.p.y + 0.15 - i.p.y, dz = n.p.z - i.p.z, d = Math.hypot(dx, dy, dz), k = (dx * i.vel.x + dy * i.vel.y + dz * i.vel.z) / d / l; if (k > bd) { bd = k; best = v(dx / d, dy / d, dz / d); } } if (best) { const k = i.W.throw.seek * dt; i.vel.x += (best.x * l - i.vel.x) * k; i.vel.y += (best.y * l - i.vel.y) * k; i.vel.z += (best.z * l - i.vel.z) * k; } else i.vel.y -= G * 0.25 * dt; }
    else if (i.how === 'boomerang') { if (i.t > i.out && i.hand && i.hand.p) { const h = i.hand.p, dx = h.x - i.p.x, dy = h.y - i.p.y, dz = h.z - i.p.z, d = Math.hypot(dx, dy, dz) || 1, s = i.W.throw.speed, k = Math.min(1, dt * 5); i.vel.x += (dx / d * s - i.vel.x) * k; i.vel.y += (dy / d * s - i.vel.y) * k; i.vel.z += (dz / d * s - i.vel.z) * k; if (d < 0.5) { i.dead = true; say('catch', { at: { ...i.p } }); return; } } }
    else if (!loose || i.how !== 'bounce') i.vel.y -= G * (i.dart ? 0.35 : 1) * dt;
    const l = len(i.vel); if (l > 0.01) {
      const d = v(i.vel.x / l, i.vel.y / l, i.vel.z / l), R = loose && i.how === 'stick' ? Math.max(0.05, i.half * (i.dart ? 0.95 : 0.6)) : 0.05, w = cast(i.p, d, l * dt + R);
      if (l > 2) for (const n of npcs) {
        if (n.state === 'gone' || i.hits.includes(n)) continue;
        if (!meets(n, i.p.x, i.p.y, i.p.z, d.x * l * dt, d.y * l * dt, d.z * l * dt, n.limps ? 0.05 : 0.09) || (w && C.s * l * dt > w.t)) continue; i.hits.push(n); const head = C.t > 0.8, part = C.part, at = v(i.p.x + d.x * (C.s * l * dt), i.p.y + d.y * (C.s * l * dt), i.p.z + d.z * (C.s * l * dt));
        if (n.child) { const q = clamp(l / 4, 1, 3.5); hurt(n, { dmg: 0, push: v(d.x * q, 0.5, d.z * q), at, part }); i.vel.x *= -0.35; i.vel.z *= -0.35; i.vel.y = 2; i.w = v(rnd(9), rnd(9), rnd(9)); return; }
        const W = i.W, k = clamp(l / 12, 0.4, 1.4), sharp = i.how === 'stick' && W.hit === 'cut' || i.how === 'star', p = (W.use === 'gun' || W.use === 'bomb' ? 1.8 : W.push || 2) * k * (sharp ? 1.4 : 0.9);
        hurt(n, { dmg: (W.dmg && W.use !== 'gun' && W.use !== 'bomb' ? W.dmg : W.club || 10) * k, push: v(d.x * p, 0.5, d.z * p), at, dir: d, blood: sharp ? (W.mess ? 0 : W.blood ?? 1) : 0, mess: W.mess, bonk: !sharp, head, part, stab: i.how === 'stick' || i.how === 'star', weapon: i.name, special: W.special === 'dizzy' ? 'dizzy' : null }); if (blade?.stainMost && n.limps && sharp && !W.mess) i.gore = Math.min(3, (i.gore || 0) + 1);
        if (i.how === 'boomerang') { if (W.special === 'peel') drop(at); i.out = 0; continue; }
        if (i.how === 'stick' || i.how === 'star') { land(i, at, d, n); return; }
        const f = i.vel.x * d.x + i.vel.z * d.z; i.vel.x -= d.x * f * 1.35; i.vel.z -= d.z * f * 1.35; i.vel.y = 2.2; i.w = v(rnd(9), rnd(9), rnd(9)); return;
      }
      if (loose && i.how === 'bounce') { fall(i, dt); return; }
      if (w) {
        const at = v(i.p.x + d.x * w.t, i.p.y + d.y * w.t, i.p.z + d.z * w.t); if (w.box) smashBox(w.box, (i.W.dmg || 10) * clamp(l / 12, 0, 1.4) * 0.6, d);
        if ((i.how === 'stick' || i.how === 'star') && l > 6 && -(d.x * w.n.x + d.y * w.n.y + d.z * w.n.z) > 0.25 && !(w.box && w.box.gone)) { land(i, at, d, null); i.on = w.box; i.seat = null; say('stick', { at, n: w.n, name: i.name }); return; }
        const k = i.vel.x * w.n.x + i.vel.y * w.n.y + i.vel.z * w.n.z; if (k < -1.2) say('bounce', { at, kind: i.name, speed: -k }); if (i.how === 'boomerang') i.out = 0; else if (i.how !== 'bounce') i.how = 'bounce';
        const b = k < -0.8 ? 1.42 : 1; i.vel.x = (i.vel.x - w.n.x * k * b); i.vel.y = (i.vel.y - w.n.y * k * b); i.vel.z = (i.vel.z - w.n.z * k * b); const fr = k < -0.8 ? 0.75 : Math.exp(-(i.fuse !== undefined ? 1.6 : 4) * dt); i.vel.x *= fr; i.vel.z *= fr; const r = Math.exp(-(k < -0.8 ? 0.4 : 6 * dt)); i.w.x *= r; i.w.y *= r; i.w.z *= r;
        i.p = v(at.x + w.n.x * R - d.x * 0, at.y + w.n.y * R, at.z + w.n.z * R);
        if (w.n.y > 0.5) { const u = qRot(i.q, v(0, 1, 0)); i.w.x += u.z * u.y * 40 * dt; i.w.z += -u.x * u.y * 40 * dt; }      // lies down flat
        if (loose) { i.dart = false; i.p = v(at.x - d.x * R, at.y - d.y * R, at.z - d.z * R); if (i.how === 'boomerang') i.how = 'bounce'; i.w = v(rnd(6), rnd(6), rnd(6)); return; }
        i.q = spinQ(i.q, i.w, dt); return;
      }
    }
    if (loose && i.how === 'bounce') { fall(i, dt); return; }
    i.p.x += i.vel.x * dt; i.p.y += i.vel.y * dt; i.p.z += i.vel.z * dt; i.q = i.dart && l > 1 ? qFromTo(v(0, 1, 0), v(i.vel.x / l, i.vel.y / l, i.vel.z / l)) : spinQ(i.q, i.w, dt);
  }
  /** The thing stays stuck where it hit, tip (or edge) first. */
  /** v97: a throw that only grazes (hair, the edge of an arm) would leave the blade hanging in the air beside the body: it is moved sideways by the few cm that are missing, so that it sits in the body. */
  function inside(n, at, d, deep) {
    const b = bodies.place(n); let best = null; for (let s = 0.02; s <= deep; s += 0.02) { const q = b.spotAt(at.x + d.x * s, at.y + d.y * s, at.z + d.z * s); if (!best || q.d < best.d) best = { d: q.d, nx: q.nx, ny: q.ny, nz: q.nz }; }
    const by = best ? best.d + blade.throwSit : 0; return by > 0 && by < 0.2 ? v(at.x - best.nx * by, at.y - best.ny * by, at.z - best.nz * by) : at;
  }
  function land(i, at, d, n) {
    i.stuck = true; i.on = null; i.t = 0; i.life = loose?.life ?? 6; i.fuse = undefined;
    if (i.how === 'star') i.p = v(at.x - d.x * 0.05, at.y - d.y * 0.05, at.z - d.z * 0.05);
    else if (i.W.swing === 'chop') { const yaw = Math.atan2(-d.x, -d.z); i.q = qMul(qAxis(0, 1, 0, yaw), qAxis(1, 0, 0, 0.35)); const o = qRot(i.q, v(0, (i.W.from + i.W.to) / 2 - i.c.y, -i.W.r - i.c.z)); i.p = v(at.x - o.x + d.x * 0.03, at.y - o.y, at.z - o.z + d.z * 0.03); }
    else { i.q = qFromTo(v(0, 1, 0), d); const long = i.W.to - i.W.from, k = i.half - (n && blade?.throughThrown && long > blade.throughLong ? long * blade.throughThrown : n && blade?.throwIn && i.W.stab ? Math.max(0.07, long * blade.throwIn) : 0.07);   // v96: a long one goes through
      if (n?.limps && blade?.throwIn) at = inside(n, at, d, i.half - k); i.p = v(at.x - d.x * k, at.y - d.y * k, at.z - d.z * k); }
    if (n) { const u = qInv(n.q); i.npc = n; i.lp = qRot(u, v(i.p.x - n.p.x, i.p.y - n.p.y, i.p.z - n.p.z)); i.lq = qMul(u, i.q); if (n.limps) bodies.stick(i, n, at); }
  }
  function drop(at) { if (peels.length < 14) peels.push({ x: at.x + rnd(0.25), y: low(at), z: at.z + rnd(0.25), t: 0 }); }

  // ---- a hand holding a weapon -----------------------------------------------------------------------------
  function createHand() {
    const H = { p: v(), q: { x: 0, y: 0, z: 0, w: 1 }, name: null, W: null, tip: null, cool: 0, ammo: 0, load: 0, spin: 0, turn: 0, count: 0, was: false, prev: null, recoil: 0, armed: undefined, speed: 0, chuck: null };
    held.push(H);
    H.take = (name) => { Object.assign(H, { name, W: name ? WEAPONS[name] : null, cool: 0.15, load: 0, spin: 0, prev: null, was: true, count: 0, recoil: 0, armed: undefined, gore: 0, chuck: chuck && name === 'nunchucks' ? createChuck() : null, speed: 0 }); if (H.W && H.W.mag) H.ammo = H.W.mag; };
    /** Every frame (render rate, not the fixed step: it needs the real hand). aim = where a gun shoots (default: along the barrel). */
    H.update = (dt, p, q, trigger, aim, wind = null) => {
      const was = H.p; H.p = v(p.x, p.y, p.z); if (blade && H.W && dt > 0) bodies.carry(H, was, dt); H.q = { x: q.x, y: q.y, z: q.z, w: q.w }; const W = H.W; if (!W || dt <= 0) return; H.cool -= dt; H.recoil *= Math.exp(-9 * dt);
      if (W.use === 'gun') gunStep(H, W, dt, trigger, aim);
      if (W.use === 'bomb') { if (trigger && !H.was && H.armed === undefined) { H.armed = W.fuse; say('arm', { hand: H, name: H.name }); } if (H.armed !== undefined) { H.armed -= dt; if (H.armed <= 0) { const n = H.name; boom({ ...p }, W.boom, W.dmg, W.push, n); H.take(n); H.cool = 0.8; } } }
      if (W.use === 'melee') { if (H.chuck) stepChuck(H.chuck, H.p, H.q, dt, world, wind, chuck); meleeStep(H, W, dt); }
      H.was = trigger;
    };
    /** Let go: the weapon flies with this speed. */
    H.toss = (vel) => { if (!H.W) return null; const i = toss(H, H.name, H.p, H.q, vel, H.armed); H.armed = undefined; H.prev = null; if (blade) bodies.leave(H, i); return i; };
    return H;
  }
  /** Where a shot starts: at the muzzle, but when a long barrel already stands in a wall or in a monkey, right in front of that (else you shoot through walls and miss who stands against you). long = m from the hand to the muzzle. */
  function outOf(at, d, long) {
    const x = at.x - d.x * long, y = at.y - d.y * long, z = at.z - d.z * long, w = cast(v(x, y, z), d, long); let t = w ? w.t : long;
    for (const n of npcs) if (n.state !== 'gone' && !n.child && Math.hypot(n.p.x - x, n.p.y - y, n.p.z - z) < 2.5 && meets(n, x, y, z, d.x * t, d.y * t, d.z * t, 0.02)) t *= C.s;
    if (t >= long) return at; t = Math.max(0, t - 0.03); return v(x + d.x * t, y + d.y * t, z + d.z * t);
  }
  function gunStep(H, W, dt, trigger, aim) {
    const want = trigger && H.load <= 0; H.spin = W.spinUp ? clamp(H.spin + (want ? dt / W.spinUp : -dt / 1.6), 0, 1) : 1; H.turn += H.spin * dt * 26;
    if (W.spinUp && want && !H.was) say('spinup', { hand: H });
    if (H.load > 0) { H.load -= dt; if (H.load <= 0) { H.ammo = W.mag; say('loaded', { hand: H, name: H.name }); } return; }
    const go = W.mode === 'auto' ? trigger : trigger && !H.was; let guard = 0;
    if (W.mode === 'auto' && !trigger) H.cool = Math.max(H.cool, 0);
    while ((W.mode === 'auto' ? go && H.spin >= 1 : go) && H.cool <= 0 && H.ammo > 0 && guard++ < 4) {
      const m = qRot(H.q, v(...W.muzzle)), dir = aim ? { ...aim } : qRot(H.q, v(0, 0, -1)), at = outOf(v(H.p.x + m.x, H.p.y + m.y, H.p.z + m.z), dir, -W.muzzle[2]); H.count++;
      const boss = W.every && H.count % W.every.n === 0 ? W.every : null; shoot(W, at, dir, boss); H.ammo--; H.recoil = Math.min(H.recoil + W.kick, W.kick * 2.2); H.cool = Math.max(H.cool, -dt) + 1 / W.rate;
      say('shoot', { hand: H, W, at, dir, boss: !!boss }); if (W.mode !== 'auto') break;
    }
    if (H.ammo <= 0) { H.load = W.reload; say('reload', { hand: H, name: H.name }); }
  }
  function meleeStep(H, W, dt) {
    const N = 7, S = H.chuck, now = S ? points(S) : [], up = S ? S.u : qRot(H.q, v(0, 1, 0)), fw = W.swing === 'chop' ? qRot(H.q, v(0, 0, -1)) : v(); let quick = 0;
    if (!S) for (let k = 0; k < N; k++) { const y = W.from + (W.to - W.from) * k / (N - 1), f = W.swing === 'chop' ? W.r * 0.8 : 0; now.push(v(H.p.x + up.x * y + fw.x * f, H.p.y + up.y * y + fw.y * f, H.p.z + up.z * y + fw.z * f)); }
    const cut = blade?.stabGrip && !S && bodies.how.chop, edge = cut && W.swing === 'chop' && W.hit === 'cut' && cut.chopEdge[W.name]; if (edge) now.edge = now.map((p) => { const f = edge - W.r * 0.8; return v(p.x + fw.x * f, p.y + fw.y * f, p.z + fw.z * f); });
    const old = H.prev; H.prev = now; H.tip = now[N - 1]; if (!old) { H.speed = 0; return; }
    const near = new Map();
    for (let k = 0; k < N; k++) {
      const a = old[k], b = now[k], dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, sp = Math.hypot(dx, dy, dz) / dt; if (sp > 40) { H.prev = now; H.speed = 0; return; }      // tracking jump
      quick = Math.max(quick, sp);
      for (const n of npcs) { if (n.state === 'gone') continue; if (meets(n, a.x, a.y, a.z, dx, dy, dz, W.r)) { const o = near.get(n); if (!o || sp > o.sp) near.set(n, { sp, k, t: C.t, part: C.part, at: v(a.x + dx * C.s, a.y + dy * C.s, a.z + dz * C.s), vel: v(dx / dt, dy / dt, dz / dt) }); } }
      if (sp > 2.5) {
        for (const x of around(b.x, b.z, 0.05)) if (!x.gone && b.x > x.min.x - 0.03 && b.x < x.max.x + 0.03 && b.y > x.min.y - 0.03 && b.y < x.max.y + 0.03 && b.z > x.min.z - 0.03 && b.z < x.max.z + 0.03 && (H.wallT ?? 0) < time()) { H.wallT = time() + 0.3; say('clash', { at: { ...b }, W, crate: !!x.crate, speed: sp }); smashBox(x, W.dmg * clamp(sp / 6, 0.3, 1.6) * (W.name === 'crowbar' ? 3 : 1), v(dx / dt * 0.5, 2, dz / dt * 0.5)); }
        if (open && W.special === 'quake' && dy / dt < -2.5 && (H.quakeT ?? 0) < time()) { const w = cast(a, v(0, -1, 0), 0.6); if (w && w.n.y > 0.7 && a.y - w.t > b.y - 0.05) { H.quakeT = time() + 0.4; quake(v(b.x, a.y - w.t, b.z)); } }
        if (!open && b.y < 0.05 && a.y >= 0.05 && (H.wallT ?? 0) < time()) { H.wallT = time() + 0.4; say('clash', { at: v(b.x, 0, b.z), W, floor: true, speed: sp }); if (W.special === 'quake' && dy / dt < -2.5) quake(v(b.x, 0, b.z)); }
      }
      if (loose?.batAll && sp > 3) for (const i of items) {      // v84: any loose weapon can be hit away, like a baseball
        if (i.stuck || i.inPan || i.fuse !== undefined || i.dead || !WEAPONS[i.name] || i.t < 0.2 || Math.hypot(i.p.x - b.x, i.p.y - b.y, i.p.z - b.z) > 0.24 + Math.min(0.2, i.half * 0.5)) continue; const m = W.hit === 'smash' ? 1.3 : 0.9;
        Object.assign(i, { rest: false, calm: 0, fetch: null, dart: false, how: 'bounce', hits: [], t: 0, vel: v(dx / dt * m, dy / dt * m + 1.5, dz / dt * m), w: v(rnd(14), rnd(14), rnd(14)) }); say('bounce', { at: { ...b }, kind: 'bat', speed: sp }); if (W.special === 'homerun' && sp > 8) say('homerun', { npc: null, at: { ...b } });
      }
      if (W.hit === 'smash' && sp > 3) {      // hit grenades and balls back
        for (const s of shots) if (s.T.boom && Math.hypot(s.p.x - b.x, s.p.y - b.y, s.p.z - b.z) < 0.28 && s.t > 0.1) { s.vel = v(dx / dt * 1.3, dy / dt * 1.3 + 2, dz / dt * 1.3); s.t = 0; say('bounce', { at: { ...b }, kind: 'bat', speed: sp }); }
        for (const i of items) if (!i.stuck && i.fuse !== undefined && i.t > 0.2 && Math.hypot(i.p.x - b.x, i.p.y - b.y, i.p.z - b.z) < 0.28) { i.rest = false; i.calm = 0; i.vel = v(dx / dt * 1.3, dy / dt * 1.3 + 2.5, dz / dt * 1.3); i.t = 0; say('bounce', { at: { ...b }, kind: 'bat', speed: sp }); }
      }
    }
    if (blade?.stabGrip && W.stab && !S) stabStep(H, W, old[N - 1], now[N - 1], up, dt);
    if (edge && old.edge) chopStep(H, W, old.edge, now.edge, fw, dt, cut);
    H.speed = quick; if (quick > 4 && (H.whooshT ?? 0) < time()) { H.whooshT = time() + (S ? clamp(2.6 / quick, 0.13, 0.5) : 0.35); say('whoosh', { hand: H, speed: quick, W }); }
    for (const n of npcs) if (n.inside === H && !(n.limps && bodies.pinOf(n, H))) { if (near.has(n)) n.outT = 0; else { n.outT = (n.outT || 0) + dt; if (n.outT > 0.05) { n.inside = null; if (n.stabbed) { say('pull', { npc: n, at: { ...H.tip }, W }); n.stabbed = false; } } } }
    for (const [n, o] of near) {
      if (n.limps && !n.child && (bodies.pinOf(n, H) || blade?.stabGrip && W.stab && !S && Math.abs(o.vel.x * up.x + o.vel.y * up.y + o.vel.z * up.z) > 0.6 * o.sp)) continue;   // along the blade = a stab: stabStep
      if (n.limps && !n.child && edge && o.sp >= cut.chopFrom && o.vel.x * fw.x + o.vel.y * fw.y + o.vel.z * fw.z > cut.chopAlong * o.sp) continue;   // with the edge first = a chop: chopStep, when the edge is there
      if (o.sp < (S ? chuck.chuckFrom : RULES.swingMin) || n.inside === H && W.rest > 0.1 || n.cd > 0) continue;
      const k = S ? clamp(o.sp / chuck.chuckFull, 0.25, chuck.chuckMost) : clamp(o.sp / RULES.swingFull, 0.35, RULES.swingMax), d = v(o.vel.x / o.sp, o.vel.y / o.sp, o.vel.z / o.sp), stab = !!W.stab && d.x * up.x + d.y * up.y + d.z * up.z > 0.75; n.inside = H; n.outT = 0; n.stabbed = stab; n.cd = W.rest;
      let p = W.push * k, py = d.y * p * 0.5; if (W.special === 'homerun' && o.sp > 8) { p *= 1.8; py = p * 0.55; say('homerun', { npc: n, at: o.at }); } if (W.special === 'uppercut' && d.y > 0.5) { py = 7 * k; p *= 0.4; }
      const h = Math.hypot(d.x, d.z) || 1; hurt(n, { dmg: W.dmg * k * (stab ? 1.25 : 1), push: v(d.x / h * p, py, d.z / h * p), at: o.at, dir: d, blood: (W.hit === 'cut' && !W.mess ? 1 : 0) * (stab ? 1.2 : 1) || W.blood || 0, mess: W.mess, bonk: W.hit === 'smash', cut: W.hit === 'cut', stab, special: W.special, down: d.y < -0.5, head: o.t > 0.8, speed: o.sp, weapon: W.name, hand: H, part: o.part });
      if (stab && blade && n.limps && !n.child && n.state !== 'gone') { bodies.pin(n, H, W, o.at, up, o.part, o.vel); n.stabbed = false; }
      if (S) bump(S, chuck.chuckBack);
      if (n.drag) n.drag.hand = H; if (W.special === 'peel') drop(o.at);
    }
  }
  /** v90: the point of a blade is pushed into a body, however slowly. a → b = the way of the point without your own movement, u = along the blade. */
  function stabStep(H, W, a, b, u, dt) {
    const R = H.ride || NOWHERE; for (const n of npcs) {
      if (!n.limps || n.child || n.state === 'gone' || S.time < (n.outAt ?? -9) || bodies.pinOf(n, H)) continue; const x = b.x - a.x + R.x, y = b.y - a.y + R.y, z = b.z - a.z + R.z, vx = x - n.vel.x * dt, vy = y - n.vel.y * dt, vz = z - n.vel.z * dt, in1 = vx * u.x + vy * u.y + vz * u.z; if (blade.flowAgain && S.time < (n.outAt ?? -9) + blade.flowAgain && x * u.x + y * u.y + z * u.z < blade.stabFrom * dt) continue; /* v102: it has just come out: only your hand puts it in again, not the body that sways against the tip */ if (in1 < blade.stabFrom * dt || in1 < (n.body.limp && blade.steadyAlong || blade.stabAlong) * Math.hypot(vx, vy, vz) || !meets(n, b.x - x, b.y - y, b.z - z, x, y, z, 0.003)) continue;
      const at = v(b.x - x + x * C.s, b.y - y + y * C.s, b.z - z + z * C.s), part = C.part, sp = in1 / dt, first = n.inside !== H; n.inside = H; n.outT = 0; n.stabbed = false; hurt(n, { dmg: W.dmg * clamp(sp / RULES.swingFull, 0.35, 1.25), push: v(), at, dir: { ...u }, blood: W.mess ? 0 : 1, mess: W.mess, bonk: false, cut: true, stab: true, calm: true, head: C.t > 0.8, speed: sp, weapon: W.name, hand: H, part }); bodies.pin(n, H, W, at, u, part, v(x / dt, y / dt, z / dt)); if (first) n.vel.x = n.vel.z = 0;
    }
  }
  /** v91: cleaver and axe go in with their edge. a → b = the way of points along the edge without your own movement, u = the way the edge looks. */
  function chopStep(H, W, a, b, u, dt, K) {
    const R = H.ride || NOWHERE; for (const n of npcs) {
      if (!n.limps || n.child || n.state === 'gone' || S.time < (n.outAt ?? -9) || bodies.pinOf(n, H)) continue; let best = null;
      for (let k = 0; k < b.length; k++) {
        const x = b[k].x - a[k].x + R.x, y = b[k].y - a[k].y + R.y, z = b[k].z - a[k].z + R.z, vx = x - n.vel.x * dt, vy = y - n.vel.y * dt, vz = z - n.vel.z * dt, in1 = vx * u.x + vy * u.y + vz * u.z;
        if (in1 < K.chopFrom * dt || in1 < K.chopAlong * Math.hypot(vx, vy, vz) || !meets(n, b[k].x - x, b[k].y - y, b[k].z - z, x, y, z, 0.003) || best && C.s >= best.s) continue;
        best = { s: C.s, k, part: C.part, t: C.t, sp: in1 / dt, at: v(b[k].x - x + x * C.s, b[k].y - y + y * C.s, b[k].z - z + z * C.s), vel: v(x / dt, y / dt, z / dt) };
      }
      if (!best) continue; const first = n.inside !== H, { at, part, sp } = best; n.inside = H; n.outT = 0; n.stabbed = false; n.cd = W.rest;
      hurt(n, { dmg: W.dmg * clamp(sp / RULES.swingFull, 0.35, RULES.swingMax), push: v(), at, dir: { ...u }, blood: 1, bonk: false, cut: true, stab: true, calm: true, down: u.y < -0.5, head: best.t > 0.8, speed: sp, weapon: W.name, hand: H, part });
      bodies.pin(n, H, W, at, u, part, best.vel, { up: W.from + (W.to - W.from) * best.k / (b.length - 1), edge: K.chopEdge[W.name], deep: K.chopDeep[W.name] * clamp(sp / K.chopFull, K.chopLeast, 1), press: K.chopPress, ease: K.chopEase, slow: K.chopSlow }); if (first) n.vel.x = n.vel.z = 0;
    }
  }
  const NOWHERE = v();
  function quake(at) { say('quake', { at, R: 3.2 }); for (const n of npcs) { const dx = n.p.x - at.x, dz = n.p.z - at.z, d = Math.hypot(dx, dz) || 1; if (d < 3.2 && n.state !== 'gone' && !(open && Math.abs(n.p.y - at.y) > 1.5)) { const k = 1.2 - d / 3.2; hurt(n, { dmg: 25 * k, push: v(dx / d * 3 * k, 5.5 * k, dz / d * 3 * k), at: v(n.p.x, at.y + 0.1, n.p.z), blood: 0 }); } } }

  /** Fixed small step (call it as often as needed, dt about 1/120). */
  function step(dt) {
    S.time += dt; if (npcs.length) bodies.begin(dt); for (const n of npcs) stepNpc(n, dt); for (const s of shots) if (!s.dead) stepShot(s, dt); for (const i of items) if (!i.dead) { stepItem(i, dt); if (i.chuck && !i.dead) stepLoose(i, dt); }
    for (const e of peels) e.t += dt;
    for (const b of crates) if (b.gone && (b.back -= dt) <= 0 && !npcs.some((n) => n.state !== 'gone' && n.p.x > b.min.x - 0.3 && n.p.x < b.max.x + 0.3 && n.p.z > b.min.z - 0.3 && n.p.z < b.max.z + 0.3)) { b.gone = false; b.hp = 60; say('crate', { box: b }); }
    for (const i of items) if (i.dead && i.wound) bodies.healed(i);
    clean(shots, (s) => s.dead); clean(items, (i) => i.dead); clean(peels, (e) => e.used || e.t > 12);
  }
  function time() { return S.time; }
  const clean = (a, bad) => { let k = 0; for (const x of a) if (!bad(x)) a[k++] = x; a.length = k; };
  return { bodies, sizeOf, fling, say, npcs, shots, items, peels, boxes, addNpc, renew, leave, createHand, step, boom, hurt, nudge, cast, time: () => S.time };
}
