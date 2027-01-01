# NOTES — decisions, tuning log, known issues

## Decisions
- **Three.js r170 from jsDelivr via import map.** No bundler. Needs internet on the headset (CDN). If offline play is wanted later, vendor `three` into `lib/`.
- **Shared hand objects** (`rig.js → createHand`) are filled by either `xr.js` (Quest) or `debug/desktopMode.js` (keyboard/mouse). Game code never checks which input is active.
- **Hand position is rig-local** (controllers are children of `rigGroup`), so hand velocity relative to the rig = d(gripPos)/dt directly.
- **Hand velocity tracker is updated once per rendered frame**, not per physics substep (input is sampled per frame; per-substep sampling would read zero motion on extra substeps). Physics substeps read the smoothed value.
- **Collision world** = AABBs + ground plane at y=0, in a 2D (XZ) spatial grid, 8 m cells. Raycast walks cells with 2D DDA. Ready for webs (M3) and city (M4).
- **Fixed step 120 Hz**, max 6 substeps per frame; backlog dropped if exceeded (no spiral of death).
- **Rendering:** all arena boxes = 1 InstancedMesh (1 draw call); fake AO baked into vertex colors; no shadows, no post; fog matches sky horizon.
- **Perf HUD** lives on the left controller in VR (toggle with Y), DOM overlay on desktop (H). Redraws 4×/s.
- Server honours `PORT` env var (default 8080).

- **Movement map** (user request): just floor + two tall buildings (12×45×70 m) facing each other across a 22 m street. Floor = Gorilla hand-push, buildings = web-swing. Dark floor bands + pillars on the buildings are speed references (one draw call).
- **Gorilla model:** a touching hand "plants" at its contact point; the rig is moved so the real hand stays on that point (push down → go up, sweep back → go forward). While planted, velocity = −hand velocity × pushMultiplier, kept on release. Hands only push, never pull (lifting off releases). Planted hands *overwrite* velocity (like Gorilla Tag), so grabbing a wall mid-swing stops you there.
- **Glitch guard:** a hand appearing deeper than `maxHandDepth` inside geometry is ignored (found by test: a 3 m tracking jump into the floor used to launch you 3.9 m up).
- **One physics step for game + tests:** `physics/step.js` (runFrame/physicsStep). Tests in `tests/movement.test.js` script real arm strokes at 72 fps.
- **Web = rope** (slack when closer). Reel shortens + accelerates toward the anchor. `swingAssist` adds a little push along the swing so it doesn't die out.
- **Swing-height assist** (`swingMinHeight`): if the bottom of the arc would hit the floor, the rope auto-shortens (`autoShortenSpeed`) so the low point stays 3 m up. Without it, webbing from the street just dragged you along the ground.
- **Wall pivot assist** (`wallPivotAssist` 0.85): webs that hit a vertical wall use a pivot moved out from the wall toward you; the web is still drawn to the wall point. Without it every swing on side walls ended hanging against the wall at speed 0 (measured live). Set 0 for pure physics.
- Floor friction is off while a taut web pulls you.
- Desktop debug: J = jump stroke, K = run stroke (scripted arm motions), console API `game.desktop.look(yawDeg, pitchDeg) / trigger(i, on) / grip(i, on)` because pointer lock is unavailable in some embedded browsers.
- **Map page:** the picture comes from the collision boxes, so it always fits the world that is loaded. For the island city pass its own picture as `{ image, perMetre, range }` to createMenuBoard (city-map.png: 0.5 points per metre, x -800…800, z -760…1560) and use that range in createMap. Your arrow is its own mesh: flying does not repaint the board.
- **Menu board** (`src/ui`): open / held = rig-local (it flies along with you, never turns with your head), thrown = world. It only takes the Trigger / Grip of a hand that points at it; a hand with a web on is left alone. The floor under a falling board is searched from 0.6 m above it, else it slips through the ground in one frame.

## Tuning log
- M1: ambientIntensity 1.1 → 1.6 (box faces facing away from sunset looked muddy).
- M2/3 starting values (untested on headset): pushMultiplier 1.25, maxPushSpeed 8.5, swingAssist 3, reelSpeed 9, reelAcceleration 16, wallPivotAssist 0.85, swingMinHeight 3.
- Desktop measurements: jump stroke (0.5 m push in 0.12 s) → 1.43 m hop; run stroke → 4.9 m/s; 3-web chain → 15 then 22.5 m/s, stayed mid-street.

## Known issues / to verify on headset
- Feel of everything is unverified on a headset: weight, jump height, swing speed, nausea.
- Swing at 20+ m/s with no vignette yet (vignette is Milestone 5) — watch for discomfort.
- Perf HUD panel angle on the wrist is a guess (`perfHud.js`: position/rotation.x).
- Controller models load from the WebXR input-profiles CDN; first entry may take a second.

## Hosting (2026-12-08)
- Live at https://malkagt907-bot.github.io/skyline-swing/ (GitHub Pages, main branch, root). User plays on Quest with no cable.
- To update: commit + git push; Pages rebuilds in about 1 min. gh CLI is at C:\Program Files\GitHub CLI\gh.exe.


## Gorilla body height (2026-12-08, from first headset playtest)
- Feedback: "it counted my real height so I needed to crouch", hard to reach floor, push too weak. User wants hands = legs, real room-walking may stay.
- Fix: VR tracking space is lowered so eyes sit at `playerEyeHeight` (0.95 m); measured at VR start and on A. Physics unchanged: rig stays on the virtual floor (GT-style: no hands = you just stay up). Hand spheres now drawn in world space.
- Tuning: pushMultiplier 1.25 → 1.5, maxPushSpeed 8.5 → 10.

## Compared with Gorilla Tag's real code (2026-12-08)
Source: Another-Axiom/GorillaLocomotion Player.cs (MIT, the GT locomotion). Same core as ours:
hand sticks where it touches, body moves 1:1 opposite to the hand (averaged for two hands),
velocity while touching = recent movement × multiplier with a cap, let go = keep momentum, head collider vs walls.
Their numbers: jumpMultiplier ~1.1, maxJumpSpeed ~6.5 m/s (template defaults; code leaves them to the prefab), unStickDistance 1.0, maxArmLength 1.5, slide 0.03.
We keep pushMultiplier 1.5 / maxPushSpeed 10 (user found push weak). Added to match GT:
- pushMinSpeed 0.4 (GT velocityLimit): slow hand motion while touching = hold still.
- Hand sphere drawn at the contact point (GT hand follower), not sunk into the surface.
- tapCooldown 0.12 s so haptics don't buzz while scraping.

## Real Gorilla Tag port (2026-12-08)
User: "shorter body, stick to walls like GT, really the same as GT".
- New src/physics/gorilla.js = port of GorillaLocomotion Player.cs (MIT): per rendered frame, sphere-sweep each
  hand from last anchor → controller (+2·g·dt² down so floor contact holds), body moves (anchor − target)
  (avg for two hands), head sweep, final sweep, velocity = avg body velocity over N frames × pushMultiplier
  (if > pushMinSpeed, capped), unStickDistance 1.0, maxArmLength 1.5, slip 0.03, precision 0.995.
- collision.sphereCast (box expanded by r). A sweep starting inside geometry is ignored (glitch / hands under floor).
- Old applyHands (per physics step, overlap-based) removed. Body physics (gravity, feet/head) unchanged, fixed step.
- Deviation from GT, `catchSurfaces: true`: the first-touch pop-out isn't counted as speed, and grabbing a WALL
  clears the speed history so you catch on instead of sliding/bumping off. Floors keep momentum (GT running).
- playerEyeHeight 0.95 → 0.75; desktopEyeHeight 1.6 → 0.75; handRadius 0.065 → 0.05.
- Desktop check: J jump peak 2.14 m, K run hits the 10 m/s cap. Tests: 26 (added wall climb + wall hang).

## Climbing + grip-hold + hand-based height (2026-12-09)
Playtest 2: "really good". Asked for GT wall climbing, Spider-Man wall grip on the Grip button, shorter body
where relaxed hands hold you up.
- **surfaceStick 0.03**: a touching hand stays on until it moves 3 cm off the surface (VR has no real wall,
  hands drift back). A sticky-only hand never PULLS you toward the surface (pull component removed).
- **wallPushOffSpeed 1.5**: on walls, push-away speed under this is ignored → gently pressing in no longer
  slowly drifts you off the wall (this is what broke multi-stroke climbing). Hard shove = wall jump still works.
- **Wall catch** now only drops falling + toward/away-from-wall speed; upward speed kept (climb flings).
- **gripHold / gripReach 0.08**: Grip on a hand with no web = grab. Grabbed hand is locked in place
  (push AND pull), full velocity stop on grab, can grab surfaces up to 8 cm away. Grip with a web = reel (unchanged).
- **Height**: game eye = real eye × bodyHeightRatio (0.46). On A / VR start, if both hands hang below
  60% of eye height, uses real hand height + handsIntoFloor (0.05) instead → relaxed hands rest just into the
  floor and hold the body up, like GT. Works for any player height (kids too).
- Tests: climbing alternating strokes (~1 m per stroke), grip hold/pull-in/release, grip reach, web grip = reel,
  wall jump. 31 passing.

## Shorter body + less sticky walls (2026-12-09, playtest 3)
- "Shorter body": bodyHeightRatio 0.46→0.39, handsIntoFloor 0.05→0.15, playerEyeHeight/desktopEyeHeight 0.75→0.62.
  (1.6 m eye → ~0.62–0.67 m in game.)
- "Less stick, wall-run like Lucio, climb without sticking": surfaceStick 0.03→0.01, wallPushOffSpeed 1.5→0.8.
  Grip-hold is the way to really stick now. Added wall-run test. 32 passing.

## GT research pass (2026-12-09)
Re-read GorillaLocomotion Player.cs + Surface.cs (github.com/Another-Axiom/GorillaLocomotion). Inspector values
(velocityLimit, maxJumpSpeed, jumpMultiplier, history size) are NOT in the repo (prefab only).
Fixed to match GT exactly:
- Slip: first sweep always 0.001 (handSlipOneHand); final sweep 0.03 only while BOTH hands touch, else 0.001.
  (We used 0.03 everywhere → hands slid on surfaces more than GT.)
- Final sweep hit also counts as touching (GT sets handColliding there too).
- Unstick: needs >unStickDistance AND a clear line head→hand (no unsticking through walls); uses arm-clamped hand.
- pushMinSpeed 0.4 → 0.3 (common GT velocityLimit).
Kept on purpose (checked each by turning it off): catchSurfaces (off → slapping a wall while falling throws you
~2 m off and you fall ~6 m), surfaceStick 0.01 + wallPushOffSpeed 0.8 (off → multi-stroke climb and wall-run fail
with gentle VR hands). pushMultiplier 1.5 / maxPushSpeed 10 kept (user chose stronger than GT's 1.1 / 6.5).
34 tests passing.

## Body height bug fix (2026-12-10, playtest 4)
User: "it's counting the legs, can't reach the ground without crouching". Sent photos: wants torso-only body
(relaxed hands = floor). Cause: height was measured ONCE at the first frame the head passed 0.8 m after
ENTER VR (often while still bending / putting the headset on) → measured short → too tall when standing.
Fix: standEye = highest head height seen (A resets it); bodyLower = standEye × (1 − bodyHeightRatio) updates
whenever standEye grows. Dropped the hand-based measurement + handsIntoFloor. bodyHeightRatio 0.40
(photo: relaxed fists at ~54% of eye height → 0.46 = just touching; 0.40 = hands ~6% of eye height into floor).
HUD (left wrist) now shows "eye X m" = your game eye height.

## Movement approved (2026-12-10)
User: Gorilla Tag movement is good (will upgrade later). Next: user finishes a player model, we connect it, then Spider-Man web movement.

## 2026-12-10 — Web pull by hand (BattleGlide style), Grip-reel removed
- Research: public info on BattleGlide is thin (one review: trigger fires a web at a building; then you either
  "hold on and swing" or "pull on it" to launch forward). No official control docs found.
- User asked: no Grip-reel. Instead **yank the web hand back** to pull yourself in.
- `applyWebPull` (web.js), run once per frame in step.js: hand speed away from the anchor (relative to body)
  above `webPullMinSpeed` (1.2) raises body speed toward the anchor to yank × `webPullMultiplier` (3.5),
  capped `webPullMaxSpeed` (24). Raise, not add → holding a yank can't run away. Rope takes up the slack.
- Grip now always = hold walls (also with a web). Old reel kept behind `gripReel: false`.
- Haptics: buzz while pulling, stronger for harder yanks. Desktop: Shift+G = yank hands back.
- Tests: 40 passing (pull launches, harder = faster + cap, slow arm drift / hand forward / no web = no pull,
  release keeps momentum, grip+web doesn't reel).

## 2026-12-10 — Swing makes sense (feedback: "hard to swing, pull has delay, doesn't push the way of the swing")
- Probe: `node tests/swingSim.mjs` prints typical swings (speed, lowest point, best release). Found:
  swings slow/floaty (~2.7 s to release point), yank mid-swing made it SLOWER (pulled straight at the
  anchor), fast run → web lost speed when the rope snapped tight (outward speed was just deleted).
- Fixes (all config.js): `swingGravityScale` 1.8 (heavier gravity only while on a taut web),
  `ropeCatchKeep` 0.8 (rope snap turns fall/run speed into swing speed: ts → sqrt(ts² + (k·lost)²),
  no energy gain in normal swings), pull direction bent toward the swing (`webPullSwingBlend` 0.6),
  pull is now ADDITIVE per yank (speed at yank start + yank × 3.0, add capped `webPullMaxSpeed` 16),
  pull uses the newest hand sample (no smoothing delay), min yank 1.0 m/s,
  release pop on the upswing (`releaseBoost` 1.5 along motion, `releaseUpBoost` 1.5 up).
- Result (probe): ~20% quicker swings, mid-swing yank +4–5 m/s, fast run keeps its speed. 45 tests pass.
- Public Spider-Man info is thin: pendulum base + "custom hero states"/player control over pure physics.

## 2026-12-10 — Playtest video fixes ("too fast, still not good")
- Watched the user's Quest video (frames via ffmpeg). Seen: webbing low on a wall from the floor yanked
  the player (speed 2 → 11 m/s), speeds 21–28 m/s in the 22 m street, slamming into walls.
- Probe `node tests/streetSim.mjs` reproduces it in the real arena. Causes + fixes:
  1. Swing-height assist shortened a low web from 19 m to 3 m at 12 m/s → violent reel. Now webs lower than
     `swingHighAnchor` (15 m) shorten at most `swingMaxShorten` (10%); high webs still lift you off the floor.
  2. Relaxed arm motion counted as yanks (each added ~5 m/s). Now `webPullMinSpeed` 1.8, `webPullCooldown`
     0.4 s between yanks, pulls never exceed `webPullSpeedCap` 15, add per yank ≤ 7 (×2.2).
     Note: with a web high above, yank DOWN along the rope (pure backward barely counts).
  3. Calmer numbers: maxSpeed 20 (soft), swingGravityScale 1.4, swingAssist 1.5, ropeCatchKeep 0.6,
     release pops 1.0/1.0, autoShortenSpeed 11.
- Result: street swings top out ~14–17 m/s (was 21–28), low web from floor ≤ 4 m/s. 48 tests pass.

## 2026-12-10 — Copy BattleGlide web movement (from the user's BattleGlide video)
- Studied the video frame by frame (ffmpeg contact sheets). What BattleGlide does:
  webs always go HIGH up a building ahead (red/blue reticle per hand); holding the web is a
  "pull-swing": you arc forward AND rise toward the anchor, rope stays tight, release near the top
  and fly over; opening move = both webs high + both hands pulled down → zip up the building;
  moderate speed (~a building width per 1.5–2 s), you stay high above the street.
- Ours was a pure long low pendulum → felt wrong. Added (web.js applyWeb, all in config.js):
  `webHoldReel` 5 m/s (rope shortens by itself while held, stops `webHoldReelStop` 5 m from the anchor,
  only when the anchor is ≥ `webHoldReelMinAbove` 8 m above your chest so low webs never drag you),
  `webTakeUpSlack` (rope never goes slack), optional `webTension` (0 = off).
  `webPullMinSpeed` 2.1 (relaxed arm swinging no longer counts).
- Probe results: mid-air swing rises 20 → 40 m while moving forward at 11–18 m/s; floor → high web
  lifts to 19 m; double yank zips to 32 m; low webs still ≤ 7 m/s. 50 tests pass
  (basic rope tests run with the BattleGlide extras off: `ROPE` config in movement.test.js).
- Not copied yet (visual only): thick pink rope with a hanging tail, smoke puff on fire, wind streaks.

## 2026-12-10 — Swing-chain pass ("still not perfect")
- Test street was only 70 m (2–3 swings). Now ~430 m (`arenaLayout.js`: first pair unchanged, then
  blocks 28–52 m long, 24–62 m tall, 12 m cross streets). Floor 960 m.
- New bot probe `node tests/chainSim.mjs`: swings down the street like a player (alternate hands,
  web the far side when near a wall, release when the upswing slows) and reports distance, speed,
  height, peak g (jerk), floor/wall time. Found + fixed:
  1. Webs hitting the FRONT face of the next building: wall pivot assist moved the pivot back toward
     you along the wall line → swung straight into the building (79 g crash). Now when moving
     (> `pivotTravelMinSpeed` 3 m/s) the pivot is moved only SIDEWAYS over your travel line.
  2. Hands brushing a wall at swing speed = Gorilla "hand on surface stops you" → dead stop (100 g).
     Now above `handGhostSpeed` 9 m/s hands brush past (body still slides along walls; Grip grabs).
  3. Release pop (instant +1.4 m/s) = 10 g kick each release → off (`releaseBoost`/`releaseUpBoost` 0).
  4. Speed pinned at the 20 m/s limit → maxSpeed 16, swingAssist 0, swingGravityScale 1.2, webHoldReel 6.
- Result: every bot run ~16 m/s average, stays 7–30 m up, 0 floor/wall time, peak ≤ 5.6 g. 52 tests pass.

## 2026-12-10 (night) — Video 3 vs BattleGlide: swing height + smooth rope
Frame-by-frame compare (1 fps + 2 fps contact sheets of both videos):
- BattleGlide: you are at rooftop height most of the time, looking DOWN on the street; webs go
  steeply up to high on buildings / roof edges; long ropes, big forward arcs; release on the upswing.
- Ours (video 3): the whole run is 1–6 m above the street, looking UP at walls; webs stick at eye
  height (you aim fairly straight ahead); ends hanging against a wall at a close anchor.
The bot reproduced it once given a real player's aim (`aimUp 0.35`, from the floor): 28 m in 14 s,
glued to the floor. (The old bot only passed because it aimed steeply and started 20 m up.)
Fixes:
1. `liftWebAnchor` + `webAnchorAbove 14`: a web on a building SIDE slides up the wall to ≥ 14 m above
   your eyes (capped 0.3 m under the roof). Roof hits unchanged. Main fix: big swings at roof height.
2. Hold-reel only while moving > `webHoldReelMinSpeed` 6 m/s and shrinks the rope at its own speed
   (no more being dragged up to hang on the wall).
3. Rope moving you now moves your VELOCITY too (position-only correction made you "fall while held"
   → floor bounces of 20–40 g). Real gentle pull instead: `webTension 4` m/s² (high webs only).
4. Soft rope catch: `ropeCatchDecel 40` m/s² (~4 g) shared by catch + carry, `ropeStretch 1.5`,
   `ropeStretchReturn 4`. Catch bonus (ropeCatchKeep) counted over the whole soft catch (`web.caught`).
5. Front-face webs: pivot slides along the face toward you; side walls: pivot uses the wall direction,
   not your drift (drifting into the far wall = 116 g crash before).
6. Slack take-up never tighter than webHoldReelStop (no whip round a near anchor).
7. maxSpeed 16 → 14 (avg swing speed back to ~16), webPullSpeedCap 15 → 18 (yank still helps mid-swing).
Bot: yanks when slow, releases on the upswing (~30° up, like the BG video), tracks avg height and real
wall contact (`rig.wallHit`), tags every >7 g bump with its cause. Result: from the floor with flat aim
220–235 m in 14 s, average height 13–30 m (peaks at roofs), peak ≤ 5.1 g; 40 random play styles: no
rope jolts, no wall slams (only landings). 57 tests.

## 2026-12-11 — "more gravity, a bit faster, pull must be smooth (no instant/sharp push)"
- Hand-pull (yank) is no longer a one-frame velocity set (~48 g kick). Its speed is added along an
  S-curve over `webPullTime 0.25` s (soft start/finish, rate capped at the S-curve peak ≈ 4 g); it
  builds up while the arm is still yanking. While it eases in: the rope's reel carry pauses in the
  air (not on the floor), the rope catch is half as hard. A yank on a web above you never pulls DOWN.
- Gravity: new `fallGravityScale 1.6` (in the air, not on a web, going down); `swingGravityScale` 1.2 → 1.4.
- Faster: maxSpeed 14 → 16, webPullSpeedCap → 20. To keep the height with heavier gravity:
  webAnchorAbove 14 → 16, webHoldReel 6 → 8, swingHighAnchor 15 → 12 (lifted webs ≈ 14.8 m counted as
  "low" → swing went through the street).
- Bot (yanks now counted in the g figure): ~18 m/s average (was 16), 16–31 m average height, peak ≈ 5.3 g
  everywhere including yanks; 40 random styles: no rope jolts / wall slams. 59 tests.

## 2026-12-11 (2) — playtest: "still bad". Web control, natural swing, pull with the swing (3 new BattleGlide videos)
Watched the BattleGlide videos frame by frame: the web sticks exactly where the controller points (red/blue
dot), holding a web is a plain pendulum (nothing pulls you by itself), and the speed comes from PULLING the
web hand back, which flies you toward the spot you webbed (video 1: up the wall; video 3: along the street).
- WEB CONTROL: no more lifting the anchor up the wall (`webAnchorAbove 0`); aim assist 6° → 2.5°. The web
  goes where you point. (liftWebAnchor still exists, off.)
- NATURAL SWING: hidden pulls removed: `webTension 0`, `webHoldReel 0` (they added ~250 J/kg of push the
  player never asked for = the "sharp push"). New test: holding without pulling never adds energy.
  `swingMinHeight 3 → 5` (keeps the low point of a swing off the street). `wallPivotAssist 1` (pivot over
  your path, so a swing carries you down the street, not across it into a wall).
- PULL: rewritten. Continuous, follows the arm: speed toward the web = (speed at pull start +
  (hand-back speed − 1.0) × 5), capped +12, added at most 35 m/s² (~3.5 g); keeps arriving for 0.3 s after
  a short sharp pull (`webPullFollow`). Straight toward the web (`webPullSwingBlend 0`). No cooldown, no
  S-curve, smoothed hand velocity (no single-frame spikes).
- Bot: pulls every swing (like players), looks up for a target if none, steers on predicted drift.
  Results: street chain avg height 24–28 m, ~18 m/s, peak ≤ 4.4 g. 80 random styles: 1 rope bump (was 21).
- 60 tests.

## 2026-12-11 (3) — playtest: "pull NOT WORKING AT ALL" (standing in the street, web the wall, pull = nothing)
Cause (reproduced in tests/groundPull.probe.mjs): standing still, the swing pivot had been moved
straight above you (wallPivotAssist), so a pull only lifted you a bit and you hung there. And the pull
counted only the hand speed exactly along the rope: a natural pull (back + down) with a high web read ~1 m/s.
- Zip: slower than `webZipMaxSpeed 6`, a pull snaps the pivot back to where the web really sticks → you fly
  to the wall. Hand pull within ~65° of "away from the web" (`webPullAngleCos 0.4`) counts at ~full arm speed.
- Zip landing: speed INTO the web's wall is braked smoothly (`webArriveDecel 20`, stop `webArriveDist 0.5`),
  sliding up/along it is kept. Was 54–73 g slam → ≤ 6 g.
- Hands slide past walls while carried by a tight web faster than `webHandGhostSpeed 2.5` (they used to catch
  the wall and stop you dead = the "glitch" stop at the wall).
- webPullAccel 35 → 40.
- Tests: 3 zip tests; random-styles test now starts already swinging (zips from the street are their own
  tests); street chain test checks rope jolts (floor landings allowed). 63 tests.

## 2026-12-11 (4) — "nothing changed" on the headset = old cached files
The live site had the new code (checked), but GitHub Pages lets browsers cache files 10 min (the Quest
browser sometimes longer). Added `sw.js` (service worker, network-first with cache:'no-store' for every
game file; cache only offline) + one reload the first time it installs. Version number `src/version.js`
(BUILD) is shown on the wrist HUD first line ("FPS 90   v13") and the start page. Bump BUILD every publish.

## 2026-12-11 (5) — "nothing changed" again → every release gets new file addresses
`node tools/stamp.mjs vN` (run before EVERY publish): writes BUILD into src/version.js and rewrites the
index.html import map so every game file loads as file.js?v=vN, plus main.js?v=vN. A new version = new
addresses, so the Quest can't reuse old cached modules. Open the game with ?v=N to also skip a cached page.
v14. Tried pull ×6 / +14 m/s: swing bot hit walls → kept ×5 / +14.

## 2026-12-11 (6) — Movement engineering pass (v15): analysis, root causes, fixes
**Reference analysis (all videos re-watched; BattleGlide clips at 1–8 fps contact sheets):**
- BattleGlide (12-10 clip + VIDEO 1/2/3): webs stick exactly where the hand points; a pull up a wall
  is a smooth, steady climb (no kick) that ends AT the web spot, popping only a little over a ledge;
  swings are long pendulums, speed visibly steady through the bottom; hanging still = gentle sway;
  two webs are used together; no camera shake, view moves evenly every frame.
- Our 12-10 / 12-11 recordings: grey test arena + street; low webs on walls while standing (pull did
  nothing, pre-v13); "video 1 bug" = hanging near a wall, hands snagging, sliding down (hand ghosting, v13).
**Bugs found (reproduced in tests/scenarios.mjs, root cause, fix):**
1. Zip overshoot: a pull shot you 2.8 m PAST the web spot, then the 1.5 m rope yanked you back (12 g).
   Cause: zip arrival only braked speed into the wall, not along the rope. Fix: closing speed is limited
   so you coast at most `webZipOvershoot` (2 m) past the spot (`zipArriveSpeed`). Now 4 g, 1.3 m past.
2. Rope over-stretch snap: the soft catch (`ropeCatchDecel`) also capped the force that holds you on a
   swing circle, so fast swings on short ropes stretched the web to its end and the code then moved
   your POSITION without your speed (a hidden snap — a camera jump). Fix: the rope always gives what a
   pendulum needs (v²/L + gravity along it); the soft limit is for the catch only, and the catch is
   progressive (stiffer as it stretches) so it always stops you inside `ropeStretch`.
3. Assists tightening the circle: auto-shorten, take-up-slack and the hand-pull shortened the rope with
   no limit, so flying fast past the anchor whipped you round a tiny circle (up to 9 g). Fix: they never
   shorten below the length that holds+turns you at `ropeTurnMaxDecel` (60 m/s², ~6 g); auto-shorten
   pauses while a catch has used half the stretch (shortening then only adds stretch).
4. Pull + swing stacking: a yank during a fast taut swing added its 4 g on top of the rope's 4 g. Fix:
   one web pulls at most `ropeMaxTension` (55 m/s²) in total; the yank gets what's left (≥ 1/4).
5. Two webs = double swing gravity (extra gravity added once per taut web). Fix: once per step.
6. JUDDER: 120 Hz physics in 72 Hz frames runs 1 or 2 steps per frame, so at speed the view moved
   17 cm, 33 cm, 17 cm… every frame (60% uneven). Fix: the body is DRAWN at `sim.renderPos` (position
   minus velocity × the not-yet-simulated part of a step, ≤ 8 ms) → 0% uneven. Physics unchanged.
7. Test measurement aliasing: per-frame g readings flickered ±40% for the same reason; bot + scenarios
   now measure over 3 frames (= exactly 5 steps). Landings stay labelled as landings in that window.
**Checked, fine:** raycast keeps the nearest hit (webs can't stick through buildings); release never
changes velocity; frame-rate independence (72/90/120/stutter end within 0.13 m); no NaN; no tunnelling
at 32 m/s; physics ≈ 0.003–0.03 ms/frame in the browser.
**Known / left as is:** hitting a wall at 17–21 m/s is a dead stop (a collision, not a rope jolt);
landing on the street at speed brakes hard (groundFriction); the rope passes through building corners
(no wrapping); hanging still sways ~0.8 m for a long time (very light damping, like a real pendulum).
Swing height in the 40-style bot: 19.2 → 18.0 m average (trade for no hidden snaps).
**Tests:** tests/scenarios.mjs (report: `node tests/scenarios.mjs`) + tests/scenarios.test.js. 86 passing.

## 2026-12-12 — Web rebuild (v16): "STOP PATCHING, rebuild the web; pull must work"
**Why pulling failed on the headset (root causes, reproduced):**
1. Gorilla hands cancelled it. A touching hand SETS your velocity every frame (Gorilla rule). With the
   short body your hands rest on the floor, so standing in the street every pull was wiped each frame:
   0 m closer (tests/old probes held the hands in the air, so they passed). Fix: while a web pulls you,
   hands slide over surfaces (rig.webPulling → ghost hands, no floor friction).
2. Pull was only an arm-yank impulse (speed target per yank, 0.3 s follow), never a held input; the
   BattleGlide clip shows the hand held still while you are pulled steadily for ~2 s.
3. Pull fought the swing: total rope tension shared with ropeMaxTension left a fast swing only 1/4 of the
   pull (≈1 g, less than gravity), and the swing's extra gravity (×1.4) stayed on while pulling.
4. Six places changed the rope length (auto-shorten, take-up slack, hold-reel, tension, grip reel, pull)
   and 4 dead features (webTension, webHoldReel, swingAssist, release pop) were still in the code path.
**Reference re-check (VIDEO 1 PUSH, 8 fps around 3.5–6.5 s and 25–29 s):** web shot, hand held out
in front, the building grows slowly for ~1 s then fast: a steady pull from rest (≈25 m in ~2 s); at the
wall it keeps going UP the wall to the web spot, then over the ledge. Same with two webs.
**New design (src/physics/web.js, one stage = one job, every fixed step):**
1. PULL — command 0..1 = max(Grip analog on the web hand, arm-yank). One force toward the rope's
   anchor, `webPullAccel` 35 m/s² × command until closing at `webPullMaxSpeed` 18. Adds only; gravity
   stays (plain ×1 while pulling). Rope strength first: pull gets `ropeTurnMaxDecel` − hold, ≥ half.
   Two webs share one strength (pullShare). Zip (slow, or a web shot while not swinging): pivot → real
   spot. Fast swing on a travel-line pivot: pulls along the swing rope (else it drags you into walls).
2. ARRIVAL (zip) — closing speed ≤ v²=2·20·d (+2 m pop); into-wall brake only when in FRONT of the
   web's surface (bug: a roof web braked your fall at 5 g while below the roof). Still holding at the
   spot = held there by a velocity controller with the same force (bug: bobbed ±1 m forever).
3. ROPE LENGTH — reel-in behind you (pulling: to minRopeLength; swinging: ≥ ropeTakeUpMinLength 5) +
   swing-height auto-shorten; never shorter than turnMin (no whip).
4. CONSTRAINT — unchanged from v15 (progressive catch, catch-keep, swing gravity once per step).
Release = detach, velocity untouched. Grip on a web hand = pull (never wall-grab); Grip without a web =
wall-hold as before. Removed config: webPullMultiplier/SpeedCap/SwingBlend, gripReel, reelSpeed/Accel,
webTension*, webHoldReel*, swingAssist, releaseBoost/UpBoost, webAnchorAbove (+liftWebAnchor),
ropeMaxTension, webTakeUpSlack. Renamed: webHoldReelStop → ropeTakeUpMinLength, webHoldReelMinAbove →
ropeCarryMinAbove. New: webGripPull, webGripDeadzone, webYankPull, webYankFullSpeed.
**Tests:** tests/pullScenarios.mjs (+ .test.js, 18 tests): attach on nearest face / no web into sky /
spot never moves; pull standing with hands ON the floor (23 m → 0.5 m, wall at 1.0 s, spot 1.6 s,
distance never rises, 3.6 g); falling; swinging (28 → 20 m in 1.2 s, speed 14 → 21); release mid-pull
(Δv 0, flies 15 m); two webs; block in the way (never inside it); 3 m pull; 25 m/s pull; yank; 8/20/40/60 m
× high/level/below (all reach the spot, ≤ 6.3 g); hold steady at spot; grip off; 72/90/120 fps; analog grip.
s.wallTouch (any step of a frame) added so probes label wall bumps correctly. Swing scenarios unchanged
vs v15 (normalSwing/highSpeed/hangStill/doubleWeb identical). 102 tests pass.
**Known:** flying into a building that is in the way is a collision stop (17 m/s in the test); pulling
while flying fast past a web uses the swing pivot, not the wall spot (by design, see above).

## 2026-12-12 — v17: rope wraps round corners, web ribbon, web sounds, tension buzz
Brief: "master implementation prompt", Spider-Man movement only (Gorilla locomotion untouched).
- **Rope wrapping** (`src/physics/ropeWrap.js`, called in step.js before applyWeb): the web is anchor →
  wrap corners → you. Only the last piece swings; `web.length` = free part, `web.wrapLen` = still part.
  Wrap when the last piece passes through a building (corner = the box edge nearest the rope's sweep,
  offset ropeWrapOffset outside), unwrap when the bend reverses and the line is clear. Up to
  ropeMaxWraps (4; 0 = old behaviour). Pull goes toward the last corner (no zip/hold while wrapped).
- **Rope slips over a wrapped corner** instead of whipping you round a tiny circle: while wrapped the
  rope pulls at most max(ropeCatchDecel, ropeTurnMaxDecel) and pays out as you move out. First tries
  (slack + reel-in, slip speed state) gave 15–242 g in the tetherball test; this one ≤ 6.5 g.
  Unwrapped swings are byte-for-byte the v16 maths (chain bot 281 m, same g, all scenarios identical).
- **Release boost** `webReleaseBoost` (m/s along travel, tight web, above webReleaseBoostMinSpeed): **0 = off**
  (default; letting go is pure momentum, as in v16). The master prompt allows "a small launch boost".
- **Reel speed** = `webPullMaxSpeed` (18 m/s), strength = `webPullAccel` (35); analog Grip scales it.
- **Web look**: camera-facing ribbon (1.8–2.8 cm, a bit wider far away), whiter + thinner when tight,
  follows every wrap corner. One draw call per web, no allocation per frame.
- **Sound** (`src/audio.js`, WebAudio, no files): shoot thwip, attach thud, miss, release flick, rope hum
  with tension (silent when just hanging), wind with speed. `audioVolume` 0.8. Starts on first press/VR.
- **Haptics**: besides the pull buzz, the web hand buzzes with rope tension above hanging (~17 m/s²).
- Tests: tests/wrap.test.js (7). npm test 109 pass. Not tested on a headset; sound not listened to.

## 2026-12-12 — v18: bugs from the user's Quest video of v17 (24 s, frames studied at 4 fps)
Seen in the video → cause found in the sim → fix:
1. **0–6 s, webs on building corners / end faces, stuck and thrown around.** Pull to a web on a building's
   END face overshot beside it, then whirled round the spot on a 2 m rope: 9 → 81 m/s, 1777 g.
   Causes: (a) `ropeCatchKeep` counted the whole catch (`web.caught`) again every step → energy pump;
   (b) the rope "wrapped" the edges right next to its own web spot; (c) the hold only engaged inside 1.5 m.
   Fixes: catch-keep adds at most k² × the energy the rope removed THIS step (same total for one real
   catch, can never create energy; off while pulling); no wrapping while zipping/holding or with < 
   `ropeWrapMinFree` 4 m of free rope; hold also engages at your closest approach within 3.5 m when slower
   than 8 m/s; a zip never reels in rope you're already flying back out into.
2. **1–2 s, a web shot while standing lifted you ~8 m** under a hidden pivot in mid-air (the slow
   "pivot out from the wall" + swing-height shortening). Brief: "stationary attachments do not
   automatically pull the player". Now: shot while standing (grounded, < pivotTravelMinSpeed) = plain
   rope to the real spot with `webGroundSlack` 0.3 m, no take-up while standing. Grip still zips you up.
3. **13–15 s, one web on a side wall, drifting face-first into that wall.** A pendulum on a wall point
   carries you into it when you swing at it at an angle (25° → crash in the sim). New `swingWallBrake` 12
   m/s² (step.js `wallAssist`, raycast confirms that wall is really in front of you): only speed INTO it is
   eased so you stop `swingWallMargin` 1.2 m off it and curve along it. 0 = pure physics.
4. **22–23 s, let go at the bottom → dropped to the street.** `webReleaseBoost` 0 → 1.5 m/s (the brief's
   "small launch boost", along travel, tight web only). 2.5 gave 5.6 g peaks in the chain bot, 1.5 none.
- Gravity numbers unchanged (user asked for more gravity on 12-11; Gorilla jumps use the air gravity).
  Tried: swing gravity also while pulling → pulls failed up walls, hold bobbed → reverted.
- Results vs v17: chain bot 281 → 285 m, avg height 16 → 17, peak 3.6 g same; swingIntoWall impact 17.1 → 0;
  flatAnchor 21.5 → 5.5 m/s; pulls within ±0.6 g. Tests: tests/video18.test.js (7). npm test 116 pass.
- Chain bot: a body at y < 0.15 counts as a floor touch (a floor graze was labelled a rope jolt).
- Not tested on a headset.

## 2026-12-12 — v19: "pull me closer to the wall, don't let me be far" (user video GARVITY.mp4, 16 s)
- Video 5–9 s: two webs on a wall, hanging slowly ~1.5–2 m OFF the wall. Causes:
  (a) a web shot while slow (in the air) moved the swing pivot OUT from the wall to above you → you hung
  in mid-air as far from the wall as you shot it from (sim: 3 m off, floating);
  (b) v18 swingWallBrake stopped you swingWallMargin 1.2 m off the wall.
- Fix: slow = rope to the real web spot (gravity swings you in to the wall). Wall assist now eases you
  to a soft touch (`swingWallTouchSpeed` 1.5 m/s at `swingWallMargin` 0.4 m) when hanging/slow; swinging
  FAST along the wall (> 8 m/s, blended from 3) still keeps `swingWallFastMargin` 1.2 m off it.
  Fast swings (travel-line pivot) unchanged. Sim: hang from 3–5 m off → rest 0.3 m from the wall, impact 0.
- "Make swing easier": aimAssistAngle 2.5 → 4° (webs catch more easily). Chain bot unchanged (285 m).
- The touch stop shows as ~4 g in a single step in the sims (1.5 m/s body touch); impact 0.
- Tests: 117 pass (new: hang-to-wall). movement.test side-wall test now passes your speed to attachWeb, like the game.
- Not tested on a headset.

## 2026-12-12 — v20: one real gravity + arm-back pull (user video checkk.mp4 + gravity requirements list)
User's gravity list (keep): strong weighty gravity, always on when unsupported, accelerating falls, natural
jump arc, momentum kept, gravity active on webs (rope tension + pendulum), pulls add force, release keeps
momentum, hand boosts not double jumps, catch walls while falling, ONE unified simulation, no sudden gravity
changes, everything configurable (gravity, air resistance, terminal velocity).
- Before v20 gravity switched: ×1.0 rising, ×1.6 falling in the air, ×1.4 on a taut web, ×1.0 while
  pulling → "sudden changes in gravity". Now ONE constant `gravity: -13.5` (≈1.4 g) every step, everywhere
  (locomotion.js). fallGravityScale / swingGravityScale removed. Zip "pop" uses cfg.gravity (was 9.81).
- `terminalVelocity: 22` sets the extra air resistance above maxSpeed (drag = gravity at 22 m/s); same
  feel as before (old overspeedDrag 1.5 ≈ the same). overspeedDrag only used by configs without it.
- Jumps kept the same: pushMultiplier 1.5 → 1.75, maxPushSpeed 10 → 11.7 (jump peaks 0.70/1.39/2.00 m for
  2/3/4 m/s strokes vs 0.60/1.31/2.16 before; air time within 6%). Side effect: hand strokes give ~17%
  more speed on the ground too.
- Pull vs gravity: webPullAccel 35 → 39 so a pull beats the stronger gravity by the same margin as before.
- Video 3–10 s and 20–27 s: hanging on a wall web, drawing the arm back did nothing. The yank only counted
  hand motion AWAY FROM THE WEB; with the web high up the wall, "arm back toward me" is sideways to it.
  New `webArmPull`: the web hand drawn back in toward the chest (or level back from out in front) also
  pulls — only while the hand is out on the web's side (a hand coming forward again from behind you is
  the arm resetting). Thresholds: webPullMinSpeed 1.0 → 0.8, webYankFullSpeed 1.5 → 1.0 (full at 1.8 m/s).
  Sim: hanging at the wall, arm drawn back 0.4 m at 1.8 m/s → up 7 m.
- One rope, one strength: a pull mid-swing now only gets `webSwingPullMinShare` 0.15 of the pull when the
  rope is already holding you on a fast tight arc (was 0.5 → 7–9 g jolts in the swing bot); zips keep 0.5.
- Results vs v19: swing bot 285 → 268 m (avg 20.5 → 19.4 m/s, 13 → 10 swings: heavier gravity in the air
  and during pulls). 40 random swing styles: no jolts. Tests 117 pass.
- flyIntoWall scenario (32 m/s into a wall, no web): hands now catch the wall (32 g one-frame stop) because
  the fall there is under handGhostSpeed 9; that's the existing Gorilla wall catch, unchanged.
- NOT done (asked the user): air steering (item 5) and mid-air hand boosts (item 7) — need the user's
  idea of the gesture; nothing invented.
- Not tested on a headset.

## 2026-12-13 — v22: web THROW from the user's reference videos (v21 was deleted by the user → back to v20 first)
Videos "copy movement 1/2/3.mp4" studied (2 fps whole clips, 6 fps at pulls): docs/VIDEO_ANALYSIS_copy_movement.md.
User: "small pull back and then you will get forward to where the web was, you will not be connected".
User answers: arrival depends on the spot · harder = faster · Grip does nothing on webs · both hands =
one stronger throw to the middle · after a throw, re-press trigger for a new web · holding = swing unchanged.
- zipThrow (config block "ZIP THROW"): pull-back ≥ zipYankMin 1.2 m/s (any hand height, v21 arm gate) →
  measured 0.1 s (peak = strength; other hand may join) → web(s) detach → throw.
- Throw = real projectile: zipSolve simulates the flight with the game's own integrateBody (gravity + drag)
  and corrects the aim; the push is spread over ≤ 0.3 s at ≤ zipAccel 150 m/s² (≈11 g peak, no one-frame kick).
- Spot rule (step.js zipTarget): roof, or roof edge ≤ 3 m above a wall spot → OVER (aim 1.8 m above edge,
  arrive still rising → over onto the roof). Middle of wall → aim 0.6 m off, arrive near the top of the arc
  (zipWallApexShare 0.8) + soft into-wall brake (zipWallBrake 40, touch 1.5 m/s), then hands can grab.
- Reach ≈ 30 m: farther webs fall short because of the existing air resistance above maxSpeed 16
  (terminal velocity 22). NOT changed — asked the user.
- Old hold-Grip/yank pull kept in code behind webGripPull/webYankPull/webArmPull (false); its tests run in
  tests/legacyPull.mjs mode. New tests: tests/zipThrow.test.js (9). 126 tests pass. Swing-only bot identical to v20.
- Browser (desktop mode): Shift+G pull-back → web off, thrown to a wall 29 m away, arrived at the wall, stopped.
- Not tested on a headset.

## 2026-12-13 — v23: LOOK decides the pull-back; smoother throw; swing pump
User: "If I'm pulling and not looking at the web it needs to pull me straight to keep the swing, and if I'm
looking at the web it pulls me to the place. Make the pull smoother. The looking is important."
Reviewed again: BattleGlide clip (12-10), VIDEO 1 PUSH / 2 STAYING STILL / 3 SWINGS, copy movement 1–3.
Seen: looking UP at the web on a tall building → straight up to it (SWINGS 6–10 s, BattleGlide clip 6–11 s);
looking down the street with the web at the side → swing on past the building (SWINGS 2–5.5 s, 12–18 s).
Online: no source describes BattleGlide's pull/look controls (store pages only).
- sim.headFwd (main.js: camera.getWorldDirection, VR + desktop). Pull-back (≥ zipYankMin, now 2.0 m/s —
  a relaxed swinging arm reaches ~1.9 and was triggering) → doPullBack: web within zipLookAngle 30° of the
  look = THROW (v22); else SWING PULL: web kept, push along velocity-minus-rope-part (or the level look way
  when nearly still), sine-bump accel over swingPullTime 0.45 s, swingPullMin 5 (+2 per m/s, max 9; two
  hands ×1.25). Peak ~5.3 g in the bot (rope included).
- Throw smoother: zipAccel 150 → 90 with zipRampTime 0.15 soft start, zipPushTime 0.5; a harder pull-back
  pushes up to ×2 harder (so harder still = sooner). zipSolve simulates the same ramp.
- Roof-spot throws aim just over the NEAR roof edge (ray at roof height) — the smoother push clipped it.
- Bot (4 styles avg): swing only 185 m · v23 swing+look-away pulls ~231 m, 17.2 m/s, peak 5.3 g, no
  floor/wall · old v20 hold-pull 263 m. More pull doesn't help: the speed limit (drag above maxSpeed 16)
  eats it — asked the user.
- Tests: 130 pass (zipThrow.test.js +4: swing pull keeps web/adds speed/no pull toward web, smooth,
  look-at = throw, chain bot). Browser: look away → web kept 10.7 → 19.6 m/s; look at web → thrown, web off.
- Not tested on a headset.

## 2026-12-13 — v24 removed (user: "delete the last version")
Back to v23. v24 (smooth guided-curve throw, picture 1) is kept only as git tag `saved-v24`. Never reuse the number v24 (the headset may cache it); next publish = v25.

## 2026-12-13 — v25: reference videos swing 1/2/3
Observation log: docs/VIDEO_ANALYSIS_swing123.md. Found: every release added webReleaseBoost (1.4 m/s) in ONE frame = ~11 g spike. Fix: releaseWeb(web, vel, cfg, rig) hands it to the physics step, spread over webReleaseBoostTime 0.2 s (peak after release now ~1 g, distances unchanged). Respawn clears it. tests/release.test.js (+2). 132 tests pass. Not tested on a headset.


## v26 (2026-12-13) — swing end "slows you down, doesn't bounce you up"; bug videos
- Bug videos (BUGS, BUGS (2), BUGS (3); the 4th file com.oculus.browser-20261213-124933-0.mp4 was not in Downloads): (A) losing speed at the end of a swing / hand change, (B) swinging into a side wall and hanging there, ending at street level, (C) view inside walls.
- Spider-Man videos (h_ToNJySgwE, WP2klYLxDtc, xpCVz45x5Pk VR, krQd75OXMik VR mod) — SEEN: release high at the end of the upswing → flung up and forward, rising above roofs; long fast arcs. Interpretation only, not measured: those games add lift at release.
- MEASURED cause of (A): the soft speed limit maxSpeed 16 braked every swing at its fast bottom (energy lost even with no air drag). Fix: airMaxSpeed 20 in the air (ground running keeps 16; falls keep terminal 22 via the old limit on downward speed).
- (A) end lift: webReleaseLift 4 m/s up when letting go of a TIGHT web while RISING and > 6 m/s, spread over 0.2 s like the boost. A config value the user asked for ("bouncing you up"), not physics — 0 turns it off.
- Bot (80 random swing styles, no arm yanks): v25 → v26 speed 14.2 → 15.5 m/s, average height 14.8 → 17.5 m, street time 14.5 → 7.7 s, the same number of hard-bump runs (5, all from wall/floor hits that v25 has too). Hand-over-hand (new web before letting go) checked: no loss.
- (B): a slow web on a side wall still swings you to the wall (v19 design: rope to the real spot). Verified: pushing off the wall with the hands (Gorilla) moves you ~3 m away. Not changed further — the user should report if it still feels stuck.
- (C): headRadius 0.18 → 0.25. Not verified on the Quest.
- Old hold-to-pull mode (tests/legacyPull.mjs) keeps v25 behaviour (airMaxSpeed 0, lift 0).


## v27 (2026-12-13) — Quest video com.oculus.browser-20261213-131118-0.mp4
- SEEN: 5–6.3 s wild flight between two buildings (view tilting, two webs); 6.5–10 s low along the street; 10.8–15 s pressed flat against the green side wall with the web on it, sliding down near the street; 15–17 s against a grey wall; then the menu.
- REPRODUCED: moving along a street, a web on the side wall + a small arm pull-back (2.5 m/s) while looking at the web = THROW to the middle of the wall: you stop against it, the web lets go, you slide down to the street (bot: end y 2.0 m, pressed at the wall).
- FIX 1: zipWallSwingSpeed 3 — moving along that wall (faster than 3 m/s, and more along it than toward it), a pull-back at a web in the MIDDLE of the wall is the swing pull (web kept). Throws over roof edges / onto roofs, at a wall ahead, and from standing still work as before.
- FIX 2: the bot found a throw at a far web (60 m) asking for ~40 m/s at ~10 g for 0.5 s (zipMaxDeltaV 40 was the only limit). Now a throw never asks for more than zipSpeedMax 26 (×1.25 two hands) or your speed now. Bot with arm pull-backs: top speed 42 → 32 m/s, street time 21 → 17 s.
- Not changed: the throw's push strength (zipAccel 90 ≈ 9 g) still makes hard bumps in the bot; pre-existing design.

## v28 deleted (2026-12-13)
User asked to delete v28 (SpidyVR-style rope2 rebuild) and go back to v27. Saved as git tag `saved-v28` (code, tests and its NOTES section). Next version number: v29.

## v29 (2026-12-13) — Stage 0 of the approved BattleGlide plan: v27 protection (movement unchanged)
Approved plan: v27 swinging = the foundation, never rewritten; new features are added NEXT to it, one
stage at a time, each behind its own switch, each tested by the user on the Quest before the next stage.
User decisions for later stages: A/X = swing jump (let go + powerful controllable launch from the swing's
velocity/direction); Grip on a web hand = reel in toward the web spot. Approved: Stage 0 only.
- `CONFIG.features` (empty now; each new feature adds a switch, OFF by default) + `CONFIG.v27Mode`.
  Link `?mode=v27` = v27Mode = every feature off (permanent comparison mode). Physics asks
  `featureOn(cfg, name)` (src/physics/features.js). Wrist HUD line 4 = mode ("v27 mode" / "v27 (no new yet)" / "new: …").
- Speed ledger (debug, read-only): step.js measures how much each part changes the velocity (grav = gravity+air,
  web = ropes, pull = pull-backs/throws, rel = release pushes, hit = body collisions, hand = Gorilla hands),
  smoothed 0.25 s, shown in g on the wrist HUD (lines 6–7). It only copies numbers; `debugLedger: false` turns it off.
- tests/v27baseline.test.js: FINGERPRINT — the swing bot must give EXACTLY v27's numbers (12 digits, recorded
  from untouched v27, commit affecf6), default settings AND v27 mode with every feature on; ledger on/off
  identical. A 0.001 gravity change trips it. Never "update" these numbers to make a change pass.
  MINIMUM benchmarks (user: minimums, not targets): plain swing chain avg ≥ 16 m/s, height kept, no street.
- Proof: src diff vs v27 = switches, HUD and read-only ledger only; fingerprint identical; 150 tests pass.
- Bot numbers v27 vs v28 (why v28 felt worse; plain swing, no arm): v27 16.2 m/s, holds height; v28 9.3 m/s,
  sank to the street. v28 had removed v27's helpers (swing-height shortening + rope carry, ropeCatchKeep,
  travel-line pivot, release boost/lift, gravity 13.5) and its rope slipped at fast swing bottoms.

## Big city map (2026-12-24, branch claude/city-map-ad8d20)
- New main-map candidate in `src/city/` (own page `city.html`, packed file `Jungle-City.html`, made with `node tools/bundleIsland.mjs Jungle-City.html city`). The old island (`src/island/`, `Jungle-City-Island.html`) is untouched and still builds; the city borrows its models, textures, traffic and monkeys.
- Layout: park with lakes and climbing trees in the middle, towers north, low houses south, beach west, harbour east, 4 bridges to far cities (view only), two railway loops with 9 stations, 4 building sites. No day/night.
- Speed: placed models swap to simple copies beyond 75 m, small parts beyond 26 m, building trims beyond 220 m (`ITEM`, `ITEM_NEAR`, `MID` in `src/city/world.js`). Typical view 200-380k triangles, 90-180 draw calls. NOT tested on a Quest. NOT connected to the game.
- Checks: `tests/bigCity.test.js` (cars, trains, people, boats, street things, menu places). See what is drawn in a view: `node tools/islandShot.mjs out.jpg page=city.html why=1 "cams=x,y,z,tx,ty,tz"`.

## Big city, upgrade round 2 (2026-12-24, branch claude/city-map-ad8d20, `city.html` / `Jungle-City.html`)
- User asked: fix textures, trees, cars; more monkeys, cars, trains; lobby + teleports; tighter small streets; map LONG.
- Long map: rows 12-19 added in `layout.js` (z up to 1414), second tower group around x 0, z 860, second square, 5 block parks. City train loop is now 6 trains each way, 8 stations (`RAIL.loops`: x, z half sizes, c = middle).
- Lobby lives at y = -200 (`src/city/lobby/`); everything under y = -100 belongs to it, so the GAME must ignore city ground there (`twoLevels` in `lobby/teleport.js`). Teleport logic is pure; data in `w.data.teleports`.
- Memory: cells are packed into typed lists while building (`Packed`, `seal`, `join` in `world.js`); plain arrays ran out of memory at 8.4M corners. After `join` nothing can be added to a cell. Near details leave the graphics chip when you are away.
- `node --max-old-space-size=8000 tools/bakeCity.mjs` after EVERY change of the city, before packing: stores free monkey places + anti-flicker lifts in `baked.js`. Stale = still right, but loading is about a minute slower.
- Monkeys: 2,461 + builders; beyond 45 m they update every 6th picture, beyond 220 m they rest. 768 driving cars, 0 deadlocks in the test.
- Not done: Quest speed test, connecting this city to the game.

## Big city, upgrade round 3 (2026-12-24, branch claude/city-map-ad8d20)
- User asked: bigger round lobby, tiny movement tutorial, portals that show where they go, more monkeys and many more builders, fur colours, hands in the ground, see-through train, texture hunt.
- Lobby: round, radius 18 (`lobby/plan.js`); six tutorial boards (`lobby/signs.js`, `school()` in `things.js`). Portal pictures = `lobby/pictures.js`, made by `node tools/lobbyPics.mjs [sheet.jpg]` from the camera spots in `lobby/views.js`; run it again when a place changes its look.
- Monkeys: 3,367 + 288 builders at work. Fur colours: `COATS` (npcSim.js, who) + `COAT`/`FUR` (mods/npcs.js, how). mom_red and runner have fur as light as skin: told apart by yellow tone.
- Hands: poses dip below the feet, `npcFloor.js` (made by `tools/npcFloor.mjs`) lifts them; free places are raised to the drawn ground (`onDrawn`); places half on a stone edge are dropped.
- Anti-flicker (`unflicker`) lifts whole surfaces that lie 0-3 cm apart: never lay two grounds over each other (paving was hiding the dirt of 4 building sites).
- Holes in models: `tools/islandShot.mjs ... holes=1` paints backs of surfaces pink and prints where. Whole buildings pink = the camera is inside one.
- Models close by are drawn from both sides (`both` in view.js), walls are not.
- Distances cut for speed: NEAR 70, MID 170, ITEM 60, crowd ends at 175 m, boats only when in the picture. Worst views measured 410-450k triangles, 120-195 draws: still above the Quest goal (300k / 150).
- Not done: Quest speed test, connecting this city to the game.
- Materials for sounds: `src/city/materials.js`, `makeMaterialAt(world)` gives `materialAt(x, y, z, nx, ny, nz, box)` = one of `MATERIALS` (29 names). Finds the closest painted surface, then the part of the picture (window, wall, door). Boxes are unchanged. New picture in `paint/` = add it to `ONE` or `PARTS` there (test `cityMaterials` fails otherwise).
- Sounds (2026-12-24): files + player from branch claude/sound-f3a035 (`sounds/city`, `citySounds.js`, `citySoundMap.js`: change them there, then copy again). `src/city/soundscape.js` decides what is heard: `update(dt, head)` every picture, `touch(...)` once per new hand touch, `portal()`. The viewer has no hands: footsteps, landings instead. Master volume `VOLUME` in viewer.js, engines `vehicle` in citySounds.js. The packed file carries the sounds inside (bundleIsland.mjs). Moving monkeys' boxes now have tag 'npc' + id.

### Big city: clean monkey colours, talking mouths, living voices (2026-12-24)
- Fur / shirt colours: which spot is fur, shirt or skin now stands in a small picture per monkey (`src/island/npcMasks.js`, made by `tools/npcMasks.py`, run it again when `npcData.js` changes). No more guessing by colour distance in the shader, so no leftover patches, green shirt edges or blotchy bellies. Eyes, lips and nose are never fur.
- Mouths: `o.mouth` 0..1 per monkey opens the jaw (shader in `mods/npcs.js`: moves the chin, paints the inside, teeth, tongue). It follows the loudness of the voice you hear; monkeys chatting without a voice move their mouth by themselves. Far monkeys (2 far models) keep it shut.
- Voices (`citySounds.js` `follow`): loudness, dullness, left/right and a soft echo change while the voice plays, silent at 22 m.
- Touch: `scape.stick(x,y,z,nx,ny,nz,box,side)` / `scape.letGo(side)` are ready for the VR hands (side -1 left, 1 right). `touch(...)` takes `side, rate` now instead of the head place. Landings: deeper when harder + a small bounce. Walking into a wall = two hands take hold.

## 2026-12-25 Big city: day and night (branch claude/city-map-ad8d20, not on main)
- User: one whole day = 2 hours of playing. `src/city/day.js` (pure): 1.5 h light (05:30-20:30 town clock) + 0.5 h night; `DAY.seconds` / `DAY.light` change the length. Colours per hour = `KEYS`. Noon = the old look.
- `daylight.js` puts it into the picture: sky dome (sun, moon, stars), moving shadows (`shadeSweep.js`, new picture in a worker every 2.3 degrees, uploaded in strips, 6 s blend), lamp light = one top-down picture (`lamps.js`, 1.6 m per pixel, only 1 texture read, at night), glow points, car lights and road beams (70 nearest cars).
- `material.js`: `setLight(..., clock)` true = day version of the light code (`DAY`); without it the old island is as before. Night windows: per tile `tileGlow()`; model glow under 0.1 = lit at night only.
- New lamps: push `{x,y,z,floor,reach,power,color,halo}` to `w.data.lights`. No shadow/lamp picture outside the area x -700..700 (far bridge ends).
- Buildings: tower side walls have windows, back doors, pillars, wall lamps; hall windows have frames; tall roofs a line of light.
- Checks: `tests/cityDay.test.js`; screenshots `hour=22`; page menu Time of day, T = 60x speed. Night costs about 13 % more graphics time than noon on the PC. NOT tested on a Quest.

## 2026-12-25 (2) Big city: big lobby, matching sounds, water splashes, park, lamps, windows (branch claude/city-map-ad8d20, not on main)
- User was unhappy: sounds too loud/hard and not matching (metal on grass), train stuck, lake edge, paths over the sidewalk, rocks, small lobby + tutorial boards, portals, windows, lamps, wheels.
- Lobby: radius 54 now (`lobby/plan.js`), new `lobby/big.js` = grass, wall of tree columns with nets, swing canyon over a pool (north), climbing walls (east), jump course (west). No tutorial boards, only three gates (`AREAS`). `POOLS` = water in the lobby. 135k triangles for the room, 7 draw calls. `tests/cityLobby.test.js` walks every area.
- Sounds: hand and foot touches + landing = the set the user approved on 2026-12-25 (`city-sounds-v3` of the sound session, "may change later"): 3 per family, no filter, never the same twice. The first set (v2) was REJECTED by the user ("really bad and annoying") and is out; car, train, metal, trainstop are the old files again, engines at 0.42. Landing: `audioLanding.js` + `scape.fall(...)` (soft air 0.95 s before, tiny tap on the touch). User: no swimming sounds, no new splashes (body = old splash.mp3, hand = tap_water). Web, wind and traffic sounds: wait for the user's approval in the sound session.
- Open ground takes its material from `waters.js` `groundKind()`; 469 of 4000 spots said "metal" before, 0 now.
- Water: `scape.paddle(key, x, y, z, dt, side, big)` once per hand per picture = splash + drops (`splash.js`) + swirl. Ready for the VR hands.
- Train: no sound while standing, waits 6 s (was 9-14 s). `railPlan.js`.
- Builders: only the original colour. All fur recolours are off (`REFUR = []` in npcSim.js): all models showed specks.
- Windows: every pane reflects a little differently + a still skyline (was sliding waves). `adapt()` in viewer.js no longer switches quality up and down. Wheels: drawn turning slower than real above 4 m/s, else spokes line up and look stuck.
- `lampPosts.js` = city lamps (globes must match `GLOW` in lamps.js).
- NOT tested on a Quest. Not connected to the game.

## 2026-12-25 (3) Big city: bigger lobby with a mall, playground, learning trail (branch claude/city-map-ad8d20, not on main)
- User: the lobby's background was "a picture" with nothing between it and the ground; wants it big, a MALL for cosmetics (they come soon), a good tutorial, no rings, a playground, monkey bars you can really grab.
- Lobby radius 84 (`lobby/plan.js`), no painted view and no wall any more: `lobby/outside.js` = real hills, forest, mountains, sky dome to 360 m. Closed by a 1.6 m hedge and, above it, invisible boxes with the tag `lobby_air` (a web would stick to them: skip that tag when the city is connected to the VR game).
- Areas: mall east (`mall.js`, 7 shops below, upper floor shut "COMING SOON"), playground west (`play.js`), learning trail next to the start (move, jump, climb, grab, swing; ends with a slide into the playground), swing canyon north (gold rings removed), climbing walls south-east. Still no NPCs in the lobby.
- For the cosmetics: `world.data.lobby.stands` = every dummy with shop id, place and direction. For VR: `world.data.lobby.grabs` = { bars, climbs, pads, slides }.
- Bars are normal solid boxes, so Grip holds them in the real movement: `tests/cityLobby.test.js` hangs on every level bar with the real physics (91 of 91). The page has no hands, `lobby/grab.js` does it there (jump at a bar, W = next bar, Space = let go). Trampolines, slides pushing you: page only, NOT in the VR movement yet.
- Cost: about 247k triangles in all, busiest view about 250k (behind the mall), start 203k, up to 20 draws; `draw.js` cuts the valley into 6 slices and hides the shop goods beyond 52 m. Not tested on a Quest.
- New wind (from the sound session, user said "Yes, use it" there): `src/windReal.js` unchanged from branch claude/sound-f3a035 (commit cbf0941), loops in `sounds/wind2/`, loader `src/windLoad.js`. Used in the game (`audio.js`, old noise wind removed) and on the city page (flying, falling, running). Settings: `CONFIG.city.wind` (not `CONFIG.audio.wind` as on the sound branch: watch this when merging). Only change `loud`. Not heard on a headset.
- 12-26 mall, third version (user: no fur colors, every store bigger, the box shape was bad, "combine" dome + shopping street + giant tree): `mall.js` = round building (r 25.2, middle `MALL.x, MALL.z`), closed glass dome, tree with a stage for NEW things in the middle, round street, SIX shop houses with own roofs (hat, glasses, gable, fan arch, backpack, tent). Each shop is one seventh of the circle and gets wider to the back, about 165 m² (before 92); the way in is the last seventh. Turned walls: `frame().sol` cuts them into small axis-aligned boxes, `plate()` fills round floors and the dome. 154 EMPTY stands with empty price plates (24 per shop, 6 new, 4 show windows): `world.data.lobby.stands` = { id, shop, kind hero|floor|wall|window|new, x, y, z, ry, size, tag }. The user uploads their own cosmetics soon and wants a money system (some every day) later: do not invent items. bake.js: contact boxes in 4 m bins (same light, half the time).
- 12-26 agreed with the sound chat (final): this branch owns `src/citySounds.js` and `src/citySoundMap.js`, and at a merge these copies win (its 3257fce has the same content). It owns `src/soundGroups.js`. `createCitySounds(ctx, out)`: `out` = one node (city page) or a function file name => node (the game: one volume per group, `src/soundGroups.js` on the sound branch). A new city sound that is not a touch: tell the sound chat its name.
- 12-26 the user's 100 cosmetics are in the mall (made by the cosmetics chat, `assets/cosmetics/`, taken from commit 2b6a8a7; do not change the models here). Shops are now HATS 32, FACE 16, BADGES 12, NECK 6, BACK & BODY 17, HANDS 17; 10 stand a second time in the show windows and round the tree. `lobby/goods.js` = what stands where, size and wooden form; `lobby/cosmetics.js` = drawing (one BatchedMesh, 3 levels: full model only within 2.6 m and at most 7, light copies from `cosmetics-far.bin`); `lobby/closet.js` = choosing.
  Choice: `w.data.lobby.closet` → `.chosen` { hat, face, badge, neck, back, shoulder, waist, tail, wrist, finger, held: name or null }, `.onChange`, saved in localStorage `skyline-cosmetics`. In VR: `closet.aim(hand, direction)` every frame, `closet.choose()` on the trigger, `w.data.lobby.hint` = the two hint texts. Wearing it on the player is not done (needs the player-model branch). No prices yet.
  New or changed cosmetics: `node tools/cosmeticsList.mjs`, then `blender -b --factory-startup -P tools/cosmeticsFar.py`, then the packer. A new name needs a stand (counts in `FIT`).
- 12-26 mall, second floor (user: display "feels not good", glitches at badges and back & body, wants a mirror upstairs, check out / check in like Gorilla Tag, a button per cosmetic; money soon). `lobby/upstairs.js` = floor over the way in (y 4.95) with two stairs along the walls, mirror, bag (8 places), wardrobe, checkout desk.
  Flow (`closet.js`, PURE): button at a stand (red) → bag (green) → upstairs button at the bag place = try on (only in the mirror) → KEEP ALL = `.owned` + `.chosen`, PUT BACK = empty the bag. Wardrobe changes between owned things. `.chosen` still means "what the player wears", `.look()` = with try-on. Old saves are accepted. `.toggle` is gone: use `.take(name)`. Money later: replace `closet.price(name)` and `closet.pay(sum, names)`. VR later: `closet.touch(handPos, 'left')` presses a button once, or `aim` + `choose`; set `w.data.lobby.eyeHeight` to the player's real eye height.
  Mirror (`mirror.js`): no render target and no stencil. The mall mesh is drawn a second time mirrored, pressed to a hair before the glass in the vertex shader (`press`) and cut at the frame (`framed`); right for each eye by calculation, NOT tested on a Quest. Only upstairs near the glass: 45 draws, ~320k triangles (elsewhere in the mall as before). Shop goods and buttons are not in the reflection.
  Shown on plain dummies cut from the player's monkey (`tools/monkeyShop.py` → `assets/cosmetics/monkey-shop.bin`, also the light monkey and hands of the mirror), so straps and hats fit; badges on flat boards. Run the tool again when `assets/monkey.glb` or the cosmetics change.
- 12-26 mall, bigger (user: "make the mall bigger", one place that changes every update like Gorilla Tag, more COMING SOON). r 25.2 → 34.6, middle x 54 → 68, the circle now has `SLICES` = 10 (way in + 9 shops, `PIE` = half a slice, both in `plan.js`; nothing else knows the number). Lobby meadow 84 → 107 m so there is grass behind it. Dome `HIGH` 12.4, tree and bar ring wider, second floor deeper.
  NEW DROP (straight ahead): `lobby/drop.js`. NEXT UPDATE OF THE GAME = raise `UPDATE` by one; 14 other cosmetics of the user stand there and 6 of them round the tree. Certain ones: names into `PICKED`. A thing does not come back for 3 updates by itself. They also stay in their own shop.
  COMING SOON: two whole shops (`soon1`, `soon2`) and every free place in the others. Free = `FIT.floor` has no name for it / the wall list is used up; a new cosmetic in `wares.js` fills the next free wall place by itself. No button there; plates = `soonPlates`, one draw call.
  Fixed: lowest invisible roof block was too low over the end of the upper floor. Cost: 284k triangles in all (test limit 255k → 290k), mirror spot about 380k and 46 draws (was 320k / 45). 75 fps on the PC. NOT tested on a Quest; first thing to trim there: the mirror.
- 12-26 COMING SOON is shut (user: close the shop, make it visible that something comes): `closed()` in `mall.js` = roller shutter over the whole front, big sign, barriers, cones, packed parcels; nothing is built behind it (`soon1`, `soon2` have no entry in `FIT`). To open one: give it a real id, an entry in `FIT` and `SHOP_OF`. Free places in open shops: cabinets have small shutters, floor stands a cloth over them (`cloth()`). 278k triangles in all.

## 2026-12-26 Big city: quality up to the level of our own monkey (branch claude/city-map-ad8d20, not on main)
- User (through the main chat): monkeys and map look low quality next to our own monkey; all NPCs the same size.
- NPC size: ONE number, `MONKEY_SIZE = 0.9` in `src/city/people.js` (0.9 x 0.82 m / own size of the look, about 0.89-0.92 m). Eye height of all 12 looks 0.69-0.73 m. Not yet judged by the user on the headset. The old island keeps its own size.
- NPC quality: recorded again with whole hands and a sharp 2048x1024 picture; 5 detail levels (about 22k / 8k / 3.3k / 0.9k / 0.3k triangles; only the one or two nearest get the first). To make again: `node tools/recordNpcs.mjs <game folder with the pack> <rec>` → `node --max-old-space-size=6000 tools/bakeNpcs.mjs <rec>` → `tools/npcFloor.mjs` + `tools/npcMasks.py`.
- Map, close up: `src/city/grain.js` = one small picture with stone pores, wood fibres, grass blades and brush strokes, laid over the big pictures ONLY where they are stretched (right in front of you), plus crisper edges (`GRAIN` in `island/material.js`, city only). Costs 1.4 MB instead of 340 MB for pictures twice as big. Strength per material: `KIND`. Compare without it: `city.html?nograin`.
- Rounder: branches 10 sides, trunks 16, wheels, wheel openings, round lamps; `setFine` in `island/kit.js` makes the city's street props, lamps and rocks 1.3-1.7x rounder (old island unchanged). New flower beds and bananas. Solid boxes unchanged.
- Fixed: straight light edge in the lawn next to the lake (`ease` in `park.js`).
- Cost, same 20 views: up to 484k triangles (was 463k), draws the same (65-170). PC: 65-69 fps, the same with and without the close-up layer (one busy street 65 / 69). That is above the 200-300k wish for the Quest in busy places, as before. NOT tested on a Quest. First things to try there: `nograin`, then fewer near monkeys (`RANGE` in `island/mods/npcs.js`).
## v30 (2026-12-13) — user's bug videos (16:34, 16:36) + answers to 20 questions; 4 feature switches ON
Videos: web on a wall shot from a roof → swung INTO that wall and pinned there (both videos). User answers:
swing 1A natural, 2A rise higher, 3A stiff web, 4A never brake, 5B ~30 m/s; pull 6B fly past, 7B HAND decides
direction, 8A small help, 9A lifts from ground, 10B works differently (= user's text: pull back → closer, the web
lets go, falls and fades); position 11 C+A, 12 more A, 13 A+B, 14B gentle curves, 15B touch the wall then push
off; Gorilla = "the version we started work on the webs" = approved 12-10, commit 739b4c1.
- `features` (each its own switch, all ON; `?mode=v27` = all off), values in `featureValues`:
  - gorilla1210: no web involved (none on, no throw/pull, or landed / hand planted since) → the 12-10 settings
    (gravity 9.81, push 1.5, max push 10, head 0.18, speed limit 32 + overspeedDrag 1.5, hands never ghost).
    Webs keep v27 physics (13.5 …). step.js `webMode` / `bodyCfg`. tests/gorillaBot.mjs + gorilla1210.test.js:
    trajectory hash recorded from the 12-10 code; new code = IDENTICAL (502 frames, max diff 0). v27 mode climbs
    only 1.6 m in the same bot vs 5.8 m (v27 Gorilla really had changed: gravity, ghost hands).
  - swingNatural: ropeStretch 0 (stiff), swingMinHeight 0 (no hidden shortening), swingWallBrake 0, airMaxSpeed 30.
    Bot alone: 18.1 m/s no arms (v27 16.2), 26.9 with arm pulls (v27 20.0), height kept, peak 3.8 g.
  - swingMiddle: travel-line pivot also when slow sideways but moving > middleMinSpeed 1.5 (falling / stepping off
    a roof: the line = where you look); a web shot while standing becomes a swing rope when you leave the ground
    moving (`groundShot`, re-pivot in step.js); wallPivotAssist 0.94 (gentle curve). Bot sweep with swingNatural:
    assist ≤ 0.85 sinks to the street (side pull wastes height), 0.94 / 0.97 / 1 keep height ≥ 16 m/s. Roof test:
    v27 swings ~10 m sideways to the wall (gap 1.2 m), new stays ~8 m off it.
  - pullHand: pull-back (same detection, zipYankMin 2) → push OPPOSITE to the hand's motion at the pull's peak,
    4 + 1.5/(m/s) up to 8 m/s (×1.25 two hands), sine-spread 0.2 s; web(s) let go and fall/fade (webs.js
    showDrop, 0.7 s); speed kept. From the ground: at least 0.5 upward and the push carries your weight while it
    acts (else gravity ate it: 8 cm hop) → ~0.3–0.4 m hop. Replaces the v23–v27 throw/swing pull while on.
- Combined bot (all on): 18.2 / 17.2 m/s, height kept, ≤ 4 g (the old arm-pump bot doesn't fit pullHand: it
  lets go). Older test files run in v27 mode (tests/v27mode.mjs); new: v30.test.js (8), gorilla1210.test.js (2).
- Not done yet (approved for later): swing jump on A/X, Grip = reel. Not tested on the Quest by Claude.

## v31 (2026-12-13) — user tested v30: "swing MUCH better, smooth glide"; 2 problems
1. "The web stretches really far so I can't start the swing and keep going." Probe (roof 15 m, step off, web
   45–74 m away): rope 52–74 m → you fell to the street (1.1–1.4 s on the floor) before it caught; same in v27.
   Fix (swingNatural): `clampSwingLength` (web.js) — when the web is shot / a standing web becomes a swing, the
   pivot moves along the rope toward you so the lowest point of the arc keeps the feet swingFloorClear 4 m above
   the street (only if there is > 2 m of room). Rope = distance at that moment (taut, no snap); web still drawn to
   where it sticks. Probe after: lowest 4.2 m, still swinging up at 7–8.5 m after 4 s. Near webs unchanged.
2. "Pull not good: not pulling you, and when it does it's a really weak tiny move up. Not too strong, not too weak."
   Probe (hanging / swinging, web 15 m up ahead): v30 pushed opposite the HAND only → a pull-back mostly pushed
   you backward/sideways, web gone → you ended 1–5 m LOWER and FARTHER from the web; down-pulls at 2.2 m/s didn't
   fire (zipYankMin 2). Fix (pullHand): direction = toward the web + 0.6 × opposite of hand motion (hand steers);
   pullHandYankMin 1.6; strength 8 + 2.5/(m/s) up to 13 m/s, over 0.3 s, carrying your weight meanwhile.
   Probe after: every pull fires at 2.2 m/s, 3–5.4 m closer to the web, 1–5 m higher. 1.2 m/s arm moves: nothing.
- Tests: v30.test.js +4 (far web from roof, pull-down closer+up, slow arm = nothing, medium strength); 163 pass.
- Checkpoint tag checkpoint-before-v31. Not tested on the Quest by Claude.

## v32 (2026-12-13) — user tested v31 + BUGGGGGGG.mp4 ("happened a lot, really hard to get out")
- Video: at street level (eye ~0.6 m above the floor), tight web to a side wall ahead, sliding along the street at
  12–17 m/s, never lifting off, ending against the wall. Repro (street, 8 m/s, web 35 m up 30 m ahead): v31 on the
  floor 4.85 s of 5; v27 lifted at once (its swingMinHeight auto-shorten — switched off by swingNatural in v30).
  Fix (swingNatural): a TIGHT web dragging you along a floor (moving > swingLiftMinSpeed 1.5) shortens at
  autoShortenSpeed (carrying you) until the arc bottom is swingFloorClear 4 m above that floor (`liftFloor`,
  step.js), then stops. After: 0.03 s on the floor, rises 17–27 m, peak 4.7 g (= v27). Standing still: nothing.
- "Web too long, hard to swing and start it": swingMaxLength 28 m in clampSwingLength (pivot 28 m along the rope,
  web drawn to where it sticks). Bot sweep: 30/28 keep ≥ 16 m/s; 27 → 14.6, 25 → 15.0, 20 → 14.1 (slower).
- "Pull TOO strong": pullHand 8 + 2.5/(m/s) ≤ 13 → 6 + 1.5/(m/s) ≤ 9.5. Probe: still fires every time from
  2.2 m/s, 2–3.5 m closer to the web (v31 3–5.4).
- Tests: v30.test.js +3 (street lift, standing = nothing, rope ≤ 28); 166 pass. Tag checkpoint-before-v32.

## v33 (2026-12-13) — anotherone.mp4 + "pull stronger; web pulls too hard/instant and is too short"
- Video ~13–18 s: hanging still high up beside a wall on a ~5 m web, couldn't swing out. First guess (v32 street
  lift on a roof) did NOT reproduce (rope never tight walking toward the web). The 5 m = ropeTakeUpMinLength: rising
  toward the web, the v27 rope reels itself in down to 5 m. Fix (swingNatural): ropeTakeUpMinLength 12. Bot: 5…12
  give identical swings (bot ropes never go below 12), 15 changes them. Turning reel-in fully off: 14 m/s, lost
  height — rejected. Test: rope shot at L never reels in below min(L, 12) (v27 mode: 5.0 m).
- "Instant pull / too short": street lift slower (autoShortenSpeed 11 → 6 inside swingNatural; only the lift uses
  it there) and never below 12 m of rope; swingMaxLength 28 → 32. Street lift still: 0.06 s on floor, up 13–17 m.
- Pull stronger: 7.5 + 2/(m/s) ≤ 11.5 (v31 8/2.5/13 too strong, v32 6/1.5/9.5 too weak). Probe: 8.3–11.3 m/s.
- 167 tests pass. Tag checkpoint-before-v33. Not tested on the Quest by Claude.

## v34 (2026-12-13) — "same bug still happening" (anotherone.mp4 rewatched) + final movement asks
- REAL cause (v33 guess, 5 m reel-in, was wrong): 13–18 s you hang in MID-AIR, high, ~10–15 m from the building
  ahead, swaying, not moving toward it. The swing point was a hidden point in the air (rope fitted by
  clampSwingLength to the space below / max length, or the travel-line pivot). Once the swing died you hung under
  it forever. Probe (slow toward a building, web high on its face): v33 pivot 15 m in front of the wall, still
  28 m from the wall after 8 s. Fix (swingNatural, step.js "pivot home"): swinging BACK against the way you were
  going when the web took you (w.travel), or slower than pivotHomeSlow 2 m/s → the pivot slides to the real web spot
  at pivotHomeSpeed 8 m/s, rope pays out (no yank). Now: you reach the building (≤ 2.2 m). First try used "moving
  away from the web spot" → fired in normal side-wall swings (bot 11 g, lost height) — replaced by w.travel; bot
  then identical to before.
- Web longer & smoother: swingMaxLength 40 (32), swingFloorClear 3 (4), street lift 4.5 m/s (6), rope catch 30 (40).
- Momentum: webReleaseBoost 2.25 (1.5), webReleaseLift 5 (4), spread 0.3 s (0.2). Bot sweep of boost × lift ×
  catch (ropeCatchKeep had no effect): 17.5–21.9 m/s from 15–35 m (was 15.2–17.2), height kept, 4.0–4.6 g.
- Pull: 8.5 + 2/(m/s) ≤ 12.5, direction + 0.45 up + 0.5 along where you look (level), 0.35 s; both hands × 1.45.
- Tests +2 (mid-air hang, pull up/two hands); 169 pass. Tag checkpoint-before-v34. Not tested on the Quest by Claude.

## v35 (2026-12-13) — video 21:16 (pressed into a building corner, stuck) + "pull: less delay"
- Video: ~4–9 s pressed against a grey building's corner, web bent round it, view clipping the wall, then stuck.
  Corner stress test (tests/cornerStress.mjs: 300 random swings beside a 20×20×60 m building): head never inside,
  rope never through (all versions) — but ENDED STUCK AT A WALL: v27 21, v33 17, v34 74 runs. Cause = v34's pivot
  slide on every backswing: it pulled you over to the wall and left you hanging there. Fix: pivotHomeBack false
  (slide only when nearly stopped, < 2 m/s) → 23/300 (= v27); the mid-air hang (v34 bug) is still fixed. Also: no
  slide while the rope is wrapped round a corner (nWraps > 0).
- Pull delay: hand-start → pull 139 → 69 ms (pullHandPairWindow 0.04, was zipPairWindow 0.1); push front-loaded
  (share 1 − (1 − u)², strongest at once) over 0.25 s (sine bump over 0.35 s): half the push at 142 ms (was 314).
- Tests +2; 171 pass. Tag checkpoint-before-v35. Open: user says it "doesn't feel like Spider-Man" — asked what.

## Sound (branch claude/sound-f3a035, not merged; main v73 merged in 2026-12-24)

- User's recordings: sounds/web-shot.mp3, sounds/wind.mp3 (made into a steady loop by src/audioLoop.js; keeps main's v71 gust flutter).
- ElevenLabs (flow "Skyline Swing sounds") in sounds/fx/: stick, release, pull, drop, tap, slap, land, jump,
  respawn (.mp3), rope creak and jungle-city background (.ogg loops). Trimmed and peak-normalised with ffmpeg. Raw takes stay in
  sounds/takes/ and takes2/ (not committed).
  2026-12-24: user asked for more realistic sounds and a different swing jump; all fx/ files remade from realistic "foley" prompts. Picked by loudness / length only: nobody has listened yet. 
- Loudness etc.: CONFIG.audio. Sound on/off: audio.setOn(), M key on desktop, kept in localStorage 'skyline.sound' (no VR button yet).
- src/main.js touched (sound calls only): M key, respawn, update(speed, tensions, grounded, vy) for landing, jumpEvent, dropEvent,
  hand-hit slap. server.js: .ogg/.mp3 types. No physics, rig or xr changes.
- Listen: http://localhost:8092/sounds/listen.html
- Before publishing: node tools/stamp.mjs vN

## v36 (2026-12-14) — 23-min BattleGlide free-play video: wall climb with pulls (switch pullClimb)
- Video notes: docs/VIDEO_ANALYSIS_freeplay.md (webs mostly short tugs: median 0.6 s; tower climbs by tug after
  tug; pulls near a roof edge carry you over onto the roof). Map notes sent to the map session (not started).
- Our pull at a web high on a wall never reached the roof (0/12, tests/climbCase.mjs) — you slid to the street.
- New feature switch pullClimb (on): wall web, you ≤ 9 m from that wall → the pull is aimed to rise to the web
  spot +1 m, or to clear a roof edge ≤ 6 m above the web by 1.2 m, drifting into the wall so you arrive as you
  peak; only the missing speed is added, never more than the normal pull cap; once your feet clear the edge
  (≤ 1.6 s, ≤ 2.5 m out from that wall) you step onto the roof at ≥ 3 m/s. Result: 3 two-hand tugs → roof 12/12
  (before 4/12), 3 one-hand tugs 7/12 (before 0/12). Pulls away from walls unchanged (pull probe identical).
- Tests +1 = 172 pass. Tag checkpoint-before-v36.

## v37 (2026-12-14) — full watch of the free-play video: floor tugs skim (switch pullSkim)
- Watched all 23 min at 1 frame/s (docs/VIDEO_ANALYSIS_freeplay.md, "Full watch"). Every move seen is already in
  except: two-hand tugs at the FLOOR ahead from the air. Ours aimed flat or down (−0.11 from 8 m) → ground hit
  (tests/floorTug.mjs). New switch pullSkim: a floor/roof web pulled in the air aims at least pullSkimUp 0.35 up
  (ground pulls already use 0.5). Same strength. Result: 17→24, 20→27, 24→27.5 (still 2.9 m up), 28→36 m in 1.5 s.
  Standing on a roof: unchanged. Tests +1 = 173 pass. Tag checkpoint-before-v37.

## v38 (2026-12-14) — street start bug, sharp turns, arm-following pull (3 switches)
- Bug video (com.oculus.browser-20261214-211828, 19 s, arena): low by the street with a web high up a wall,
  drifting, no swing for a long time. Probe (lowstart, tests/v38cases.mjs `low`): below 3 m/s (pivotTravelMinSpeed)
  a held web did NOTHING — 12 of 24 street starts stayed on the floor 4 s. New switch streetStart: low (feet <
  swingFloorClear) and moving > 0.5 m/s but < 3 m/s → the v32 street lift + swing point over where you look.
  Now 9–15 m up at 12–19 m/s. Standing still: still nothing (v18). Faster: untouched (bot 385 m / 27.9 m/s,
  v37 387 / 28.1 — the first try moved fast low swings too: 235 m, fixed by the < 3 m/s limit).
- Sharp turns (docs/VIDEO_ANALYSIS_freeplay.md "Sharp turns"): switch swingTurn — looking > swingTurnLook 30°
  (full at 45°) off your travel toward the web's side, at a REAL corner (wall facing you, or a side wall ending
  within swingTurnCorner 8 m past the spot), the swing point stays on the real web spot → you swing round it.
  Corner probe 0/8 → 7/8 into the cross street; mid-street looking at the wall: identical to before.
- Pull "unnatural": switch pullFollow — the push follows the arm (pullFollowGain 26 m/s² per m/s of hand speed
  still pulling back, ≤ 98 m/s²), ends ~40 ms after the arm stops (max 0.45 s); never less than the v37 push (the
  rest over ≥ 0.12 s, ≤ 70 m/s²). v37: a fixed 0.25 s push at ~10 g from the first frame whatever the arm did.
  Climb pulls (pullClimb) keep their exact planned push. Peak ≤ 12 g (v37 up to 11.8).
- "Laggy" checked: the user's recording has no dropped frames (steady 30 fps capture). Swing length not changed
  (user-tuned v32–v34). Tests +3 = 176. Corner stress 25/300 = v37, climb probe = v37. Tag checkpoint-before-v38.

## v39 (2026-12-15) — swing goes through, pull to the middle, smoother swing, sharper pull (3 new switches)
- User: "the swing doesn't go through and just gets you back". Probe (tests/v39cases.mjs `hold`: 132 swings down the
  arena street, web held 5 s): 102 of 132 carried you up the far side then dragged you BACK > 3 m. New switch
  swingThrough: once a swing has gone under its swing point, is ≥ swingThroughPast 1.5 m ahead of it and no longer
  carries you forward (< swingThroughSpeed 3 m/s), the web lets go (normal release: rising = bounce up; sound + buzz).
  Now 0 of 132. Not for webs shot behind you, corner turns, wraps, pulls, zips. (The v34 pivot-home test now runs
  with it off — this lets go of such a web instead.)
- User: pull on the right wall with the right hand = "push me to the middle, forward, away from the right wall".
  Switch pullMiddle: a pull at a SIDE-wall web while moving along that wall (> zipWallSwingSpeed 3 m/s, in the air)
  pushes along the street + out from the wall: pullMiddleOut 0.7 right at the wall, fading to none at
  pullMiddleDist 9 m (≈ mid-street); the up part stays the normal pull's. Before: toward the web = into the wall.
  First try (fixed 0.55 out) threw the bot across the street into the other wall (89 m) — hence the fade.
  Probe sidePull: from 3/6/8 m off the wall → ends 2.4/3.9/5 m off the middle line, +9 m/s forward (v38 +1.7,
  drifting into the wall). Slow at the wall: pullClimb as before.
- Sharper pull (all pulls): pullHandTime 0.25 → 0.2, pullFollowGain 26 → 34, pullFollowStop 0.04 → 0.03.
  Pull probe: ends 40–60 ms sooner, 12.5 m/s instead of 10.5–11.7, peak ≤ 12 g.
- Smoother swing/camera, switch swingEase: the rope's take-up straight into the swing circle bent the path from 0 to
  ~4 g in ONE frame (kink in the camera). Over the last swingEaseAngle 10° of the approach the velocity is turned
  toward the swing (speed kept exactly, only the part the rope will really carry). Ramp now ~0.25 s.
- Checks: 180 tests. Bot (30 starts): 311 m / 23.4 m/s vs 268 / 20.4 with the 3 switches off, same height.
  Long-street bot (yanks) 406 m / 29.3 m/s (v38 385 / 27.9). Corner stress stuck 15/300 (v38 25). Climb probe = v38.
  The "start 35 m" bot height test averaged over 5 start speeds (a single run's path swung ±3 m by chance; v38 28.9,
  v39 28.7, bar 28.5). The v36 climb test's "before" uses the v38 pull timing. Tag checkpoint-before-v39.

## Player model (branch claude/player-model-e4fb05, built on v39 — NOT on main; user: connect only after movement is done)
- assets/monkey.glb = user's monkey (monkey_vr_package.zip), texture re-encoded 2333² PNG → 2048² JPEG (3.5 → 1.5 MB). Rigid parts, no skin.
- src/render/playerModel.js: body under the eyes, yaw follows look; head cut off in first person (playerHeadCut);
  arms = 2-bone IK (src/render/armIK.js, tested) shoulder→elbow→wrist, hand exactly on the controller grip pose,
  arms stretch up to playerArmStretch so they never detach; hand skinned at load (wrist/fingers/index/thumb):
  Grip = fist, Trigger = index. Controller models hidden. Switch: CONFIG.playerModel or ?hands=old.
- Open: shirt spider looks like the Spider-Man logo (brief forbids) — ask user; hand angle on the real Quest
  grip pose unverified (playerHandPitch); 8 draw calls, ~24k tris.

### Player model status 2026-12-16 (test link v39-monkey11, user happy)
- Approved on the Quest: head follows your head on a skinned fur neck (playerNeck 0.03), blinking (playerBlinkEvery 4), mirror at the spawn (CONFIG.mirror, ?mirror=off), hands on the WebXR grip axes (thumb on top).
- Size: playerModelScale 0.9, body as made (playerBellySquash 1; the short belly was rejected). Arms 1.1× long, full thickness, thicker when stretched (playerArmBulk 0.6). Paws 0.85.
- Shoulders: body skin has L/R shoulder bones that turn playerShoulderFollow 0.65 of the arm rotation; the upper-arm top follows them. First-person body (layer 7) shares the full body's skeleton; head + full body are mirror-only (layer 5).
- The size note for the map is in the shared notes (player-size-for-map.md): SAVED, NOT SENT. Send it only when the user says.
- Test repo: malkagt907-bot/skyline-swing-monkey-test (stamp v39, then sed ?v=v39 → ?v=v39mN).
## v40 (2026-12-15) — the "rope in a straight line, gets you back, poof" bug; pull forward + up, steered by the arm
- Quest video com.oculus.browser-20261215-211857 (19.6 s, v39): 7.7 s swinging right next to the left wall with the web on
  that wall ahead (15.6 m/s); 8.3 s the web gone (v39 swingThrough let go by itself = "poof"); then again at 7 m/s.
  Probe tests/v40cases.mjs `hug` (192 wall swings): the v31 length clamp moves the swing point along the rope TOWARD
  you; flying level at it, the rope went slack at 12 m (v33 take-up floor), you dropped ~0.75 s and it caught you only
  AFTER passing the point → pulled back (29/192 > 2 m in v38) and lost most of the speed (15 → 3 m/s).
- swingTakeUp (switch): before a web has caught you once, flying level/falling > swingTakeUpMinSpeed 6 m/s, the rope
  follows you in (no 12 m floor) → tight from the start, straight into the swing. Not while rising (v33 case).
  Tried first: a swing point across your motion (swingTangent) — tight too, but carried the bot into roofs/walls
  (67 g) and slowed it; removed.
- swingThrough now makes the finished swing's web go LOOSE (web.spent: stays attached and drawn, pays out, never pulls)
  instead of letting go — no more poof. Let go of the trigger as usual. Release lift/boost still given at that moment.
- pullSteer (switch, user: "push right, left, up, down; going straight a pull should take you forward AND up"):
  in the air moving > 3 m/s level at a non-floor web (not heading into its wall = climb/throw as before), the push =
  travel direction + pullSteerUp 0.7 up + the opposite of the hand's motion across your travel (pullSteerSide 1) +
  pullMiddle's push out from a near side wall. A yank of the web hand ≥ pullSteerYank 2.2 m/s in ANY direction now
  fires it (before: only away from the web, so up / toward the web side did nothing). Probe steer: straight back
  +9.7 fwd +3.7 up; hand down +6.6 up; hand up −1.9; hand left → +6.1 right; hand right → 5.6 left.
- Checks: 182 tests. Wall swings: pulled back 0/192, web never vanishes, rise 7.6 m (v38 4.0). Bot sweep (30 starts):
  height −12.3 vs −14.3, 24.2 m/s vs 23.4, 324 m vs 311, street 0.05 s vs 0.42. Corner stuck 15/300, climb = v39.
  Tag checkpoint-before-v40.

## v41 (2026-12-15) — loose rope no longer yanks you back / down; the pull goes where your web is
- User (Quest, v40): "the rope is not straight, then it pulls you back, then it pulled me to the floor"; "the pull
  only gets you forward, and when you look around it goes the wrong way — make it go up and down too".
- swingNoBackCatch (switch): (a) a web shot BEHIND you while flying on (> 6 m/s, decided on its first step) never
  catches you before it has caught once — it pays out and goes loose (spent) instead of stopping you and swinging
  you back; (b) a rope that was loose ≥ 0.12 s and tightens with the web spot BELOW you (you rose above it) pays
  out instead of yanking you down. Behind-and-above re-catches are the normal back-swing (swingThrough loosens).
  Tried and dropped: paying out every behind re-catch — wall swings then fell to the street (40 → 60 of 192).
  Probe tests/v41cases.mjs (664 held webs, 4 s): pulled backward > 2 m 145 → 45 (all left = webs shot behind-side
  at ≤ 6 m/s), yanked down 22 → 3. Wall swings (v40 probe) unchanged.
- pullToWeb (switch, with pullSteer): an air pull goes TOWARD the web (both: their middle) + pullWebUp 0.55 lift,
  arm steer across it (pullWebSteer 0.6), at least pullWebMinFwd 0.5 along your travel (never backward), plus
  pullMiddle's push out of a near side wall. A web on the wall ahead is a normal pull unless high on it
  (> pullWebClimbSlope 0.4) or the wall is closer than pullWebClimbDist 10 m → v36 climb as before.
  Probe (straight pull-back, 14 m/s): ahead +10.3 fwd +2.7 up; right wall → +5.3 right; left → 5.3 left; low web
  → 1.6 down; high web → +7.3 up (v40: all of these went the same way: forward + up).
- Bot: swings without pulls unchanged (20.1 m/s); with a pull every swing 25.3 m/s (v40 28.4, v39 23.4) — the
  bot's side-wall webs now pull it sideways, as asked. Corner stuck 5/300 (v40 15). Climb 12/12. 184 tests.
  Tag checkpoint-before-v41.

## v42 (2026-12-16) — switch direction mid-swing (swingSwitch), fewer stray-web back yanks
User (new day, v41 on Quest): swing good, tiny rope glitch left (later). "Swinging forward and you want to switch back — it's not
gonna work, you keep going forward or go to the ground." Pull still not right (next: after this).
- Cause (probe tests/v42cases.mjs, 147 back-turns: look 120–150° back, web where you look, 10–20 m/s): the travel-line pivot
  put the swing point straight behind you, then v41's stray-web rule (shotBehind) paid it out at once = loose rope, you kept
  flying and fell. 0/147 turned, 87 hit the street.
- swingSwitch (new switch, on): look ≥ swingSwitchLook 100° off your travel AND the web sticks behind you within 60° of your
  look (swingSwitchAim 0.5) = on purpose: no pay-out, the rope catches (~2 g) and the pendulum swings you back the way you
  look; the point stays on your line (no wall crash); w.travel = look way; pivot home only once nearly stopped.
  Result: 87/87 back-turns (all that hit a wall), street 0, back speed 11–13 m/s, takes ~1.1 s to stop and come back.
  Needs the HEAD turned back (look), not only the hand pointed back.
- swingNoBackCatch: ropeBackCatchMinSpeed 5 (was swingTakeUpMinSpeed 6): stray webs behind you while looking ahead
  pulled you back 45/664 → 9/664; down 3; street 0.
- Unchanged: bot 327 m / 23.8 m/s, corner stuck 5/300, 186 tests. Not tried on a headset.

## v43 (2026-12-17) — pull goes where you pull, rope down-yanks gone, swing jump (A/X), Grip reel
User: "everything to upgrade and fix, do it now" (pull: "up a little then you just swing forward — sharp, but not that
sharp"; the tiny rope glitch; the approved A/X swing jump and Grip reel). Four switches, all on:
- pullAim: an air pull (pullSteer path) also TURNS pullAimTurn 0.7 of the off-pull part of your velocity onto the pull,
  front-loaded over pullAimTime 0.15 s; speed kept (none made or lost), then the push adds as before. pullToWeb lift
  pullWebUp 0.55 → 0.2 (low webs really go down), pullWebMinFwd 0.5 → 0.3. Flight direction after a pull at 14–20 m/s:
  side web 6° → 13° side + 15° up, low web → 11–12° down, high web 8–15° → 30° up. A first try that BRAKED the off part
  (no turn) cost the bot 327 → 199 m. The pull-every-swing bot now flies high (maxY 53, 302 m, 24.3 m/s); no-pull swings
  are exactly v42 (242 m, 18.6 m/s).
- ropeSlackBelowCos 0.1 (swingNoBackCatch, was 0.2): the 3 remaining down-yanks of the v41 probe (rising past a low
  web, rope catching with the spot just below you) → 0. The 9 "back" cases left are webs shot straight to your side
  (you circle the spot: normal rope).
- swingJump: A / X in the air with a web on = let go (normal release lift/boost) + launch: direction = travel + 0.6 ×
  look (level) + 1.2 up; 0.8 of the off part turned onto it (speed kept) + 6 m/s, over 0.15 s. 3–6 m higher than a plain
  let-go, look right = ~6 m to the right. On the ground A is still respawn/height reset. Desktop: X.
- gripReel: featureValues { webGripPull: true } = the v16 Grip pull (webPullAccel 39, webPullMaxSpeed 18, arrival
  hold). Fix: the swingMiddle ground-shot pivot move no longer runs during a reel (it pulled you to a hidden mid-air
  point 10 m from the web and you circled it). Ground reel 27 → 5 m in 2.5 s (half squeeze 27 → 15); ~7.8 g at the
  arrival (old arrival brake; watch for it on the Quest).
- Checks: 190 tests, corners 5/300 stuck (same), back-turns 87/87 (same), v27 mode unchanged. Not tried on a headset.

## v44 (2026-12-17) — the pull works everywhere (pullWhere) + test playground behind the spawn
User (PULL BUG video, 17 s): on a high roof, both webs on a lower roof / the street below, pull → thrown forward and UP
instead of down onto it; "forward + up is good only when you swing — fix the pull in every place in the map". Also: "add
more builds" to the test map. User also: v43 movement "so cool"; a video about hard direction switches (the rope
catching you at once when you drift) is coming — wait for it.
- Probe tests/v44cases.mjs (own world: roof A 40 m, lower roof B 20 m, side wall C, street): 12 places × one/two hands.
  v43: every pull at a spot below you went 66–84° off the web, UP (ground lift pullHandGroundUp 0.5, pullHandUp/Fwd,
  pullSkim); pulls at a level wall from a roof ~45° too high.
- pullWhere (switch, on): for a web spot LEVEL with or BELOW you (direction y < pullWhereBelow 0.15): push toward the
  web (both: middle) + the arm share; +0.1 up only when not below; from the ground at a level spot ≥ 0.2 up to leave it;
  a roof/floor web is aimed 1.5 m above its spot (land on top); standing on a roof with the spot below: a hop (0.35 up),
  then once 0.06 s in the air the rest of the push turns down at the spot; in the air also the pullAim turn (speed
  kept). Unchanged: webs clearly ABOVE you (v34 pull + v36 climb), swinging fast (≥ 8 m/s level) or low (< 4 m) over a
  floor web = the v37 skim, the pullSteer swing pulls, pullMiddle.
  Result: roof → lower roof peak 0.1–0.2 m (v43 2–4 m up) and you land on it (two hands by the web; v43 two hands flew
  over it to the street); stepping off / falling / slow air pulls at a spot below 14–36° off it (v43 66–84°).
- Test playground (src/world/arenaLayout.js playgroundBoxes, appended after the street, all at z > 10 = turn round at
  the spawn): roof steps 44/32/20/9 m, a 6 m alley between two 56 m towers + a skybridge at 30 m, a plaza of 4 towers
  (45–70 m) round an 18 m square, an 85 m lone tower, low blocks (7 m, 14 m, a 3 m wall). Street boxes unchanged.
- Old tests isolated (pullWhere off): v37 skim from 8 m (now goes down there, on purpose). 194 tests; bot / corners /
  back-turns = v43. Not tried on a headset.

## v46 (2026-12-17) — v45 undone (user: "the movement became absolutely trash")
User: delete the last movement update, keep the new map; from now on work one step at a time, user checks each step.
v45 reverted in full (code = v44: v44 pull + test playground). v45 saved as tag saved-v45 (its 360° probe and the 3
swing-glitch findings are in that tag's NOTES.md). Never reuse v45. Next: one small step at a time, user approves each.

## v47 (2026-12-17) — drift round a corner, left and right (swingCorner) — one step
User: swing was only checked forward/back; check left/right/half swings/drift (fast, close to a building, web the side
→ round that way, a half circle). Video notes: docs/VIDEO_ANALYSIS_freeplay.md "360° swings".
- Probe tests/v47cases.mjs: down the arena street, 2/4/7 m from the right or left wall, 12/18 m/s, looking 0/30/60°,
  web on that wall 3 m or 9 m before the block's corner.
- v46: web 3 m before the corner, looking 0 or 30° → round 0 of 24 (both sides); looking 60° → 12/12.
- swingCorner (switch, on): moving ≥ swingCornerMinSpeed 10 m/s, within swingCornerReach 8 m of the wall you web, the
  wall ends within swingTurnCorner 8 m past the spot (a real corner) → the swing point goes swingCornerShare 0.8 of the
  way to the real web spot, whatever way you look. Now 36/36 round (both sides the same).
  Share 1 also gave 36/36 but more stuck at corners (11/300); 0.8 = 5/300 = v46.
- Unchanged: side webs 9 m before a corner swing straight; swing bot 242 m / 18.6, pulling bot 302 / 24.3, back-turns
  87/87. 197 tests. Not tried on a headset.

## 2026-12-17 (no new version) — 360° swing check in a city grid (tests/v48cases.mjs)
User: "make the swing read where you look / body / hands, work 360, webs not too long or short — it's really bad".
Probe: city grid (16 m blocks, 14 m streets), 4 travel directions × look −90…+90° × 12/18 m/s × 4 or 12 m before a
crossing; web shot where you look (45° up), hand on that side. v47 result: looking 60° to a side near a crossing
turns you into that street 32/32 (left = right, all 4 directions); 0 street, 0 jolts > 6 g. Ropes p10 7.4 / median
11.4 / p90 18 m (shortest: webbing the wall 7 m beside you mid-block — nothing to turn into there).
Tried swingCornerSnap (swing point to the block corner when you look aside): no change in this probe → removed, not
shipped. Nothing in the game changed. Waiting for the user's video to see what feels wrong (likely rope length).

## v48 (2026-12-20) — 360: the rope holds you to the side and behind, cuts are tighter (switch swingAim)
User (Quest): going left/right/360 "the rope was there but did not work, it just pulled me down"; "too long for a cut / drift".
Why my earlier 360 test missed it: it measured only the end heading, never whether the rope was dead. New probe: `node tests/v48ropes.mjs`.
- Found: a web beside-and-behind you went dead at once unless the head turned > 100° (~17 m drop). Cuts used the whole rope (up to 34 m).
- swingAimLook 30: look ≥ 30° toward a web beside/behind you = on purpose, the rope holds and swings you that way.
- swingStrayAhead 4: a stray web behind you while looking ahead carries you on; lets go when its swing is over (also when wrapped).
- swingAimMinLook 10: the turn uses the middle of look and hand aim. swingCutSide 10.5 / swingCutUp 8: a cut's swing point is nearer and lower.
- swingAimCorner 2: no cut round a corner too far past the web spot (you hit the wall first). No drift round a spot already behind you.
- Measured v47 → v48 (simulation): shots dead at once 176 → 4 of 984; drops > 10 m 130 → 12; cuts ok 116 → 152 of 228 (left = right);
  walls in cuts 18 → 4; corner stuck 33 → 35 of 1500; straight swing bot identical.
- Not better: shots with wall contact 92 → 122 of 984 (you now swing instead of dropping); plain 90° webs away from a corner still turn only ~20–30°;
  76 of 228 cuts still fail.
- Tried and dropped: swing direction following the turn (stuck 14/300), raised swing point (back-pulls 3 → 24+, 4.6 g).
- tests/v41 and v42: their "before" configs now also turn swingAim off (they compare old behaviour). Not tested in a headset.

## v49 (2026-12-20) — bug hunt: 5 movement bugs (switch swingClose + plain fixes)
User (Quest, v48): "really improved / really good, still some tiny bugs: relook at the code and the movement, search and fix". New probe: `node tests/playFuzz.mjs`
(random play: both hands, old web still held, every direction, pulls, jumps; city grid + test map). Its "stuck" ignores a planted hand.
1. Pull against the way you fly flipped your speed round in ONE step (17 up → 17 down, 86 g): sign error in the v43 pullAim speed-keeping (− al → − |al|).
2. Web on a wall a few metres away = hidden 1.5–4 m rope: dead at once, whip (up to 33 g at 27 m/s). swingClose: at least swingMinLength 10 m
   (cut/drift 6 m, or v²/45 at speed), lengthened the way you aimed, not into the street; only above 5 m/s; not a wall straight ahead.
3. Web behind you stopped your body in one frame while the speed still ran: the rope now gives up to swingBackGive 6 m while it brakes.
4. Grip did nothing on a loose web, and above 6 m/s reeled to the hidden swing point. Now always to the real web spot (after 2.5 s: 48 / 19.6 m away → 3.6 m).
5. Respawn did not cancel a pull / jump in progress (resetMotion).
- Measured with swingClose off → on (1200 random runs, ~16 000 webs): dead at once 1002 → ~600, one-frame body stops 457 → ~80, jolts > 10 g 63 → 35,
  loose falls 209 → 136. Unchanged: straight swing bot, corner stress 5/300, look-back turns 87/147. Cuts 152 → 156 of 228.
- Not better: street touches 263 → ~285, stuck 44 → ~53 (1200 runs), webs behind you while falling sink ~0.6 m more. 72 of 228 cuts still fail.
- v41 / v48 tests: their "before" configs also turn swingClose off. Not tested in a headset.

## v50 (2026-12-20) — a held web holds you, 360 pull (switches swingHold, pull360)
Videos "bug fixx1/2" (v49): hold a web → rope sags, takes you back, you drop to the street with the web still on; a pull on it is tiny. User: huge bug;
pull 360 like the swing; web shorter (not much) + more stretch; rope may pass through buildings. Probe `node tests/v50cases.mjs`.
1. CAUSE: v40 swingThrough made a web DEAD for good after its first swing (804 of 828 held webs). swingHold (web.js carryOn): the swing point moves ahead on
   your way for the next swing (tight, no jump); swung above your web: it takes you again as you come down, softly; 30 m past the spot you hang and settle,
   then drift slowly to the building (never up). Low over the street the arc stays clear. The release push only comes when YOU let go (web.owed).
2. Rope: no bending round buildings (ropeMaxWraps 0), longest 34 m (40), stretches ≤ 2.5 m with even braking (swingGive). Cfg ropeStretch was tried: jerky
   (stiffer the more it stretches: jolts 636 → 1682), so not used.
3. CAUSE pull: always kept ≥ 0.3 forward + "to mid-street" rules; speed turned in ~2 frames (up to 85 g). pull360: looking ≥ 10–25° toward the web's side
   (or back) = straight to the web; looking ahead = forward as before; speed turned by a bounded force (pullTurnAccel 70).
- v49 → v50: 5 s holds ending on the street 359 → 0 of 828; test map 329 → 1 of 672 (the v41 probe hid this: it skipped dead webs). Pull off the web
  by: 90° 12 → 3, 120° 23 → 4, 150° 37 → 5, 180° 77 → 5; peak 85 → 20 g. Random play (800 runs): loose falls 90 → 9, street 176 → 155, speed 10 → 10.7.
  Jolts: speed-based count 1.6 × HIGHER, but from real body motion (new "felt" count) 1650 → 1369: v49 stopped the body in one frame.
  Straight swing over 98 runs the same (median 4.4 g, 20.3 m/s). Corner stress 5/300, look-back 87/147 same. Cuts 156 → ~150 of 228.
- Old tests changed because the behaviour changed on purpose: rope through buildings (v35), pull turn time (v38), no lift while still holding (v40 ×1.3),
  one-run peak g → typical peak over 49 runs (v30 → v50 test). Not tested in a headset.

## v51 (2026-12-20) — no more hanging in mid-air, stay in the middle, faster + cleaner pull (hangSwing, middleLook, pullQuick, pullReal)
Quest video 15:58 on v50. User: "the bug still exists, a new bug, really hard to be in the middle and just fly around; the pull is kind of okay, a bit delayed".
Video: 0–2 s and 16–19 s hanging dead still in mid-air, the web going sideways to a far tower (HUD 0.1 m/s).
1. Hang = my v50 bug: carryOn stopped 30 m past the web with the swing point straight above you. hangSwing: looking AHEAD it carries you on (to 45 m);
   looking AT your web (within 60°) you swing back over to it; a swing that died restarts. First try (always swing back) dragged you back in 150 of 828
   holds → rejected (the user hates that), so the look decides.
2. middleLook: drifting 3–10 m/s at a wall, looking along the street, webbing that wall: the swing line is your look, swing point a bit out from the wall.
3. pullQuick: in the air no 40 ms wait unless the other web hand is also moving back (on a roof the wait stays: two-hand pulls overshot by 6 m without it).
4. pullReal (found with random play, NOT from the video): turning fast (> ~220°/s) swung your hands round = counted as a pull, web let go. Now the turn /
   body move is taken out of the hand speed, and BOTH the raw and the arm speed must be a pull.
- v50 → v51: hang > 1 s in 10 s holds 240 → 8 of 276 (looking at the web 14); dragged back looking ahead 0, street 0 of 828. Drift 4 m/s at a wall: hits
  88 → 16 of 106, 7 m/s: 106 → 37. Pull: half the push 181 → 139 ms. Corner stuck 5 → 1 of 300, look-back 87 → 112 of 147, cuts 156, swing bot same.
  Random play turning 300°/s: jolts > 10 g 1002 → 91. Street touches in random play not better (175 → 196, about noise). Probe tests/v51cases.mjs; playFuzz has `slew`.

## v52 (2026-12-20) — rope stays tight, pull about half as strong (ropeTight, pullSoft)
User on v51: "you did not fix the glitches: the rope glitch is destroying; pulling is too hard, too much boost, going up like crazy, too sharp". (No new
video; the 15:58 one was watched again: the held web sags and hangs sideways.)
1. ropeTight: a web you keep holding could not get shorter than 8 m (saggy, you dropped, then a catch) and went dead near the height of your web. Now the
   rope follows you in (swingHoldMin 3) and takes you again sooner (swingHoldLift 7, swingHoldUp 4). A FRESH web keeps the 12 m floor (ropeTightMin):
   6–9 m brought back "the swing takes you back" (9 → 28–31 in the v42/v43 tests).
2. pullSoft: web ABOVE you in the air (pullSoftAbove): push 6–8.5 m/s, two hands × 1.25, ≤ 42 m/s² (was 8.5–12.5, × 1.45, 85), and your swing speed is
   turned onto a flatter line (pullTurnUp 0.6): it was turned straight up. Roof / ground pulls and webs level or below (pullSoftBelow): strength kept, a bit
   less sharp — weaker ones missed the lower roof. Roof climbs: full strength.
- v51 → v52: held web loose > 1 s 81 → 8 of 414 (the rest: you are above your own web), share of air time 6.2 → 1.6 %. Dead in cuts 36 → 0.
  Pull at a web 30° up: boost 11.7 → 6.7 m/s, height 10.4 → 4.1 m, 18 → 11 g; two hands 50° up: highest 33 → 17.5 m. Same start time (56 ms), half the push
  at ~167 ms (139). Swing bot, cuts, corners same. Old pull-strength tests run with pullSoft off. Probe tests/v52cases.mjs.

## v53 (2026-12-20) — the web no longer eats your speed / swings you back (swingCarry)
User on v52: "the web glitch is still up ... destroying the Spider-Man feeling and just getting you back".
- Why earlier checks missed it: the swing bot lets go at the perfect moment, and "back" only counted > 5 m backward. New probe
  tests/v53cases.mjs plays like a person (random hold times, alternating hands, looking down the street) and measures forward speed.
- Cause (older than v50: same with swingHold/hangSwing/ropeTight off): after you passed the swing point the rope pulled you up and BACK
  until forward speed was < 3 m/s (18 → 3); only then the next swing started. Corner-type webs (web.turn) had the same.
- Switch swingCarry: looking where you fly, the web passes you on to the next swing once it is 35° past the swing point (45° while you look
  to the side = sharp turns), keeping the speed you have (nothing added). Low over the street (feet 10 m → 22 m) it lifts you first (up to 60°).
  Looking ahead you are never turned round any more (hangReach only counts when you look at your web); stopped at a wall, the next swing goes
  where you look. Looking back / at your web still swings you there.
- v52 → v53, 120 flights each: time crawling 23.5 → 0.8 % (normal holds), 22.9 → 1.6 % (long), 7.8 → 0.1 % (quick); average forward speed
  10.4 → 13.5, 9.6 → 11.7, 14.6 → 17.9 m/s; street falls 11 → 3, 4 → 0, 11 → 9. One web 5 s: drag-back 0 of 828. Corner stress stuck 1 → 0 of 300.
- Costs: sharp turns 156 → 150 of 228; climb along a wall 5.5 → 4.9 m (v40 test limit 1.3 → 1.2); random play: forces felt a bit more often (faster).
- Bot unchanged (20.3 m/s, min 16.2). To tune: swingCarryAngle (bigger = higher, slower swings). Older before/after tests have swingCarry off in "before".

## v54 (2026-12-20) — honest held webs, look-steered swings, roof pulls, soft pulls
User on v53 (video 21:06): web glitch still there, drift not working, pull at the top of a building only gets closer, 360 not smooth, pull sharp.
**Causes (probe tests/v54cases.mjs):** (1) since v50 a held web whose swing ended moved only its HIDDEN swing point ahead (`carryOn`): the drawn web stayed behind and stretched (91 % of 828 holds, median 18 m). Every fix v50–v53 worked around this. (2) The look was read only in the frame of the shot. (3) Pulls climbed only within 9 m of a wall: one pull near a roof edge got onto the roof 0 of 72. (4) The pull hit at full force at once (11.4 g median).
**Switches:** `webNext` (held web over → shoots on to the next REAL wall spot toward the look; none: above 16 m you fly on free, lower the real rope holds you; looking at your web still swings you to it), `swingSteer` (looking to the web's side turns flight and swing point continuously, ≤ 2.4 g, never speeds up), `pullRoof` (planned arc onto the roof, ≤ 28 m away, ≤ 1.3 m over the edge), `pullEase` (same push, swells and fades, ≤ 48 m/s²).
**v53 → v54:** web stretched > 4 m 91 → 7 %; drifts 194 → 284 of 456; roof pulls one hand 0 → 56, two hands 6 → 64 of 72; pull 11.4 → 5.6 g, jerk halved, starts 56 → 83 ms; look-back 128 → 143 of 147; jolts > 10 g in random play 103 → 33; bot 20.3 m/s (min 16.2).
**Costs:** very long holds (2.5–5 s) crawl 4.2 % of the time (1.6 %); 5 s holds: 16 of 828 swung back, 3 on the street (mostly at the open end of the test street; v53 0 / 0); lone tower, 6 s hold: 23 of 300 end hanging at its wall (0); drifts depend on the look: looking 60° into the turn 134 of 152 (v53 72), looking only 0–30° while already at the corner mostly go straight on (6 of 88).
Older before/after tests run on tests/pre54.mjs (v53 settings); live settings: tests/v54.test.js. An auto-shot web never uses swingCorner (it whipped you round corners unasked).

## v55 (2026-12-21) — looking at a building only aims; run along walls
User sent a video of BattleGlide next to our v54 (docs/VIDEO_ANALYSIS_v55_user_battleglide.md; no voice was recorded). In ours the webs dragged them into the walls.
**Cause (probe tests/v55cases.mjs, flies with the head turning to each web):** swingTurn / swingCorner / swingSteer read a head turned to AIM as "turn this way". All three off: 152 → 12 wall hits, but no drifting.
**Switches:** `turnOpen` — a turn needs an open street where you look (45 m free) or a head turn ≥ 42°; your look also steers you back out of a turn. `wallFlow` — on a web, flying at a wall at an angle (< 65°) you run along it, turn only, no speed added.
**v54 → v55 (120 flights, ~1300 s):** wall hits 152 → 8, near a wall 18.5 → 1.1 %, slow 17.1 → 2.7 %, on the street 32 → 15, forward 11.9 → 14.5 m/s. Head turned fully to the web: 234 → 49. 200 fresh flights not used for tuning: 272 → 30. Stuck at corners 23 → 2 of 300. Bot unchanged (22.3–23.6 m/s).
**Price:** drifts 284 → 234 of 456 and cuts 146 → 112 of 228: a small glance (~30°) no longer turns you, that is the same head turn as aiming. Knobs: `turnOpenLook` lower = turns easier but more walls; `turnOpenDist`.
Not fixed: hard jolts (> 6 g) at the bottom of fast swings (1099 → 659 frames). Old v54 tests run on tests/pre55.mjs. Tag checkpoint-before-v55.

## v56 (2026-12-21) — a web takes you at once (webGrab)
User on v55: "you did not change nothing". Right: v55 only changed big head turns. Its probe had FROZEN hands and mostly the narrower test street.
**New probe tests/v56cases.mjs** flies like their video: moving arms, head 8–22° toward the web the whole hold, real arena map; measures what the web does to you.
**Cause:** since v40 (swingTakeUp) the rope only shortened while you flew toward the swing point: no force for 1.08 s after a shot, dead 78 % of the hold, then a 5–12 m rope whipped you round.
**webGrab:** flying toward the swing point the web contracts and pulls (14 m/s², swelling in over 0.18 s), bends your path at any speed, adds speed only below 16–23 m/s; the swing point of a far web keeps 18 m ahead until the real spot (grabSlide); press limited to 28 m/s² (rope pays out), more only to keep you off the street.
**v55 → v56 (100 flights, 1400 s):** wait 1094 → 72 ms, dead 78 → 11 %, over 4 g 10.4 → 1.1 %, jolts 439 → 41, forward 14.3 → 18.9 m/s, street 21 → 2, walls 10 → 1. Holds of 2–5 s: 11.7 → 17 m/s, walls 19 → 1. Drifts 234 → 251, cuts 112 → 124, look back 143 → 140 of 147.
Knobs: `grabPull` (stronger / weaker web), `grabSpeed` (top speed it pulls you to), `grabMaxPress` (softer / harder swing), `grabRamp`.
Known: tapping webs very quickly (0.4–1.2 s holds) goes low: 65 street touches in 1400 s (49 in v55). Tag checkpoint-before-v56.

## v57 (2026-12-21) — ONE honest web (switch `trueWeb`, src/physics/trueWeb.js)

User (narrated video, docs/VIDEO_ANALYSIS_v57_narrated.md): webs shot by themselves, the pull is a rocket, the web pulls back.
Root cause: v30–v56 swung you round a HIDDEN point moved by ~10 rules that fought each other. Replaced, not patched again.
- attachTrue / applyTrue: the web stays where it stuck until you let go. Always pulls (17 m/s², swells in 0.15 s, no speed added above
  12–19 m/s), bends into the circle softly, presses ≤ 28 m/s². What needs more stretches the web.
- A web AHEAD (< ~42° off your flight) swings you along your line only. A web BESIDE you (> ~78°) takes you round the real spot = a cut.
- Past a web ahead it gives more (10 m/s²) and turns speed upward instead of braking (trueNoBrake).
- Standing = tether. Moving on the street > 4 m/s with a high web = it lifts you.
- truePull: toward the web(s), a little up, 6–10 m/s, web kept, up speed ≤ 8.5 from pulls, total ≤ 25. Off to the side: half the other speed goes.
- Roof pulls (v54) kept: only ≤ 15 m up, and swinging along a wall you must face it.
- Off with trueWeb on: webNext, swingCarry, swingHold, swingSteer, swingThrough, pivotHome, webGrab. Grip reel unchanged.

Measured (computer only), v56 → v57:
- flown like the user: speed 18.9 → 19.2 m/s, wait 72 → 41 ms, dead 11 → 2 %, jerks 3370 → 805, wall hits 1 → 10 and street touches 2 → 11 in 23 min
- web 90° to the side: turned 9° → 83° after 1.2 s, left = right. Cuts 112 → 128 of 228
- pull spam: up 21–30 → 9–14 m/s (slow two-hand hauls with fresh webs up to 18)
- random play: accidents 158 → 30, dead webs 36 → 0
Price: held 2–5 s speed 17 → 15.3 m/s (a real rope takes you back), more webs behind you pull you back (the user wants the web, not the eyes, to decide).
Roof pulls one hand 56 → 40 of 72 (no 14 m rockets). Drifts of the v54 probe 234 → 216 of 456.
Tests of v42 / v49 / v56 now run on tests/pre57.mjs (= v56). Probes: tests/v57cases.mjs, tests/v56cases.mjs (new option skill = lets go in time).
Knobs: truePull (stronger web), truePullMin/Max (pull), truePastPress (higher = swings you back sooner), trueCutFrom/Full, trueCenter.

## v58 (2026-12-22) — the v57 web gone over again (user: "redo it … will need to be better"; v57 was not playtested)

Same switch (`trueWeb`), same module; no new rules on top. Backup of v57: tag checkpoint-before-v58. Probe: `node tests/v58cases.mjs [config]`.
Weak spots found in v57 and what changed:
- "On rails": webs up to 50° to the side gave no side pull at all, two webs ignored which one was nearer. Now 12 % of the side pull stays
  (trueMiddle 0.88), one smooth scale instead of an ahead / beside switch, the nearer of two webs pulls more (pairShare by 1/distance).
- Low over the street the web only slowed the sinking, so you slid along the floor. Now a high web picks you up again (trueLiftUnder 5 m), and the
  street guard also works after you have passed the web (trueHoldSlope).
- Webs on the floor hauled you down into it. Now they barely pull down (trueFloorDown / trueFloorPress); a pull at them flies you just over the
  spot (trueSkim*), slow = lands on it.
- A web 1–3 m away stopped a 15 m/s climb dead (28 m/s² on a tiny rope). Short webs give way (trueTiny 9 m, trueTinyPress 0.2).
- "Going up crazy": the speed-keeping step had no force limit (18 m/s up from a tiny web): trueKeepMax 20. Held webs lifted you like an elevator
  at 6–7 m/s: trueUpMax 10 → 6.
- Holding on too long: trueNoBrake 0.7 → 0.9, truePastPress 10 → 8.
- Standing: drawing the hand back walks you in along the web (13:38). No buzz while you just stand (15:14).
- Pull 6–10 → 6.5–10.5 m/s, top speed from pulls 25 → 23.
Computer flights like the user's (v57 → v58): forward 19.2 → 20.2 m/s, wall bumps 9 → 6, street touches 7 → 3, hard jerks 33 → 8; holding 2–5 s:
15.6 → 18.3 m/s, bumps 18 → 9; fast tapping 6.9 → 17.7 m/s; cuts 128 → 164 of 228; drifts 216 → 252 of 456; two-hand park crossing on the floor
49 → 14 % of the time.
Tried and dropped: holding fully until you climb (more bumps, slower); hands sliding longer after a pull (no effect).
Known: steep pulls (60° up) add less than in v57 (6 → 4.5 m/s); drifts end at a wall 42 → 54 times; random play 30 → 42 "accidents" (street touches fewer);
one bot start of 12 hits a wall (15.9 m/s average); fast tapping touches the street often (120 in 14 min). Not tested on a headset.

## v59 — look at your web and it swings you round; smoother, faster (12-22)

Video: docs/VIDEO_ANALYSIS_v59.md. User on v58: "much better", but cuts pull them off, too slow, not smooth, pulled down without sense.
All inside the switch `trueWeb` (src/physics/trueWeb.js). Checkpoint tag: checkpoint-before-v59. Probe: `node tests/v59cases.mjs`.

- **Look at a web you fly away from = it swings you round to it** (lookAt, trueLook*, trueRound*). It turns the speed, it does not eat it. v58: round after ~3.7–4.8 s, nearly stopped (5 m/s), web up to 120 m. Now ~2 s, never under 9 m/s. Looking on ahead: unchanged, it never turns you back.
- **Smooth** (trueSmooth 0.03 s): the web's force swells and fades. Worst jump of the force in a cut 2.65 g → 0.66 g; jerks in 100 flights 1123 → 562. It reacts 3× quicker near the street.
- **Faster** (trueFull 12 → 15, trueSpeed 19 → 22): 19.9 → 21.5 m/s, wall bumps the same (12 in 100 flights).
- **Pulled down**: a web below you pulls down at 0.4 of before (trueDown), a web level with you carries part of your weight (trueLevel 0.6).
- Price: cuts that succeed 164 → 160 of 228 (faster ones); accidents in random two-handed play 42 → 49; swing bot with a bad run (flies out over the roofs, nothing to web) 2 → 3 of 35 starts.

Tried and thrown out: a limit on how far a web stretches (threw you up, 20 → 17 m/s); full cut near a street corner (bumps 3 → 28); full cut from the head's turn (150 instead of 160 cuts, more bumps); stronger pull of far webs in a cut (no effect); softer grab trueRamp / truePress (108–140 cuts); trueSpeed 24 (tapping fast launched you at 16 m/s up, a roof 20 m off was missed).
A frame at 72 fps holds 1 or 2 physics steps, so force per frame seems to jump 2-2-1. Measure smoothness at 120 fps.

## v60 — a real swing: drop, sweep, rise (12-22)

Video notes: docs/VIDEO_ANALYSIS_v60_swing_shape.md. User on v59: "nothing has been changed", rewatch every video, webs + swing + gravity like the video.
All inside the switch `trueWeb` (src/physics/trueWeb.js), plus the visual switch `webDetails`. Checkpoint tag: checkpoint-before-v60. Probe: `node tests/v60cases.mjs`
(it measures the SHAPE: how far you fall and rise per swing; use it with v56cases, which only sees speed and bumps).

- **You drop in**: up high the web holds only trueHang 0.4 of its pull and none of your weight (trueDrop); from trueSweepFrom 30 to trueSweepFull 13 m above the street
  it takes over, so you sweep along low and fast. Moving slowly, in a cut, or on a web level with / below you it holds as before.
- **You rise**: past a web above you it goes on turning you up (trueSwingPress 32 m/s², ~3 g), until you climb at trueClimbFrom … trueClimbFull. Then it lets you fly on.
- **One web = one swing**: over the top it is done and only trails (web.done); it bears a little weight (trueAfter), never hauls you back.
- **Street**: a high web scoops you up before the street also when you fall past it slowly; one shot while you fall takes you forward out of the fall.
- **Bugs found**: past a web it could speed your fall up to 22 m/s² ("pulling me down"); a 9 m web could lift you like an elevator at 16 m/s
  (speed was given back twice); the swing up threw you sideways into the wall.
- **Look back at your web**: trueRoundUp 0.8 → 1.2, trueRound 30 → 38: comes round in under 3 s in 80 of 80 cases (v59: 50).
- Pull only touched a little: truePullUpMax 8.5 → 7.8.
- **webDetails** (src/render/webDetails.js): web tail under the hand, puff at the shot, a let-go web falls away, wind streaks at the edge of the view from 17 m/s. Max +4 draw calls.

v59 → v60 on a web held 1.5–3 s: rise 5.3 → 12.8 m, fall 4.9 → 7.5 m, fastest up 4.8 → 9.7 m/s, rises over 10 m 13 → 74 %.
Price: forward 21.5 → 19.3 m/s, wall bumps 4 → 11 per 60 flights, street 13 → 5. Letting go while rising: 20.7 m/s, bumps 3 → 6, street 10 → 2, rise 13.7 m.
Holding a web 2–5 s is worse than before (20 → 14.7 m/s, bumps 6 → 25): the swing goes over the top and drifts off your line. Cuts 160 → 150 of 228.
Swing bot 20.1 → 23.9 m/s on average, one bad start of 35 (9.9 m/s).
Old test limits changed on purpose (they described the flat swing): v57 whip / jerks, v58 bumps, v59 slowest point, drop, cuts. Computer only, not tested on a headset.

## v61 (2026-12-22): the web in the air is a real rope (switch circleWeb), web curl (switch webSwish)
- Feedback on v60 (narrated video): circles and cuts do not work, "too sensitive", "like a robot", two webs sink. Notes: docs/VIDEO_ANALYSIS_v61.md.
- Root cause: about 15 stacked helpers pushed the player in directions the web does not point, and the web switched itself off after half a circle.
- circleWeb replaces trueWeb's AIR rules only (tether on the ground, cut share and pulls stay). Rule: every web force is along the web. Never add a sideways, lift or turn helper to it; tune the circle* values.
- circleCatch is the main trade: higher = bigger circles, lower = straighter flight when you hold on too long.
- circleLift: without it a web could not lift you off the street (short swings touched it 14 times in 40 flights, now 0).
- Pull needs a faster arm (truePullYank 1.8 → 2.4). Spamming pulls can still send you up at about 18–20 m/s (v60: about 12). Pull work comes later (user).
- Old tests on v60's rules use tests/pre61.mjs. pre54–pre57 must switch circleWeb off too, or its gravity leaks in.
- Rollback: circleWeb: false = v60's web. Tag checkpoint-before-v61. Probe tests/v61cases.mjs.

## v62 (2026-12-22): slower, stretchier, easier circles and cuts (values of circleWeb, no new switch)
- Feedback on v61: better, but too fast, speed comes too quickly, cuts not good, circles should be easier, web should stretch more.
- Changes and numbers: docs/VIDEO_ANALYSIS_v62.md. Probe tests/v62cases.mjs (humanCuts = sloppy cuts, circleNeeds). v61's values: tests/pre62.mjs.
- circleWind: the rope winds in on the way up and in cuts. It is still a pull along the web only.
- applyCircle allocates nothing per step any more (possible cause of small hitches; not measured on the Quest).
- Rollback: put back the values in tests/pre62.mjs. Tag checkpoint-before-v62.

## v63 (2026-12-22): look at your web without hitting its wall, sharper cuts, more circles (circleWeb, no new switch)

- Causes and changes: docs/VIDEO_ANALYSIS_v63.md. Probe tests/v63cases.mjs (lookCircles = you look at the web while you swing, real streets). v62's values: tests/pre63.mjs.
- Rule kept: every web force is only along the web. New: `sideOpen` (is there a street to turn into?), `cornerSpot` (a side web sticks at the corner), `circleCut…` values that count for cuts only.
- Look at the web while holding: wall touched 68 → 20 of 224, hard hits 28 → 6. Looking only half-way to it still touches 68 (v62: 96): that also looks like "turn into this street".
- Circles in the street (6.5 s hold): 101 → 138 of 144. Cuts: 170 → 204 of 228, sloppy cuts 73 → 84 %, 109 % speed kept (86). In the game's own 22 m street (streetCuts): 215 → 236 of 267, turned 15° after 0.21 s instead of 0.38.
- Pitfall found in the running game: a web exactly AT the corner made street cuts worse than v62 (158 of 267), because you swing past a narrow side street. `cornerSpot` measures the side street and sticks so far before the corner that the curve ends in its middle. Check cuts in the arena street as well as in the v48 crossing.
- Price: cuts press harder (hardest tenth 4.2 → 6 g) and jerk more in random play (400 → 659 of ~4700 webs); hanging still 99 → 131, pulled backwards 372 → 304. An arm pull on a web exactly beside you adds 3.9 m/s toward it (5.2). Webs only 30–45° to the side still cut badly (18 of 54). Circles still take about 5 s for a long web.
- Rollback: tag checkpoint-before-v63.

## v64 (2026-12-23) — earned speed, circles as far as your speed carries you, cuts that let you go, a cooler web shot
User on v63 and measurements: docs/VIDEO_ANALYSIS_v64.md. Everything in circleWeb (no new physics switch); visual switch `webShow`.
- **Earned speed:** each web may add `circleEarn` 2 m/s of its own on top of the speed you shot it with (at least `circleFirst` 6), measured as speed at the height of the shot, so falling is free. Speed from your own arm pull counts half (`circleEarnPull`). Above the street the web still carries you (`circleBearLow` 26 m), else you sank. Cuts are not limited (they only turn you). From 5 m/s: web 1 18.7 → 15.8 m/s, web 2 about 21, then 18–20. A lot of web 1 is falling height, not web.
- **Circles:** winding in on the way up needs a top speed of 10–17 m/s (`circleWindFrom/Full`). 18 m web, shot at 4 / 8 / 12 / 16 m/s: about 90 / 105 / 350 / 440° (v63: 320–530° at any speed). The step from part to full is still quick around 11–13 m/s. In the game street (32 webs per speed): from 5 m/s a quarter is typical (v63: 28 of 32 all the way round), from 12 m/s on about 20 of 32 close.
- **Cuts:** once you are 75–92° round, the web pays out and you fly down the side street, also when you let go late; looking further round keeps the circle. Let go 0.3 s late: 121 → 250 of 267 work, taken back 81 → 15. Sharper: circleCutPull 62, circleCutPress 58 (hardest cuts 6 → 6.9 g).
- **Web shot (`webShow`, src/render/webShot.js):** small net at the tip, two twisting strands, a web star on the wall that fades after you let go, a pulse back to the hand. All allocated once, at most 2 extra draw calls per hand.
- **Price:** slower first web; random play touches the street 49 instead of 36 times in 300 runs; person-like flight 19.4 → 18.7 m/s. Bot 21.7 m/s.
- Tests: tests/v64cases.mjs (chain, rounds), tests/v64.test.js; v63 values: tests/pre64.mjs. Changed on purpose: v61 two webs from a slow start (16 → 11 m/s), v62 circle need, v63 circle counts (now on v63's values), cut press limit 6.5 → 7.2 g.

## v65 (2026-12-23): the pull goes where your hand hauls (switch pullAim360)
- Source: docs/VIDEO_ANALYSIS_v65.md. User: "our pull is bad, just do a new pull … 360 … not sharp up, sharp down".
- src/physics/handAim.js (pure): direction = opposite your hand, bent a little by the web (aimPullWeb 0.25) and your eyes (aimPullLook 0.1). In the air only; standing pulls, pulls onto a roof edge, swings, cuts and circles are unchanged.
- It turns your speed: at most aimPullGain 3 m/s more, slow players come up to aimPullSlow 15. It follows the hand 0.28 s and swells and fades (aimPullSoft).
- A haul down stops your fall and carries your weight (aimPullCatch 14, aimPullCarry 5): without that, hauls over the roofs lost 30 m in 8 s.
- The web pays out for aimPullPay 0.5 s when you haul away from it (circleWeb.js), so that it does not tug you back.
- Measured (tests/v65cases.mjs): straight back 17.2 → 18.8 m/s (v64: 22), 1.9 g (v64: 4.8). Hand down +8 m/s up. Hand up 5–6 m/s down. Left / right 3–6 m/s across. Over the roofs with a haul every 2 s: height kept (v64: down on the street).
- Bot 19.6 m/s average, minimum 17.8.
- Price: crossing open ground with pulls from low down is slower (93 instead of 125 m), because pulls hardly add speed. Spamming two webs and hauls can throw you up at 19 m/s (v64: 17).
- Tests: the v57 rules "a pull goes toward the web" and the random play with one-frame body turns now run on v64's pull (tests/pre65.mjs). With a body turning at human speed there are no more accidental pulls than in v64. Distance limit of the skim test 100 → 90 m.
- Open question for the user: hand left = you go right (now). Or left?
- Not tested on a headset. Tag checkpoint-before-v65.

## v66 (2026-12-23): the pull works with a normal arm, and you feel it
- User on v65: "I can't even see it or feel it." Causes and numbers: docs/VIDEO_ANALYSIS_v66.md.
- A pull = the hand goes 8 cm (aimPullReach) at 1.25 m/s (aimPullYank; was 2.4). Letting go of the trigger during the haul still counts (aimPullLate 0.12 s). Pulls straight back or down also when standing (sideways and up: only in the air). Sideways and upward hauls in the air need hardly more speed than straight ones (aimPullSide 0.3 → 0.1): 501 of 504 count.
- Stronger: aimPullMin 9, PerYank 1.8, Max 14, both hands x1.25, Gain 6, Slow 18, Up 12. Softened over a longer time (aimPullSoft 0.11, aimPullDown 14): about 2.5 g straight back, never over 4.5 g for one hand.
- You see, hear and feel it: wind streaks at any speed, a rising whoosh (audio.pull), a buzz in the hand for as long as it carries you.
- Accidental pulls in random play: 21 of 439 webs (v64: 22 of 468).
- Lesson: always test input with tests/v66cases.mjs (human arm sizes and speeds), not only with ideal arms.
- Not tested on a headset. Tag checkpoint-before-v66.

## v67 (2026-12-23): strong pulls that take you where you haul
User on v66: better, but too weak and not 100 % control (back, down, up). Measured in the user's BattleGlide videos (docs/VIDEO_ANALYSIS_v67.md): he climbs at 14–24 m/s after a pull, ours gave 5–7.
- Switch `pullStrong` (values over pullAim360, src/physics/handAim.js). Two hands × 1.6, climb first and speed along the ground second, hand decides ~80 % (web 12 %, eyes 8 %), hauled against your flight = you go back, hauling down at a web far below you counts, a level haul holds your height.
- A bigger change takes longer instead of pressing harder (aimPullPress). Letting go in / after a pull adds nothing on top (web.js releaseKick): the same haul always gives the same result.
- Off = v66 (tests/pre67.mjs). Probe tests/v67cases.mjs, tests/v67.test.js. Too strong / weak: aimPullMin, aimPullMax, aimPullTwo; climb: aimPullUp, aimPullClimb.
- Swings, cuts and circles unchanged (same numbers as v66 in the swing probe). Many hard two-hand hauls in a row take you very high (about 100 m in 8 s), as in the video.
- Known: standing on the ground pulls are as in v66 (only back / down count). Hand left = you go right is still an assumption. Not tested on a headset.

## v68 (2026-12-23): the pull is instant and sharp, and the web lets go
User on v67: good, but the pull is "in hard delay", "lazy", not sharp; when you pull, the web must fade away and not stay connected, like the video.
- Root cause: the push went through two lags in a row (haulStep) AND through the old v54 pullEase store. Half of it came 0.42 s after the arm started, when the arm (0.28 s) was already done.
- Switch **pullSharp**: haulStep presses at once (aimPullHit 12 g, there after aimPullEase 0.02 s, fading out over aimPullTail 0.05 s); pullEase is skipped for these pulls; no waiting for the second hand (it joins later); aimPullReach 0.08 → 0.06 m.
- The web comes off the hand after aimPullOff 0.12 m of haul (hauledOff in step.js; dropEvent + dropPull) and is drawn curling loose and fading in aimPullFade 0.2 s (webs.js showOff). A twitch or a held swing keeps its web. The trigger must be pressed again for a new web.
- Pull from standing: the web is gone after it, so aimPullStandMore / aimPullStandUp put into the push what the web went on giving (about the same distance and height as v67).
- Two hands: half after 0.42 → 0.21 s, 90 % after 0.64 → 0.31 s. One hand: 0.38 → 0.19 s. Strength about as v67 (climb 12.8 → 13.7 m/s, a bit higher because it comes sooner). Swings unchanged (bot 20.5 m/s).
- Price: it presses up to about 13–15 g for a moment (was 4.7). If it feels too hard: aimPullHit 8 (half after 0.27 s). Accidental pulls: about 4 % of webs, as in v67, but an accident now costs the web.
- Checked in Node and in the desktop browser only, not on a headset. Tests: tests/v68.test.js, probe tests/v68cases.mjs (delays), v67 pull tests/pre68.mjs. docs/VIDEO_ANALYSIS_v68.md. Tag checkpoint-before-v68.

## v69 (2026-12-23): the push grows with the hand, and switching back works

User on v68: better; the pull is still delayed, mostly when switching back with a web behind; a bit too hard; get the motion of the video. See docs/VIDEO_ANALYSIS_v69.md.

- Switch `pullFlow`: the haul starts quietly and asks for more push as the hand travels (`haulShare`, all of it after 15 cm); you feel / hear it and the web comes off only once it is a real haul (30 %). Softer: 9 g, up to × 1.3 for big changes. The other hand need not wait for the first one's haul to end, and what the first still had to give is kept.
- Just after a shot (first 0.12 s) only a quick haul away from the web counts. An arm still swinging out from the shot is no haul.
- Switch `turnBack`: eyes and web behind you against your flight = any haul takes you back with at least 85 % of the speed you had when you shot. A web you look back at holds harder (circleCatchBack 16 m/s², only along the rope).
- Measured in simulation, v68 → v69: normal haul with one hand 13.2 → 10.9 g (half of the push after 200 ms, was 186), with two hands 13.2 → 12.7 g (214 ms, same); one-hand switch-back 8.7 → 16.2 m/s back after 0.7 s; hauling down now turns you back (15.8 m/s); only holding stops you after 0.60 instead of 0.86 s, high web 0.67 instead of 1.14 s; other hand 0.15 s later is felt after 125 instead of 167 ms. Swing bot 20.4 m/s (v68 20.5).
- NOT gained: an ordinary single pull does not start measurably sooner than in v68 (first push 89 ms after the arm starts, half after about 200 ms).
- Tried and dropped: reading the arm from the newest 1–2 frames (14 ms sooner, but 0 → 84–88 accidental pulls in 40 relaxed flights). A lower limit just after the shot (0.05 s, any haul): 32 accidental pulls.
- Probes: tests/v69cases.mjs (switchBack, otherHand); v68 = tests/pre69.mjs. Not tested on a headset. Hand left = you go right is still an assumption.

## v70 (2026-12-23): no more "pulled and fell to the floor", small hand moves are no pull, softer

User on v69: better; the pull still a bit delayed and too hard; reacts to every small hand move, needs more space to take the hand back; bug: pulled the web and fell to the floor.

- Switch `pullSteady`. Root cause 1 of the fall: a hand hauled up = you go down (v65), and it began at a hand rising only ~17°, which an arm pulling back does by itself: straight back = 5 m up, 17° rising = 13 m DOWN (−15 m/s, faster than falling). Now up to 30° counts as level, and 58° and more is a real haul up = down (aimPullLevel / aimPullPlunge). Random pulls that throw you down: 68 of 504 → 0 of 503.
- Root cause 2: a fast haul at a web on the street aimed you at a point 2 m over the spot, and you went on falling into the street behind it. Now you stay up for aimPullSkimFor 1.3 s.
- Small moves: an easy arm must travel 14 cm before it counts at all and 32 cm for all of the push; a quick arm 1 / 22 cm. A 13 cm flick was a full pull and took the web; now moves under about 16–20 cm do nothing and the web stays.
- Softer: aimPullMin / PerYank / Max 11 / 2.8 / 21 (13 / 3.2 / 24), both hands × 1.45 (1.6), 8.5 g (9). One hand 10.9 → 9.5 g, two hands 12.7 → 11.4 g.
- Delay NOT shorter: starts 89 ms after the arm, half of the push after about 214 ms, as v69. A small 25 cm arm counts later on purpose (about 45 ms).
- Price: climbs are lower (11 instead of 14 m/s up after a two-hand haul down).
- Swings, cuts and circles unchanged. Bot 20.3 m/s (20.4). Random play (tests/playFuzz.mjs): no NaN, no body inside buildings, no position jumps.
- Probes: tests/v70cases.mjs (oneHaul, fallHunt); v69 = tests/pre70.mjs. Two v68 tests and one v69 test now guard the v69 values. Not tested on a headset.

## v71 (2026-12-23) — less delay all round, smoother turning, earned speed, new wind and web look
User: "the delay is still up a bit … up, down, left, right, 360"; "when rotating make sure it will be smooth"; "momentum … build from zero … when you're doing your first web you're getting full momentum"; "wind effect much better, see how fast you go"; "redesign the web look … like Spider-Man, but match our texture".
- **Delay** (switch `armTrue`): the arm is measured against your own body (turned back by your body turn), so turning round is never an arm movement and 2 frames are enough instead of 3. The push is also there after a shorter way of the hand (0.20 m). Average over 10 directions: start 89 → 75 ms, half of the push about 200 → 175 ms, strength the same (≤ 11.3 g). No accidental pulls in 40 relaxed flights.
- **Head one frame old in VR** (found in three.js 0.170, `src/xrFrame.js`): controllers are updated before our loop, the camera only when drawing. Everything that follows your eyes was a frame late and the hands jittered against the head while turning. Now the head of this very frame is read, and time comes from the headset. Cannot be measured on the computer.
- **Turning** (switch `turnSoft`): a cut swells over 0.12 s instead of 0.06: hardest jerk about 25 % lower (5.6 → 4.1 at 16 m/s), turned after 0.5 s the same (39°). Do not raise circleCutSmooth: 0.05 gave more hard wall hits (6 → 10 of 224). Price: street cuts 250 → 244 of 267.
- **Momentum** (switch `earnSpeed`, `src/physics/momentum.js`): cause: a fall was turned into full speed by the very first web, and one pull from a stand gave 21 m/s. Now one web adds about 3 m/s along the ground while you are slow, more once you are above 11 m/s; from 14 m/s nothing is held back, so circles are untouched. From standing: 15.7 19.8 16.5 → 9.4 12.0 14.1 14.7 15 m/s. One pull from slow brings about 14 (aimPullSlow 22 → 12). Up and down are never touched.
- **Web look** (switch `webToon`, `src/render/webLook.js`): a thin round cord with two strands braided round it, shaded white to blue-grey, a round web star on the wall, the web ends in its knot. No textures, no 1-pixel lines.
- **Wind** (switch `windFlow`, `src/render/wind.js`): 64 soft curved ribbons from 6 m/s on, more, longer and brighter up to 25 m/s; fades out in the middle of the view; the wind sound rises from a jog on and gusts.
- Checks: tests/v71cases.mjs, tests/v71.test.js, v70 values tests/pre71.mjs. Old probes that expect full speed from the first web use pre71 or were lowered (v61 two webs from 4 m/s: 11 → 8.5).
- Most useful values to try: earnStep (speed per web), windBright, toonWide.

## v72 (2026-12-23) — faster and simpler swing, the middle of the street, quicker pull, net cord

User on v71: "a lot better"; wants a clearer, slightly firmer movement, a swing that is faster and builds momentum, easier to get in the middle, a new web look with a smaller matching star on the wall, a pull with less delay and more control. Tag checkpoint-before-v72.

- swingFast (values of circleWeb / earnSpeed): person-like flying 18.2 → 20.2 m/s, swing bot 19.2 → 22.1. From standing 10.2 / 13.9 / 15.1 / 15.6 m/s per web (was 9.4 / 12 / 14.1 / 14.7). v61's 23 m/s was "too fast": stay below. Cuts keep their own old speed (circleCutSpeed, circleCutFull). A web is firmer (stiffness 25 → 32).
- swingCenter (circleWeb.js midOffset + applyCircle): the point the rope hangs from moves softly over the middle of the street (walls on both sides, at most 40 m apart, web ahead). It still pulls only along itself. The sideways drift counts against it, otherwise you swing past the middle into the other wall (first try did). Starting about 6.5 m from the middle: at the last of 5 webs about 0.5 m away (was 4.8).
- pullLead: half the push 175 → 160 ms, 90 % 264 → 229 ms after the arm starts, average of 10 directions; the first push still at 75 ms: that is the arm itself (about 7 cm of way). The hand decides 94 % (was 80): direction error 40 → 34° (worst tenth 57 → 49). Price: up to 14.7 g (was 11.3). If the user says "too hard": aimPullHit 10.8 → 10.
- Tried without effect or bad, do not repeat: predicting the hand, counting the web's pull in the limit, a straight curve instead of the S-curve, starting without the 3-frame hand check (77 pulls by themselves in 334 webs).
- webComic (values over webToon): a cord of net (two waving edge threads, a middle one, fine threads hanging between them), one clean line far away. The star is 11 cord widths (0.5 to 1.1 m, was 0.85 to 2.4), with thicker threads, so both match.
- Price: street cuts 244 → 238 of 267, hard wall hits when looking at the web in a circle 6 → 10 of 224. One bot start of 35 (start 27 m, steep aim) ends above the roofs, where its webs find only sky.
- Probe tests/v72cases.mjs, v71 values tests/pre72.mjs. Six older tests check v71's own values now. Tested on the computer only.

## v73 (2026-12-24) — cuts take you into the side street, quicker start, softer pull, a test city

User on v72: "getting better, close to the end"; cutting pushed them forward, starting too slow, the pull "too much hard", wants a bigger test map with streets to cut in. Tag checkpoint-before-v73.

- Root cause of "pushed me forward": a web shot into a side street sticks on the far house of that street, the wall that faces you. That counted as a swing straight on and pulled ahead for over a second; below 4 m/s your eyes were not asked either.
- cutTurn (circleWeb.js sideStreet, cornerSpot): eyes at least 30° that way, or a web at least 48° to the side = a turn: the rope hangs over the middle of that side street and pulls until you fly down it. When slow, a web near a corner hangs just past the corner, so that you do not hit the wall 0.3 m short of it. In the test city, eyes on the side street, of 96 cuts per speed: 45 / 67 / 84 / 85 / 83 work at 2 / 5 / 8 / 12 / 17 m/s; old street 238 → 244 of 267.
- Pitfall: a web on the wall beside you must not count (your own street looked like a "side street"; centring went 0.4 → 1.8 m). And eyes at 20° is too little: person-like flying hit walls 37 times instead of 0.
- quickStart: first webs from standing 11 / 15.6 / 16.2 m/s (was 10.2 / 13.9 / 15.1); a web shot while slow takes hold in 0.15 s. With speed it stays 0.3 s: shorter spoils the circles.
- pullGentle: air pulls at most 11.9 g (was 14.7), standing pulls about 30 % softer; start still at 75 ms, 90 % of the push after 265 ms (was 229). Two hands lift you 10.7 m (was 12.5).
- testCity (src/world/testCity.js, cityView.js): 36 blocks, five avenues, five cross streets, plaza, 110 m tower, alleys, bridges and the old playground; about 50 draw calls, 21k triangles. Only a movement test map. Older tests and ?mode=v27 keep the old street.
- Left: at 2 m/s about half of the cuts still go wrong. Webs under 45° with the eyes straight ahead stay swings on purpose. Switching back at once is a bit slower (424 ms, was 355).
- Probe tests/v73cases.mjs, v72 values tests/pre73.mjs. Four older tests check v72's own values now. Tested on the computer only.

## v74 (2026-12-25) — v63's web feel, tighter cuts, a much weaker pull, a calm wind

The user played the monkey test link, which still runs v63 movement: "the swinging is really good, clear and good", its cut "a bit weird". Wants that swing combined with the pull of now, the pull a lot weaker, left / right sharper, and much less wind. Tag checkpoint-before-v74.

- swingClear: v63's softer, springier web (stiffness 25, damping 7). First web from standing 13.4 m/s (v73 11, v63 18.6). Not v63's full speed at once: the user asked twice for momentum that must be earned (v63, v70).
- cutSharp: the web sped you up to 1.5–1.66 × on the way into a bend, so you flew wide. What it adds over 1.1 × the speed you came with (13 m/s at least) it takes for itself: only speed, never direction. Way on ahead during a turn from 10° to 60°: 10.2 m (v73 11.5, v63 11.8). Pulled back in the old street 17 → 8 of 267. Slow cuts 45 → 55 of 96 (2 m/s) and 67 → 82 (5 m/s).
- Tried and bad: circleCutAhead 0.8 pulls you into a wall right beside you; circleCutPull 72–90 leaves random players stuck about twice as often.
- pullLight: one hand lifts 4 m (was 7.4), two hands about 5 m (was 10.7), press 6–9 g (was up to 12), standing pulls about 40 % weaker. Start still at 75 ms. A pull back to a web behind you keeps its own press (aimPullBackHit), otherwise switching back gets slow. v66 was "can't feel it" at 2–4 m/s: do not go much lower.
- windCalm: 34 ribbons instead of 64, thinner, fainter, only from 10 m/s; wind and pull sounds about half as loud.
- Random play: stuck in the air 60 of 3662 webs (44 of 3569 with v73's cuts).
- Probe scripts: tests/v73cases.mjs, bends() in tests/v74.test.js; v73 values tests/pre74.mjs. Seven older checks use v73's values now. Tested on the computer only.

## v75 (2026-12-25) — v63's whole swing, pulls that turn you sharply

User on v74: "getting really good"; wants more of the version 63 swinging ("feeling amazing, really smooth and good") and a sharper pull left, right and down. Wind sound: sent to the sound chat to upgrade; the user hears it there first, then decides about the map. Tag checkpoint-before-v75.

- Root cause of the difference: in v63 the web pulls evenly through the whole swing. Since v64 its speed allowance ran out half way (tension 18 → 10) and you sank.
- swing63: allowance off (circleFirst / earnFirst 99), v63's speed range (circleFull 15, circleSpeed 22). A straight swing is v63's again: 17.8, 18.6, 16.4 m/s from standing (v63 18.2, 18.9, 16.7; the small difference comes from keeping the middle of the street). This replaces the earlier wish "momentum must be earned" (v63, v70, v71) at the user's word. Full circles are easier again too.
- Kept from later versions: cuts (249 of 267, city as v74), the middle of the street (1.1 m). Flying 21.0 m/s, jolts 12 → 6.
- As in v63, webs held long one after another get slower (18.6 → 12.5 m/s over 7 webs held up to 2.2 s).
- pullKeen: a haul to the side turns you 75° (was 44°), diagonal 34° (14°); down 18 m/s (was 16.5). Press 10–12 g for those only (was 6–9). A haul straight back is as gentle as in v74.
- Random play: hanging still 71 of 3471 webs (v74 60 of 3662).
- v74 values tests/pre75.mjs. Eight older checks use them now. Tested on the computer only.

## v76 (2026-12-25) — rounder, smoother circles, speed that stays from web to web

User on v75: movement "really close to the end"; wants more of the circle motion, the momentum build right, the 360 swing smoother and better. Tag checkpoint-before-v76.

- Root cause of the rough circle: high up the web kept hauling inward, so the circle fell in on itself (19 m to 4 m from the web, no pull at all for about 0.6 s) and then caught you again.
- Root cause of the lost speed: the web took hold only after you were past the nearest point, right at its force limit. It stretched and braked you, so every web ended slower than the one before (18.6 down to 12.5 m/s over 7 webs).
- circleFlow (circleWeb.js, new switch): the web takes over the bend a little before the nearest point with just the force the circle needs (need, lead). High up it pulls no more than that. It still pulls only along itself.
- Speed over 7 webs from standing: 18.7 20.4 20.1 20 20 20 20 (v75 18.6 18.5 16.3 15.3 14.2 13.3 12.5). Above circleFast (20 m/s) going round adds no more speed; without that limit you reached 35 m/s and hit the street.
- Ordinary circles in open air: 27 of 27 full (22), nearest 7.9 m (3.2), biggest change of pull in 0.1 s 2.1 g (2.8), slowest point 15 m/s (10). Holding force up to 4.7 g (was 3.9).
- 360 to the side: once 85 to 135 degrees round, a cut web becomes a circle web (wider and gentler: 6 to 11 m, 5 g; it wound in to 4.3 m at 6.3 g). Look about 15 degrees or more further into the circle than you fly and it takes you right round, also from a web behind you (150 degrees to the side: 193 to 393 degrees round).
- Unchanged: cuts (250 of 267, city 55 82 84 86 85 of 96), pulls, the middle of the street (1.3 m). Random play: hanging still 21 of 2305 webs (v75 49 of 2293).
- Price: person-like flying 20.1 m/s (21.0) and about 4 m higher, because swings rise more.
- Pitfalls: the extra softness (0.12 s) and the larger smallest circle must not reach cuts (slow cuts 82 to 68 of 96). Limiting the pull straight after the nearest point breaks chains of webs.
- Most useful values to try: circlePress (how firm), circleRoundSmooth (how soft), circleFast (how much speed).
- Probe tests/v76cases.mjs, v75 values tests/pre76.mjs. Two older checks use them now. Tested on the computer only.

## v77 (2026-12-25) — a mark that shows the real landing spot, webs that stay hanging

User on v76: "the last update for the movement because it's really good". Wants a better aim mark than the green dot (see exactly where the web lands, also when it sticks to an edge; the idea of BattleGlide, but another shape and other colors) and "more Spider-Man vibe". Tag checkpoint-before-v77. No movement number changed.

- Root cause of the unclear dot: it showed where you POINT. In the air a web to the side is moved to the building's corner (cornerSpot), up to 11.3 m away in the test city, and the dot did not know.
- landingSpot (web.js): one function for attachWeb and the mark. 14984 test shots: mark = web spot in all of them, 1925 of them at an edge.
- BattleGlide (video 12-23, 4:30): a tiny crosshair of four ticks, blue left, red right.
- aimMark (src/render/aimMark.js, new switch): a six-sided piece of web with a dark outline and a white diamond on the exact spot; yellow-green = left hand, pink = right hand, the aim line at the hand has the same color. It lies on the wall and turns toward you when you see the wall from the side. When the web will catch an edge, that edge lights up, a thread ties the mark to it, the mark jumps a little and the hand ticks.
- webHang (src/render/webHang.js, new switch; my reading of "more Spider-Man vibe", looks only): a web you let go stays on the building for 6 s, its loose end swings down and fades (6 at most); a web that goes tight shivers for a moment.
- Pulled webs still come off the hand and fade fast, as before (v68).
- Values to try: markSize (how big), hangTime (how long webs hang), trembleWide (0 = no shiver).
- Tests tests/v77.test.js. Tested on the computer only.

## v78 (2026-12-26) — a tiny flat aim

User on v77: the crosshairs are too big; no 3D look, just a tiny aim. Tag checkpoint-before-v78.

- aimMark: a white dot with three short ticks in the hand's color, always facing you, 0.012 of the distance (v77 0.03). It no longer lies on the wall, no thread to the edge, no jump.
- Kept: it sits on the real landing spot, and a small bar shows the edge the web will catch.
- Value to try: markSize. Tested on the computer only.

## Monkey on v63 (branch claude/player-model-e4fb05, test link only)
- Merged v63 (f074623). Physics and world untouched. v63 webSwish + webDetails kept: the curl starts at the fist, the loose tail hangs from the web end under the fist. webShootTime is only used when webSwish is off.
- Finger controls (v63-monkey31, render only): Grip = middle + pinky, Trigger = pointer, thumb touching/pressing A/B (X/Y) = thumb; Grip + finger resting on Trigger + thumb off = like (no web). Pointer is fully shut at Trigger 0.45, a web fires at 0.5. A web in the hand or a wall grab wins. A on the ground still respawns, so the thumb reacts to touch.
- v63-monkey33 (user): thumb RESTING on the button = tiny move (handAnim.thumbRest), only PRESSING folds it.
- Talking (v63-monkey32, render only): src/voice/mic.js (microphone, asks on page open, button bottom right, never recorded / sent) → src/voice/voice.js (pure: talking?, level, loud relative to your own normal volume, ee/oo) → src/render/faceAnim.js (pure: jaw, smile, lip, round, eyes) → shader on the mirror body (the file has a real mouth groove; jaw hinge + painted teeth/tongue, no extra meshes). Values: CONFIG.voice / CONFIG.face. The wrist HUD shows the mic state. Only the mirror shows the head.

## v79 (2026-12-26) — the monkey is in the main game

User: "We got the movement. Now I want you to connect it with the player model." Merged claude/player-model-e4fb05 (872c8f0) into v78. Tag checkpoint-before-v79.

- Movement approved as it is in v78. Nothing in src/physics or src/world changed; every config value from v78 is the same.
- The monkey (src/render/playerModel.js and its helpers) is drawing only: arms, shoulders, fingers, body, head, mouth.
- The web, its curl, the loose tail, pulled webs and webs you let go all start at the monkey's fist (webHolds, webEnd in main.js).
- Aim marks, wind, hanging webs and the web look of v78 are kept.
- Switches: CONFIG.playerModel (or ?hands=old), CONFIG.mirror.on (or ?mirror=off), CONFIG.voice.on. ?mode=v27 has no monkey and no mirror.
- Left out: the backup Enter VR button of the test link (src/debug/vrFallback.js, still on the branch).
- The page asks for the microphone (it moves the mouth, never recorded or sent). It can be turned off with the button on the page.
- Open: the spider on the shirt is part of the user's model; ask before a release (no Marvel look-alikes, see section 1 of CLAUDE.md).
- Tested on the computer only.

## v80 (2026-12-26) — a thinner web

User on v79: "played with the player model and it's really good. The only issue is that the web is too big." Tag checkpoint-before-v80.

- Visual switch webSlim (CONFIG.featureValues.webSlim, used in src/render/webs.js): cord 46 → 22 mm, star on the wall about 35 % smaller, net at the tip and twisting strands about half.
- The pulse that runs to the hand after each shot swelled the cord to 138 mm; now 35 mm (slimPulse).
- The web look is built from featureValues directly in webs.js, so a new value there must be merged by hand (the first try had no effect; tests/v80.test.js checks it).
- Still too big or too thin: change toonWide only; the star follows it.
- Movement unchanged. Tested on the computer only.

## Weapons joined with the menu (2026-12-26, branch claude/menu-control-5c3c0b, not published)

User: "Yes, join them." From claude/weapons-535718 came src/weapons, assets/weapons, docs/WEAPON_SOUNDS.md and the three weapon tests, unchanged except sounds.js (loud(k) for the menu's slider; both hands load their own sounds). Not brought: cosmetics, the gallery / range pages, tools.

- src/weapons/carry.js (pure) and inGame.js (three.js) are new. Values: CONFIG.weapons. Switch: features.weapons (off in ?mode=v27).
- The 4.9 MB model file is only loaded when the weapons page is opened for the first time, a weapon's sounds when you first take it. With nothing out it costs nothing; a held weapon = 1 to 2 draw calls, shooting about 5 more.
- Guns point along the hand's pointing line (like the webs), not along the grip: gunTilt changes it. Blades and clubs stand in the fist (grip pose, fistTilt -90°, from the WebXR rules). NOT tried on a headset: the first thing to check there.
- A swing is measured against your own body, else flying with a bat counted as a swing all the time.
- Picking up uses the drawn hand (it stops at the floor), not the real one, which is under the floor there.
- A dropped banana or star must not fly: under throwFrom (1.8 m/s) everything only falls.
- Weapons lie around for 9 s, then they fade (combat.js, life).
- The monkey's fist closes round the weapon with a few lines in playerModel.js (fx.holds); a finer pose is up to the player-model chat.
- Open: monkeys to hit (map branch), two hands on a long gun, the slingshot's pull, peels and floor spots are always drawn at street height.
- Tested on the computer only.

## v81 (2026-12-26) — the menu and the weapons are in the main game

User: "add the menu and the weapons". Merged claude/menu-control-5c3c0b (362646a, with the weapons inside) into v80. Tag checkpoint-before-v81.

- Every movement value is the same as in v80, nothing in src/physics changed. A hand that points at the board or holds a weapon shoots no web; the other hand does.
- Switches: features.menu, features.weapons. ?mode=v27 has neither.
- Checked in the browser: open the board, weapons page, take the AK-47, shoot, web with the other hand meanwhile, drop it, web again with that hand.
- Not joined yet: the sound chat's volume groups (see its shared notes: 'Everything' is counted differently there, and M is used twice on the keyboard).
- Tested on the computer only. To check on the Quest: where guns point (gunTilt), how blades sit in the fist (fistTilt), throwing strength (throwGain), a stutter when the weapons page opens the first time (4.9 MB).

## v82 (2026-12-26) — every weapon is really held in the hand

User: "fix the weapons when they are in your hand ... every single weapon ... your hands actually will grab it and it won't be lagging in your hand or out of your hand". Tag checkpoint-before-v82.

- Root cause: the hand and the weapon were posed separately. The weapon sat in the middle of the palm, blades stood about 34 degrees off the fist, the fingers knew nothing about the weapon's shape, and kick and reload moved a gun up to 60 mm and 40 degrees while the hand stayed still.
- Now the weapon is placed from the hand that is drawn, in the same picture (src/render/playerModel.js, src/weapons/inGame.js pose()). Measured in the browser with a wild arm, shooting and reloading: 0 mm and at most 0.3 degrees between hand and weapon (AK-47, Desert Eagle, katana). Kick and reload move hand and weapon together.
- src/weapons/grips.js = for each of the 50 weapons where it lies in the hand and how every finger bends. It is WRITTEN by tools/grips.mjs, never edit it by hand: change HOW in the tool and run "node tools/grips.mjs" (all, about 1.5 minutes) or "node tools/grips.mjs glock" (one). A new weapon needs a run too.
- Guns have the pointer at the trigger and it squeezes when you shoot. Exception: P90, all fingers round the grip. The brass knuckles are drawn 1.3 times bigger so that the fingers go through the rings.
- To look at them: tools/gripSheet.js (only for development, how to use it stands at its top).
- Values: CONFIG.weapons fistLean, holdIn, kickTurn, kickBack, loadTurn, loadDown, squeeze. Switch features.weaponGrip. ?mode=v27 has no weapons.
- Known small flaws: the pointer is a bit inside the metal on the tommy gun (about 12 mm), grenade launcher (13) and uzi (8); the double barrel is held far back at its stock.
- Nothing in src/physics changed, no movement number changed. Tested on the computer only.

## Menu further away, main hand, better settings (2026-12-26, branch claude/menu-control-5c3c0b, not published)

User: "the menu is like too close for you ... in the setting, add lefty or righty ... Just like make setting good."

- Board: 1.1 m away (was 0.62) and 1.3 m wide (was 0.74), so it looks as big as before. Closer or further: change distance, width, height, handleDrop and handleLength by the same share.
- Near a wall the whole board (corners too) is checked with 9 rays; it comes closer and gets smaller by the same share (m.fit). wallGap is 0.18 because the painted columns of the test city stand 0.12 m out of the solid wall and covered the board. With your face right at a wall (0.3 m) it is only a small board 0.15 m away: step back first.
- The handle is mostly taken by pointing now. The throw is measured at most throwArm (0.35 m) from the hand: 1.1 m out every small turn of the wrist would have thrown the board away.
- Weapons appear next to YOU (CONFIG.menu weaponAhead / weaponSide / weaponBelow / weaponOut), on the side of the setting "Main hand". CONFIG.weapons side, down, toYou, outward are not used any more. The numbers sit on the wrist of the other hand.
- Settings: groups Sound and Game (Main hand, Vibration, Numbers), "Back to normal" resets only the group you see. A press on a row's words does nothing (before, a press on the word "Everything" switched all sound off).
- 'all' = 1 is now as loud as the game was made (0.8 before), the same as in the sound branch; old saves are converted once. "Everything" can no longer go louder than the normal game.
- Volume rows appear by themselves for every group audio.setVolume() accepts; CONFIG.menu.noSoundYet hides people and cars until the city sounds are in. The menu's own sounds are in src/ui/menuSounds.js and only need audio.bus(), so the sound branch's audio.js can replace ours whole. Checked with that file: 6 rows, volumes right.
- Computer key for the menu: Y (was M; the sound branch uses M for sound on / off). When joining: that on / off beats every slider, better drop it.
- Tested on the computer only.

- 2026-12-24 big city set: sounds/city/ (22 ElevenLabs sounds: hand hits per material, traffic, monkeys, places). NOT wired into the game: the big city is only on claude/city-map-ad8d20. Listen: sounds/listen.html. Raw takes in sounds/takes3/ (not committed).
- 2026-12-24 (2): 12 more from the city-map chat's list (34 in sounds/city/). What plays what: src/citySoundMap.js. Wiring needs the city in the game; positions are polled (w.data.traffic.cars, trains.cars, boatAt, npcs.list/workers, teleports). Real glass vs brick needs a new material field on the map side (ask the user). Raw takes: sounds/takes4/.
- 2026-12-24 (3): one sound per map material (29 names). Map branch claude/city-map-ad8d20 has materialAt() in src/city/materials.js (window/wall/door on one building); call once per new touch. materialSound() in src/citySoundMap.js. Raw takes: sounds/takes5/.
- 2026-12-24 (4): wind is now src/audioWind.js (ear rumble + the user's recording left and right + high air rush from 13 m/s, random gusts, silent under 4, full at 24; tunables CONFIG.audio.wind). Short hand hits redone longer and more distinct (13 files, raw takes sounds/takes6/). Listening page plays through WebAudio and shows what is playing.

Sound (5): monkeys talk. Each NPC type has a name and two spoken lines (ElevenLabs voices), files sounds/city/voice_*.mp3,
names and lookup in src/citySoundMap.js (MONKEY_NAMES, monkeyVoice). Grass redone as a 0.3 s touch. Short dry hand taps
(sounds/city/tap_*.mp3: stone, wood, metal, glass, dirt) as a second choice next to the longer hits; Gorilla Tag was only
the idea (short simple taps), none of its audio is used. Nothing of this is wired into the city yet.

Sound (6): Lulu has a new voice (take B). All sounds/city files brought to one loudness. src/citySounds.js plays them
(createCitySounds(ctx, out): hit, monkey, loop, once); how loud each kind is: CITY_LEVELS there. audio.bus() gives ctx + master.

Sound (7): new hand touch sounds, approved by the user 2026-12-25 ("use them, and in the future we will change them"):
sounds/hands3/tap_<material>_1..3.mp3 for 11 materials. Method that worked: 6 s takes of repeated touches, best single ones cut
out at natural length. What failed: 0.5 s "muffled, dry" takes, low-pass filters, a glass ring made in code. The map chat wires them in.

Sound (8): landing = soft air that slows down, then a tiny tap (user, 2026-12-25: "make it lower, just add them, we switch it in the
future"). src/audioLanding.js decides when (pure, tested): the air starts 0.95 s before you touch the ground (main.js groundBelow
looks straight down, read-only), the tap on the touch; a web that catches you lets the air fade. Files sounds/fx/land-air1/2,
land-tap1/2; loudness CONFIG.audio.fx.landAir / landTap. The old sounds/fx/land.mp3 is no longer played. Rejected before: concrete
thuds ("like a rock"), bass booms, wind boosted and compressed ("too hard"). Lesson: only turn volume up or down, never squash.
No swimming sounds, no new splashes (user). Browser test, 20 m fall: air at 1.10 s, touch 2.06 s, tap 2.07 s. Not tried on the headset.

Sound (9): new wind, approved by the user 2026-12-25 ("Yes, use it"). src/windReal.js (windMix pure + createRealWind) with two seamless
stereo loops, sounds/wind2/wind-soft.ogg and wind-rush.ogg (ElevenLabs); the speed fades soft into rush and opens a low-pass. Tunables:
CONFIG.audio.wind (loud = how loud at full speed). Against the noise wind of v74 on main: 9 m/s +1.8 dB, 15 m/s -0.5, 23 m/s -3. Replaces
audioWind.js + audioLoop.js (removed). Checked in the running game: silent when standing, even rise in a 40 m fall, silent again about 1.5 s after
landing. On branch sound-f3a035 only; main and the map still have their own wind. Listen: node sounds/build-wind-page.cjs, sounds/wind-test.html.

## v83 (2026-12-26) — dropped weapons, menu changes, the recorded sounds, three monkeys

User on v82: "it's getting really better"; dropped weapons glitch into the ground, the menu is too close, main hand left / right, better settings, "check it with the sound too", three NPCs in the test map. No movement number changed. Tag checkpoint-before-v83.

- weaponDrop (src/weapons/tumble.js, pure; values CONFIG.weapons.drop). Root cause: a loose weapon was a 5 cm ball at its middle, so barrels and blades sank into the floor or stood on end. Now it is a stiff body with points from its real model: bounces, tips over, lies flat, slides off roof edges, then sleeps (costs nothing). 900 drops of all 50 on floor, corner and roof edge, four seeds: all come to rest within 6.5 s; at most 7 mm in the ground. Round things may stay propped on their round part. A dropped weapon still disappears after 9 s.
- testFolk (src/render/folk.js, assets/npcs from the weapons branch): three monkeys near the start that stroll, look at you and wave; the simulation is combat.js's own, so weapons hit them, they get up again or come back. Only in the test city.
- realSound: src/audio.js is now the sound chat's (recordings for web, wind, hands, landing, city). The sounds made in code are kept in src/audioSynth.js for ?mode=v27 and switch off. Its on / off key (M) and its memory are gone: they silenced every slider. The 280 weapon recordings were in the game already. Not in yet: hand sounds per material, cars, monkey voices (they need the real map).
- Measured in the browser (peak, 1 = the loudest possible): standing 0.04, web shot 0.19, flying 0.11, AK-47 0.52. Nobody has listened to the mix on a headset.
- Menu: see "Menu" above (board 1.1 m away, Main hand, settings groups). The computer key is Y.
- "lefty should spawn on the right" was read as: main hand left = the weapon appears on the left.

## Menu: new map look, X button, board nearer (2026-12-26, for v84)
- User on v83: did not like the map's look at all; the board was too far away to throw. No movement number changed.
- Map: seen at a slant from the south (TILT 0.2 in mapCore.js), so every house stands up: front with windows, light roof (lighter = taller), longer shadow = taller. Drawn once, 0.4 s after loading (menu.prepare, about 0.26 s on the PC), never per frame. src/ui/mapFromScene.js reads the house colours, pavements, middle lines and crossings out of the drawn city's instanced boxes, so a changed city changes the map by itself. A city drawn in another way (models, no instance colours) still gets a map from its boxes, with spare colours and without lines: hand createWorldPicture its own { houses, ground } then.
- Names: src/ui/cityPlaces.js (Start, Plaza, Big Tower ...). A new city brings its own list to createMap. Small names only from the second zoom step on.
- A press on a roof or a front marks that house at its roof height (placeAt), a press on the street the street. The map area is 1072 x 576 points (was 800), the buttons lie on it; SIDE keeps the city free of them.
- Board: 0.8 m away (was 1.1), 0.95 m wide (was 1.3) = same size to the eye. The handle can be touched with an arm of about 0.62 m; a hand at the handle takes it wherever it points.
- Closing: round red X on every page (point + Trigger, either hand), Y / B, or throw: all end in the same fall. Checked with a pretend headset (fake gamepads through xr.js): also while a hand pushes the map or holds the board; the hand that pressed X shoots no web.

## v84 (2026-12-26): monkeys you can meet, weapon pull, new menu map
- User: monkeys too big, broken hands, no voice, no bump; pull a thrown weapon back with the web; menu hard to close; menu map ugly. Notes: docs/VIDEO_ANALYSIS_v84_weapon_pull.md.
- Monkeys (src/render/folk.js, assets/npcs): size 1.45 → 0.75 (0.72–0.76 m, eyes at your eye height or lower). Now the finest model of the map branch (about 6,300 triangles each, was 2,500): that is what repaired the hands. Head follows you, soft change between movements, moving mouth (jaw + drawn mouth as on the map branch), no hand in the ground (floor table).
- Meeting them: switch folkTalk, src/weapons/meet.js (pure). Hello within 3.2 m, again after 25 s; walking into one pushes it away, faster than 6 m/s throws it over (no harm); hands push, a slap makes it complain. NEVER moves the player. Voices: citySounds.monkey, group 'people' (slider is on now).
- Weapon pull: switch webFetch, src/weapons/fetch.js (pure). Trigger at a loose weapon (0.35–32 m, little aim help), arm back faster than 1.1 m/s = it flies in (stuck blade: 2.6 m/s). It stays in the hand without Grip until Grip was squeezed once and let go. The Trigger of that hand shoots no building web while it points at a loose weapon.
- Loose weapons now stay 60 s (was 9), at most 14; a held blade or club hits any of them away (CONFIG.weapons.drop life, most, batAll).
- Menu (menu chat): map as a slanted picture of the real city, red X on every page, board at 0.8 m, Y / B drops it at once.
- No movement number changed.

## v85 (2026-12-26): the three monkeys sharp and as big as you
- User on v84: monkeys too small, texture bad, fingers bad.
- Root causes: (1) the hand picture repeats sideways (u goes to 1.38), the map branch's bake cut it off at 1, so it smeared over the fingers; (2) hands were thinned twice (7,668 → 2,467 → 760 triangles), arms to 300.
- Fix: made again from the user's own pack (npc_monkeys_v6.zip) with tools/folkRecord.mjs → folkBake.mjs → folkPack.mjs. Two models per monkey: about 22,000 triangles within testFolk.fine (2 m), about 8,200 beyond. Picture 2048 × 1024. The big map's npcData.js still has the same two faults.
- Size: testFolk.size 0.9 with fit per monkey (json) = head and body as big as our own monkey, compared side by side in the mirror. v83 was 1.45, v84 0.75.
- No movement number changed.

## v86 (12-26): the pull sticks, webs on the floor, other ways to hold
User: "it's not sticking like the pool video"; crosshair on the pull; "do webs on the ground … on the roof and everything"; "you can hold in a different ways".
- **Weapon web** (webFetch, fetch.js + webs.js): root cause of "not sticking" = the drawn web used the building web's curl, and the crosshair was switched off over weapons. Now straight at once, 60 % as wide, its end is set to the weapon after every physics step (follow), crosshair and aim line sit on the weapon (marked), a marked weapon stays marked in a cone 1.8 × wider, reach 32 → 45 m. A loose weapon on the web lifts off the floor and hangs (hover 0.24 m). Above 8 m/s you must point twice as well, so that swing webs still go to the buildings.
- **groundPull** (trueWeb.js groundPull, step.js floorPull): web on the floor you stand on + haul = a low, quick glide to that spot. One hand 7.6 → 13.2 m far, 2.6 → 1.1 m high, 4.9 → 10 m/s; two hands 16.5 m, 12.5 m/s; five in a row stay at 1.1 m (were 7.9 m up, 29.7 m/s). Street = roof, all sides. A near spot gives a small one. Holding a floor web without a haul still does nothing. Webs on the floor from high in the air are unchanged. Measure with tests/v86ground.mjs.
- **weaponHold** (carry.js): a blade or club is held where you grab it on the handle and the way round your fist is; Trigger turns it round; the second hand's Grip on the handle or the gun's front = two hands (weapon lies on the line between the hands, half the recoil); let go with the first hand = it passes to the second, with its shots. Thrown blades stick in a held frying pan, stop sign, guitar or keyboard. Tests: tests/weaponHold.test.js.
- No swing or air pull number changed. Seen on the computer only, not on a headset.

## v87: free weapon pull, two-hand slingshot, real nunchucks

User on v86: the weapon must not hang in the air when the web is on it; it stays on the ground and comes only when you pull; let go during the
pull and it flies on behind you, "not stuck to your hand like a robot". Seen in the BattleGlide video at 0:55 to 0:59 (rifle pulled out of the air, let go, lands far behind).

- Switch `pullFree`, values CONFIG.featureValues.pullFree (off = v86). src/weapons/fetch.js launch() and input(), src/weapons/combat.js stepItem().
- The web on a weapon does nothing to it. A thrown one flies on as it was thrown.
- The yank is one throw towards the hand: quicker with a quicker arm (read for 0.15 s), tumbling, with just enough lift not to drop on the way.
  While Trigger is held the web bends its way to the hand; it turns into the fist only for the last 1.6 m.
- Let go of Trigger on the way = plain flight with the speed it has. Never add homing after that. Within 0.35 m of the hand it still counts as caught.
- Measured (arm 3 m/s at most): held, in the hand after 0.33 s from 4 m, 0.67 s from 10 m, 0.93 s from 25 m. Let go after 0 to 0.25 s: it lies 3 to 31 m behind you.
- Slingshot (switch `slingPull`, src/weapons/slingshot.js + the pouch part of carry.js): one hand holds the fork, the other takes the pouch with Grip or Trigger, pulls back (at most 0.42 m) and lets go. 9 to 42 m/s. Trigger on the holding hand does nothing.
- Nunchucks (switch `chuckSwing`, src/weapons/nunchucks.js): the free stick is moved only by chain, gravity, floor and walls, and does the hitting from 3.2 m/s on. Worked out next to your body, so flying never makes it hit. Drawing of both: src/weapons/moving.js. Desktop: hold E, then P or O.
- Made by the Weapons chat (branch claude/weapons-535718, a80a3a7). Only src and tests were taken: that branch also holds the 100 cosmetics, gallery pages and model tools, which are NOT in the game (never merge the whole branch without the user).
- They found a bug in the first pull code: a parameter called `free` hid the settings of the same name, so the late catch did not work. Fixed.
- 647 tests pass. Seen in the browser on the computer; not tried on a headset. No movement number changed.

## v88: the monkeys behave like people

User on v87: a group all says "hello, my name is ..."; two monkeys of the same kind say the same sentence; a monkey that was just hit lies on the floor, waves and talks. Wanted: a human touch, more voice lines if needed. Checked on the three test monkeys first, then for every NPC. Later (user): grabbing monkeys, bad guys.

Root causes: every monkey had only two lines and its own greeting clock, so nobody knew what the others did; being hit neither stopped the running voice nor the wave; four seconds after a hit it greeted again; in the air the wave animation was used for the flailing arms.

- Switch `folkHuman`, src/weapons/mind.js (pure, for every NPC), numbers `CONFIG.featureValues.folkHuman`. Bodies and pushing stay in meet.js / combat.js.
- Group: one speaks, sometimes a second one answers after it, some wave or look, some do nothing. "My name is" once per person ever, also with twins, and not twice within a minute from anybody. The same line not again for 90 s. Fast fly-by: no words.
- Hit: voice and wave stop at once, a short "ow", nothing while in the air or on the ground, then a complaint, then 25 to 45 s cross: no hello, it steps back and wants you to stay away. The others look, one may say something.
- Bumped: two different lines, the third time within 20 s it is cross.
- Eyes: no staring any more, a glance now and then. No two monkeys move in step.
- Voices: 10 more lines for each of the 12 people (sounds/city/voice_*, texts in sounds/city/voices.json), made by the sound chat. citySounds.js: say / hush / prepare; a line that loads too late is not said.
- For the big map: give createMind the list of its monkeys (fields: name, p, h, hp, state, scared, mouth) and use its n.attend, n.wave, n.goal, n.hold, n.gaze.
- Tests: tests/folkMind.test.js, tests/folkVoice.test.js. No movement number of the player changed.

## v89: monkeys like dolls (hold, throw, pull, blades)
- **Switches:** folkHitbox → folkDoll → folkGrab → folkPull, and folkBlade (each needs the one before). Numbers in CONFIG.featureValues under the same names. All off in ?mode=v27. No movement number of the player changed; nothing here pushes or slows the player.
- **Hitboxes:** 9 parts (hips, chest, head, 2 × upper arm, forearm, hand) = 31 round shapes, measured from the model by `node tools/folkDoll.mjs` → assets/npcs/doll.json (run it again for a NEW monkey file, also for the big map). They follow the very picture that is drawn. Skin to shape: middle 7-9 mm, 95 % under 28 mm, worst 54-70 mm (chin, collar, hat).
- **Limp body:** src/weapons/doll.js (pure): joints with limits, floor, boxes, holds, blades, sleep. bodies.js = the monkeys' side of it, grab.js = the hands, fetch.js = the web. The drawn pose is always pulled together exactly (`see`), so a joint never opens; a body that is waved about hard drifts up to 7 cm inside, which is hidden that way.
- **The monkeys had no waist bone:** splitWaist gives the hips one at load time. The shader stops at the first weight under 2/255, so no crumbs and no gaps between the four weights (that made the shirt a spike).
- **Blades:** the body is pinned on the blade's line at the very spot; it slides off slowly, one pull takes the blade out. A teleport or a lost controller moves the body along or is cut off (bladeFling), else it was shot 26 m away.
- **GRAB sign and Grip have the same reach** (0.16 m from the skin); with a shorter Grip the sign lied.
- **For the big map:** addNpc({ ..., rig: createRig(w, doll[w.name], poses), size }). At most limpMost bodies get full care at once; the others are counted more roughly.
- **Look at it:** `node tests/dollProbe.mjs` (numbers), `node tools/dollShot.mjs folder grab pull blade plaster` (pictures of the running game). Tests: tests/folkDoll.test.js.
- **Not good yet / not tried:** no headset test. The monkeys have no legs. A hand that presses a held monkey into the floor gets it up to 1 cm under. Dust and puffs only show once the weapon models are loaded.

## v90 (2026-12-26): monkeys in your hands like in the video
User on v89: "the interact with the NPCs is absolutely bad and trash ... be like a crow ... copy ... the knife and everything, and the blood". Table: docs/VIDEO_ANALYSIS_v90_copy_npc.md.
- Root cause of the knife: v89 was only tried by putting the blade into the body from the script. With a real hand it needed 1.6 m/s, and then the hit pushed the body off the blade. Always test with real hand movements: tests/v90cases.mjs, tests/folkCopy.test.js, `node tools/dollShot.mjs out stab`.
- Switches: folkStab (combat.js stabStep, doll.js sticks: the blade slides exactly as far as the hand moves along it, your own flying does not count), folkBlood (bodies.js stain, copy.js skinSpot, folk.js shader, fx.js goreMats + spray), folkHeavy, folkStay, folkReach. copy.js puts their numbers on top of v89's; all off = v89, ?mode=v27 has none.
- The user asked for the blood himself; the plaster of v89 is only there when folkBlood is off.
- At more than about 20 m/s a body slips off a knife after a second or so. No movement number changed.

## v91 (2026-12-27): your hand on the monkey, shot monkeys, no complaining
User on v90: "kind of good", but the hand goes through the monkey (picture), "ouch, ouch" is annoying, shot monkeys fly back and "become a paper", wants the thump on the ground and every sharp weapon to stick. New video: docs/VIDEO_ANALYSIS_v91_npc_hits.md.
- Root cause of the hand: the held spot of the skin sat in the MIDDLE of your hand and the fingers were always half closed, so the skin was 7-32 mm deep in the palm. Switch folkPalm (src/weapons/bodyGrip.js, grab.js, layHand in playerModel.js): the drawn palm turns to the skin, the body hangs under the palm, every finger closes until it touches the real skin (palm about 4 mm in the fur, fingers 3 mm). The fit is made when you take hold and again when the hand has turned about 11°, one small piece per picture (about 2 ms on the PC). An open hand that reaches into a monkey is drawn on its skin. No line from a hand that holds a monkey.
- Switch folkSolid (src/weapons/contact.js): a gun, a bat or a blade moved sideways pushes the monkey instead of going through it. A blade moved along its own length still goes in. The machete has a point now too.
- Switch folkQuiet (mind.js hitQuiet): nobody speaks because of a hit, a stab, a shot or a fall, also not afterwards and not the friends. Hello and a light bump stay.
- Wrist armour: the model file has cracks (21 left, 37 right), you could see through them. src/render/closeHoles.js puts lids on them when the monkey is loaded.
- Switch hitSounds (sound chat; src/weapons/hitPick.js, hitSounds.js, sounds/hits): thump of a body, an arm or leg after it, things that fall by what they are made of, a dull tick of a bullet in a body, blade in / out / stuck, a hand on clothes.
- Tests: tests/folkPalm.test.js, tests/hitSounds.test.js. Pictures: `node tools/dollShot.mjs out hold cuff`.
- Not yet: the cleaver and the axe do not stay in after a chop (the NPC chat works on it).
- No movement number changed. Tag checkpoint-before-v91.
- Later (user: "not closely"): bad guy or hero, hostages, police, more side quests.
### v91, part of the NPC chat: shot monkeys
User on v90: "when I'm shooting them, they're just like flying back and they becoming a paper". Table: docs/VIDEO_ANALYSIS_v91_npc_hits.md.
- Measured cause: the body never got thin (chest, belly, head kept at least 94 % of their standing thickness). It LOOKED like paper because every shot threw it 3 to 19 m with the arms spread, and because single shirt, collar and hair points hung on the head bone and were pulled 12 to 23 cm out into flat triangles.
- src/weapons/fall.js: muscles for the limp body. Slump, tip over (45 % away from the shot, else sideways), arms to the face, curl up, then every joint holds as it lies. Getting up is a drawn pose the body blends into joint by joint.
- Switches (all off in ?mode=v27, which has no monkeys at all): folkCollapse, folkCurl, folkSkin (dollRig.js calmSkin), folkRise, folkFlee. They reach the bodies through combat.bodies.how, set in folk.js. With how empty it is v90.
- Now: moves 0.32 m (middle), 0.66 m at most; lies after 0.84 s (middle); 96 % thickness at least; longest pulled edge 4.3 cm lying, 10 cm when held at the chest and waved hard (v90: 19). Ten bullets into a lying body move it 2 cm. Grenade at 0.9 m: 4 to 5 m.
- Look at it: `node tests/hitProbe.mjs` (OLD=1 = without), `WHO=1 GUN=ak47 node tools/dollShot.mjs out shoot` (UP=1 = getting up). Tests: tests/folkHits.test.js (LOD=1 = the far model).
- Not good yet: no legs on these monkeys, so no knees; they lie down a little faster than the video (0.9 to 1.4 s); lying bodies are lit flatly; the dust puff is cut off at the floor; untested on the headset. No movement number changed.

## v92 (2026-12-27): cleaver and axe stay in after a chop
- Switch folkChop (needs folkStab). combat.js chopStep: from 1 m/s with the edge first it goes in, 4 to 10 cm by speed (at most 12 cm against the floor), stays, comes out when the hand pulls back. A pin with p.chop runs from the handle along local -z instead of along the weapon (bodies.js root, doll.js sticks). contact.js needed no change: it skips a pinned weapon.
- Not in: slow touch, flat side, children, smash weapons. Damage as before; the axe no longer pushes the body away on such a hit.
- Pitfall: a blade that presses a body on the floor bends its joints past their limits; when it came out they sprang back and the body hopped up to 71 cm. Now chopPress (softer on the floor) and chopEase/chopSlow (joints go back slowly): at most 20 cm. Curling up again was NOT the cause.
- Look: `GUN=axe WHO=0 node tools/dollShot.mjs out chop`. Tests: tests/folkChop.test.js.
- Open: a weapon left in a body goes through the floor with its handle when the body rolls onto it; untested on the headset.

## v93 (2026-12-27): a pulled monkey no longer sticks to the hand, and the hand of v91 really shows

User on v92: "nothing has been changed ... when I'm pulling them still sticking to my hand for no reason".

Root causes (both reproduced in v92 through the VR code path):
1. Sticking: grab.js `give` glued a monkey that came on the web to the hand until Grip was squeezed once and let go. Now (switch `folkLoose`) the finger that pulled it holds it: Trigger or Grip. Let go of both and it falls. Trigger let go during the haul without Grip: it flies on past you.
2. The finger pose of v91 never reached the drawn hand: main.js asked "is the hand taken?" before "does it hold a monkey?", and a hand with a monkey counts as taken, so the kind was 'melee' = a closed fist. Now `heldKind` (bodyGrip.js) asks for the monkey first. The v91 checks had missed it because they tested the parts and not the picture.

New tool: `node tools/vrPlay.mjs outFolder scene` plays the real VR path with a pretend headset and arms that move like a person's (scenes pull, pullquick, pullgrip, grab-chest / head / arm / back, shoot, stab; env GUN, WHO, TIME, ROOT = another copy to compare with). Use it for everything the hands do, before telling the user that it works.

Measured: v92 held the pulled monkey for ever, v93 lets go with the Trigger; katana, knife and machete go in, stay and come out; one shot moves a monkey 2-3 cm on average (4 shots: 9-12 cm). Hand points inside the round body shapes: at most 25-53 mm in v93, 26-45 mm in v92 (the shapes are rounder than the drawn skin), so the difference is the open hand and the fingers, not the depth.
Unchanged on purpose: a WEAPON pulled in with the web still stays in the hand without Grip (asked the user). No movement number changed. Not tested on a headset. Tests: tests/folkLoose.test.js. Tag checkpoint-before-v93.


## v94 (2026-12-27): one web = you fly to the monkey, two webs = it flies past you, a held monkey stays upright, blood at once

User on v93: "nothing has been changed", with four BattleGlide videos (docs/VIDEO_ANALYSIS_v94_one_web_two_webs.md). Checkpoint tag checkpoint-before-v94.

- Switch **folkTwoWebs**. One web + haul: fetch.js says 'go', main.js sets sim.goTo, src/physics/goTo.js (pure) flies you there (12 m in about 0.6 s, 25 m/s at most) and stops 0.95 m in front. A building web, a wall or 2.6 s end it. This is the only thing that moves the player; swings and pulls are untouched.
- Both webs on the same monkey + haul: bodies.js toss() throws it in one arc (tossSpeed), nothing steers it afterwards. Triggers let go: past you, lands behind. Triggers held: stopped about 1.1 m in front, webs stay on, haul again. A pull NEVER puts a monkey into a hand (v93 still did while Trigger or a squeezed Grip was held). A Grip pressed within 0.25 s before it is 0.3 m away catches it.
- fall.js brace(): a monkey that was standing when you take it (hand, blade, webs) keeps itself upright with its hands up; it sinks down when its health is gone (1.4 s) or you let go. Before, it folded like a rag at the first touch, so the knife mostly missed. The arm you hold hangs loose, and held by the head everything does: with muscles there the hand sank up to 74 mm into it.
- Switch **folkSoak** (on top of folkBlood): stains start at 9.5 cm instead of 4.5 and are there after 0.2 s, more spray, muzzle flash x 1.7, smoke and sparks.
- Measured with tools/vrPlay.mjs (new scenes oneweb, twowebs, twolet, twofist, knife, shootlie, pictures from the player's eyes): pictures with a monkey stuck in the hand 0 in all three two-web scenes; four of four stabs go in and the knife stays. Hand in the body while shaken: chest 33, head 33 to 40, arm 44 mm (v92: head 31, arm 34).
- Pulled WEAPONS still stay in the hand (the user has not answered that question).

## v95 (2026-12-27): no freezes, soft pulls
User on v94: better, but "a lot of stuck"; the two-web pull and the flight to a monkey glitchy; watch the video again.
- Root causes, measured: (1) graphics programs, models and sounds were built at the first web shot, pull, grab or blood (freezes of 44–86 ms on this computer); the test mirror needs its own programs and drew the whole city a second time from anywhere; (2) the flight to a monkey started and stopped with 25–28 g and ended 0.3 m in the air; (3) a thrown monkey got its full speed in one step (45–105 g); (4) the web's end was set to the last physics step while the body was drawn further on: it shook 7–11 cm per picture.
- Switch noFreeze: src/render/warmUp.js draws everything hidden once, very small, for your eyes and for the mirror; weapons load right after the monkeys; weapon sounds start with the game; the mirror draws only within CONFIG.mirror.far (3 m), else it keeps its last picture.
- Switch smoothPull (values on top of folkTwoWebs, joined by twoWebs() in goTo.js): flight with a swelling start, softSpeed / softMin for a stop without a corner, feet end on the monkey's floor; bodies.js send + guide = a throw that swells over 0.16 s, soft stop in front while both webs are on, hangs 0.5 s, sinks; bodies.drift = web end, monkey and flying weapons are drawn at the same moment.
- Any new effect, material or model must be reachable for warmUp.js (in the scene, or in arms.later()), else it freezes the game at its first use. Check with PROF=1 and QUERY='?x=1' (mirror on, as the user plays) in tools/vrPlay.mjs.
- Tests: tests/smoothPull.test.js, helper tests/twoWebs.mjs. Numbers: docs/VIDEO_ANALYSIS_v95_smooth_pulls.md. No swing or air pull number changed. Not measured on a headset.

## v96 (2026-12-27): long blades go right through, no more jelly
User on v95: getting better; long knives should really go through and be seen on the other side; the monkeys wiggle like jelly.
- Blades, cause: the blade moved exactly as far as the arm. A push is about 40 cm, a katana 76 cm: only 9-12 cm came out behind, the handle stayed 42 cm away.
- Switch folkThrough: a blade longer than 0.3 m (katana, sword, machete) takes the body further along than the arm reaches, so one push of 40 cm brings it in up to the handle (katana 39 cm out behind, sword 29). A slow hand still moves it 1:1. Not while the other hand holds the monkey (the body cannot come towards you then: 10 cm out after 40 cm, 39 after 70) and not on the floor. When the point comes out, blood on that side too. Thrown long blades go in 62 % of the blade (was 7 cm). Short knives (19-24 cm) are shorter than a body is thick: in up to the handle, not through the chest.
- Wobble, cause (tests/v96cases.mjs): a body on a blade or in a hand swung round it like a pendulum that nothing slowed down; with one hand holding and one stabbing both pulled at it with full force: up to 7 m/s of shaking that never ended.
- Switch folkFirm: held bodies lose their turning (firmTurn) and swinging (firmCalm) quickly, joints are stiffer, the holding hand wins over the blade (firmShare, firmFast), a pushed standing monkey does not swing past (firmBend). Hand still, 1.5 s: a limb travels 24 cm (was 60-140), reversals 2-6 (was about 80). Bad cases over three monkeys: 2 of 432 (was 63).
- Tests: tests/folkThrough.test.js; pretend headset: GUN=katana node tools/vrPlay.mjs out through (or through-held). No movement number changed. Not tried on a headset.

## v97 (2026-12-28): lying monkeys come smoothly, calm blades, thrown knives go in
User on v96, three videos: pulling a lying monkey is held up, the katana is glitchy and laggy, a thrown knife did not go in. "I want it to be perfect."
- Switch folkLift (value joined by twoWebs() in goTo.js): the brake of a lying body (fall.js calm, rest3) works only on the floor; stop() also ends the curl; bodies.js send starts from the speed the body has and a further tug keeps the time that is left. Lying = standing: 0.68 / 1.01 / 1.46 s for 8 / 15 / 25 m.
- Switch bladeSmooth: bodies.drift → withHand draws a held or stabbed body where the hand is now (jumps 5 → 1.1 mm per picture); no swing trail, no cut flash while a blade is in; stab angle wider for limp or held bodies (steadyAlong); after the other hand lets go, the offset from the blade fades (steadyIn; p.aside in doll.js), it had snapped at 13.5 m/s. A speed limit on that correction does not work: the solver turns every correction into speed. Your own flight pushes the blade in (steadyFly).
- Switch throwDeep: thrown short blades go in 92 % from the point of contact (throwIn); combat.js inside() moves a graze into the body (throwSit).
- Tests: tests/folkPerfect.test.js; scenes liestab, flystab, throw and LIE=1 TUGS=3 twowebs in tools/vrPlay.mjs. docs/VIDEO_ANALYSIS_v97_lying_pull_katana_throw.md. No movement number changed. Not tried on a headset.
- Pitfall: these files have very long lines; a // comment in the middle of one switches off all code after it.

## v98 (2026-12-28): attach in every direction, a living pull, sounds
User on v97: better; add sounds; one-web attach only works when looking, make it 360; the pull looks robotic, copy the videos. docs/VIDEO_ANALYSIS_v98_attach_and_pull.md, probe tests/v98cases.mjs, tests/webAround.test.js.
- Switch webAround (fetch.js coneTo / sideways, goTo.js steep, main.js 'go'): a hand may point 17 degrees beside a monkey you do not see (7 when you see it); the hand buzzes softly when it has one you do not see. A web aimed clearly over a monkey stays a building web. A yank to any side counts; what your own turning does to the hand does not (measured round the head). You can go straight up or down to a monkey and out of a swing (the other hand's building web is let go).
- Switch folkAlive (fall.js fling / alive, doll.js yank, bodies.js send / guide): the pulled body is a pendulum that feels its own speeding up and slowing down, the arms miss the first yank and trail, then wave until they calm down; one turn at the yank; the flight time differs by 7 %. Where it ends is unchanged. Pitfall: weak muscles and the upright hold turn every correction into speed; without swayStill and swayJoint it shakes like jelly, and turning it a little each step adds up to 900 degrees per second.
- Switch pullSounds (hitPick.js, hitSounds.js, sounds/build-pull.cjs): web on clothes, yank, body flying past, your flight, a blade sliding on inside; slow stabs are louder. Fixed: with empty hands the sounds of taking hold and of a limb that follows never played (inGame.js did not update the sounds then). Made from our own recordings; nobody has listened to them yet.
- With several monkeys together, a hand that points between them takes the nearest to the line. No swing or air pull number changed. Tag checkpoint-before-v98.

## v99 (2026-12-29): natural landing, loose bodies, monkeys notice you
- User on v98: landing at a monkey is "like a rocket", bodies do not jiggle at all (wanted: some, not jelly), monkeys run away and never look.
- Switches `landNatural` (src/physics/goTo.js land()), `folkSwing` (src/weapons/fall.js JIG: a damped spring that shifts the aimed pose, joints stay firm), `folkNotice` (src/weapons/notice.js, pure; drawn through pose.act in dollRig.js: two-bone arm, nod, tilt). All off in ?mode=v27.
- Loose = the POSE swings, the joints stay firm. Making joints weak is what made jelly (v95). Swinging is off while a blade is in the body.
- Being pulled makes a monkey cross only 4-8 s (hurt: still 25-45 s); a gentle hand ends it. No monkey speaks because of a hit.
- Tests: tests/folkNotice.test.js, probe tests/v99cases.mjs, scenes `meet` (WAY=land, CROSS=1), blind, alive in tools/vrPlay.mjs. LIMIT=ms ends a stuck scene earlier. Loading takes about 40 s on this computer, so play at most two scenes at once.
- No swing or air pull number changed.

## v100 (2026-12-29): pull and flight to a monkey, no repeated words, both marks as one ring
- Video and numbers: docs/VIDEO_ANALYSIS_v100_pull_and_flight.md. Tag checkpoint-before-v100.
- Switches: pullTrue (fetch.js swing / eyes, bodies.js), goQuick (goTo.js land), folkVary (mind.js bump, notice.js poke, meet.js), markTwin (aimMark.js together).
- Never hang the stop of a pulled monkey on the hands again: raised hands kept it over the head.
- Never start a new throw while a monkey is arriving, and keep S.seen fresh then, or it stops half way.
- Probe: tests/v100cases.mjs (up = hands go up). VR: LIE=1 TUGS=4 RAISE=0.8 FAR=8 tools/vrPlay.mjs twowebs, FAR=12 oneweb.  Pokes: POKE=1 tools/vrPlay.mjs meet.
- No swing, air pull or Gorilla number changed. Not tested on a headset.

## v101 (2026-12-29): calm two-web pull, even flight, a small pull on you in the air

User on v100 (video): the flight is "super fast and then just like slowing down", a tiny glitch in the pull, and in the air the pull should bring them closer too.
- Root causes: the hang in front of you ended by itself after 0.5 s (sendHang), so the monkey dropped and rolled over with both webs on; the throw was aimed beside the hands, not beside the head; the flight had a high top speed and a long soft end.
- Switches pullHold (bodies.js guide / face / setDown, fetch.js), goEven (values over goQuick), airTug (goTo.js startTug / tugStep, run in step.js, started in main.js).
- Numbers (tests/v101cases.mjs, 4 / 8 / 15 m, standing and lying): held 3 s: upright 1.0, looks at you within 2 degrees, does not sink; let go: on its feet after 0.54 s; let go on the way: nearest part 0.87 to 1.01 m from the eyes (v100: 0.48 to 0.85).
- Flight 10 m: 0.67 to 0.80 s, top 22.3 to 15.8 m/s, stop 11.1 to 9.0 g (v99: 0.92 s, "too slow").
- Pretend headset, 6 m up, 12 m away: you come 2.3 m closer; the monkey stops 1 m in front of you while you fall.
- Hurt (hp under 35) or more than 1.1 m over the floor: it drops as before when you let go.
- Pitfall: a // comment in the middle of one of the long lines switched off the braking behind it; the monkey flew past. Use /* */ there. And inGame.js passes the fetch events on: a new argument must be added there too.
- tools/vrPlay.mjs: AIR=m (you are in the air when you yank), DOWN=1 (let go of both webs at the end).
- No swing, air pull or hand-walking number changed. Not tested on a headset.

## v102 (2026-12-29): blades come out smoothly, softer shooting

User on v101: "got much better"; pulling is done. Wants the knife smoother when it comes out, shooting smoother, then all NPC behaviour on every NPC of the big map.
- Switches bladeFlow (doll.js sticks, combat.js stabStep) and shotFlow (src/weapons/kick.js, fx.js flash, fall.js hitsIn).
- Numbers (tests/v102cases.mjs; V101=1 = before; biggest change of the chest's speed from picture to picture, pulled out in 0.25 s): katana 3.63 to 1.07 m/s, sword 2.10 to 0.87; thrown away with 4.43 to 2.42 m/s. Depth unchanged (katana 0.66 m).
- Stabbed again by itself after coming out: knives in 4 of 6 cases, now never.
- Gun kick: at most 56 % of it in one picture (was 100 %). Bullet jolt: biggest step of the head 1.69 to 0.52 m/s, moves as far as before.
- Pitfall: anything that changes a body's speed must run at the START of doll.js tiny(); later in the step the speed is worked out again from the way and the change is lost (hitsIn).
- No movement number changed. Not tested on a headset.

## v103 (2026-12-29): the gun flash goes out again

User on v102: "its ok, there is a glitch with the fire effect on the wepons. its shows the fire event when its not shootinh."
- Root cause (a bug of v102): the option `flash` (how long the flash lasts) had the same name as a picture counter inside update() in fx.js, so the flash of the first shot stayed on for good. The option is `flashFor` inside now.
- Test: tests/v103.test.js, every gun: no flash before a shot, one while shooting, none afterwards (fails with the v102 code). It uses vendor/three-0.170.0.module.min.js (from the city branch), so effects can be tested in Node.
- Pitfall: the same kind of bug as in fetch.js (`free`): never give an option the name of something inside the function.
- No movement number changed. Not tested on a headset.
- Next: all chats hunt bugs in their own part, then a release that starts in the big city.

## Big city: real monkeys (2026-12-29, branch claude/city-map-ad8d20, NOT in the live game)

Every monkey of the big city can do what the three test monkeys of v88 to v102 can. Open with `?map=big` (`&at=Park meadow` = start there, `&real=off` = without the real bodies, to compare). Without `?map=big` the game is as on main; `?mode=v27` ignores it; city.html stays.
- src/city/inGame.js = the city as a world for the game (grid, ground, webs, cars, portals). src/city/crowdPool.js = takes the nearest monkeys (at most 8 within 9 m, up to 6 more where hands, guns, webs or thrown things point) over from the crowd and gives them back; crowdChoose.js = who (pure, tested, all numbers in POOL).
- `o.real`: 0 crowd, 1 real body but the crowd still leads it, 2 on its own (touched, hurt, greeted), 3 away for 20 s (fell into the water, or too many). Hurt or lying: keeps its body while you see it and 15 s more; over 75 m away it goes back.
- Skeletons of all 12 looks: assets/npcs/city-doll.json, made by tools/cityDoll.mjs (never edit by hand). Drawing: the crowd's own models and poses, so nothing jumps.
- combat.js asks the grid for near boxes when the world has one, bodies / blood / shells use the real ground height, mind.js remembers by the monkey's own number (`who`), not by name.
- Never add a loop over all boxes to combat.js, and never use y = 0 as the floor there.
- Check with tools/vrPlay.mjs: QUERY='?map=big' LOOK=hipster AT=160,8.5,0 and any scene, or swap / life / kid / lake / looks / tour; PROF=1 busy (STREET=1 = sidewalk).
- Numbers (computer, not a headset), mid / 95 % / longest picture: park 9.4 / 11.8 / 37 ms without real monkeys, 11 / 12.5 / 23 ms with 6; sidewalk 10.6 / 13.5 / 56 ms without, 12.0 / 14.5 / 23 ms with 4. (The longest ones without are one late texture upload.) Draw calls about +3, triangles the same (400k to 580k, over the 200k to 300k of the brief). No new shader and no picture over 30 ms at the first shot or stab.
- Not done: monkeys riding the train and the fair stay crowd only; a builder in an excavator falls down inside the cab; a pulled or hurt monkey that walks back takes the straight way (it stops at edges and water, but does not plan a path).


## Menu: bugs fixed, also in the big city (2026-12-29, branch claude/fix-menu, not published)
Only bugs, nothing new, no movement number changed.
- **Wrong map in the big city**: grey ground, no park, no sea, wrong colours. Now `src/ui/bigCity.js` (pure) takes everything from the plan the city is built from (layout, parkPlan, harborPlan, railPlan, lobby/plan). main.js did not have to change: `createWorldPicture` without a city hands back `{ plan }`, menu.js loads it and calls `setWorld(map, plan)`. When the city's plan changes, the map changes with it.
- **The game stood still while the picture was made** (about 0.4 s on the computer, all in one go). Now `picture.work()` draws at most 16 parts or 2 ms in every picture of the game; until it is done the map fills up while you look. The browser only notes what is drawn on a canvas and paints it when it is first used: without `now()` the first opening of the board still took 0.4 s. Never draw it in one go again. `drawOrder` no longer compares every house with every other one.
- **Blurry close up**: 2.2 km do not fit sharply into one picture. The part you look at is drawn again in pieces of 128 m (`want`, at most 20 are kept).
- **Heights**: a mark knows the ground at its own place (`foot`); the beam used the floor under your feet. In the lobby (200 m under the city) no arrow, no beam, "Find me" shows the start and says that you are in the lobby. "Start" is the roof you come up to (it was the lobby's place, in the middle of the park). Out on a bridge past the picture you are at its edge.
- **Names** were cut off at the edge of the map, lay under the buttons or on the Start star (`nameSpot`).
- **The gun in your hand fired when you pressed X** (Trigger still down while the board falls: 13 Uzi bullets), or when your hand slipped off the board. A Trigger pressed on the board belongs to it until it is let go (`triggerIsOurs`).
- A slider that is held while the controller loses its connection is saved. A long message can not be wider than the board.
- Tests: `tests/menuBigCity.test.js`.
- Do not name anything `ground` in PLAN: `city.ground` is the list of painted things of the test city.


## Player monkey bug hunt (12-29, branch claude/fix-player, from a5b701b; drawing + microphone only, no movement number changed)
Fixed (armIK.js, playerModel.js, voice/mic.js; tests/armIK.test.js, tests/mic.test.js):
- Elbow jumped to the other side in 1-2 pictures (hand up at the face, or hanging back): the bend direction was one fixed line, undefined when the arm points along it. Now `elbowDir` carries it round with the arm. Never go back to a fixed pole.
- Forearm and wrist armour spun round in one picture when the hand turned past half a turn: `rollWith` remembers the roll.
- Looking straight down you saw into the hollow body and the floor through it: the body leans back from under your eyes (LEAN, only from 30 degrees down on).
- Looking past straight down / up turned the body half round: `bodyYaw` uses the top of the head there.
- Controller lost or asleep: the arm vanished, left a cut-off shoulder, and its web kept an old start point. Now the arm hangs relaxed and swings back when the controller returns; a hand that holds something stays put.
- Microphone mouth stayed shut after the headset was taken off and on: the sound is woken once a second.
Seen in other files, NOT changed: xr.js leaves trigger / grip / "just pressed" flags as they were when a controller disconnects; city/inGame.js lights the monkey white at sunset too (brightness is right, colour is not); no mirror in the big city.
Left: with the wrist closer than ~12 cm to your own shoulder joint the elbow still turns fast.


## v104: the big map release (2026-12-30)
Asked for: "make me a link with the map, which means I will spawn in the map everything, just like a big release".
- Switch `bigMap`: the game starts in the big city on the start roof (portals lead to the lobby and back). `?map=test` = the old test city, `?mode=v27` = as always, `?at=Park meadow` = another start (src/city/places.js). Pretend headset and picture tools use the test city unless told otherwise (QUERY='?map=big').
- Joined: map branch, fixes of the weapons, sound, model, menu and player monkey chats. No movement number changed.
- Download until you can move 36 -> 21 MB: the crowd is packed (assets/city/npcs.bin, tools/packNpcs.mjs, 33 -> 15 MB, exactly the same data), the 15 MB of the mall load on the first visit of the lobby. Big files carry a mark of their contents (src/marks.js, written by tools/stamp.mjs); sw.js keeps them, so they are downloaded once.
- Memory while the city is built about 1900 -> 930 MB: houses and towers pack their lists after every 8 buildings (`tidy` in src/city/world.js). Building is faster too (kit.js `vert`, npcSim.js, lobby/bake.js); the city came out identical before `tidy`. After ANY change of the city run `node --max-old-space-size=7000 tools/bakeCity.mjs` (else the slow searches run at every start and need over 4 GB).
- src/city/pace.js: when more than 40 % of the pictures come late in the headset for 3 s, small details are shown from less far away (never under 0.45, never back up).
- City sounds play in the game (cars, trains, water, building sites); surfaces sound like what they are.
- Fixed: "Building site" start stood in a wall, "Shopping street" start on the road; sun light on your monkey was white at sunset; a controller that went away kept its button pressed.
- Name on the start page: Swonkey (user's decision of 12-29).
- Per view 260,000-480,000 triangles and 115-148 draw calls (goal was 200,000-300,000 and 150). NOT tested on a Quest: loading time, memory and frame rate there are unknown.
- Tests: tests/npcPack.test.js, tests/cityPace.test.js.
## Bug hunt in the models (2026-12-30, branch claude/fix-models, from a5b701b, not in the live game)
- Causes: the wizard hat was a closed shape turned inside out; round ends of short tubes folded back into themselves (tails, watch strap, banana hat); two surfaces less than 0.25 mm apart flicker (pencil, rocket launcher, mushroom, bunny ears). Fixed in tools/weapons/kit.py, glb.py and the shapes.
- Light copies of the mall (cosmetics-far.bin): the same share of triangles for every model made thin things fall apart (gold chain: 36 % holes) and mixed the colours of stripes (scarf, medal, party hat; the traffic cone lost its white bands). tools/cosmeticsFar.py now keeps the points where two colours meet, measures holes and colours of each copy and spends a fixed number of triangles where they help most; very thin things get both sides drawn in the farthest copy.
- All 100 together: level 1 96,047 -> 109,706 triangles, level 2 24,210 -> 28,181; file 3.55 -> 4.11 MB. The limit is the budget in LEVELS (tests/cityLobby.test.js allows 35 % and 9 % of the full models).
- In Blender's Decimate a point with weight 0 is never moved (weight 1 = free): use the group inverted.
- Check with tools/cosmetics/look.py (holes, flicker) and tests/modelFaults.test.js. Look at the stripes by eye in the mall after every rebuild.
- Left: from more than 8 m away small stripes and patterns are coarse (party hat, scarf, medal ribbon, popcorn, beanie, flower crown).
- main holds this release as ONE commit without Jungle-City.html and Jungle-City-Island.html (standalone pages, 740 MB of old copies in the history). The full history is in the local branch claude/map-release. Other chats: start new branches from main, do not merge the old map branch again.

## v105: the user's first Quest check of the big map (2026-12-30)
He saw: 40 pictures a second while swinging, start in the city instead of the lobby, shop buttons dead, "I'm in the wall" in the mirror, flickering and see-through walls, builders' tools gone or stuck to them, no way out of the water, long loading, low quality, the web takes the monkey behind, hitboxes wrong. All found on the computer, NOT checked on a headset.
- Speed: only what is near you is worked on every picture (view.update 7-8 -> about 3 ms here), 72 Hz asked for (`frameRate`), nothing in the still city is worked out again.
- Hands (switch `trueTouch`): src/physics/skin.js = a hand meets the triangles that are really drawn, from the side you see them; src/city/touch.js chooses what counts. Before, 54 % of touches were wrong (boxes). Your body, head and all webs still use the boxes, no movement number changed. Boxes 0.3 m smaller stay behind as a net. About 0.09 ms per hand and cast, up to 26 ms at the first touch of a new part.
- Towers and domes have finer boxes (steps in the air 2,986 -> 271). Baked again.
- See-through: far cells draw both sides. Flicker: trims and details lie a hair in front of the wall (polygon offset 2 / 4; more made it worse), painted lines `LIFT` in src/island/material.js. It is small: better at most, not gone everywhere.
- Lobby: start in front of the mall, looking at it (`startFacing` in src/xrFrame.js turns the tracking space). src/city/lobby/shopHands.js: touch a button or point + Trigger. The mirror shows your real monkey, with your arms, your voice and what you bought (src/render/playerWear.js).
- Builders (switch `workTools`): src/island/fallenTools.js makes one more pose per tool in which it lies on the ground; the workplace stays (o.drop), a driver flies out of the digger; about 4 s after he is well he walks back and works on.
- Web at monkeys (switch `webFront`): the nearer one counts more. The sign says FLY THERE for one web, PULL only for both.
- Water: you walk on it (`floor` in src/city/inGame.js) until swimming comes.
- Loading: every start downloaded all ~240 files again, one after the other. Now every .js file has a mark of its contents (tools/stamp.mjs), sw.js keeps it, and everything is asked for at once (modulepreload). Pictures are painted in a worker (src/city/paintWorker.js). Building the city itself still takes about 7 s on the computer, more on a Quest.
- Sharper: `framebufferScale` 0.9 -> 1; src/city/pace.js first takes away points of the picture (0.9, 0.8), only then details.
- Left for the next map, as he said: train and buildings higher.
- tools/vrPlay.mjs: scene `js` with JS=file = your own scene; `&turns=1` = a headset whose space can be turned; K.V.hz = 24 lets waiting pass quicker. Only one K.to at a time.
- Tests: tests/v105.test.js.

## v106: loading (2026-12-30)
User on v105: 3 minutes and still loading. Not reproduced as a hang; on the computer slowed down to a fifth a start took 77 s, nearly all of it working out 8.7 million corner points of the city, and the game then held 2.1 GB (a likely reason for the headset to crawl; not proven).
- Switch `readyCity`: the finished city comes from two files. src/city/ready.js (pure) packs and opens them, tools/packCity.mjs writes them (tools/bakeCity.mjs calls it), src/city/readyWorker.js unpacks beside the main program. `?build=1` = built by the headset as before; it also happens by itself when the files do not come.
- assets/city/city.bin (12 MB): all seen from afar, solid boxes, places, lamps, sun heights, light of the lobby, the street network of the cars (src/city/tie.js: things that point at each other, as text). assets/city/near.bin (7 MB): the small details, one piece per 80 m cell, unpacked within 150 m of you, forgotten beyond 230 m (src/city/nearCells.js). At 30 m/s they were late in 3 of 200 moments.
- What lives (cars, trains, monkeys, shops, water) is still made at the start by the same steps as before, with a builder that draws nothing (STORED in ready.js names the steps that are skipped).
- Pictures and clouds are painted in the worker; places of the monkeys are linked only when somebody walks there; beachEdge looks outwards from the nearest point.
- Same slowed-down computer: 77 -> 24 s (about 4 s of it is the test browser). Full speed: city 12.7 -> 6.4 s. Memory 2125 -> 816 MB. First start downloads about 40 MB (was 21); then the files stay on the headset until they change.
- After ANY change of the city: node --max-old-space-size=7000 tools/bakeCity.mjs, then tools/stamp.mjs. tests/readyCity.test.js fails when the files are old.
- NOT measured on a Quest.

## v107: endless loading (2026-12-30)
User on v106: 10 minutes and still loading. Root cause (reproduced): since v105 sw.js listed the whole store (`c.keys()`) for every one of ~240 marked files. In a new test browser sw.js is not in charge at the first start, so the tests never saw it. With sw.js in charge and an EMPTY store it had not loaded after 60 s, with 9,000 old files (a headset that had every version) nothing came at all.
- sw.js rewritten: never lists the store while loading; new store `swonkey-2`; old files go 20 s after the game runs (message `tidy` from src/main.js). The mark in the addresses is `?k=` now, not `?h=`: so a stuck headset, where the old sw.js still answers, does not run into the slow part either.
- The same browser with the old sw.js and 9,000 old files: starts in 9.3 s, refresh 8.1 s.
- index.html shows how many files are here, the seconds and any problem in words; after 60 s (or on a problem) a button "Press here to repair" throws away what is kept and loads again.
- ALWAYS try loading with an old, full browser too, not only a new one: the test program fills the store, installs the sw.js of the version before, then opens the new one (tests/keptFiles.test.js covers the rules of sw.js).

## v108: slow internet (2026-12-30)
Checking v107 on the live link showed the second half of the endless loading: the user's line brought only 0.1-0.24 MB per second that day (every site), and the game asked for about 40 MB at once, city.bin sharing the line with the monkeys and the mall.
- Needed before you play: 40 -> 8.3 MB. city.bin 12 -> 4.2 MB (trims are now mid.bin, streamed like near.bin; streets of the cars stored as bends, nearly all 0; lamps painted by the worker), baked.js (1.7 MB) only when the headset builds the city itself (loadBaked in src/city/bake.js).
- src/turns.js: everything else waits until the game runs (turns.open() in main.js), then one after the other: trims, mall, details, people. New big downloads must go through inTurn(name, ...).
- The loading screen counts MB; a download with no byte for 25 s is started again.
- Server that sends 0.2 MB per second: playing after 55 s. The rest (about 41 MB) then takes 3-4 more minutes at that speed: first the houses' trims, then the mall, then details, monkeys last. All only the first time.

## v109: helper programs from kept files (2026-12-30)
On the live link the fifth opening took 29 s: a module worker cannot use the page's import map, so its ~25 files were asked from the network at every start and waited behind the big background downloads. src/markedWorker.js reads them by their marked addresses (kept on the headset) and joins them with blob addresses. A file used by a worker must not use import.meta.url. From the second opening on only index.html comes from the network before you play: 2.9 s on the computer (first 6.6 s). Always look at more than one refresh, and at what is asked from the network each time.

## v110: no waiting for a stalling line (2026-12-30)
One opening in five on the live link took 54 s: the page's own address waited for the network (everything else was kept). sw.js now waits 4 s (PATIENCE) and then shows the kept copy of that very address; the answer is kept for the next time. A new link (?v=N) was never kept, so it always comes from the network. With a completely dead line the game starts in 7 s.

## v111: lobby, mall, speed and sharpness (2026-12-30)
User on v110: loading works; holes you see through, stuck in the mall, hands throw you, pushed down by nothing, dark monkey in the mirror, slide does not slide, floating walls, lag, low quality.
- Switch `trueBody`: body and head meet what is drawn (bodyOverlap / bodyCast in src/physics/skin.js, rules in solidAs of src/city/touch.js), not rough boxes. 26,700 test flights in the lobby: stopped by nothing 15.7 % of the stops before, 0 after. The head now really stops at boards on a trunk.
- Switch `handCalm`: a hand that was held up no longer saves the way up and pulls it at once (gorilla.js; handSaveUp 3 cm). Jerks 47 -> 17 in 12 minutes of simulated running, throws off tree trunks 38 -> 16 of 150.
- Switch `lobbyPlay`: src/city/lobby/ride.js was never connected in VR before; slides 7.7-8.6 m/s, trampolines 2.4 m.
- Holes: closed shops in the mall had no floor at all; grass was missing behind the shops; walls ended above the grass; hollow roofs; the lobby is drawn from both sides now. In the city every kerb, gutter and street corner is a thin triangle and so was only drawn near you: from above you saw the sky beside every street. One plate under each block (UNDER in roads.js).
- Mirror: the lobby has its own sun that shines on your face there.
- Sharpness: pace.js only ever went DOWN, also because of the slow minute while files still arrive, so the picture stayed poor for good. Now loading does not count, it comes back step by step, and less sharpness that does not help is taken back. framebufferCity 1.2, starts at 0.9 of it; foveationCity 0.6.
- Speed (processor slowed down 4 times, ms per picture): lobby 19.5 -> 7.6, mall 21.9 -> 9.4 (limit at 72 Hz: 13.9). City only a little (still about 22 with waiting included): what is left is spread over many small parts (far crowd every second picture, one way search per picture, hidden things need no place in the world).
- Never put big tables as constants into the shader: 149 pictures in 9 s instead of 200 in 3 s. They go as flat number lists.
- Not done, at the user's word later: new spawn with a computer, multiplayer, bad guys, money. The canyon with the bridges was not rebuilt. Two of 1,934 throws at 24 m/s still get out through the edge of the mall's dome.
- NOT measured on a Quest.

## v112: the monkey in the mirror (2026-12-30)
User on v111: he is still dark. The mirror light of v111 faded in slowly and only near the glass. The monkey behind the glass now has his own steady light in src/render/playerWear.js (his paint x 1.1 to 1.5), not the room's lights; the room's sun no longer turns at the mirror. Drawing only. Tag checkpoint-before-v112.

## v113: water and body height (2027-01-01)
User on v112: the water has disappeared; the body is too high or in the ground.
- Water: my plate of v111 under every block (y -0.30) also lay under the park and covered its lakes (y -0.45). Under the park it is now a sand plate at -2.2, below the beds; it also closes the sky gaps along the shores seen from far away. After changing the ground ALWAYS look at the lakes.
- Switch `bodyFit` (src/physics/bodyFit.js, pure): the height was the highest the head had ever been, so a headset put on from above made you tall for good: hands inside the floor, pushed up. Now a height counts after 0.5 s, comes down softly within about 25 s, and is measured again when the headset moves its floor. Bent down, the eyes stay at least 25 cm over the ground (they went into it). Standing straight: exactly as before.
- NOT tested on a Quest.

## v114: Gorilla hands on walls (2027-01-01)
User: wall climb, wall run, getting up without webs "just glitches me out"; look at Gorilla Tag videos; must go well with the webs. Notes docs/VIDEO_ANALYSIS_v114_gorilla_walls.md.
Root causes (a simulated person with the arm moves of the videos):
1. There is no wall in the room, so the real hand goes some cm into it, and that pushed you off: 2 cm deep climbing worked 37 of 40 times, 5 cm 6, 8 cm 0. Wall run 0 of 40.
2. A hand that merely still touched multiplied your speed by 1.5 in every picture (1 -> 9 m/s in 0.1 s). Also in the code before.
3. On real house fronts: reaching up under a ledge pushed you down; the side of a pillar threw a wall runner back; every wall touch multiplied the whole speed.
4. Out of a swing (over 9 m/s) hands did nothing at walls; a hand already inside a wall never took hold.
Switch `wallHands` (src/physics/wallHand.js + gorilla.js, values in CONFIG.featureValues.wallHands): a press holds, a real shove (> 1.4 m/s and 12 cm) jumps off, a hand drawn back lets go at once, going up a wall slides, strokes at speed keep the speed and lift you (up to 5 m/s).
Real house walls, 38 spots, before -> after: climb over 4 m 0 -> 31, wall run over 12 m 0 -> 23 (most others run out of wall), swing into wall run loses 2.9 -> 1.5 m, fly at a wall + catch + climb 2 -> 30. Tree trunks in the lobby, clean climbs 1 -> 29 of 150. Running on the floor as before; lobby jerks over 20 cm 5 -> 0.
All this starts 0.35 s after the last web (wallAfterWeb): without that delay it changed the approved swing beside walls (the suite found it).
The 12-10 hands stay exactly as they were with the switch off (tests/gorilla1210.test.js). Web swing and pull numbers unchanged. NOT tested on a Quest.

## v115: two Quest videos + "blurry while swinging" (2027-01-02)
Videos of v113 (5 s and 14 s, 480x480): the stone foot of the portal on the start roof flickers through the wooden deck; a child stands on the lake, one swipe throws him about 15 m, he lies there stiff as if floating. Plus: while swinging the picture gets blurry (60-68 FPS).
- Blur: src/city/pace.js lowered the sharpness first (down to 0.84 of the headset's own) and then the foveation went to 1. Now details go first, the picture never gets less sharp than the headset itself (test), foveationCity is always 0.5.
- Speed while flying (processor slowed down 3 times, same flight): middle frame 30.6 -> 24.8 ms, the slow ones 49 -> 36. The crowd planned new walks for whole groups while you flew past (npcSim.js FLY), far monkeys think half as often then, cars over 240 m away (was 380) drive in slow motion.
- Flicker: src/city/settle.js (build step, stored in city.bin) finds placed models whose foot lies in exactly the same height as the floor under it and lifts them 2 cm; tests/bigCity.test.js keeps it so. Found: the portal at 7 places, flower beds, a stair hut. src/island/unflicker.js only ever looked at the city's own surfaces.
- Monkeys: children can not be knocked over, thrown or sent at all any more (guards in combat.js flop, bodies.js flop / collapse / toss / send); a swipe is ONE blow (it was added again in every picture while the arm touched, up to 18 m/s), a grown-up lands about 5 m away instead of 8-9; nobody walks or is pushed onto water (bodies.wet, set by crowdPool.js); the shadow under a lying body is as big as the body and no longer hidden in the grass.
- No movement number changed. NOT tested on a Quest.

## v116: less sticky hands, Ben and Lulu, sharper (2027-01-02)
User on v115: Gorilla movement way too sticky; the two kids (Ben, Lulu = kid_cap, girl_bow) can not be hit or grabbed and fold up when shot; still a bit blurry.
- Hands (wallHand.js, values wallHands): a press is only held for 7 cm (14 cm in a stroke), beyond that it pushes you off as in Gorilla Tag; resting hands hold 0.45 s and then slide down (1 m after 1.0 s; before: never), Grip holds for real; a gentle push of 1.2 m/s takes you off (before: nothing happened); a hand inside a wall takes hold only when it moves into it. Climbing and wall running as in v114 (climb 31, run 23, catch and climb 28 of 38; flat wall 40 of 40 at every depth).
- wallBit 0.08 is the smallest value with which wall running works at every depth: 0.06 fails for deep arms.
- Kids: a real body like everybody (limps): fall, are grabbed, pulled, thrown, get up. NO wounds: no health lost, no blood, no blade goes in (my choice, told the user). The squash (duck) is gone.
- Picture: textureSharp { aniso 8, bias -0.6 }, foveationCity 0.25, the lowest sharpness is 0.92 x 1.2 = 110 % of the headset's own; the wrist display shows "sharp N %  details N %".
- Swing and pull numbers unchanged. NOT tested on a Quest.
- Switch `rocketJump` (src/physics/blast.js, pure; the user's wish): the bazooka at the floor or a wall throws you away from the explosion, at least 86 % up, 15 m/s right beside it (6.4 m high in the pretend headset), nothing from 6.5 m on, over 0.09 s; a fall is caught, never faster than 20 m/s, a wall in between protects, hands on the floor do not stop it. Only the rocket launcher, no other explosion.

## v117: circles in the big city, small places, monkeys feel each other, far city (2027-01-03)
User on v116: hands better; circle motion lost; hard to control in small places; crosshairs hard to see and jumpy, webs reach farther; the held monkey should touch others; things float and look unfinished until you come closer; empty places in the mall and a body that bounces there (the two videos they mentioned did not arrive: the newest in Downloads are of 2027-01-01).
- Circles: the towers make webs of 50-60 m (the old street 25): only 14 of 99 tries got right round. Switch `circleLong`: a web over 22 m that you HOLD for 0.9 s winds in up to 2.2 times as fast and may get a bit tighter: 30 of 99 right round, 71 half or more (was 44). Quick swings and short webs as before. A 75 m web is one giant swing, winding does not change that. Probe circ.mjs is in the notes of the chat only; test tests/v117.test.js.
- Small places: switch `smallPlace`: a roof within 24 m above you = the web pulls 60 % less, hardly winds in and takes the bounce out. In the mall 21 % of held webs went up and down 6 times or more, now 7 % (from the floor 12 -> 2 %). That was the bouncing body.
- Crosshair: bigger (0.0165), stronger outline, glides to a new spot, swells when it catches an edge. webMaxRangeCity 100 (70 elsewhere).
- Mall: the corridor behind the shops and the rooms of the two closed shops are solid now, the shop roofs go on to the outer wall (you fell in there). New kind of box lobby_full = solid as it is.
- Switch `folkBump` (src/weapons/bump.js, pure): held, thrown and falling monkeys push the others, over 3.2 m/s they knock them over; two never stand in each other; a push goes on to the next one.
- Far city: belts of walls over 0.5 m stay in the far picture (world.js finish), trees and things reach 460 m (was 300), details never shrink under 72 % (pace.js; v115 let them go down to 45 %), what comes near grows out of the walls in half a second (view.js appear, uniform rise). 11 % more triangles.
- NOT tested on a Quest.

## v118: the body no longer bounces in the mall (2027-01-03)
User on v117: still bouncing (v117 had calmed only webs under the low roof, which was another thing).
- Root cause, a bug of v111 (trueBody): a drawn surface counts for the body up to ROOM (6 cm) outside its box, but bodyBoxes (src/physics/skin.js) looked for the box only where the body already touched it. In the mall the drawn floor lies 2-5 cm over its box: you sank into the box, then the drawn floor was found and popped you up by up to 5 cm, over and over. 69 of 70 places downstairs, also at the mirror; only while no hand was on the floor, that is why the earlier tests (hands resting) did not see it.
- Fix: the boxes are looked for with the same margin. tests/v118.test.js. Always test standing with the hands in the AIR too.
- NOT tested on a Quest.
