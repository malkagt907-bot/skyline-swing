// ALL tunable numbers live here. Say "make X stronger" → change one value below.
// Units: meters, seconds, m/s, m/s².

export const CONFIG = {
  // --- Physics driver ---
  // --- v28 WEB MODEL: 'rope2' = the SpidyVR-style rebuild (rope held by the hand, yank, walls you
  // stick to, ground skim; src/physics/rope.js, step2.js, wall.js, ground.js). 'legacy' = v27 webs
  // (web.js + throw), kept whole until the user approves rope2 on the Quest (git tag legacy-web-v27).
  webModel: 'rope2',
  // rope2 — the rope
  ropeSolverPasses: 8,     // passes per step for one/two ropes (alternating left/right: no bias)
  ropeNearlyTaut: 0.002,   // m
  ropeHandSmooth: 0.03,    // s: the hand's speed (for pulling on the rope) is eased over this
  ropeArmReach: 0.9,       // m: the hand point holding a web stays within this of the head (tracking glitches)
  rope2CatchDecel: 32,     // m/s² (~3.3 g): a new web's first catch slows you at most this hard (the web stretches)...
  ropeCatchMinTime: 0.18,  // s: ...for at least this long...
  ropeCatchEndSpeed: 0.5,  // m/s: ...until you no longer move away from the web spot faster than this
  ropeMaxPull: 38,         // m/s² (~3.9 g): a rope never pulls harder; past it, it slips (pays out) — e.g. a rope
                           // bending round a corner at speed (no 10 g whip)
  ropeReleaseFade: 0.1,    // s: letting go, the rope's last pull fades out over this long (no sudden change)
  ropeReleasePullMax: 30,  // m/s²: ...from at most this strong
  // rope2 — reel (GRIP on a web hand; SpidyVR's reel with webs on the trigger)
  ropeReelSpeed: 12,       // m/s: full grip reels the rope in this fast (SpidyVR: 8 default, 16 in its game)...
  ropeReelAccel: 30,       // m/s²: ...reaching it this fast (0 → 12 m/s in 0.4 s: no jolt)...
  ropeReelMaxTension: 35,  // m/s² (~3.5 g): ...and it stops pulling while the rope already pulls this hard (arm strength)
  // rope2 — the yank (a sharp pull of the web hand toward you; SpidyVR's numbers)
  yankDistance: 0.14,      // m: the hand must move at least this far toward you...
  yankWindow: 0.25,        // s: ...within this long...
  yankSpeed: 1.3,          // m/s: ...and faster than this (relative to your head)
  yankMultiplier: 4.5,     // push = hand speed × this...
  yankMaxImpulse: 18,      // m/s: ...at most this (also for both hands together)
  yankTime: 0.4,           // s: the push is spread over this long (SpidyVR gives it in one frame; spread = ≤ ~4 g, not a jolt)
  yankPairWindow: 0.1,     // s: the other hand yanking within this = one push to the middle of the two webs
  yankArmDelay: 0.12,      // s: after a web sticks, the arm is not read as a yank this long (the shooting gesture)
  // rope2 — ground protection (skim; no rope shortening)
  groundClearance: 0.5,    // m: feet stop this far above the ground while a tight web holds you from above
  skimRange: 4,            // m: looked for at least this far below the feet (further when falling fast)
  skimMinDecel: 2,         // m/s²: braking needed below this = not yet...
  skimBand: 0.3,           // m: ...except within this of the clearance height (there it always holds you up)
  skimMaxDecel: 12,        // m/s² (~1.2 g on top of holding you up): never brakes harder (the fall's speed goes on along the swing)
  skimPlan: 0.6,           // starts looking early enough to stop at this share of skimMaxDecel...
  skimRamp: 150,           // m/s³: ...because the brake builds up this fast (0 → full in ~0.2 s)
  // rope2 — walls (stick like SpidyVR, run, corners, crest)
  wallReach: 1.5,          // m: the wall is the nearest face within this of the head
  wallClearance: 0.6,      // m: head kept this far off the wall (no face / camera in it)
  wallHoldSpeed: 1.5,      // m/s: how fast the head eases to that distance
  wallArriveDecel: 30,     // m/s² (~3 g): flying at a wall, the speed into it is taken off over the last metre at most this hard
  wallEnterGap: 0.65,      // m: the head this close to a wall, moving toward it (or a hand on it) = on the wall
  wallSlope: 0.5,          // |normal.y| below this = a wall
  wallMinHeight: 0.6,      // m: feet must be this high above the street to catch a wall (standing next to one: no)
  wallCarry: 0.35,         // of the speed INTO the wall goes on along it (SpidyVR)
  wallRunSpeed: 6,         // m/s: above this you run along the wall...
  wallRunBrake: 3,         // m/s²: ...slowing this gently...
  wallStopRate: 6,         // per s: ...below it you come to rest (speed × e^(-6 t))...
  wallStopBrake: 1,        // m/s²: ...minus this, and stay (stuck, no slide). No brake along the wall with a web on
  wallUpBrake: 9,          // m/s²: running UP a wall slows like this
  wallDownBrake: 15,       // m/s² (~1.5 g): falling down a wall you grab it and stop (12 m/s → 0.8 s)
  wallLeaveSpeed: 1.2,     // m/s: pushed away from the wall faster than this = off it (Gorilla shove = jump off)
  wallWebLeaveDist: 1,     // m: a tight web whose spot is this far out from the wall pulls you off it (into a swing)
  wallGrace: 0.15,         // s: no wall within reach this long = off the end
  wallCornerAccel: 30,     // m/s² (~3 g): turning round an outside corner harder than this = fly on past it
  wallRecatchTime: 0.3,    // s: a wall you left can't take you again this soon
  crestHop: 4.5,           // m/s up when you go over the top edge...
  crestPush: 12,           // m/s² ...and pushed on over the roof...
  crestTime: 0.4,          // s: ...this long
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
  gravity: -9.8,           // m/s² (v28 rope2: Earth; v27 used -13.5). MAIN "gravity strength" knob — ONE gravity
                           // everywhere. The Gorilla push below is scaled with it so the jump height stays the
                           // same (see the end of this file). The swing videos can't measure gravity (no known
                           // distances in a first-person view), so this is a choice to playtest, not a measurement.
  airDrag: 0.04,           // per second, always on: light air resistance
  maxSpeed: 16,            // m/s: above this, air resistance grows fast (soft, never a hard clamp)...
  airMaxSpeed: 20,         // m/s: v26 — in the AIR (swinging, flying after a release) the soft limit is this instead (falls still top out at terminalVelocity)
  terminalVelocity: 22,    // m/s: ...so that a long fall tops out at this speed (sets that extra drag)
  groundFriction: 5,       // per second, horizontal slow-down while feet are on the ground
  headRadius: 0.25,        // head collider (keeps you out of walls; v26: 0.18 → 0.25, faces were ending up inside walls)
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
  zipSpeedMin: 13,         // m/s: throw speed for the smallest pull-back. MAIN "throw power" knob
  zipSpeedPerYank: 5,      // m/s more throw per 1 m/s more pull-back speed (harder = faster)
  zipSpeedMax: 26,         // m/s: fastest throw from one hand
  zipTwoWebScale: 1.25,    // both hands pulled back together: one throw to the middle, this much faster
  zipPairWindow: 0.1,      // s: a pull-back is measured this long (its peak = strength); the other hand may join (two-web throw)
  zipMinTime: 0.25,        // s: shortest flight (a very close web doesn't give an instant jolt)
  zipMaxTime: 2.2,         // s: longest planned flight. With the game's air resistance a throw reaches ~30 m; farther webs fall short
  zipMaxDeltaV: 40,        // m/s: most a single throw can change your velocity (very far webs fall short)
  zipAccel: 90,            // m/s² (~9 g): the throw's push builds at most this fast (v23: 150 → 90, smoother; a harder pull-back up to ×2)...
  zipRampTime: 0.15,       // s: ...growing from 0 to that over this long (soft start, no kick)...
  zipPushTime: 0.5,        // s: ...within this long after the throw starts (v23: 0.3 → 0.5)
  // LOOK decides what a pull-back does (v23): looking at the web = the throw above; looking away =
  // a smooth push along your swing, web kept ("pull me straight to keep the swing").
  zipWallSwingSpeed: 3,    // m/s: v27 (same as pivotTravelMinSpeed = "moving") — moving faster than this along a wall, a pull-back at a web in the MIDDLE of that wall is a swing pull (web kept), not a throw that pins you to the wall (0 = off)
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
  zipWallApexShare: 0.8,   // ...arriving near the top of its arc (1 = exactly at the top, a dead stop; less = still rising)
  zipWallBrake: 40,        // m/s²: ...and slows you into that wall at most this hard...
  zipWallTouchSpeed: 1.5,  // m/s: ...to touch it this gently (then grab it with your hands)
  zipArriveExtra: 0.6,     // s: the soft wall arrival stays on this long after the planned flight time
  zipHandGhostTime: 0.3,   // s: right after a throw, hands touching the floor/walls don't stop you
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
  webReleaseBoostTime: 0.2,   // s: v25 — the boost (and v26 lift) is spread over this long (no one-frame pop)
  webReleaseLift: 4,       // m/s UP added when you let go of a tight web while rising (end of a swing = bounce up; v26, Spider-Man videos)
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

// v28: the Gorilla jump stays as high as with v27's gravity: push speed × √(g / 13.5) (jump height
// = push² / 2g). pushMultiplier 1.75 / maxPushSpeed 11.7 above are the values at g 13.5.
export const V27_GRAVITY = -13.5;
const _jump = Math.sqrt(CONFIG.gravity / V27_GRAVITY);
CONFIG.pushMultiplier *= _jump;
CONFIG.maxPushSpeed *= _jump;

// The v27 web system (webModel 'legacy'), exactly as it was: its gravity and Gorilla push.
export const V27_FEEL = { gravity: V27_GRAVITY, pushMultiplier: CONFIG.pushMultiplier / _jump, maxPushSpeed: CONFIG.maxPushSpeed / _jump };
// In the browser, add ?web=legacy (or ?web=rope2) to the link to pick the web system without editing files.
if (typeof location !== 'undefined') { const m = /[?&]web=(legacy|rope2)\b/.exec(location.search || ''); if (m) CONFIG.webModel = m[1]; }
if (CONFIG.webModel === 'legacy') Object.assign(CONFIG, V27_FEEL);
