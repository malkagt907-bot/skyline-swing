// v54 probe (Quest video 2026-12-20 21:06: 14.5–21 s flying AWAY from the building on a tight web, held up 7 s by an invisible swing
// point; "a pull at the top of a building just gets me closer"; "the pull is still sharp"; "the drift isn't working").
// node tests/v54cases.mjs ['{"f":{},"v":{}}']
import { start, shootWeb, chestOf, holdCases } from './v50cases.mjs';
import { releaseWeb } from '../src/physics/web.js';
import { runFrame } from '../src/physics/step.js';
const F = 1 / 72, R = Math.PI / 180, D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const med = (a) => a.length ? [...a].sort((x, y) => x - y)[a.length >> 1] : NaN, pc = (a, p) => [...a].sort((x, y) => x - y)[Math.floor(a.length * p)];
/** HONEST ROPE: holding the trigger 6 s. fake = share of rope-holding time where the point that carries you is > 6 m (up or along your way)
 *  from where the web sticks; away = the rope "stretched": you ended > 4 m farther from the web spot than when it first took you. */
export function ropeTruth(cfg, T = 6) {
  let tight = 0, fake = 0, away = 0, float = 0, n = 0, webs = 0, street = 0, stretch = [], sp = [];
  for (const c of holdCases()) { if (c.map !== 'city' && c.map !== 'arena') continue; const s = start(cfg, c), i = c.yaw >= 0 ? 1 : 0; if (!shootWeb(s, i, c.yaw, c.pitch)) continue;
    s.hands[i].triggerDown = true; s.hands[i].aimDir = aim(c); n++; const w = s.webs[i]; let d0 = null, worst = 0, id = w.visualAnchor.x + w.visualAnchor.z, fell = false, spS = 0, k = 0;
    for (let t = 0; t < T; t += F) { runFrame(s, F); const q = chestOf(s), now = w.visualAnchor.x + w.visualAnchor.z; if (now !== id) { id = now; d0 = null; webs++; }
      spS += Math.hypot(s.rig.velocity.x, s.rig.velocity.z); k++; if (s.rig.position.y < 0.3) fell = true;
      if (!w.active || w.spent || !(w.tension > 0.5)) continue; tight += F; const a = w.anchor, r = w.visualAnchor, nm = w.normal, nh = Math.hypot(nm.x, nm.z) || 1, gx = a.x - r.x, gz = a.z - r.z, out = (gx * nm.x + gz * nm.z) / nh;
      const al = Math.sqrt(Math.max(0, gx * gx + gz * gz - out * out)); if (Math.max(al, a.y - r.y) > 6) fake += F; if (r.y < q.y) float += F;
      const d = D(q, r); d0 = d0 == null ? d : Math.min(d0, d); worst = Math.max(worst, d - d0); }
    stretch.push(worst); if (worst > 4) away++; if (fell) street++; sp.push(spS / k); }
  return { n, fakePct: Math.round(100 * fake / tight), awayPct: Math.round(100 * away / n), floatSec: +(float / n).toFixed(2), stretchMed: +med(stretch).toFixed(1), stretch90: +pc(stretch, .9).toFixed(1), moreWebs: +(webs / n).toFixed(1), street, speed: +med(sp).toFixed(1) };
}
const aim = (c) => ({ x: Math.sin(c.yaw * R) * Math.cos(c.pitch * R), y: Math.sin(c.pitch * R), z: -Math.cos(c.yaw * R) * Math.cos(c.pitch * R) });
/** A real arm pull: the hand(s) move back along the web over `T` s (half-sine speed, peak vp m/s). */
export function pull(s, hs, vp = 3.2, T = 0.22, after = 2.6, each = null) {
  const dirs = hs.map((i) => { const c = chestOf(s), a = s.webs[i].visualAnchor, d = D(a, c); return { i, x: (c.x - a.x) / d, y: (c.y - a.y) / d, z: (c.z - a.z) / d }; });
  let g = 0, jerk = 0, pa = null, pv = { ...s.rig.velocity }, first = null;
  for (let t = 0; t < after; t += F) { const v = t < T ? vp * Math.sin(Math.PI * (t + F / 2) / T) : 0; for (const d of dirs) { const p = s.hands[d.i].gripPos; p.x += d.x * v * F; p.y += d.y * v * F; p.z += d.z * v * F; }
    runFrame(s, F); const u = s.rig.velocity, a = { x: (u.x - pv.x) / F, y: (u.y - pv.y) / F - s.cfg.gravity, z: (u.z - pv.z) / F }, m = Math.hypot(a.x, a.y, a.z) / 9.8; pv = { ...u };
    if (!s.wallTouch && !s.rig.grounded && t < 1) { g = Math.max(g, m); if (pa) jerk = Math.max(jerk, Math.hypot(a.x - pa.x, a.y - pa.y, a.z - pa.z) / 9.8); pa = a; if (first == null && m > 1.8) first = t; } else pa = null;
    if (each && each(s, t)) break; }
  return { g, jerk, first };
}
/** ROOF PULL: you swing / fall / stand in front of a building, web near its top, ONE pull. ok = you end on or fly over its roof. */
export function roofPulls(cfg, hands = 1) {
  const out = { n: 0, roof: 0, over: 0, closer: 0, g: [], jerk: [], above: [] }, rows = [];
  // arena block x 11..23, z −65..5, 45 m high; approached from across the street and along it; city blocks are covered by 'front' cases
  const A = { x0: 11, z0: -65, z1: 5, top: 45 };
  for (const dist of [6, 12, 20]) for (const below of [3, 8, 14]) for (const webDown of [1.5, 4]) for (const v of [[0, 0, 0], [0, -6, 0], [6, 0, 0], [0, 0, -12]]) {
    const s = start(cfg, { map: 'arena', x: A.x0 - dist, y: A.top - below - 1, z: -25, sp: 0, look: 90 }); s.rig.velocity.x = v[0]; s.rig.velocity.y = v[1]; s.rig.velocity.z = v[2];
    const q = chestOf(s), hs = hands === 2 ? [0, 1] : [1]; let ok = true;
    for (const i of hs) { const tx = A.x0, ty = A.top - webDown, tz = -25 + (hands === 2 ? (i ? 1 : -1) : 0) + v[2] * 0.4, yaw = Math.atan2(tx - q.x, -(tz - q.z)) / R, pit = Math.atan2(ty - q.y, Math.hypot(tx - q.x, tz - q.z)) / R; if (!shootWeb(s, i, yaw, pit)) ok = false; }
    if (!ok) continue; for (let t = 0; t < 0.25; t += F) runFrame(s, F);
    let top = -99, roof = false; const r = pull(s, hs, 3.2, 0.22, 3.5, (s) => { const p = s.rig.position; top = Math.max(top, p.y - A.top); if (p.x > A.x0 + 0.1 && p.y > A.top - 0.3) { roof = true; return true; } });
    out.n++; if (roof) out.roof++; out.g.push(r.g); out.jerk.push(r.jerk); out.above.push(top); rows.push({ dist, below, webDown, v: v.join(), roof, top: +top.toFixed(1), g: +r.g.toFixed(1) });
  }
  return { n: out.n, roof: out.roof, top: +med(out.above).toFixed(1), topMax: +Math.max(...out.above).toFixed(1), g: +med(out.g).toFixed(1), gMax: +Math.max(...out.g).toFixed(1), jerk: +med(out.jerk).toFixed(1), rows };
}
/** AIR PULL while swinging down the street: how hard, how sudden, how soon, what it gives. */
export function airPulls(cfg) {
  const o = { g: [], jerk: [], first: [], gain: [], up: [], fwd: [] };
  for (const hs of [[1], [0], [0, 1]]) for (const pitch of [10, 30, 50]) for (const yaw of [15, 35, 60]) for (const sp of [10, 16, 20]) {
    const s = start(cfg, { map: 'arena', x: 0, y: 20, z: -8, sp }); let ok = true; for (const i of hs) if (!shootWeb(s, i, (i ? 1 : -1) * yaw, pitch)) ok = false; if (!ok) continue;
    for (let t = 0; t < 0.3; t += F) runFrame(s, F); const v0 = Math.hypot(s.rig.velocity.x, s.rig.velocity.y, s.rig.velocity.z), y0 = s.rig.position.y; let top = y0, gain = 0, f = 0;
    const r = pull(s, hs, 3.2, 0.22, 1.5, (s, t) => { const v = s.rig.velocity; top = Math.max(top, s.rig.position.y); if (t < 0.7) gain = Math.max(gain, Math.hypot(v.x, v.y, v.z) - v0); f = -v.z; });
    o.g.push(r.g); o.jerk.push(r.jerk); if (r.first != null) o.first.push(r.first); o.gain.push(gain); o.up.push(top - y0); o.fwd.push(f); }
  return { n: o.g.length, g: +med(o.g).toFixed(1), g90: +pc(o.g, .9).toFixed(1), jerk: +med(o.jerk).toFixed(1), jerk90: +pc(o.jerk, .9).toFixed(1), startMs: Math.round(1000 * med(o.first)), gain: +med(o.gain).toFixed(1), up: +med(o.up).toFixed(1), upMax: +Math.max(...o.up).toFixed(1), fwd: +med(o.fwd).toFixed(1) };
}
/** DRIFT: fast beside a building, web its side near the corner, hold: curve round that corner into the cross street. */
export function drifts(cfg, list = null) {
  const o = { n: 0, ok: 0, wall: 0, left: 0, right: 0, keep: [], jerk: [] }, rows = {};
  for (const side of [-1, 1]) for (const sp of [10, 14, 18]) for (const gap of [2, 4, 6]) for (const before of [2, 5, 9]) for (const lk of [0, 30, 60]) for (const pitch of [15, 30, 45]) {
    const s = start(cfg, { map: 'city', x: side * (7 - gap), y: 18, z: -24 + before + 0, sp, look: 0 }), i = side > 0 ? 1 : 0, v0 = sp;
    if (!shootWeb(s, i, side * 60, pitch)) continue; o.n++; let turned = 0, wall = 0, jerk = 0, pa = null, pv = { ...s.rig.velocity }, min = sp;
    for (let t = 0; t < 2.6; t += F) { const a = side * lk * Math.min(1, t / 0.4) * R; s.headFwd.x = Math.sin(a); s.headFwd.z = -Math.cos(a); runFrame(s, F); const v = s.rig.velocity; if (s.wallTouch) wall++;
      const ac = { x: (v.x - pv.x) / F, z: (v.z - pv.z) / F }; if (pa && !s.wallTouch) jerk = Math.max(jerk, Math.hypot(ac.x - pa.x, ac.z - pa.z) / 9.8); pa = ac; pv = { ...v };
      turned = Math.atan2(v.x * side, -v.z) / R; min = Math.min(min, Math.hypot(v.x, v.z)); if (turned > 65) { releaseWeb(s.webs[i], v, cfg, s.rig); break; } }
    const ok = turned > 60 && wall < 12; if (ok) { o.ok++; o[side < 0 ? 'left' : 'right']++; } if (wall >= 12) o.wall++; o.keep.push(Math.hypot(s.rig.velocity.x, s.rig.velocity.z) / v0); o.jerk.push(jerk); const k = `look${lk} gap${gap} before${before}`; (rows[k] ??= [0, 0])[1]++; if (ok) rows[k][0]++; }
  return { n: o.n, ok: o.ok, left: o.left, right: o.right, wall: o.wall, keep: +med(o.keep).toFixed(2), jerk: +med(o.jerk).toFixed(1), ...(list ? { rows } : {}) };
}
if (process.argv[1]?.endsWith('v54cases.mjs')) { const { CONFIG } = await import('../src/config.js'); const A = process.argv[2] ? JSON.parse(process.argv[2]) : {};
  const c = { ...CONFIG, features: { ...CONFIG.features, ...A.f }, featureValues: { ...CONFIG.featureValues } }; for (const k in A.v || {}) c.featureValues[k] = { ...c.featureValues[k], ...A.v[k] };
  const r1 = roofPulls(c, 1), r2 = roofPulls(c, 2); const show = (r) => JSON.stringify({ ...r, rows: undefined });
  console.log(process.argv[2] || ''); console.log(' rope ', JSON.stringify(ropeTruth(c))); console.log(' roof1', show(r1)); console.log(' roof2', show(r2)); console.log(' air  ', JSON.stringify(airPulls(c))); console.log(' drift', JSON.stringify(drifts(c, A.rows)));
  if (A.rows) console.table(r1.rows); }
