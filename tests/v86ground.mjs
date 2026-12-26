// Webs on the ground and on roofs (user, 2026-12-26: "swing on the ground, do webs on the ground … the pull method on the ground, like on the roof").
// A person: aims at the floor, Trigger, 0.15 s later hauls the arm back (0.4 m in 0.25 s), keeps or lets go.
import { CONFIG } from '../src/config.js';
import { set } from '../src/physics/vec.js';
import { createRig, createHand } from '../src/rig.js';
import { createGrid, makeBox } from '../src/physics/collision.js';
import { createWeb, attachWeb, releaseWeb } from '../src/physics/web.js';
import { createSimState, runFrame } from '../src/physics/step.js';
const F = 1 / 72;
export function ground(cfg, { roof = 0, h0 = 0, v0 = 0, ahead = 10, side = 0, hands = [1], pull = true, up = 0.1, repeat = 1, keep = false, secs = 2, len = 0.4, dur = 0.25 } = {}) {
  const rig = createRig({ x: 0, y: roof + h0, z: 0 }), s = createSimState(rig, [createHand('left', 3), createHand('right', 3)], [createWeb('left'), createWeb('right')], { grid: createGrid(roof ? [makeBox(-60, 0, -300, 60, roof, 60)] : [], 8), groundY: 0 }, cfg);
  s.headLocal.y = cfg.playerEyeHeight; const home = (i) => [i ? 0.2 : -0.2, cfg.playerEyeHeight - 0.15, -0.4];
  s.hands.forEach((h, i) => { set(h.gripPos, ...home(i)); h.connected = true; }); if (!h0) rig.grounded = true; else set(rig.velocity, 0, 0, -v0);
  const yaw = Math.atan2(side, ahead); set(s.headFwd, Math.sin(yaw), -0.2, -Math.cos(yaw));
  for (let k = 0; k < 8; k++) runFrame(s, F);
  if (!h0 && v0) set(rig.velocity, 0, 0, -v0);
  const o = { top: 0, speed: 0, low: 9, start: null, jerk: 0 }, d0 = [], p0 = { ...rig.position }, pv = { ...rig.velocity };
  for (let n = 0; n < repeat; n++) {
    const z0 = { ...rig.position };
    for (const i of hands) { set(s.hands[i].gripPos, ...home(i)); s.hands[i].triggerDown = true; attachWeb(s.webs[i], { x: rig.position.x + side + (hands.length > 1 ? (i ? 0.7 : -0.7) : 0), y: roof, z: rig.position.z - ahead }, { x: rig.position.x, y: rig.position.y + s.headLocal.y - cfg.chestOffset, z: rig.position.z }, s.cfg, 0, s.headLocal.y - cfg.chestOffset, { x: 0, y: 1, z: 0 }, rig.velocity, rig.grounded, s.headFwd, s.world.grid); }
    for (let k = 0; k < Math.round((repeat > 1 ? 0.75 : secs) / F); k++) {
      const t = k * F - 0.15; if (pull && t >= 0 && t < dur) for (const i of hands) { const g = s.hands[i].gripPos, a = Math.PI / 2 * Math.sin(Math.PI * t / dur) / dur * len * F; g.z += a * Math.cos(up * 3); g.y += a * up; }
      if (!keep && t > dur + 0.1) for (const i of hands) if (s.webs[i].active) { releaseWeb(s.webs[i], rig.velocity, s.cfg, rig); s.hands[i].triggerDown = false; }
      runFrame(s, F); const v = rig.velocity, sp = Math.hypot(v.x, v.z), h = rig.position.y - roof;
      if (o.start === null && t > 0 && sp > v0 + 1.5) o.start = Math.round(t * 1000); o.top = Math.max(o.top, h); o.speed = Math.max(o.speed, sp); if (n || k > 20) o.low = Math.min(o.low, h);
      o.jerk = Math.max(o.jerk, Math.hypot(v.x - pv.x, v.y - pv.y, v.z - pv.z) / F / 9.81); Object.assign(pv, v);
    }
    d0.push(+Math.hypot(rig.position.x - z0.x, rig.position.z - z0.z).toFixed(1));
  }
  return { way: d0.join(' '), side: +(rig.position.x - p0.x).toFixed(1), top: +o.top.toFixed(2), end: +(rig.position.y - roof).toFixed(2), speed: +o.speed.toFixed(1), start: o.start, g: +o.jerk.toFixed(1) };
}
if (process.argv[1]?.endsWith('v86ground.mjs')) {
  const show = (t, o) => console.log(t.padEnd(34), JSON.stringify(ground(CONFIG, o)));
  for (const roof of [0, 20]) for (const hands of [[1], [0, 1]]) for (const ahead of [4, 10, 25]) show(`${roof ? 'roof' : 'street'} ${hands.length}h ${ahead} m`, { roof, hands, ahead });
  show('roof side 10', { roof: 20, ahead: 1, side: 10 }); show('street hold, no pull', { pull: false, keep: true }); show('street keep holding', { keep: true, secs: 3 });
  show('street 5 in a row 1h', { repeat: 5 }); show('street 5 in a row 2h', { repeat: 5, hands: [0, 1] }); show('roof 5 in a row 1h', { repeat: 5, roof: 20 });
  for (const h0 of [2, 5, 12]) show(`air ${h0} m, 12 m/s, 1h`, { h0, v0: 12, ahead: 15 }); show('air 5 m hold no pull', { h0: 5, v0: 12, ahead: 15, pull: false, keep: true }); show('air 5 m, 5 in a row', { h0: 5, v0: 12, ahead: 15, repeat: 5 });
}
