// Path smoothness probe (v24): records the body path of a pull/throw and of a swing chain and finds
// "kinks" — frames where the flight direction or speed changes sharply. The user's picture 1: one
// smooth curve (rise, rounded top, gentle way down) with no corners.
// node tests/pathProbe.mjs [json]
import { CONFIG } from '../src/config.js';
import { v3 } from '../src/physics/vec.js';
import { makeBox } from '../src/physics/collision.js';
import { makeSim, run, web, chest, FRAME } from './scenarios.mjs';
import { chain } from './chainSim.mjs';

const look = (m, p) => { const c = chest(m), dx = p.x - c.x, dy = p.y - c.y - CONFIG.chestOffset, dz = p.z - c.z, l = Math.hypot(dx, dy, dz); Object.assign(m.s.headFwd, { x: dx / l, y: dy / l, z: dz / l }); };

export function track(m, secs, motion) {
  const pts = [];
  let pv = null;
  run(m, secs, (mm, t) => {
    motion && motion(mm, t);
    const v = mm.s.rig.velocity, p = mm.s.rig.position, s = Math.hypot(v.x, v.y, v.z);
    let turn = 0;
    if (pv && s > 1 && pv.s > 1) turn = Math.acos(Math.max(-1, Math.min(1, (v.x * pv.x + v.y * pv.y + v.z * pv.z) / (s * pv.s)))) * 180 / Math.PI;
    pts.push({ t, x: p.x, y: p.y, z: p.z, s, turn, dS: pv ? s - pv.s : 0, zip: !!mm.s.zip, sp: !!mm.s.swingPull, w: mm.s.webs.map(w => +w.active).join(''), wall: !!mm.s.rig.wallHit, g: !!mm.s.rig.grounded });
    pv = { x: v.x, y: v.y, z: v.z, s };
  });
  return pts;
}
export function kinks(pts, n = 6) {
  // turn rate per frame relative to a smooth curve: flag big turns and big speed jumps
  return [...pts].map((p, i) => ({ ...p, i, bad: p.turn + Math.abs(p.dS) * 6 })).sort((a, b) => b.bad - a.bad).slice(0, n)
    .map(p => `t ${p.t.toFixed(2)} turn ${p.turn.toFixed(1)}° dSpeed ${p.dS.toFixed(2)} sp ${p.s.toFixed(1)} y ${p.y.toFixed(1)} webs ${p.w} zip ${+p.zip} spull ${+p.sp} wall ${+p.wall} ground ${+p.g}`);
}

export const CASES = {
  // PULLING MOVEMENT video: stand, two webs at a wall spot you look at, pull back → fly to it
  pullWall(cfg = CONFIG) {
    const m = makeSim(cfg, [makeBox(-15, 0, -40, 15, 30, -20)], { x: 0, y: 0, z: -4 }); run(m, 0.3);
    web(m, 0, v3(-2, 10, -20), v3(0, 0, 1)); web(m, 1, v3(2, 10, -20), v3(0, 0, 1)); run(m, 0.2); look(m, v3(0, 10, -20));
    const t0 = m.t; return { m, pts: track(m, 2.2, (mm, t) => { if (t - t0 < 0.12) { mm.s.hands[0].gripPos.z += 3 / 72; mm.s.hands[1].gripPos.z += 3 / 72; } }) };
  },
  // SWING+PULL video 15–17 s / 27–30 s: two webs at a building's top edge → up and over onto the roof
  pullOverRoof(cfg = CONFIG) {
    const m = makeSim(cfg, [makeBox(-15, 0, -40, 15, 16, -20)], { x: 0, y: 0, z: -2 }); run(m, 0.3);
    web(m, 0, v3(-2, 15, -20), v3(0, 0, 1)); web(m, 1, v3(2, 15, -20), v3(0, 0, 1)); run(m, 0.2); look(m, v3(0, 15, -20));
    const t0 = m.t; return { m, pts: track(m, 2.5, (mm, t) => { if (t - t0 < 0.12) { mm.s.hands[0].gripPos.z += 3 / 72; mm.s.hands[1].gripPos.z += 3 / 72; } }) };
  },
  // mid-air: falling forward, web a wall ahead you look at, pull back
  airThrow(cfg = CONFIG) {
    const m = makeSim(cfg, [makeBox(-15, 0, -60, 15, 40, -40)], { x: 0, y: 20, z: 0 }, { x: 0, y: -3, z: -8 });
    web(m, 1, v3(0, 25, -40), v3(0, 0, 1)); run(m, 0.15); look(m, v3(0, 25, -40));
    const t0 = m.t; return { m, pts: track(m, 2.5, (mm, t) => { if (t - t0 < 0.12) mm.s.hands[1].gripPos.z += 3 / 72; }) };
  },
};

if (process.argv[1] && process.argv[1].endsWith('pathProbe.mjs')) {
  const json = process.argv[2] === 'json', out = {};
  for (const [k, f] of Object.entries(CASES)) {
    const { m, pts } = f(); out[k] = pts;
    if (!json) { console.log(`\n${k}: end y ${m.s.rig.position.y.toFixed(1)} z ${m.s.rig.position.z.toFixed(1)}  maxG ${m.maxG.toFixed(1)} jerk ${m.maxJerkG.toFixed(1)}`); kinks(pts).forEach(l => console.log('  ' + l)); }
  }
  const tr = []; const r = chain(CONFIG, { trace: tr });
  if (!json) console.log(`\nchain: ${r.dist.toFixed(0)} m, peak ${r.maxG.toFixed(1)} g, jerk? keys`, tr[0] && Object.keys(tr[0]));
  out.chain = tr;
  if (json) console.log(JSON.stringify(out));
}
