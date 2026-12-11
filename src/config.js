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
  gravity: -9.81,
  fallGravityScale: 1.6,     // gravity × this while falling in the air (not on a web): heavier, snappier arcs
  airDrag: 0.04,           // per second, always on (keeps speed controllable)
  maxSpeed: 16,            // soft limit: above this, extra drag kicks in (not a hard clamp)
  overspeedDrag: 1.5,      // strength of that extra drag
  groundFriction: 5,       // per second, horizontal slow-down while feet are on the ground
  headRadius: 0.18,        // head collider (keeps you out of walls)
  feetRadius: 0.25,        // feet collider (stands on floor / roofs)
  fallRespawnY: -10,       // below this → respawn

  // --- Gorilla hand-push locomotion ---
  pushMultiplier: 1.5,     // launch speed = hand speed × this. Main "jump power" knob
  maxPushSpeed: 10,         // cap on speed you can get from hands alone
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

  // --- Webs ---
  webMaxRange: 70,
  aimAssistAngle: 2.5,     // degrees: small forgiving cone if the ray narrowly misses (web goes where you point)
  webAnchorAbove: 0,       // m: a web on a building side slides up to at least this far above your eyes (0 = off)
  webPull: true,           // yank a web hand back (away from the anchor) = launch toward it (BattleGlide style)
  webPullMultiplier: 5,    // speed added = how fast you pull the hand back × this. Main "pull power" knob
  webPullMinSpeed: 1.0,    // m/s: hand moving back slower than this does nothing (so normal arm moves don't pull)
  webPullSpeedCap: 20,     // m/s: pulling never takes you faster than this (swinging can go a bit faster)
  webPullSwingBlend: 0,    // 0 = pull straight at the anchor, 1 = pull fully along your swing direction
  webPullAccel: 40,        // m/s²: a pull adds speed at most this fast (~4 g): smooth, follows your arm
  webPullFollow: 0.3,      // s: after a short sharp pull, its speed keeps arriving (smoothly) for up to this long
  webPullAngleCos: 0.4,    // a hand pull within ~65° of 'straight away from the web' counts at (almost) full arm speed
  webZipMaxSpeed: 6,       // m/s: slower than this, a pull zips you to where the web really sticks (not the swing pivot)
  webArriveDecel: 20,      // m/s²: zipping to a wall, you brake this smoothly over the last metres (no slam)
  webArriveDist: 0.5,      // m: ...and come to rest about this far from where the web sticks
  webZipOvershoot: 2,      // m: a zip arrives fast enough to coast this far PAST the web spot (pop over a ledge), no more
  webPullMaxSpeed: 14,     // m/s: most speed a single pull can add
  gripReel: false,         // true = old style: hold Grip with a web to reel in automatically
  reelSpeed: 9,            // m/s rope shortening while Grip held (only if gripReel)
  reelAcceleration: 16,    // m/s² pull toward the anchor while Grip held (only if gripReel)
  minRopeLength: 1.5,
  pivotTravelMinSpeed: 3,  // m/s: moving faster than this → the pivot lines up over your line of travel
  wallPivotAssist: 1,      // 0 = pure physics (swing into the wall), 1 = pivot directly above your line
  swingMinHeight: 5,       // m: rope auto-shortens so the lowest point of a swing stays this far above the floor
  autoShortenSpeed: 11,    // m/s: how fast that auto-shortening happens
  swingMaxShorten: 0.1,    // 0..1: for LOW webs, the auto-shortening never takes more than this part of the rope
  swingHighAnchor: 12,     // m above the street: webs at least this high are "real swings" (full lift off the floor)
  swingAssist: 0,          // m/s² extra push along your swing direction while the rope is taut
  webTension: 0,           // m/s² pull toward the anchor while you hold a web (BattleGlide pull-swing). 0 = pure pendulum
  webTensionMaxSpeed: 9,   // m/s: that pull stops adding once you move toward the anchor this fast
  webTensionStopDist: 4,   // m: no pull when this close to the anchor (so it doesn't drag you into the wall)
  webHoldReel: 0,          // m/s the rope shortens by itself while you hold the web (pulls you up the swing)
  webHoldReelStop: 5,      // m: stop shortening this close to the anchor
  webHoldReelMinSpeed: 6,  // m/s: holding only reels while you move at least this fast (no hanging on walls)
  webHoldReelMinAbove: 8,  // m: only reels when the web is at least this far above your chest
  webTakeUpSlack: true,    // rope stays tight: never goes slack once you move toward the anchor
  swingGravityScale: 1.4,  // gravity × this while hanging on a taut web: quicker, weightier swings (1 = real)
  ropeCatchDecel: 40,      // m/s²: hardest a web may catch you (~5 g); a bigger catch is spread over a few frames
  ropeTurnMaxDecel: 60,    // m/s²: the swing assists never shorten the rope so much that it holds + turns you harder than this (~6 g)
  ropeMaxTension: 55,      // m/s²: most a web pulls on you in total (swing + hand-pull together, ~5.6 g)
  ropeStretch: 1.5,        // m: how far the web may stretch while soaking up a hard catch
  ropeStretchReturn: 4,    // m/s: how fast that stretch goes away afterwards (smooth, no jump)
  ropeCatchKeep: 0.6,      // 0..1: when the rope snaps tight, this much of your fall/run speed turns into swing speed
  releaseBoost: 0,         // m/s extra along your motion when you let go on the upswing
  releaseUpBoost: 0,       // m/s extra upward when you let go on the upswing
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
  tapCooldown: 0.12,       // s: min time between hand-tap pulses per hand (no buzzing while scraping)    // 0..1 multiplier on every pulse
};
