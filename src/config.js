// ALL tunable numbers live here. Say "make X stronger" → change one value below.
// Units: meters, seconds, m/s, m/s².

export const CONFIG = {
  // --- Physics driver ---
  physicsHz: 120,          // fixed physics step rate, independent of render rate
  maxSubstepsPerFrame: 6,  // safety: never run more than this many steps per rendered frame

  // --- Player / spawn ---
  spawn: { x: 0, y: 0, z: 3 },   // rig origin = your real-world floor
  playerEyeHeight: 0.62,         // tests + typical result of the VR measurement below
  bodyHeightRatio: 0.40,         // VR: game eye height = real standing eye height × this. 0.46 = relaxed hands just touch the floor; lower = shorter, hands reach deeper
  minEyeHeight: 0.45,            // m: never shorter than this
  autoBodyHeight: true,          // false = use your real height (you have to crouch to touch the floor)
  desktopEyeHeight: 0.62,        // desktop debug only (same short body as VR)

  // --- Hands ---
  handRadius: 0.05,              // hand collider sphere radius (Gorilla Tag uses 0.05)
  handVelocitySmoothingFrames: 3,// average of last N physics samples (kills tracking jitter)
  handVelocityCap: 10,           // m/s; any faster is treated as a tracking glitch and clamped

  // --- Gravity / body ---
  // ONE gravity, always on, the same everywhere (running, jumping, falling, swinging, pulling) — v20.
  // (Before v20 it switched: ×1.0 going up, ×1.6 falling, ×1.4 on a web, ×1.0 pulling.)
  gravity: -13.5,          // m/s² (≈ 1.4 × Earth): strong and weighty. MAIN "gravity strength" knob
  airDrag: 0.04,           // per second, always on: light air resistance
  maxSpeed: 16,            // m/s: above this, air resistance grows fast (soft, never a hard clamp)...
  terminalVelocity: 22,    // m/s: ...so that a long fall tops out at this speed (sets that extra drag)
  groundFriction: 5,       // per second, horizontal slow-down while feet are on the ground
  headRadius: 0.18,        // head collider (keeps you out of walls)
  feetRadius: 0.25,        // feet collider (stands on floor / roofs)
  fallRespawnY: -10,       // below this → respawn

  // --- Gorilla hand-push locomotion ---
  pushMultiplier: 1.75,    // launch speed = hand speed × this. Main "jump power" knob (v20: 1.5 → 1.75 = same jump height under the stronger gravity)
  maxPushSpeed: 11.7,      // cap on speed you can get from hands alone (v20: 10 → 11.7, same highest jump)
  pushMinSpeed: 0.3,       // m/s: slower hand movement while touching = you just hold still (Gorilla Tag 'velocityLimit')
  catchSurfaces: true,     // true = a gentle touch catches walls (no bump-off). false = exactly like the original GT code
  surfaceStick: 0.01,      // m: a touching hand stays stuck until pulled this far off the surface (higher = stickier walls)
  wallPushOffSpeed: 0.8,   // m/s: pushing off a wall slower than this keeps you on it; faster = wall jump
  handSlip: 0.03,          // slide while BOTH hands touch (GT defaultSlideFactor)
  handSlipOneHand: 0.001,  // slide with one hand / first sweep (GT: 0.001). 0 = glue, 1 = ice
  maxArmLength: 1.5,       // m: hands can't reach further than this from your head
  unStickDistance: 1.0,    // m: a stuck hand pulled this far from where it's stuck lets go
  handCastPrecision: 0.995,// GT 'precision': sweeps use a slightly smaller sphere so sliding along a surface doesn't scrape
  handTeleportDistance: 0.6, // m: a hand jumping further than this in one frame is a tracking glitch → ignored
  gripHold: true,          // Grip (no web on that hand) = grab and stick to walls/ledges, even pulling away from them
  handGhostSpeed: 9,       // m/s: faster than this, hands brush past walls (no dead stop at swing speed). 0 = off
  webHandGhostSpeed: 2.5, // m/s: on a tight web and moving faster than this, hands slide past walls too (zip up the wall)
  gripReach: 0.08,         // m: Grip grabs a surface this close to your hand (no need to touch exactly)

  // --- Webs --- (physics: src/physics/web.js; decisions: NOTES.md "Web rebuild")
  webMaxRange: 70,
  aimAssistAngle: 4,       // degrees: forgiving cone if the ray narrowly misses (v19: 2.5 → 4, easier to hit a web)
  // Pull (hold Grip on a web hand, or yank the web hand back): one force toward the web spot.
  webPullAccel: 39,        // m/s² (~4 g): how hard a full pull accelerates you toward the web. MAIN "pull power" knob (v20: 35 → 39 so a pull beats the stronger gravity by the same margin)
  webPullMinShare: 0.5,    // a pull to the web spot (zip) always gets at least this part of webPullAccel...
  webSwingPullMinShare: 0.15, // ...a pull mid-swing only this, when the rope is already holding you on a fast, tight arc
                           //   (one rope, one strength: the swing comes first, so a pull never stacks into a 7–8 g jolt — v20)
  webPullMaxSpeed: 18,     // m/s: REEL SPEED — a pull stops adding speed once you close on the web this fast
                           //   (the rope reels in behind you as you go; a half-squeezed Grip pulls half as hard)
  // ZIP THROW (v21, user's reference videos + answers): a small pull-back of the web hand throws you
  // toward the web spot and the web lets go (you fly free). Harder = faster. Grip does nothing on webs.
  zipThrow: true,          // on/off
  zipYankMin: 2.0,         // m/s: pull the web hand back at least this fast = a pull-back (v23: 1.2 → 2; a relaxed swinging arm reaches ~1.9)
  zipArmDelay: 0.12,       // s: after a web sticks, ignore the arm this long (the shooting gesture is not a pull-back)
  // v24: the throw follows ONE smooth curve (user's picture 1) — no kick, no corner, no jolt
  zipSpeedMin: 9,          // m/s: AVERAGE speed of the throw for the smallest pull-back. MAIN "throw power" knob
  zipSpeedPerYank: 3,      // m/s more per 1 m/s faster pull-back (harder = faster)
  zipSpeedMax: 16,         // m/s: fastest average from one hand
  zipTwoWebScale: 1.25,    // both hands pulled back together: one throw to the middle, this much faster
  zipPairWindow: 0.1,      // s: a pull-back is measured this long (its peak = strength); the other hand may join (two-web throw)
  zipMinTime: 0.35,        // s: shortest throw (a very close web doesn't give an instant jolt)
  zipMaxReach: 35,         // m: a farther web carries you this far toward it, then you fly on free
  zipGuideMaxAccel: 45,    // m/s² (~4.6 g): the hardest push you feel on the way for a small pull-back (a throw is made longer rather than harder)...
  zipGuideHardScale: 1.6,  // ...a harder pull-back allows up to this many times more (harder = sooner)
  zipStartTug: 20,         // m/s² (~2 g): the throw starts with this tug at once (responsive), then builds smoothly
  zipGuideKv: 30,          // 1/s: how tightly your body follows the curve (higher = more exact)...
  zipGuideKp: 4,           // 1/s: ...and pulls back onto it if pushed off
  zipOverSpeed: 5,         // m/s: going OVER a roof edge: still moving on over the roof this fast...
  zipOverRise: 1.5,        // m/s: ...and still rising this much at the edge (rounded top, then down onto the roof)
  zipOverIn: 1.2,          // m: ...aiming this far in past the edge
  // LOOK decides what a pull-back does (v23): looking at the web = the throw above; looking away =
  // a smooth push along your swing, web kept ("pull me straight to keep the swing").
  zipLookAngle: 30,        // degrees: the web this close to where you look = "looking at the web"
  swingPull: true,         // on/off (off = every pull-back is a throw)
  swingPullMin: 5,         // m/s: speed a small pull-back adds along your swing. MAIN "swing pull" knob
  swingPullPerYank: 2,     // m/s more per 1 m/s faster pull-back (harder = more)
  swingPullMax: 9,         // m/s: most one hand adds (two hands: × zipTwoWebScale)
  swingPullTime: 0.45,     // s: spread over this long (smooth sine-shaped push: 0 → peak → 0)
  swingPullMinDirSpeed: 2, // m/s: slower than this (hanging still): the push goes the way you look instead
  zipEdgeHeight: 3,        // m: roof edge this close above the web spot = fly up and OVER onto the roof
  zipOverClear: 1.8,       // m: how far above the edge (or roof spot) the throw aims your chest
  zipWallStandoff: 0.6,    // m: middle-of-wall throw aims your chest this far off the wall...
  zipWallTouchSpeed: 1.5,  // m/s: ...arriving moving into it this gently (then grab it with your hands)
  webGripPull: false,      // hold Grip on a hand with a web = pull (analog: harder squeeze = stronger)
  webGripDeadzone: 0.15,   // grip below this does nothing
  webYankPull: false,      // yanking the web hand back also pulls (BattleGlide style)
  webArmPull: false,       // ...also drawing the arm back in toward your body (rope hauled in), whatever way the web lies
  webPullMinSpeed: 0.8,    // m/s: hand moving back slower than this is not a yank (normal arm moves don't pull)
  webYankFullSpeed: 1.0,   // m/s above webPullMinSpeed = full-strength pull
  webPullFollow: 0.3,      // s: a yank keeps pulling this long after the arm stops
  webPullAngleCos: 0.4,    // a yank within ~65° of 'straight away from the web' counts at (almost) full arm speed
  webZipMaxSpeed: 6,       // m/s: slower than this when you start pulling = zip to the web spot; faster = pull along your swing
  webArriveDecel: 20,      // m/s²: closing on the web spot, you brake this smoothly over the last metres (no slam)
  webArriveDist: 0.5,      // m: ...and come to rest about this far from where the web sticks
  webZipOvershoot: 2,      // m: you arrive fast enough to coast this far PAST the web spot (pop over a ledge), no more
  // Rope / swing
  minRopeLength: 1.5,
  pivotTravelMinSpeed: 3,  // m/s: moving faster than this → the swing pivot lines up over your line of travel
  wallPivotAssist: 1,      // 0 = pure physics (swing into the wall), 1 = pivot directly above your line
  swingMinHeight: 5,       // m: rope auto-shortens so the lowest point of a swing stays this far above the floor
  autoShortenSpeed: 11,    // m/s: how fast that auto-shortening happens
  swingMaxShorten: 0.1,    // 0..1: for LOW webs, the auto-shortening never takes more than this part of the rope
  swingHighAnchor: 12,     // m above the street: webs at least this high are "real swings" (full lift off the floor)
  ropeTakeUpMinLength: 5,  // m: swinging (not pulling), the rope follows you in no tighter than this
  ropeCarryMinAbove: 8,    // m: a rope shortening only carries your speed for webs at least this far above your chest
  ropeCatchDecel: 40,      // m/s²: hardest a web may catch you (~5 g); a bigger catch is spread over a few frames
  ropeTurnMaxDecel: 60,    // m/s²: the rope never gets so short that holding + turning you takes more than this (~6 g)
  ropeStretch: 1.5,        // m: how far the web may stretch while soaking up a hard catch
  ropeStretchReturn: 4,    // m/s: how fast that stretch goes away afterwards (smooth, no jump)
  ropeCatchKeep: 0.6,      // 0..1: when the rope snaps tight, this much of your fall/run speed turns into swing speed
  webReleaseBoost: 1.5,    // m/s added along your travel when you let go of a TIGHT web (the brief's "small launch boost"; 0 = pure momentum)
  webReleaseBoostTime: 0.2,   // s: v24 — the boost is spread over this long (smooth, no pop)
  webReleaseBoostMinSpeed: 6, // m/s: no boost below this speed (letting go while hanging still does nothing)
  swingWallBrake: 12,      // m/s²: swinging at the wall your web is on, speed INTO it is eased off so you curve along it (0 = off)
  swingWallMargin: 0.4,    // m: ...the braking ends this far from that wall (chest to wall)
  swingWallTouchSpeed: 1.5, // m/s: ...where you touch it this gently; then gravity holds you against it
  swingWallFastMargin: 1.2, // m: swinging FAST along that wall (> 8 m/s) you stay this far off it instead
  webGroundSlack: 0.3,     // m of slack in a web shot while standing on the ground (it never tugs you while you stand)
  ropeMaxWraps: 4,         // corners a web can bend round (0 = rope passes through buildings, old behaviour)
  ropeWrapOffset: 0.05,    // m: the rope sits this far outside a building edge it wraps round
  ropeWrapBodyGap: 0.35,   // m: buildings closer than this to your chest don't wrap the rope (that's a body collision)
  ropeWrapMinFree: 4,      // m: a free rope shorter than this never wraps (you're at the web spot, not swinging round a corner)
  webSag: 0.35,            // visual sag when slack
  chestOffset: 0.4,        // rope attaches this far below the head

  // --- Rendering / performance ---
  framebufferScale: 0.9,   // 0.8–1.0; lower = faster, blurrier (applied when entering VR)
  foveation: 1,            // 0..1 fixed foveated rendering strength
  antialias: true,
  fogNear: 25,
  fogFar: 110,
  skyTop: 0x2b3a67,        // sunset gradient: top
  skyHorizon: 0xffb27a,    // sunset gradient: horizon
  sunColor: 0xffd2a1,
  sunIntensity: 2.2,
  ambientIntensity: 1.6,

  // --- Test arena (Milestone 1/2) ---
  arenaSize: 960,          // floor is arenaSize × arenaSize meters (centered on the origin)

  // --- Desktop debug mode ---
  desktopMoveSpeed: 5,     // WASD fly speed
  desktopMouseSensitivity: 0.0022,
  desktopHandReachSpeed: 1.5, // how fast F/V push the fake hands down/up

  // --- HUD / feedback ---
  hudVisibleByDefault: true,
  hudUpdateHz: 4,
  hapticsStrength: 1.0,
  audioVolume: 0.8,        // web sounds + wind, 0 = silent
  tapCooldown: 0.12,       // s: min time between hand-tap pulses per hand (no buzzing while scraping)    // 0..1 multiplier on every pulse
};
