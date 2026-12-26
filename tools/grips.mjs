// Works out how the monkey's hand holds each of the 50 weapons and writes src/weapons/grips.js. Run: node tools/grips.mjs [names]
// For every weapon: lays the handle against the palm, then bends each finger joint until the finger touches the model.
// Look at the result: tools/gripSheet.js. Special wishes per weapon: HOW below.
import fs from 'node:fs';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { FINGERS, handD } from '../src/render/handSculpt.js';
import { WEAPONS } from '../src/weapons/specs.js';

const K = 0.9;                       // the hand is drawn this big (CONFIG.playerModelScale): hand space = metres / K
const NAMES = ['index', 'middle', 'pinky', 'thumb'], MOST = { index: [1.3, 1.55, 0.95], middle: [1.35, 1.55, 0.95], pinky: [1.4, 1.55, 0.95], thumb: [0.9, 0.8, 0.8] }, LEAST = { index: -0.1, middle: -0.1, pinky: -0.1, thumb: -0.75 };
const SQUASH = 0.0012;               // skin gives this much (hand space)

// trig = trigger [y, z] (m); up = m the hand sits higher (+) on the handle than the model's palm point; yaw / rake = rad to try / lean; y0 = range along the fingers to try
const gun = (a, y = 0.028, o = {}) => ({ trig: [y, -a / 100 - 0.023], rake: 0.17, ...o });
export const HOW = {
  ak47: gun(3.6), m4: gun(3.6), glock: gun(3.7), desert_eagle: gun(4.2), revolver: gun(3.8), uzi: gun(3.4), mp5: gun(3.6), p90: gun(2.6, 0.014, { cut: -0.022, wrap: true }), tommy_gun: gun(3.2, 0.028, { cut: -0.032, up: -0.018 }), pump_shotgun: gun(4.6), double_barrel: gun(6.8, 0.036),
  sniper: gun(4), minigun: gun(3.6), rocket_launcher: gun(3.6), grenade_launcher: gun(3.2), banana_blaster: gun(3.8), crossbow: gun(4.4),
  katana: { up: -0.02 }, sword: { up: -0.012 }, combat_knife: { up: -0.008 },   // room for the thumb under the guard
  // the fingers go through the rings (four rings, three fingers), so it is drawn a bit bigger
  brass_knuckles: { fixed: { yaw: 0, rake: 0, t: [-0.033, -0.076, -0.0115] }, size: 1.3, c: [1.2, 1.35, 0.8, 1.22, 1.35, 0.8, 1.25, 1.35, 0.8] },
};

export function readGlb(f) {
  const b = fs.readFileSync(f), jl = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + jl)), bin = b.subarray(28 + jl), dv = new DataView(bin.buffer, bin.byteOffset), m = {};
  const acc = (i) => { const a = j.accessors[i], v = j.bufferViews[a.bufferView], n = { SCALAR: 1, VEC3: 3 }[a.type], S = { 5126: 4, 5123: 2, 5125: 4 }[a.componentType], st = v.byteStride || n * S, o = (v.byteOffset || 0) + (a.byteOffset || 0), out = []; for (let k = 0; k < a.count; k++) for (let c = 0; c < n; c++) { const p = o + k * st + c * S; out.push(a.componentType === 5126 ? dv.getFloat32(p, true) : a.componentType === 5123 ? dv.getUint16(p, true) : dv.getUint32(p, true)); } return out; };
  for (const n of j.nodes) if (n.mesh !== undefined) { const p = j.meshes[n.mesh].primitives[0]; m[n.name] = { pos: acc(p.attributes.POSITION), idx: acc(p.indices) }; }
  return m;
}
/** Points spread over the surface near the hand, about 2.5 mm apart. */
export function cloud({ pos, idx }, far = 0.17, gap = 0.0025) {
  const out = [];
  for (let t = 0; t < idx.length; t += 3) {
    const [a, b, c] = [0, 1, 2].map((e) => [0, 1, 2].map((q) => pos[idx[t + e] * 3 + q])); if (Math.min(...[a, b, c].map((p) => Math.abs(p[1]))) > far && Math.sign(a[1]) === Math.sign(b[1])) continue;
    const L = Math.max(...[[a, b], [b, c], [a, c]].map(([u, v]) => Math.hypot(u[0] - v[0], u[1] - v[1], u[2] - v[2]))), n = Math.max(1, Math.ceil(L / gap));
    for (let i = 0; i <= n; i++) for (let k = 0; k <= n - i; k++) { const u = i / n, v = k / n, p = [0, 1, 2].map((q) => a[q] + (b[q] - a[q]) * u + (c[q] - a[q]) * v); if (Math.hypot(...p) < far) out.push(p); }
  }
  const seen = new Set(); return out.filter((p) => { const k = p.map((q) => Math.round(q / (gap * 0.72))).join(); return seen.has(k) ? false : seen.add(k); });
}
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); };
const rot = (v, k, t) => { const c = Math.cos(t), s = Math.sin(t), x = cross(k, v), d = (v[0] * k[0] + v[1] * k[1] + v[2] * k[2]) * (1 - c); return v.map((q, i) => q * c + x[i] * s + k[i] * d); };
const AX = Object.fromEntries(NAMES.map((n) => [n, norm(cross(FINGERS[n].dir, n === 'thumb' ? [-0.75, -0.15, -0.65] : [-1, 0, 0]))]));
/** Joint centres and tip of a finger (left hand), the same way paw.js bends it: 3 angles + sideways spread. */
export function joints(name, c, s = 0) { const f = FINGERS[name], out = [f.base.slice()]; let t = 0; for (let j = 0; j < 3; j++) { t += c[j]; const d = rot(rot(f.dir, AX[name], t), [1, 0, 0], s), p = out[j]; out.push(p.map((q, i) => q + d[i] * f.len[j])); } return out; }
/** Weapon point (m) → left hand space. G = { t, yaw, rake }. */
export function toHand(p, G) { if (G.size) p = p.map((q) => q * G.size); let q = rot(p, [1, 0, 0], G.rake); q = rot(q, [0, 1, 0], G.yaw); return [G.t[0] - q[0] / K, G.t[1] + q[2] / K, G.t[2] + q[1] / K]; }
/** Gap between finger bone j and the model (negative = inside). */
function gapTo(name, J, j, pts) {
  const f = FINGERS[name], a = J[j], b = J[j + 1], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l2 = dx * dx + dy * dy + dz * dz, s0 = f.len.slice(0, j).reduce((q, w) => q + w, 0); let best = 9;
  const from = j ? 0 : 0.35;         // the root of the finger is palm
  for (const p of pts) { const t = Math.max(from, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy + (p[2] - a[2]) * dz) / l2)), r = f.r[0] + (f.r[1] - f.r[0]) * (s0 + t * f.len[j]) / f.total; const d = Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t, p[2] - a[2] - dz * t) - r; if (d < best) best = d; }
  return best;
}
function curl(name, pts, s = 0) {
  const c = [LEAST[name], 0.12, 0.1], B = FINGERS[name].base, far = (FINGERS[name].total + 0.02) ** 2, near = pts.filter((p) => (p[0] - B[0]) ** 2 + (p[1] - B[1]) ** 2 + (p[2] - B[2]) ** 2 < far), hit = [false, false, false];
  for (let j = 0; j < 3; j++) {
    const top = MOST[name][j]; let a = c[j];
    const bad = (v) => { c[j] = v; const J = joints(name, c, s); for (let q = j; q < 3; q++) if (gapTo(name, J, q, near) < -SQUASH) return q + 1; return 0; };
    if (bad(a)) { hit[j] = true; c[j] = a; continue; }
    let last = a; for (a += 0.05; a <= top; a += 0.05) { if (bad(a)) { hit[j] = true; break; } last = a; }
    c[j] = Math.min(last, top);
  }
  const J = joints(name, c, s), gaps = [0, 1, 2].map((q) => gapTo(name, J, q, near));
  return { c, s, hit, gaps, tip: J[3] };
}

/** The thumb goes over the handle and presses on it from the other side. */
function thumb(pts, G) {
  let th = null; const near = pts.filter((p) => p[2] > -0.05 && p[1] > -0.17);
  for (let s = -0.7; s <= 0.71; s += 0.07) for (let c0 = -0.75; c0 <= 0.95; c0 += 0.07) {
    const c = [c0, 0, 0], free = () => { const J = joints('thumb', c, s); return Math.min(...[0, 1, 2].map((q) => gapTo('thumb', J, q, near))) >= -0.0028; }; if (!free()) continue;
    for (const j of [1, 2]) { let last = c[j]; for (let a = last + 0.06; a <= MOST.thumb[j]; a += 0.06) { c[j] = a; if (!free()) break; last = a; } c[j] = last; }
    const J = joints('thumb', c, s), gaps = [0, 1, 2].map((q) => gapTo('thumb', J, q, near)), over = Math.max(-1, Math.min(1, (G.t[0] - J[3][0]) / 0.02)), k = over * 2.5 + gaps.reduce((q, g) => q + Math.max(0, 1 - Math.max(0, g) / 0.015), 0) + Math.max(0, 1 - Math.max(0, gaps[2]) / 0.008) - Math.abs(s) * 0.5;
    if (!th || k > th.k) th = { c, s, gaps, k };
  }
  return th || curl('thumb', pts, -0.35);
}
export function solve(name, mesh, how = HOW[name] || {}) {
  if (how.fixed) { const G = { ...how.fixed, size: how.size }, F = {}, pts = cloud(mesh).map((p) => toHand(p, G)); ['index', 'middle', 'pinky'].forEach((n, i) => { const c = how.c.slice(i * 3, i * 3 + 3), J = joints(n, c); F[n] = { c, s: 0, gaps: [0, 1, 2].map((q) => gapTo(n, J, q, pts)) }; }); F.thumb = thumb(pts, G); return { G, F, score: 0 }; }
  // fingers come from the side: what lies further in front (magazine, drum) is not in their way
  const cut = how.trig ? (p) => p[2] > (how.cut ?? -0.066) : () => true, raw = cloud(mesh, 0.17, 0.005).filter(cut), fine = cloud(mesh); let best = null; const isGun = !!how.trig;
  const up = how.up ?? (isGun ? -0.013 : 0);
  for (const yaw of how.yaw || (isGun ? [0, 0.15, 0.3] : [-0.35, 0, 0.35, 0.7])) for (let y = -0.135; y <= -0.045; y += 0.006) {
    const G = { yaw, rake: how.rake || 0, t: [0, y, 0.0085 - up / K] };
    if (how.y !== undefined && Math.abs(y - how.y) > 0.0031) continue;
    let pts = raw.map((p) => toHand(p, G));
    // against the palm: from outside towards the hand until it touches
    const hold = pts.filter((p) => p[2] > -0.06 && p[2] < 0.045 && p[1] > -0.14 && p[1] < 0.03); let x = -0.16;
    const touch = (dx) => { for (const p of hold) if (p[0] + dx > -0.045 && handD(p[0] + dx, p[1], p[2], true) < -SQUASH) return true; return false; };
    for (; x < 0.12; x += 0.002) if (touch(x + 0.002)) break; if (x >= 0.119) continue;
    if (how.out) x -= how.out / K;
    G.t[0] = x; for (const p of pts) p[0] += x; pts = pts.filter((p) => p[1] > -0.26 && p[1] < 0.03 && p[2] > -0.09 && p[2] < 0.12 && p[0] > -0.14 && p[0] < 0.05);
    const F = {}; let score = 0;
    for (const n of isGun ? ['middle', 'pinky'] : ['index', 'middle', 'pinky']) { F[n] = curl(n, pts); for (const g of F[n].gaps) score += 0.4 * Math.max(0, 1 - Math.max(0, g) / 0.012) + Math.min(0, g + 0.002) * 120; score += 0.55 * Math.min(3.4, F[n].c[0] + F[n].c[1] + F[n].c[2]); }
    let near = 0; for (const p of hold) if (handD(p[0] + x, p[1], p[2], true) < 0.004) near++; score += Math.min(1, near / 60) - Math.abs(yaw) * 0.5 - Math.abs(y + 0.09) * 8;
    if (isGun) { const T = toHand([0, ...how.trig], G); score -= Math.max(0, FINGERS.index.base[1] - 0.09 - T[1]) * 60; }      // the trigger must be in reach
    if (!best || score > best.score) best = { G, F, score };
  }
  const { G, F } = best, room = (list) => list.map((p) => toHand(p, G)).filter((p) => p[1] > -0.26 && p[1] < 0.03 && p[2] > -0.09 && p[2] < 0.12 && p[0] > -0.14 && p[0] < 0.05);   // the end result on the finer points
  const pts = room(fine), hand = room(fine.filter(cut)); for (const n in F) F[n] = curl(n, hand);
  if (isGun) {   // the pointer on the trigger: the bend that brings its tip there without going into the gun
    const T = toHand([0, ...how.trig], G); let b = null;
    for (let s = -0.35; s <= 0.36; s += 0.05) for (let c0 = -0.15; c0 < 1.2; c0 += 0.05) for (let c1 = 0; c1 < 1.3; c1 += 0.1) for (const c2 of [0.1, 0.35, 0.6]) {
      const J = joints('index', [c0, c1, c2], s), tip = [0, 1, 2].map((q) => J[2][q] + (J[3][q] - J[2][q]) * 0.7), d = Math.hypot(tip[0] - T[0], (tip[1] - T[1]) * 1.3, (tip[2] - T[2]) * 1.3); if (d > 0.02) continue;
      const g = Math.min(...[0, 1, 2].map((q) => Math.min(0, gapTo('index', J, q, pts) + 0.002))), k = d - g * 2.5 + Math.abs(s) * 0.002; if (!b || k < b.k) b = { k, d, c: [c0, c1, c2], s, gaps: [0, 1, 2].map((q) => gapTo('index', J, q, pts)), hit: [] };
    }
    F.index = how.wrap ? curl('index', hand) : b || curl('index', pts); if (!b && !how.wrap) console.warn(name, 'trigger out of reach');
  }
  F.thumb = thumb(pts, G); return { ...best, F };
}
// weapon → left hand space as a turn (quaternion x, y, z, w)
function quat(G) { const m = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((v) => { const a = toHand(v.map((q) => q * K), { ...G, size: 0, t: [0, 0, 0] }); return a; }); const [X, Y, Z] = m, tr = X[0] + Y[1] + Z[2]; let q;
  if (tr > 0) { const s = Math.sqrt(tr + 1) * 2; q = [(Y[2] - Z[1]) / s, (Z[0] - X[2]) / s, (X[1] - Y[0]) / s, s / 4]; } else if (X[0] > Y[1] && X[0] > Z[2]) { const s = Math.sqrt(1 + X[0] - Y[1] - Z[2]) * 2; q = [s / 4, (Y[0] + X[1]) / s, (Z[0] + X[2]) / s, (Y[2] - Z[1]) / s]; } else if (Y[1] > Z[2]) { const s = Math.sqrt(1 + Y[1] - X[0] - Z[2]) * 2; q = [(Y[0] + X[1]) / s, s / 4, (Z[1] + Y[2]) / s, (Z[0] - X[2]) / s]; } else { const s = Math.sqrt(1 + Z[2] - X[0] - Y[1]) * 2; q = [(Z[0] + X[2]) / s, (Z[1] + Y[2]) / s, s / 4, (X[1] - Y[0]) / s]; } return q; }

if (process.argv[1] && process.argv[1].endsWith('grips.mjs')) {
  const models = readGlb(new URL('../assets/weapons/weapons.glb', import.meta.url)), part = process.argv[2] === '--part', only = process.argv.slice(part ? 3 : 2), file = new URL('../src/weapons/grips.js', import.meta.url), f3 = (a) => a.map((x) => +x.toFixed(3)), old = fs.existsSync(file) ? (await import(file)).GRIPS : {}, out = {};
  const todo = only.length ? only : Object.keys(WEAPONS);
  if (!part) {   // six at a time
    const me = fileURLToPath(import.meta.url), made = {};
    await Promise.all([0, 1, 2, 3, 4, 5].map((k) => new Promise((ok, no) => { const mine = todo.filter((n, i) => i % 6 === k); if (!mine.length) return ok(); execFile(process.execPath, [me, '--part', ...mine], { maxBuffer: 1e7 }, (e, so, se) => { if (e) return no(e); const at = so.lastIndexOf('\n{'); process.stdout.write(so.slice(0, at + 1) + se); Object.assign(made, JSON.parse(so.slice(at))); ok(); }); })));
    for (const n of Object.keys(WEAPONS)) out[n] = made[n] || old[n];
  } else for (const n of todo) {
    const r = solve(n, models[n]), all = NAMES.map((k) => r.F[k]); out[n] = { p: f3(r.G.t.map((x) => x * K)), q: quat(r.G).map((x) => +x.toFixed(4)), c: f3(all.flatMap((k) => k.c)), s: f3(all.map((k) => k.s)), ...(HOW[n]?.size ? { size: HOW[n].size } : {}) };
    console.log(n.padEnd(17), 'score', r.score.toFixed(1).padStart(5), 'yaw', r.G.yaw, 'y', r.G.t[1].toFixed(3), 'x', r.G.t[0].toFixed(3), ' gaps mm', NAMES.map((k) => r.F[k].gaps.map((g) => (g * 900).toFixed(0)).join('/')).join('  '));
  }
  if (part) console.log(JSON.stringify(out)); else fs.writeFileSync(file, '// How the monkey holds each weapon. WRITTEN BY tools/grips.mjs, do not edit by hand (wishes per weapon: HOW in that file).\n// Left hand (the right is the mirror image). p (m), q = the weapon in the hand; c = 3 bends per finger, s = spread: index, middle, pinky, thumb (rad).\nexport const GRIPS = {\n' + Object.entries(out).map(([k, v]) => `  ${k}: ${JSON.stringify(v)},`).join('\n') + '\n};\n');
}
