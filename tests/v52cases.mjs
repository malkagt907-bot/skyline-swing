// v52 probes (user on v51: "the rope glitch is still here, it's destroying it; pulling is too hard, too much boost, up like crazy, too sharp").
// looseStats: random two-handed play + long holds — how long a web you HOLD is loose (drawn saggy / gray, not carrying you) in the air.
// boost: what one pull does to you (speed gained, height gained over not pulling, hardest push). node tests/v52cases.mjs
const { start, shootWeb, chestOf, holdCases } = await import('./v50cases.mjs');
const { attachWeb } = await import('../src/physics/web.js');
const { createGrid } = await import('../src/physics/collision.js');
const { v3 } = await import('../src/physics/vec.js');
const { runFrame } = await import('../src/physics/step.js');
const F = 1 / 72, R = Math.PI / 180;
const med = (a) => a.sort((x, y) => x - y)[a.length >> 1];
export function loose(cfg, c, T = 8, log = null) {
  const s = start(cfg, c), i = c.yaw >= 0 ? 1 : 0; if (!shootWeb(s, i, c.yaw, c.pitch)) return null;
  const w = s.webs[i]; let run = 0, worst = 0, total = 0, air = 0, low = 99, first = null, why = '', maxY = 0;
  for (let t = 0; t < T; t += F) { runFrame(s, F); const v = s.rig.velocity, q = s.rig.position; if (s.rig.grounded || Math.hypot(v.x, v.y, v.z) < 0.5) { run = 0; continue; } /* standing or lying on a roof */ air += F;
    const lo = !w.taut; if (!lo && first == null) first = t; run = lo ? run + F : 0; if (lo) total += F; low = Math.min(low, q.y); maxY = Math.max(maxY, q.y);
    if (run > worst) { worst = run; why = `${w.spent ? 'DEAD' : 'slack'}${w.held ? ' held' : ' fresh'} rise ${(w.visualAnchor.y - q.y).toFixed(0)} d ${Math.hypot(w.anchor.x - q.x, w.anchor.y - q.y, w.anchor.z - q.z).toFixed(0)} len ${w.length.toFixed(0)}`; }
    if (log && Math.round(t / F) % 18 === 0) log.push(`${t.toFixed(2)} p ${q.x.toFixed(1)},${q.y.toFixed(1)},${q.z.toFixed(1)} v ${v.x.toFixed(1)},${v.y.toFixed(1)},${v.z.toFixed(1)} ${w.spent ? 'DEAD' : w.taut ? 'tight' : 'loose'} len ${w.length.toFixed(1)} piv ${w.anchor.x.toFixed(0)},${w.anchor.y.toFixed(0)},${w.anchor.z.toFixed(0)} web ${w.visualAnchor.y.toFixed(0)}${w.held ? ' held' : ''}`); }
  return { worst, total, air, low, first: first ?? T, why, maxY };
}
export function looseStats(cfg, T = 8, step = 2) { const cs = holdCases().filter((_, k) => k % step === 0), r = cs.map((c) => loose(cfg, c, T)).filter(Boolean), n = r.length, P = (f) => r.filter(f).length;
  return { n, over03: P((q) => q.worst > 0.3), over1: P((q) => q.worst > 1), share: +(100 * r.reduce((a, q) => a + q.total, 0) / r.reduce((a, q) => a + q.air, 0)).toFixed(1), worst: +Math.max(...r.map((q) => q.worst)).toFixed(1), first: +med(r.map((q) => q.first)).toFixed(2) }; }
/** One pull in open air, web 22 m away at (yaw, pitch), against the same flight without a pull. */
export function boost(cfg, { yaw = 0, pitch = 25, sp = 14, vy = 0, lk = 0.6, peak = 3, both = false }) {
  const mk = () => { const s = start(cfg, { map: 'city', x: 0, y: 24, z: 0, sp, vy, look: yaw * lk }), c = chestOf(s), A = yaw * R, e = pitch * R, d = v3(Math.sin(A) * Math.cos(e), Math.sin(e), -Math.cos(A) * Math.cos(e));
    s.world = { grid: createGrid([], 8), groundY: -300 };
    for (const i of both ? [0, 1] : [1]) attachWeb(s.webs[i], v3(c.x + d.x * 22, c.y + d.y * 22, c.z + d.z * 22), c, s.cfg, null, 0.3, Math.abs(yaw) < 45 ? v3(0, 0, 1) : v3(-Math.sign(yaw), 0, 0), s.rig.velocity, false, s.headFwd, null);
    for (let t = 0; t < 0.3; t += F) runFrame(s, F); return { s, d }; };
  const { s, d } = mk(), y0 = s.rig.position.y, sp0 = Math.hypot(s.rig.velocity.x, s.rig.velocity.y, s.rig.velocity.z); let top = y0, g = 0, vyM = 0, spM = 0, pv = { ...s.rig.velocity };
  for (let k = 0; k < 150; k++) { if (k < 18) for (const i of both ? [0, 1] : [1]) { const m = Math.sin(Math.PI * (k + 0.5) / 18) * peak * F, h = s.hands[i].gripPos; h.x -= d.x * m; h.y -= d.y * m; h.z -= d.z * m; }
    runFrame(s, F); const v = s.rig.velocity; top = Math.max(top, s.rig.position.y); if (k < 50) { g = Math.max(g, Math.hypot(v.x - pv.x, v.y - pv.y + 13.5 * F, v.z - pv.z) / F / 9.8); vyM = Math.max(vyM, v.y); spM = Math.max(spM, Math.hypot(v.x, v.y, v.z)); } pv = { ...v }; }
  return { gain: spM - sp0, up: top - y0, vy: vyM, g, sp: spM };
}
export function boostTable(cfg) { const out = []; for (const pitch of [-20, 10, 30, 50]) for (const both of [false, true]) { const r = []; for (const yaw of [0, 45, 90]) for (const [sp, vy] of [[8, -4], [14, 0], [20, 4]]) r.push(boost(cfg, { yaw, pitch, sp, vy, both })); const m = (k) => +med(r.map((q) => q[k])).toFixed(1), M = (k) => +Math.max(...r.map((q) => q[k])).toFixed(1); out.push({ pitch, hands: both ? 2 : 1, gain: m('gain'), gainMax: M('gain'), up: m('up'), upMax: M('up'), vy: m('vy'), g: m('g'), gMax: M('g') }); } return out; }
if (process.argv[1]?.endsWith('v52cases.mjs')) { const { CONFIG } = await import('../src/config.js'); const OLD = { ...CONFIG, features: { ...CONFIG.features, ropeTight: false, pullSoft: false } };
  for (const [n, c] of [['v51', OLD], ['now', CONFIG]]) { console.log(n, JSON.stringify(looseStats(c))); console.table(boostTable(c)); } }
