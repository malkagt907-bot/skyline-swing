// v51 probes (Quest video 2026-12-20 15:58, on v50): holding a web you end up hanging DEAD STILL in mid-air while the web goes sideways
// to a far building (0–2 s and 16–19 s in the video), so there is nothing to swing on; and the pull starts late. node tests/v51cases.mjs
const { start, shootWeb, chestOf, holdCases } = await import('./v50cases.mjs');
const { runFrame } = await import('../src/physics/step.js');
const F = 1 / 72, R = Math.PI / 180;
/** Hold one web T s. fake = longest time (s) hanging almost still in the air although the drawn web is > 35° off straight up (no real rope can do that). */
export function hang(cfg, c, T = 10, log = null) {
  const s = start(cfg, c), i = c.yaw >= 0 ? 1 : 0, hit = shootWeb(s, i, c.yaw, c.pitch); if (!hit) return null; let toWeb = 99;
  const w = s.webs[i]; let fake = 0, still = 0, street = 0, move = 0, g = 0, pv = { ...s.rig.velocity }, wallK = 99, wall = 0, sag = 0, jump = 0, maxV = 0;
  for (let t = 0; t < T; t += F) {
    const p = { ...s.rig.position }; if (c.eyes && t > 1.5) { const h = chestOf(s), a = w.visualAnchor, l = Math.hypot(a.x - h.x, a.z - h.z) || 1; s.headFwd.x = (a.x - h.x) / l; s.headFwd.z = (a.z - h.z) / l; if (t > 4) toWeb = Math.min(toWeb, l); } runFrame(s, F); const v = s.rig.velocity, q = s.rig.position, h = chestOf(s), a = w.visualAnchor, sp = Math.hypot(v.x, v.y, v.z);
    const off = Math.atan2(Math.hypot(a.x - h.x, a.z - h.z), a.y - h.y) / R, touch = s.wallTouch || s.rig.grounded; wallK = touch ? 0 : wallK + 1;
    still = sp < 3 && !touch && wallK > 10 && off > 35 ? still + F : 0; fake = Math.max(fake, still); if (touch && sp < 1) wall += F;
    if (w.taut && w.visualLength - Math.hypot(a.x - h.x, a.y - h.y, a.z - h.z) > 1) sag += F;
    if (q.y < 0.3) street += F; move += sp * F; maxV = Math.max(maxV, sp);
    const G = Math.hypot(v.x - pv.x, v.y - pv.y - cfg.gravity * F, v.z - pv.z) / F / 9.8; pv = { ...v };
    if (wallK > 4) { g = Math.max(g, G); jump = Math.max(jump, Math.hypot(q.x - p.x - v.x * F, q.y - p.y - v.y * F, q.z - p.z - v.z * F)); }
    if (log && Math.round(t / F) % 18 === 0) log.push(`${t.toFixed(2)} p ${q.x.toFixed(1)},${q.y.toFixed(1)},${q.z.toFixed(1)} v ${v.x.toFixed(1)},${v.y.toFixed(1)},${v.z.toFixed(1)} off ${off.toFixed(0)} ${w.spent ? 'DEAD' : w.taut ? 'tight' : 'loose'} len ${w.length.toFixed(1)} piv ${w.anchor.x.toFixed(0)},${w.anchor.y.toFixed(0)},${w.anchor.z.toFixed(0)} real ${a.x.toFixed(0)},${a.y.toFixed(0)},${a.z.toFixed(0)}${w.held ? ' held' : ''}${w.drift ? ' drift' : ''}${touch ? ' touch' : ''}`);
  }
  return { toWeb, fake, street, wall, sag, sp: move / T, g, jump, maxV };
}
export function hangStats(cfg, T = 10, step = 3, eyes = false) { const r = holdCases().filter((_, k) => k % step === 0).map((c) => hang(cfg, { ...c, eyes }, T)).filter(Boolean), n = r.length, P = (f) => r.filter(f).length, M = (k) => r.map((q) => q[k]).sort((a, b) => a - b)[n >> 1];
  return { n, fake1: P((q) => q.fake > 1), fakeAvg: +(r.reduce((a, q) => a + q.fake, 0) / n).toFixed(2), wall2: P((q) => q.wall > 2), street: P((q) => q.street > 0.2), sag: P((q) => q.sag > 0.5), toWeb: +M('toWeb').toFixed(1), speed: +M('sp').toFixed(1), g: +M('g').toFixed(1), g8: P((q) => q.g > 8), jump: P((q) => q.jump > 0.3) }; }
if (process.argv[1]?.endsWith('v51cases.mjs')) { const { CONFIG } = await import('../src/config.js'); console.log('v50', JSON.stringify(hangStats({ ...CONFIG, features: { ...CONFIG.features, hangSwing: false } }))); console.log('now', JSON.stringify(hangStats(CONFIG))); console.log('looking at the web: v50', JSON.stringify(hangStats({ ...CONFIG, features: { ...CONFIG.features, hangSwing: false } }, 10, 3, true))); console.log('now', JSON.stringify(hangStats(CONFIG, 10, 3, true))); }
