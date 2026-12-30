// Your hands in the mall: a button is pressed by touching it, or by pointing at it (or at the thing itself) and pulling the Trigger. PURE (no three.js).
// data = city.data.lobby: closet.js holds the rules, data.pressed(target) moves the drawn button.
import { LOBBY } from './plan.js';
const TIP = 0.08;      // m: your fingertips are this far in front of the middle of your hand
/** say = { pressed(i, target, words) }. step(...) → [left busy, right busy]: a hand that points at a thing in the shops shoots no web. */
export function shopHands(data, say = {}) {
  const { closet } = data, busy = [false, false], held = [false, false], tip = { x: 0, y: 0, z: 0 };
  const press = (i, t, words) => { data.pressed?.(t); say.pressed?.(i, t, words); };
  return {
    busy,
    /** hands = the two hands (aimOrigin, aimDir, triggerPressed, trigger, connected), at = where they are drawn (world), full[i] = holds something, y = how high your body is. */
    step(hands, at, full, y) {
      busy[0] = busy[1] = false; if (y > LOBBY.below) { if (closet.target) closet.target = null; held[0] = held[1] = false; return busy; }
      let seen = null;
      for (let i = 0; i < 2; i++) {
        const h = hands[i]; if (!h.connected || full[i]) { held[i] = false; continue; }
        tip.x = at[i].x + h.aimDir.x * TIP; tip.y = at[i].y + h.aimDir.y * TIP; tip.z = at[i].z + h.aimDir.z * TIP;
        const t = closet.touch(tip, i); if (t) press(i, t, closet.words);
        const a = closet.aim(h.aimOrigin, h.aimDir); if (a) seen = a;
        if (a && h.triggerPressed) { held[i] = true; press(i, a, closet.choose()); }
        if (held[i] && !(h.trigger > 0.1)) held[i] = false;
        busy[i] = !!a || held[i];
      }
      closet.target = seen; return busy;
    },
  };
}
