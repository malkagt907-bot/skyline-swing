// Random-play bug hunt (v49): a pretend player swings for a long time in a city grid and in the real test map, with both
// hands (old web still held while the next is shot), any direction, head turning only part of the way, long and short
// holds, pulls, swing jumps. Counts things that should not happen. node tests/playFuzz.mjs
const { v3, set } = await import('../src/physics/vec.js');
const { createRig, createHand } = await import('../src/rig.js');
const { createGrid, raycast } = await import('../src/physics/collision.js');
const { createWeb, attachWeb, releaseWeb, findWebTarget } = await import('../src/physics/web.js');
const { createSimState, runFrame } = await import('../src/physics/step.js');
const { arenaBoxes } = await import('../src/world/arenaLayout.js');
const { boxes } = await import('./v48cases.mjs');
const F = 1 / 72, R = Math.PI / 180, MAPS = { city: boxes, arena: arenaBoxes() }, GRIDS = { city: createGrid(boxes, 8), arena: createGrid(arenaBoxes(), 8) };
const rng = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
/** One random run. opts: pull / jump = chance per web, overlap = chance to keep the old web while shooting the next. */
export function play(cfg, seed, { map = 'city', T = 20, pull = 0.2, jump = 0.05, overlap = 0.4, log = null, slew = 0 } = {}) {
  const r = rng(seed * 7919 + 13), grid = GRIDS[map], world = { grid, groundY: 0 };
  const rig = createRig({ x: 0, y: 22, z: map === 'city' ? 0 : -20 });
  const s = createSimState(rig, [createHand('left', 3), createHand('right', 3)], [createWeb('left'), createWeb('right')], world, cfg);
  s.headLocal.y = cfg.playerEyeHeight; set(rig.velocity, 0, 0, -10); rig.grounded = false;
  const n = { accident: 0, webs: 0, spike: 0, felt: 0, felt10: 0, jumpPos: 0, deadEarly: 0, looseFall: 0, stuck: 0, street: 0, streetOnWeb: 0, back: 0, inside: 0, nan: 0, slow: 0 }, ex = {};
  const note = (k, d) => { n[k]++; (ex[k] ??= []).push({ map, seed, t: +t.toFixed(2), ...d }); };
  const held = [0, 0], plan = [null, null], base = [0, 1].map((i) => v3(i ? 0.3 : -0.3, cfg.playerEyeHeight - 0.25, -0.35)), yank = [null, null];
  let t = 0, wait = 0.2, look = 0, body = 0, hand = 1, touch = 99, stuckT = 0, streetT = 0, looseT = [0, 0], spikeCool = 0, feltCool = 0, ph = [], hist = [], spSum = 0, fr = 0;
  const w0 = [null, null];
  while (t < T) {
    const v = rig.velocity, hv = Math.hypot(v.x, v.z), trav = Math.atan2(v.x, -v.z), chest = v3(rig.position.x, rig.position.y + s.headLocal.y - cfg.chestOffset, rig.position.z);
    // shoot
    wait -= F;
    if (wait <= 0 && !s.webs[hand].active) {
      let yaw = (r() < 0.6 ? (r() - 0.5) * 100 : (r() - 0.5) * 320), up = 25 + r() * 35; const lk = [0, 0.3, 0.5, 0.8, 1][Math.floor(r() * 5)];
      if (Math.abs(yaw) > 15) hand = yaw > 0 ? 1 : 0;
      if (!s.webs[hand].active) {
        const A = trav + yaw * R; look = trav + yaw * lk * R;
        set(s.headFwd, Math.sin(look), 0, -Math.cos(look));
        const e = up * R, hit = findWebTarget((a, b, c, o) => raycast(grid, a, b, c, null, o), chest, v3(Math.sin(A) * Math.cos(e), Math.sin(e), -Math.cos(A) * Math.cos(e)), cfg.webMaxRange, cfg.aimAssistAngle, { point: v3(), normal: v3() });
        if (hit) {
          attachWeb(s.webs[hand], hit.point, chest, s.cfg, 0, s.headLocal.y - cfg.chestOffset, hit.normal, v, rig.grounded, s.headFwd, grid);
          n.webs++; held[hand] = 0; plan[hand] = { hold: 0.5 + r() * 1.6, act: r() < pull ? 'pull' : r() < jump / (1 - pull) ? 'jump' : null, at: 0.25 + r() * 0.8, yaw, lk, sp: hv };
          const _c = s.webs[hand], _ds = Math.hypot(hit.point.x - chest.x, hit.point.y - chest.y, hit.point.z - chest.z); w0[hand] = { shot: +_ds.toFixed(1), rope0: +_c.length.toFixed(1), rise: +(_c.anchor.y - chest.y).toFixed(1), x: v.x, z: v.z, sp: Math.hypot(v.x, v.y, v.z), yaw: Math.round(yaw), lk };
          const o = 1 - hand; if (s.webs[o].active) { if (r() < overlap) plan[o].hold = held[o] + 0.15 + r() * 0.5; else { releaseWeb(s.webs[o], v, s.cfg, rig); } }
          wait = 0.45 + r() * 1.2; hand = 1 - hand;
        } else wait = 0.12;
      } else wait = 0.1;
    }
    s.hands[1].primaryPressed = false;
    // v51 slew (°/s): a real body turns at a finite speed (0 = the old instant turn, which throws the hands round in one frame)
    if (slew) { let d = look - body; d -= 2 * Math.PI * Math.round(d / 2 / Math.PI); body += Math.sign(d) * Math.min(Math.abs(d), slew * R * F); set(s.headFwd, Math.sin(body), 0, -Math.cos(body)); } else body = look;
    for (let i = 0; i < 2; i++) {
      const w = s.webs[i], h = s.hands[i], c = Math.cos(body), q = Math.sin(body);
      if (w.active) { held[i] += F; const p = plan[i];
        if (p.act === 'pull' && held[i] >= p.at && !yank[i]) { const l = Math.hypot(w.visualAnchor.x - chest.x, w.visualAnchor.y - chest.y, w.visualAnchor.z - chest.z); yank[i] = { t: 0, x: (w.visualAnchor.x - chest.x) / l, y: (w.visualAnchor.y - chest.y) / l, z: (w.visualAnchor.z - chest.z) / l }; }
        if (p.act === 'jump' && held[i] >= p.at) { s.hands[1].primaryPressed = true; p.act = null; }
        if (held[i] > p.hold && !yank[i]) { releaseWeb(w, v, s.cfg, rig); wait = Math.min(wait, 0.3); } }
      let k = 0; const y = yank[i]; if (y) { y.t += F; k = y.t < 0.18 ? y.t / 0.18 : Math.max(0, 1 - (y.t - 0.18) / 0.5); if (y.t > 0.7) yank[i] = null; }
      const b = base[i]; set(h.gripPos, b.x * c - b.z * q - (y ? y.x * k * 0.45 : 0), b.y - (y ? y.y * k * 0.45 : 0), b.x * q + b.z * c - (y ? y.z * k * 0.45 : 0)); h.connected = true;
    }
    const was = s.webs.map((w) => ({ a: w.active, sp: w.spent })), p0 = { ...rig.position }, v0 = { ...v };
    runFrame(s, F); t += F; fr++; if (s.zipEvent >= 0 && !yank[0] && !yank[1]) n.accident++;
    if (!Number.isFinite(rig.position.x + rig.position.y + v.x)) { note('nan', {}); break; }
    touch = s.wallTouch || rig.grounded || s.planted > 0 ? 0 : touch + 1;
    const sp = Math.hypot(v.x, v.y, v.z); spSum += sp;
    hist.push({ ...v }); if (hist.length > 4) hist.shift(); const o = hist[0], W = F * Math.max(1, hist.length - 1);
    const g = Math.hypot(v.x - o.x, v.y - o.y - cfg.gravity * W, v.z - o.z) / W / 9.8;
    const desc = () => ({ webs: s.webs.map((w, i) => w.active ? `${i ? 'R' : 'L'} yaw${w0[i].yaw} lk${w0[i].lk} held${held[i].toFixed(1)} shot${w0[i].shot} rope${w0[i].rope0} rise${w0[i].rise} len${w.length.toFixed(0)}${w.turn ? ' turn' : ''}${w.stray ? ' stray' : ''}${w.switchBack ? ' back' : ''}${w.spent ? ' DEAD' : w.taut ? ' tight' : ' loose'}${w.nWraps ? ' wrap' : ''}` : '-').join(' | '), y: +rig.position.y.toFixed(1), v: [v.x, v.y, v.z].map((q) => +q.toFixed(1)).join(','), g: +g.toFixed(1), act: (s.handPull ? 'PULL ' : '') + (rig.liftLeft > 0 ? 'lift' : '') });
    spikeCool -= F; if (g > 6 && touch > 4 && !s.handPull && !s.pullTurn && !yank[0] && !yank[1] && spikeCool <= 0) { spikeCool = 0.4; note('spike', desc()); }
    // v50 felt jolts: from how the body really moved (a body stopped in one frame while its speed only fades is invisible to `spike`); over 5 frames
    ph.push({ ...rig.position }); if (ph.length > 11) ph.shift();
    if (ph.length === 11) { const a = ph[0], b = ph[5], c = ph[10], T5 = 5 * F, fg = Math.hypot(c.x - 2 * b.x + a.x, c.y - 2 * b.y + a.y - cfg.gravity * T5 * T5, c.z - 2 * b.z + a.z) / T5 / T5 / 9.8;
      feltCool -= F; if (fg > 6 && touch > 11 && !s.handPull && !s.pullTurn && !yank[0] && !yank[1] && feltCool <= 0) { feltCool = 0.4; n.felt++; if (fg > 10) n.felt10++; } }
    const st = Math.hypot(rig.position.x - p0.x - v.x * F, rig.position.y - p0.y - v.y * F, rig.position.z - p0.z - v.z * F); if (st > 0.3 && touch > 2) note('jumpPos', { st: +st.toFixed(2), ...desc() });
    for (let i = 0; i < 2; i++) { const w = s.webs[i];
      if (w.active && w.spent && !was[i].sp && held[i] < 0.35) note('deadEarly', desc());
      looseT[i] = w.active && !w.taut && v.y < -3 && rig.position.y > 2 && !s.webs[1 - i].taut && held[i] > 0.1 ? looseT[i] + F : 0; if (Math.abs(looseT[i] - 0.7) < F / 2) note('looseFall', desc()); }
    stuckT = sp < 1.5 && !rig.grounded && !(s.planted > 0) ? stuckT + F : 0; if (Math.abs(stuckT - 0.7) < F / 2) note('stuck', desc());
    streetT = rig.position.y < 0.3 ? streetT + F : 0; if (Math.abs(streetT - 0.2) < F / 2) { note('street', desc()); if (s.webs.some((w) => w.active)) n.streetOnWeb++; }
    const inB = MAPS[map].find((b) => chest.x > b.min.x + 0.1 && chest.x < b.max.x - 0.1 && chest.y > b.min.y + 0.1 && chest.y < b.max.y - 0.1 && chest.z > b.min.z + 0.1 && chest.z < b.max.z - 0.1); if (inB) note('inside', desc());
    for (let i = 0; i < 2; i++) { const w = s.webs[i], a = w0[i]; if (w.active && a && !a.done && Math.abs(a.yaw) < 60 && a.sp > 6 && touch > 30 && (v.x * a.x + v.z * a.z) / Math.hypot(a.x, a.z) < -3) { a.done = 1; note('back', desc()); } }
    if (log) log.push([+t.toFixed(2), +rig.position.x.toFixed(1), +rig.position.y.toFixed(1), +rig.position.z.toFixed(1), JSON.stringify(desc())].join(' '));
    if (rig.position.y < -5) break;
  }
  n.speed = spSum / fr; return { n, ex };
}
export function hunt(cfg, N = 60, opts = {}) {
  const tot = {}, ex = {};
  for (const map of ['city', 'arena']) for (let k = 0; k < N; k++) { const r = play(cfg, k, { map, ...opts }); for (const q in r.n) tot[q] = (tot[q] || 0) + r.n[q]; for (const q in r.ex) (ex[q] ??= []).push(...r.ex[q]); }
  tot.speed = +(tot.speed / 2 / N).toFixed(1); return { tot, ex };
}
if (process.argv[1]?.endsWith('playFuzz.mjs')) {
  const { CONFIG } = await import('../src/config.js'); const { tot, ex } = hunt(CONFIG); console.log(JSON.stringify(tot));
  for (const k of ['spike', 'jumpPos', 'deadEarly', 'looseFall', 'stuck', 'back', 'inside', 'street']) { console.log('\n' + k); (ex[k] || []).filter((_, i, a) => i % Math.ceil(a.length / 9) === 0).forEach((e) => console.log(' ', JSON.stringify(e))); }
}
