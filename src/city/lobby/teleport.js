// Walking through portals. PURE (no three.js, no page), made for the viewer and for the VR game.
//   const tp = makeTeleporter(world.data.teleports);  each step: const hit = tp.step(dt, x, y, z); if (hit) move the player to hit.to
// x, y, z = the player's feet. After a jump nothing happens until 1 second is over AND you are outside of every portal, so you never bounce back.
import { LOBBY } from './plan.js';
export const inLobby = (y) => y < LOBBY.below;
/** r = radius of the round opening, (x, y, z) = its middle. */
export const inside = (t, x, y, z) => Math.hypot(x - t.x, z - t.z) < t.r * 0.7 && y < t.y + t.r * 0.8 && y > t.y - t.r - 0.9;
export function makeTeleporter(list, wait = 1) {
  let rest = 0, armed = true;
  return {
    /** Call after every other jump too (menu, respawn). */
    arrived() { rest = wait; armed = false; },
    step(dt, x, y, z) {
      rest = Math.max(0, rest - dt); const t = list.find((q) => inside(q, x, y, z));
      if (!armed) { if (!t && rest <= 0) armed = true; return null; }
      if (!t) return null; rest = wait; armed = false; return t;
    },
  };
}
/** The walker of the viewer knows one ground height per place. In the lobby, 200 m under the park, only the solid boxes count. */
export function twoLevels(make, ground) {
  let low = false; const me = make((x, z) => (low ? -900 : ground(x, z))), { place, update, clearance, below } = me;
  me.place = (x, y, z) => { low = inLobby(y); return place(x, y, z); }; me.update = (dt, i) => { low = inLobby(me.p.y); return update(dt, i); }; me.clearance = (y) => { low = inLobby(y); return clearance(y); }; me.below = () => { low = inLobby(me.p.y); return below(); }; return me;
}
/** Fell out of the world? (the lobby lies between) */
export const lost = (y) => (y < -60 && y > -120) || y < -230;
