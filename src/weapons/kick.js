// v102: how a gun's kick is drawn: it goes up over a few pictures and comes back with the gun's own strength. Only drawing: shots and hits do not use it. PURE.
/** now = what is drawn, to = the gun's recoil, C = CONFIG.featureValues.shotFlow. */
export function kickFlow(now, to, dt, C) {
  const goal = to * C.kickBig; return goal > now ? now + (goal - now) * (1 - Math.exp(-dt / C.kickUp)) : Math.max(goal, now - (now - goal) * (1 - Math.exp(-dt / (C.kickUp * 0.7))));
}
