// How far the tracking space is lowered so that you stand there with a gorilla's short body (PURE; switch bodyFit, v113).
// Before, your height was the highest your head had ever been: after putting the headset on from above, or after the headset moved its floor, your hands
// were inside the ground for good and pushed you up. And bending down put your eyes into the ground.
// Now: your height is the highest your head has STAYED in the last `window` seconds, it changes softly, and bent down your eyes stay over the ground.
export function makeBodyFit() { return { stand: 0, lower: 0, high: 0, t: 0, tops: [], }; }
export const resetFit = (s) => { s.stand = s.high = s.t = 0; s.tops.length = 0; };
/** Your eyes over the floor of the game when the head would be at e: the same down to `soft`, below that they come closer and closer to `least`, never under it. */
export const eyeOver = (e, V) => (e >= V.soft ? e : V.least + (V.soft - V.least) * Math.exp((e - V.soft) / (V.soft - V.least)));
/** Every picture. y = height of the head over the real floor, lowerFor(height) = how far a person this tall is lowered. Returns the metres to lower everything by. */
export function stepBodyFit(s, y, dt, lowerFor, V) {
  if (!(y > 0.3)) return s.lower;
  if (!s.stand) s.stand = y;
  s.high = y > s.stand + 0.01 ? s.high + dt : 0; if (s.high > V.sure) s.stand = Math.min(y, s.stand + V.rise * dt);      // a jump or a lifted headset is over before that
  const slot = Math.floor(s.t / 2), keep = Math.ceil(V.window / 2); s.t += dt; if (s.tops.length <= slot) s.tops.push(y); else s.tops[slot] = Math.max(s.tops[slot], y);      // the highest of every 2 s
  if (s.tops.length > keep) { s.tops.shift(); s.t -= 2; const top = Math.max(...s.tops); if (top < s.stand - V.off) s.aim = top; }
  if (s.aim) { if (y > s.aim + 0.02) s.aim = 0; else { s.stand = Math.max(s.aim, s.stand - V.sink * dt); if (s.stand <= s.aim) s.aim = 0; } }
  const low = lowerFor(s.stand), e = y - low; s.lower = y - eyeOver(e, V); return s.lower;
}
