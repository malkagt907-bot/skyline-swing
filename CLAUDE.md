# VR WEB SWINGER — Project Brief (working title: "Skyline Swing")

> Paste this whole file into Claude Code as the first message, then save it in the project root as `CLAUDE.md`
> so every future session already knows the game. After each change, update the "Current state" section at the bottom.

---

## 0. Instructions to Claude Code (read first)

You are building a single-player VR game for **Meta Quest 3S**, running in the **Quest Browser via WebXR + Three.js**.
You cannot wear a headset, so:
- Write the physics as **pure, testable functions** (no Three.js/DOM inside them) and unit-test them with Node.
- Provide a **desktop debug mode** (mouse/keyboard simulating two hands) so you can run the game headless or in a normal browser.
- Tell me exactly how to test on the headset, and ask me what felt wrong. I will playtest and report "feel" (too floaty, too fast, nausea, etc.).
- Keep every tunable number in ONE file (`src/config.js`) so I can say "make swing stronger" and you change one value.
- Keep files small and modular. Do NOT rewrite or re-read whole files when a small edit will do. Keep this brief and `NOTES.md` as the memory of decisions.
- Start with the smallest playable slice (Milestone 1), get it working, then move on. Do not build everything at once.

---

## 1. The idea in one paragraph

A single-player VR open-world city sandbox. You move **like Gorilla Tag** (no thumbstick walking — you push off the ground, walls and rooftops with your hands to run, jump and climb), and you have **Spider-Man style web powers** (shoot webs from either hand onto buildings, swing like a pendulum, or reel yourself toward the anchor). The city looks realistic-ish but stylized (clean low-poly, colorful, readable), built for standalone Quest performance. The reference for the web-swinging feel is the Quest game **BattleGlide** (open-world superhero sandbox, single-player) — but **only the web-swinging/movement part**. No combat, no enemies, no multiplayer.

The special thing: combining Gorilla-Tag hand-pushing with web-swinging in one movement system, so the player can chain: push off a roof → web a tower → swing → release → hand-slide along a wall → web again.

**Anti-goals (would make this a failure even if it "works"):**
- Floaty, weightless movement. Motion must feel physical and weighty.
- Making people motion sick. Comfort beats spectacle.
- Dropping below the target frame rate. A stable frame rate matters more than detail.
- Using any Marvel/Spider-Man names, logos or characters. The hero and city are original.

**Non-goals (v1):** combat, enemies, NPC AI, multiplayer, story, store release, realistic graphics, voice, hand-tracking (controllers only).

---

## 2. Platform & tech

- **Target device:** Meta Quest 3S (also should run on Quest 3 / Quest 2). Standalone, Quest Browser.
- **Stack:** WebXR + **Three.js** (latest stable via CDN import map or local copy). Plain ES modules, **no bundler required**.
- **Structure:** small ES-module files (see section 11), served by a tiny local server. (Optionally a build script that also outputs one self-contained `index.html`, since I like single-file games — but modules are preferred during development because they make updates cheaper.)
- **Serving to the headset (two options, document both):**
  1. USB: enable developer mode on the Quest, use `adb reverse tcp:8080 tcp:8080`, then open `http://localhost:8080` in the Quest Browser (localhost counts as secure for WebXR).
  2. Host on GitHub Pages / any HTTPS static host and open the URL in the Quest Browser.
- **Entry:** an "Enter VR" button (`VRButton`/`navigator.xr.requestSession('immersive-vr')`, with `local-floor` reference space).
- **Input:** Quest Touch Plus controllers via WebXR gamepad/input sources. Use **grip pose** for hand position (not target-ray) for physical hand movement; use **target-ray** pose for aiming webs.

---

## 3. Controls

| Input | Action |
|---|---|
| Controller movement (both hands) | Gorilla-style locomotion: push against surfaces to move |
| **Trigger** (hold) on either hand | Shoot web from that hand toward where it points; stays attached while held |
| Trigger release | Detach web, keep momentum |
| **Grip** (hold, while web attached) | Reel in (pull yourself toward the anchor) |
| Thumbstick (optional, off by default) | Nothing in v1. No stick locomotion. |
| Left menu/Y button | Open wrist menu (settings, reset to spawn) |
| Right A button | Re-spawn on nearest safe rooftop (panic button) |

Haptics: short pulse when a web attaches, light continuous rumble while reeling, a pulse when a hand hits a surface (stronger for harder hits).

---

## 4. Locomotion — Gorilla-style hands (core feel, most important system)

The player body is a **physics rig**, not a teleporting camera. Rig = position + velocity in world space; the headset moves relative to the rig; hands are tracked relative to the rig.

How it should work (describe what you implement and why):
1. Each hand has a small **sphere collider** (about 5–8 cm radius) at the controller grip position.
2. The world is solid (buildings, ground, props). A hand sphere cannot pass through geometry: if the real hand moves "into" a surface, the virtual hand stays on the surface and the **rig is pushed the opposite way**. That is the push-off: you push the world, the world pushes you.
3. While a hand is in contact, the rig's velocity is set from the **negative of the hand's velocity relative to the rig** (the player "grabs and pushes" the world). When the hand leaves the surface, the rig keeps that velocity (momentum).
4. **Gravity** always applies when not supported. Add mild air drag so speed stays controllable. Cap max speed (config) with a soft limit, not a hard clamp.
5. **Body collision:** a head/body sphere or capsule collides with buildings so you cannot walk through walls. Resolve by sliding, not sticking.
6. **Surface grip:** each surface type has a friction value (config). Default: grippy ground/walls/roofs. Allow special slippery surfaces later (glass, ice).
7. **Jumping** = swinging both arms down/up and pushing off the ground; no jump button.
8. **Hand smoothing:** use a short velocity average (last 2–3 frames) so tracking jitter does not create spikes. Cap per-frame hand velocity to avoid tracking-glitch launches.
9. Do all of this in a **fixed timestep** physics step (for example 90 Hz or 120 Hz substeps) independent of render rate, so behavior is consistent.

Tuning constants (all in `config.js`): hand radius, push strength multiplier, gravity, air drag, max speed, ground friction, wall friction, hand velocity smoothing frames, hand velocity cap.

---

## 5. Web system (Spider-Man powers)

Each hand can hold one web at a time (two webs possible at once).

**Fire:** on trigger press, raycast from the hand's aim ray up to `webMaxRange` (about 60–80 m). If it hits a building/world surface, attach an **anchor** at the hit point. Add a small **aim-assist cone** (config, few degrees) that snaps to the nearest building edge/surface if the ray narrowly misses, so it feels forgiving. If nothing is hit, play a short "miss" web visual that retracts.

**Web as a rope constraint (pendulum swing):**
- On attach, store `ropeLength = current distance to anchor`.
- Each physics step, if the rig is farther than `ropeLength` from the anchor, project it back onto the sphere of radius `ropeLength` and **remove the outward velocity component** (keep the tangential velocity). That produces a natural pendulum arc and keeps momentum when you let go.
- The rope can go slack when you are closer than `ropeLength` (a web is a rope, not a rod).

**Reel / pull:** while Grip is held with a web attached, shorten `ropeLength` over time (config reel speed) and add acceleration toward the anchor. This gives the "pull yourself toward it" feel. Releasing grip stops reeling but keeps the web.

**Release:** releasing the trigger detaches the web instantly and keeps all velocity. A well-timed release at the bottom/upswing of a swing should launch the player forward and up.

**Both styles must exist:** pendulum swing (hold, don't reel) and pull-to-anchor (reel). Hand-pushing and webs **add to the same velocity**; they never replace each other.

**Visuals:** a thin curved web line/tube from the hand to the anchor (slight sag when slack, straight when taut), a small anchor splat sprite at the attach point, and a quick "shoot" animation. Keep it cheap (a few line segments, no per-frame geometry allocation).

**Fall safety:** there is no death. If you fall below the street, you get a soft fade and respawn on a rooftop. No fall damage.

Tuning constants: webMaxRange, aimAssistAngle, reelSpeed, reelAcceleration, ropeStiffness (if soft), webSag, max simultaneous webs (2).

---

## 6. The city

- **Style:** "realistic but not realistic": believable proportions (streets, sidewalks, skyscrapers, mid-rises, rooftops with water tanks/vents/antennas, parks, a plaza, maybe a river with bridges) rendered in a clean, stylized, low-poly look. Think flat shading, soft color palettes per district, strong silhouettes, golden-hour lighting. Readable from far away.
- **Scale:** start with one test district about 300 × 300 m. The long-term goal is roughly 1–1.5 km square. Build it so the city grows by adding chunks.
- **Generation:** procedural from a seed (so I can regenerate), with a city grid, varied building heights (tall downtown core, shorter outskirts), and a few hand-placed landmarks (a tall tower to swing around, a bridge, a park). Gaps and alleys that create good swing lines. Roofs at varied heights so there are always things to web onto.
- **Districts:** downtown (tall, dense), residential (mid-rise), industrial/waterfront (wide, low), park (open, trees). Each has its own color palette.
- **Collision:** buildings are simple **axis-aligned boxes** (and a few cylinders) in a spatial grid/hash so hand/body/raycast queries are fast. Visual detail never costs physics.
- **Life without AI:** cheap ambient life only: moving cars on loops (instanced), animated lights/billboards, birds, flags. No pedestrians in v1.
- **Sky/time:** one beautiful fixed time of day (sunset) with a gradient sky, fog for distance fade, and a sun glow. Optional day/night toggle later.
- **Web-friendly:** make sure many surfaces are web-attachable. Mark non-attachable surfaces (e.g., glass) as a later feature.

---

## 7. Graphics & performance budget (Quest 3S, browser)

Frame rate is the top priority. Target **72 fps stable** (90 if headroom). Treat these as starting budgets and measure:

- Draw calls: keep under about 150. Use **InstancedMesh** for buildings, windows, props, cars, trees.
- Triangles on screen: keep modest (start around 200–300k), use distance-based simplification/culling.
- **No real-time shadows.** Use baked/faked shadows (blob shadows under key objects, ambient occlusion baked into vertex colors).
- **No post-processing.** Use fog for atmosphere.
- Materials: simple lit or unlit with **vertex colors**; few textures, atlased. Avoid transparency overdraw.
- Use WebXR **foveated rendering** (`renderer.xr.setFoveation(1)`) and a **framebuffer scale** option (0.8–1.0) in settings.
- Frustum culling and chunk streaming so only nearby city chunks render at full detail.
- Add a small **perf HUD** (toggle in menu): fps, draw calls, triangles, physics ms.
- Pre-allocate vectors/objects; avoid garbage creation in the frame loop.

---

## 8. Comfort

Web-swinging at speed can make some people sick, so comfort is a feature, not an afterthought:
- **Speed vignette:** soft peripheral darkening that scales with speed (on by default, adjustable/off in settings).
- Because the player's hands drive movement, the player controls acceleration — never force-move the camera.
- No camera shake, no forced rotation. No snap/smooth turn needed (player physically turns).
- Gentle start: spawn on a safe, wide rooftop with an on-screen hint area (a short tutorial zone).
- Settings: vignette strength, haptics strength, web aim-assist amount, max speed multiplier.
- Safety: show a one-time "clear play space" reminder at launch.

---

## 9. UI & feedback

- **Diegetic and minimal.** No big floating menus. A **wrist menu** (look at the left wrist) with: settings, reset to spawn, toggle perf HUD.
- Small crosshair/aim dot on each hand's ray when pointing at a valid web target (changes color when in range and attachable).
- Subtle speed indicator (optional) and wind sound that scales with speed.
- First-launch tutorial zone: short floating text cards: "Push off the ground with your hands", "Pull the trigger to shoot a web", "Squeeze grip to reel in", "Let go to launch".

**Audio (cheap, important for feel):** wind rush by speed, web-fire "thwip", attach thud, release sound, footstep-like hand-slap on surfaces, a calm ambient city loop. Procedurally generate sounds with WebAudio if no assets exist.

---

## 10. Game structure (sandbox, v1)

Free roam is the core. Light optional goals so it has direction:
- **Ring courses:** glowing rings over the city to swing through, with a timer.
- **Rooftop collectibles** (floating tokens) to encourage exploring.
- **Free roam only** is acceptable for the first version; goals come after the movement feels great.

No save system needed in v1 except persisting settings in localStorage (wrapped in try/catch).

---

## 11. Code structure (keep it small and modular)

```
index.html              entry, import map, Enter VR button
src/config.js           ALL tunable numbers
src/main.js             setup, game loop, fixed-step physics driver
src/xr.js               WebXR session, controllers, grip/aim poses, haptics
src/rig.js              player rig state (position, velocity)
src/physics/locomotion.js   gorilla hand-push (PURE functions)
src/physics/web.js          rope constraint + reel (PURE functions)
src/physics/collision.js    spatial grid, sphere/box tests, raycast (PURE)
src/world/cityGen.js    procedural city from seed
src/world/chunks.js     chunking/streaming/culling
src/render/*.js         materials, instancing, sky, fog, web visuals, vignette
src/ui/wristMenu.js     menu + settings
src/audio.js            WebAudio sounds
src/debug/desktopMode.js    mouse/keyboard fake hands for non-VR testing
tests/*.test.js         Node unit tests for pure physics
NOTES.md                decisions, tuning log, known issues
```

Rules: physics modules never import Three.js. Use plain `{x,y,z}` math or a tiny vector helper. This keeps tests fast and lets you verify swing/push behavior without a headset.

---

## 12. Milestones (build in this order, stop and let me test between them)

1. **Scaffold + test arena:** project runs, Enter VR works on Quest, flat floor + a few boxes, controllers visible, desktop debug mode works, perf HUD.
2. **Gorilla locomotion:** hand-push movement on floor/walls/boxes with tuned feel. Unit tests for the push math. I playtest.
3. **Web swinging:** fire/attach, pendulum, reel, release, haptics, web visuals. Tune until a chain of swings feels good. I playtest.
4. **Test district:** procedural buildings with collision, rooftops, streets, sunset sky, fog, instancing. Hit the frame rate budget.
5. **Comfort + polish:** vignette, audio, wrist menu, settings, tutorial zone, respawn.
6. **City expansion + goals:** larger city, districts, landmarks, ring courses, collectibles.

At the end of each milestone: summarize what changed, how to test it on the Quest, and the 3 most useful tuning values to try.

---

## 13. How I will work with you

- I'll playtest on a Quest 3S and give feedback in plain words ("swing feels too floaty", "I got a bit dizzy at the top of swings").
- Translate that feedback into config changes first, code changes second.
- Always keep the game launchable. Never leave it broken at the end of a turn.
- Keep a short `NOTES.md` log of tuning changes and decisions so future sessions don't re-derive them.

---

## Current state (update after every session)

- Milestone: **1 done; 2 (Gorilla movement) APPROVED by user 2026-12-10** ("good, will upgrade later"); 3 built. Body = torso only (standEye tracking).
- Run: `npm start` → http://localhost:8080 ; tests: `npm test` (385 passing). Live: https://malkagt907-bot.github.io/skyline-swing/ (push to main = deploy)
- Physics: physics/{vec,handTracker,collision,gorilla,locomotion,web,step}.js — gorilla.js = GT hand port (per frame); step.js shared by game and tests
- Added assists (all in config.js): swingMinHeight, wallPivotAssist, swingAssist, maxHandDepth glitch guard
- Last tuned values: see NOTES.md tuning log
- Known issues: see NOTES.md
- M3 web work 2026-12-10: web pull = yank the web hand back (additive, along the swing); swing gravity, rope-catch momentum, release pop. Grip-reel off (config gripReel). Probes: `node tests/swingSim.mjs`, `node tests/streetSim.mjs`. Video-fix pass done. BattleGlide pull-swing copied. Swing-chain bot `node tests/chainSim.mjs` (long 430 m street). Video-3 pass: webs lift high on walls (webAnchorAbove), soft rope catch, real pull (webTension). 12-11: fallGravityScale, faster. 12-11 (2): 3 more BattleGlide videos → web sticks where you point, no hidden reel/tension (natural pendulum), continuous arm-following pull straight to the web (webPullMultiplier/Accel/Follow). 12-11 (3): Spider-Man zip from standing (pivot snaps to real web spot), soft wall arrival, hands slide while zipping. sw.js keeps the headset on fresh files; run `node tools/stamp.mjs vN` before EVERY publish (version on wrist HUD + new file addresses), give the user the link with ?v=N. 12-11 (6) v15 movement engineering pass: zip arrives at the web spot (no overshoot snap), progressive rope (no hidden snaps), turn/tension limits, two-web gravity fix, judder-free drawing (sim.renderPos); 10 scenarios in tests/scenarios.mjs. 12-12 v16 WEB REBUILD: web.js rewritten in 4 stages (pull → arrival → rope length → constraint); hold GRIP on a web hand = pull (analog), arm yank also pulls; hands slide while pulled (Gorilla hands were cancelling pulls); held at the web spot while holding; swing unchanged. Pull tests: `node tests/pullScenarios.mjs`. 12-12 v17: rope wraps round building corners (physics/ropeWrap.js, slips instead of whipping), web ribbon, web sounds (src/audio.js), tension buzz, optional release boost (off). 12-12 v18 (from the Quest video): no speed blow-up at corners (catch-keep energy-bounded, no wrap at the web spot, hold at closest approach), standing web does nothing until Grip, swingWallBrake (no drifting into the web wall), webReleaseBoost 1.5. 12-12 v19: slow web on a wall = rope to the real spot (gravity pulls you to the wall, soft touch), aim assist 4°. 12-12 v20: ONE constant gravity -13.5 everywhere (no fall/swing scales), terminalVelocity 22, jump kept (pushMultiplier 1.75), arm drawn back toward you = web pull (webArmPull), swing pulls capped by rope strength (webSwingPullMinShare). 12-13 v22 (v21 deleted by user): web THROW from reference videos (docs/VIDEO_ANALYSIS_copy_movement.md): small pull-back = thrown to the web, web lets go; Grip does nothing on webs; old pull = legacy mode (tests/legacyPull.mjs). 12-13 v23: LOOK decides pull-back (look at web = throw, look away = smooth push along the swing, web kept), smoother throw, pull-back min 2 m/s. 12-13: v24 (smooth guided throw) deleted by user, saved as tag saved-v24; next number v25. 12-13 v25: swing 1-3 videos (docs/VIDEO_ANALYSIS_swing123.md); release boost spread over 0.2 s (was a one-frame pop). 12-13 v26 (bug videos + Spider-Man videos): in the AIR the soft speed limit is airMaxSpeed 20 (was 16: swings were braked at their fast bottom = "slowing you down"), falls still top at 22; letting go of a tight web while rising adds webReleaseLift 4 m/s up (spread 0.2 s) = bounce up at the swing end; headRadius 0.18 → 0.25 (camera in walls). Checkpoint tag checkpoint-before-v26. 12-13 v27 (Quest video 13:11): mid-swing pull-back at a web in the MIDDLE of a side wall you move along (> zipWallSwingSpeed 3 m/s, more along than toward) = swing pull, web kept (was a throw: pinned you to the wall, web let go, slid to the street); a throw never asks for more than zipSpeedMax (far webs asked ~40 m/s at ~10 g). Tag checkpoint-before-v27. 12-13: v28 (SpidyVR-style rope2 rebuild: hand-held rope, yank, grip reel, stick-to-walls, ground skim, gravity 9.8) deleted by user — saved as tag saved-v28 (full design in that tag's NOTES.md); back to v27. Never reuse v21/v24/v28. 12-13 v29 = STAGE 0 of the approved BattleGlide plan (report in chat; NOTES.md v29): v27 movement is the foundation, never rewritten; each new feature = own switch in CONFIG.features (off until the user approves it on the Quest), featureOn() in physics/features.js; ?mode=v27 = every feature off (permanent comparison); wrist HUD shows mode + read-only speed ledger; tests/v27baseline.test.js = exact v27 fingerprint + minimum benchmarks (≥16 m/s, height kept). User decisions for later: A/X = swing jump, Grip on a web hand = reel. Approval needed before EACH stage; Stage 1 NOT approved yet. 12-13 v30 (bug videos + user's 20 answers, NOTES.md v30): 4 switches ON — gorilla1210 (no web = EXACT 12-10 Gorilla, hash test), swingNatural (stiff web, no hidden shortening/wall brake, air limit 30), swingMiddle (swing line kept in the street also when slow/falling/stepping off a roof, assist 0.94), pullHand (pull-back = small push opposite to the hand motion, web lets go + falls). ?mode=v27 = all off. Old tests run in v27 mode (tests/v27mode.mjs). A linked session 'city-map' builds the map on its own branch (never pushes main). Later: swing jump A/X, Grip reel. User: v30 swing MUCH better. 12-13 v31: far webs no longer drop you to the street (clampSwingLength, feet ≥ 4 m above street at the arc bottom); pull = medium push TOWARD the web steered by the hand (8–13 m/s over 0.3 s, fires from 1.6 m/s pull-back). Tag checkpoint-before-v31. 12-13 v32 (bug video: dragged along the street on a web): tight web on the floor lifts you (arc bottom 4 m up), swing rope max 28 m, pull gentler (6–9.5 m/s). Tag checkpoint-before-v32. 12-13 v33 (video: stuck on a ~5 m web by a wall): rope never reels in below 12 m, gentler street lift (6 m/s, ≥ 12 m rope), rope max 32 m, pull 7.5–11.5 m/s. Tag checkpoint-before-v33. 12-13 v34 (video rewatched: hung in MID-AIR under a hidden swing point): pivot slides home to the real web spot when the swing dies (backswing vs. w.travel or < 2 m/s); webs longer (max 40, street clear 3), smoother (lift 4.5, catch 30); release boost 2.25 + lift 5 (bot 17.5–21.9 m/s); pull 8.5–12.5 up+forward, two hands ×1.45. Tag checkpoint-before-v34. 12-13 v35 (video: stuck at a building corner): pivot slide only when nearly stopped (v34's backswing slide left you stuck at walls 74/300 in tests/cornerStress.mjs; now 23 = v27), none while wrapped; pull with no delay (starts 69 ms, front-loaded 0.25 s). Tag checkpoint-before-v35. 12-14 v36 (23-min BattleGlide free-play video, docs/VIDEO_ANALYSIS_freeplay.md): switch pullClimb — pulls at a web high on a wall climb you up it and over onto the roof (3 two-hand tugs 12/12, before 4/12). Map notes sent to city-map (waiting for the user). Tag checkpoint-before-v36. 12-14 v37 (whole free-play video watched, 1 frame/s): switch pullSkim — two-hand tugs at the floor ahead from the air skim you forward (aimed down before). Tag checkpoint-before-v37. 12-14 v38 (bug video: no swing from the street; user: sharp turns, pull unnatural): switches streetStart (slow start in the street lifts you into a swing), swingTurn (look ≥45° + web a corner = swing round it), pullFollow (pull follows the arm). Tag checkpoint-before-v38. 12-15 v39 (user: swing pulls you back, pull into the wall, not smooth): switches swingThrough (a swing that has gone through and stops carrying you forward lets go — never drags you back), pullMiddle (pull at a side-wall web while moving along it = forward + away from that wall toward mid-street), swingEase (swing curve builds up, no one-frame kink); all pulls sharper (0.2 s). Tag checkpoint-before-v39. 12-15 v40 (Quest video: rope straight, gets you back, poof): swingTakeUp (fresh web follows you in = tight from the start, no slack drop / catch behind), swingThrough web goes loose instead of vanishing, pullSteer (pull = forward + up, arm steers any way, opposite the hand). Tag checkpoint-before-v40. 12-15 v41 (user: loose rope pulls you back/down, pull only forward): swingNoBackCatch (web shot behind you / loose rope tightening below you pays out instead of yanking), pullToWeb (air pull goes toward your web: right/left/up/down + lift, arm steers, never backward). Tag checkpoint-before-v41. 12-16 v42: switch swingSwitch — look back + web where you look = the rope catches you and swings you back that way (before: loose rope, fell to the street; 87/87 back-turns now); stray webs behind you while looking ahead pull you back 9/664 (was 45). Tag checkpoint-before-v42. 12-17 v43: switches pullAim (an air pull turns your speed where you pull: side/up/down, speed kept), swingJump (A/X mid-swing = let go + launch up, steered by look), gripReel (Grip on a web hand = reel in to the real web spot); rope down-yanks 3 → 0 (ropeSlackBelowCos 0.1). Tag checkpoint-before-v43. 12-17 v44 (PULL BUG video): switch pullWhere — a pull at a web level with / below you goes TO it everywhere (roof → lower roof lands on it, falling pulls go down); swinging fast at a roof still skims; webs above unchanged. Test playground behind the spawn (roof steps, alley + skybridge, plaza, lone tower, low blocks). Tag checkpoint-before-v44. User will send a video about hard direction switches. 12-17: v45 (360° pull/swing: pullBack, swingPivotRope, ropeSoftCatch) deleted by user ("movement trash") — saved as tag saved-v45; v46 = v44 code again (pull + test playground). Never reuse v45. User: from now on ONE small step at a time, user checks each before the next. 12-17 v47 (user: swing 360, drift): switch swingCorner — fast + close to a building, web the wall beside you near its corner = swing round it (left = right, 36/36; was 0 unless looking 60°). Notes docs/VIDEO_ANALYSIS_freeplay.md. Tag checkpoint-before-v47. 12-17: 360° city probe tests/v48cases.mjs (v47 turns where you look at crossings 32/32, ropes 7–18 m) — no game change; 12-20 v48: switch swingAim — webs beside/behind you hold when you look ≥ 30° that way (were dead at once: 176 → 4 of 984 shots), stray webs carry you on, cuts use a nearer swing point (116 → 152 of 228 ok). Probe tests/v48ropes.mjs. Tag checkpoint-before-v48. User: v48 really good, tiny bugs left. 12-20 v49 (bug hunt, probe tests/playFuzz.mjs = random two-handed play): pull flip in one step fixed (pullAim sign), switch swingClose (no 1.5–4 m ropes beside a wall, a web behind you gives while it stops you), Grip works on loose webs and reels to the real spot, respawn cancels pulls (resetMotion). Tag checkpoint-before-v49. 12-20 v50 (videos bug fixx1/2): switches swingHold (a web you keep holding starts the next swing / catches you again instead of going dead and dropping you to the street: 359 → 0 of 828; rope passes through buildings, max 34 m, stretches ≤ 2.5 m) and pull360 (look toward your web + pull = you go there, any side or back; speed turned softly, 85 → 20 g). Probe tests/v50cases.mjs. Tag checkpoint-before-v50. Goal: movement 9–10 out of 10, then put everything together for early access. User on v50: pull okay but delayed, hung in mid-air, hard to fly in the middle. 12-20 v51 (Quest video 15:58): switches hangSwing (a held web never leaves you hanging still in mid-air: look ahead = carried on, look at the web = swing to it; 240 → 8 of 276), middleLook (drifting at a wall, look down the street + web it = swing down the street), pullQuick (air pull starts ~40 ms sooner), pullReal (turning your body fast no longer counts as a pull). Never swing the user back unless they look back. Probe tests/v51cases.mjs. Tag checkpoint-before-v51. User on v51: rope glitch still there, pull too strong / up like crazy / too sharp. 12-20 v52: switches ropeTight (a held web stays tight and takes you again sooner: loose > 1 s 81 → 8 of 414; fresh webs keep the 12 m floor, shorter brings back "takes you back"), pullSoft (pull at a web above you: about half the boost, height and jerk; roof / downward pulls keep their strength). Probe tests/v52cases.mjs. Tag checkpoint-before-v52. User on v52: web glitch still there, "just getting you back". 12-20 v53: switch swingCarry — looking where you fly, a web you hold too long passes you on into the next swing instead of braking you from 18 to 3 m/s (time crawling 23.5 → 0.8 %, forward speed 10.4 → 13.5 m/s, street falls not up, drag-back 0 of 828); low over the street it lifts you first. Probe tests/v53cases.mjs (plays like a person, not a perfect bot). Tag checkpoint-before-v53. User on v53: movement really bad — web glitch, drift not working, pull at the top of a building only gets closer, pull sharp. 12-20 v54: root cause = since v50 a held web moved a HIDDEN swing point ahead while the drawn web stretched behind (91 % of holds). Switches webNext (a held web shoots on to the next REAL building spot; never move a hidden hook again), swingSteer (where you look steers the swing all the time), pullRoof (pull near a roof edge = onto that roof, 0 → 56 of 72), pullEase (pull 11.4 → 5.6 g). Probe tests/v54cases.mjs, old tests on tests/pre54.mjs, reference notes docs/VIDEO_ANALYSIS_v54_reference.md. Tag checkpoint-before-v54. User on v54 (own video, BattleGlide next to ours; no voice recorded): webs drag them into the walls. 12-21 v55: root cause = a head turned to AIM was read as "turn there". Switches turnOpen (a turn needs an open street where you look or a head turn ≥ 42°), wallFlow (on a web you run along a wall instead of into it). Wall hits 152 → 8, forward 11.9 → 14.5 m/s; price: a small glance no longer drifts (drifts 284 → 234 of 456, cuts 146 → 112 of 228). Probe tests/v55cases.mjs, old tests on tests/pre55.mjs, docs/VIDEO_ANALYSIS_v55_user_battleglide.md. Tag checkpoint-before-v55. User on v55: "you did not change nothing" (right: only big head turns changed; the probe had frozen hands). 12-21 v56: root cause = since v40 a fresh web gave NO force for ~1.1 s, then a short rope whipped you. Switch webGrab: the web takes you at once and carries you the whole swing, press limited, no speed added above 23 m/s (wait 1094 → 72 ms, dead 78 → 11 %, forward 14.3 → 18.9 m/s). Probe tests/v56cases.mjs = flies like the user (moving arms, real map): use it first for every swing change. Old tests on tests/pre55.mjs / pre56.mjs. Tag checkpoint-before-v56. User on v56 (narrated video, BattleGlide + ours): webs shoot by themselves, pull is a rocket, it pulls back. 12-21 v57: switch trueWeb (src/physics/trueWeb.js) = ONE honest web: stays where it stuck until you let go, always tight, where the web is decides where you go (ahead = along the street, beside = cut), gentle pull toward the web that KEEPS the web, tether when standing. It bypasses the hidden-swing-point rules of v30–v56: tune trueWeb values, never stack new swing rules on it. Notes docs/VIDEO_ANALYSIS_v57_narrated.md, probe tests/v57cases.mjs, old tests on tests/pre57.mjs. Tag checkpoint-before-v57. User (before testing v57): redo it, must be better. 12-22 v58: same switch trueWeb gone over again — nearer of two webs wins, a little side pull, picks you up low over the street, floor webs + pull = skim over the park, tiny webs give way, no more shooting / elevator upward (trueKeepMax, trueUpMax 6), standing hand-back walks you in. Bumps 9 → 6, street 7 → 3, hard jerks 33 → 8, cuts 128 → 164 of 228. Probe tests/v58cases.mjs. Tag checkpoint-before-v58. User on v58 (narrated video): much better; cuts pull them off, too slow, not smooth, pulled down without sense. 12-22 v59: still trueWeb: looking at a web you fly away from swings you round to it with your speed kept (a held web flew on to 120 m before), web force smoothed (jerks 1123 → 562 in 100 flights), faster (19.9 → 21.5 m/s), webs below / level pull down less. Cuts 164 → 160 of 228. Probe tests/v59cases.mjs, docs/VIDEO_ANALYSIS_v59.md. Tag checkpoint-before-v59. User on v59: "nothing has been changed", rewatch all videos, webs + swing + gravity like the video. 12-22 v60: root cause = the web carried your weight and let go once you passed it, so a swing was flat (rose 5 m; the videos: ~35 m down, up over the next roof). Still trueWeb: you drop in, sweep low, the web turns you up past it (rise 13 m), one web = one swing; bugs fixed (pulled you down harder than gravity, elevator, sideways throw); look back at your web = round to it 80 of 80. Visual switch webDetails (web tail, puff, wind streaks). Price: holding 2–5 s is slower with more bumps, cuts 160 → 150 of 228. Judge swings by SHAPE (tests/v60cases.mjs), not only speed. docs/VIDEO_ANALYSIS_v60_swing_shape.md. Tag checkpoint-before-v60. User on v60 (narrated video): flying good, but circles and cuts do not work, too sensitive, "like a robot made it", two webs sink. 12-22 v61: root cause = ~15 helpers pushed you where the web does not point, and the web let go after half a circle. Switch circleWeb (src/physics/circleWeb.js) = in the air a real springy rope: pulls only along itself, one gravity 9.81, enough speed = right round (113–136° → 286–388°), too slow = back down. NEVER add sideways / lift / turn helpers to it, tune circle* values. Cuts 150 → 170 of 228, two webs carry you. Visual switch webSwish (web curls out, then straight). Price: holding too long takes you back (sloppy long holds 21 → 14 m/s, more wall bumps), cuts 13.1 → 11.4 m/s. Probe tests/v61cases.mjs, old tests on tests/pre61.mjs, docs/VIDEO_ANALYSIS_v61.md. Tag checkpoint-before-v61. User on v61: swing better, but too fast / speed comes too quickly, cut not good, circle should be easier, web should stretch more. 12-22 v62 (circleWeb values + circleWind): forward 23.1 → ~19.5 m/s, a full circle needs 12/6/6/16 m/s instead of 14/12/14/18, cuts keep ~87 % of your speed (was 76 %) and bite 0.3 s sooner, softer spring. Webs under 45° off your way still count as straight swings (widening that hits walls). Probe tests/v62cases.mjs (humanCuts, circleNeeds), v61 values tests/pre62.mjs, docs/VIDEO_ANALYSIS_v62.md. Tag checkpoint-before-v62. User on v62: really good; cuts still lag, sharper; looking at the web in a circle pulled them into the wall. 12-22 v63 (circleWeb, no new switch): the pull goes sideways to a web only where a street opens where you look (wall touched 68 → 20 of 224, hard hits 28 → 6), a web shot ≥ 50° to your side sticks near the building's corner (within 12 m) so that the curve ends mid side street, cuts have their own circleCut… values (in the game's street they bite after 0.21 s instead of 0.38, 215 → 236 of 267 work), street circles 101 → 138 of 144. Price: cuts press up to 6 g (was 4.2), webs only 30–45° to the side still cut badly. Probe tests/v63cases.mjs (streetCuts = the game's own street: always check cuts there too), v62 values tests/pre63.mjs, docs/VIDEO_ANALYSIS_v63.md. Tag checkpoint-before-v63. User on v63: really better; momentum must be earned (not full speed on the first web), circles may be partial, cuts sharper and less taking you back, web shot cooler. 12-23 v64 (circleWeb values + visual switch webShow): each web adds only a little speed of its own (circleEarn), a circle goes as far as your speed carries it (a quarter when slow, all the way from about 12 m/s), a cut lets you fly on down the side street even if you let go late (0.3 s late: 121 → 250 of 267 work), web shot = net at the tip, twisting strands, web star on the wall, pulse to the hand (src/render/webShot.js). Price: a bit slower, a few more street touches. Never give full speed or free circles again. Probe tests/v64cases.mjs, v63 values tests/pre64.mjs, docs/VIDEO_ANALYSIS_v64.md. Tag checkpoint-before-v64. User on v64: swinging really, really good; now the pull (BattleGlide video). 12-23 v65: switch pullAim360 (src/physics/handAim.js) = in the air a haul takes you opposite to your HAND's motion, any way (down = up, up = down, left = right, back = ahead); the web and your eyes bend it only a little; it turns your speed (+3 m/s at most), soft (4.8 → 1.9 g), a slow hand does nothing. Hauling down and back every 2 s keeps you above the roofs (v64: down on the street). Never make the air pull go to the web again. Left / right sign is an assumption: ask the user. Pulling objects is for later. Probe tests/v65cases.mjs, v64 pull tests/pre65.mjs, docs/VIDEO_ANALYSIS_v65.md. Tag checkpoint-before-v65. User on v65: "can't even see it or feel it". 12-23 v66: root cause = a pull needed a 2.4 m/s arm, so 160 of 288 normal arm moves did nothing (also when the trigger was let go in the haul), and a straight pull gave only 2–4 m/s. Now 1.25 m/s over 8 cm is a pull (288 of 288 in the air), stronger (+4 m/s and more), with wind streaks, whoosh and a long buzz. ALWAYS test pulls with tests/v66cases.mjs (human arm sizes and speeds). docs/VIDEO_ANALYSIS_v66.md. Tag checkpoint-before-v66. User on v66: better, but too weak and not 100 % control (back, down, up). 12-23 v67: switch pullStrong = pulls as strong as measured in the user's videos (he climbs at 14–24 m/s after a pull, ours gave 5–7): two hands × 1.6, climb before speed, hand decides ~80 %, hauled against your flight takes you back, hauling down at a web far below counts, letting go adds nothing by chance. Swings unchanged. Probe tests/v67cases.mjs, v66 pull tests/pre67.mjs, docs/VIDEO_ANALYSIS_v67.md. Tag checkpoint-before-v67. User on v67: good, but the pull is delayed and lazy, and the web must fade away when you pull. 12-23 v68: root cause = two lags in a row plus the old v54 softener (half the push came after 0.42 s, the arm is done after 0.28). Switch pullSharp = the push is there at once (half after ~0.2 s, up to ~13–15 g; softer: aimPullHit 8), the web comes off the hand in the haul and fades. Never put a softener on the air pull again. Measure delays with tests/v68cases.mjs, v67 pull tests/pre68.mjs, docs/VIDEO_ANALYSIS_v68.md. Tag checkpoint-before-v68. User on v68: better, but the pull is still delayed when switching back with a web behind, and a bit too hard. 12-23 v69: switches pullFlow (the push grows with the hand instead of waiting and hitting, softer: 9 g; the other hand need not wait) and turnBack (eyes + web behind you = any haul takes you back with ≥ 85 % of the speed you came with: one hand 8.7 → 16.2 m/s; a web you look back at holds harder). An ordinary single pull does not start sooner than in v68. Never read the arm from fewer than 3 frames (0 → 86 accidental pulls), and always check relaxed flying (flyLike pulls) after touching pull limits. Probe tests/v69cases.mjs, v68 pull tests/pre69.mjs, docs/VIDEO_ANALYSIS_v69.md. Tag checkpoint-before-v69. User on v69: better; pull still a bit late and too hard, reacts to every small hand move, pulled the web and fell to the floor. 12-23 v70: switch pullSteady. Root cause of the fall: a hand rising only ~17° while pulling back threw you DOWN (now only a clear haul up, 30–58°, does), and a fast haul at a street web flew you into the street. Random pulls thrown down 68 → 0 of ~500. Hand moves under ~16–20 cm are no pull, the push grows with the hand's way, softer (one hand 10.9 → 9.5 g). Start delay unchanged (89 ms). Check every pull change with fallHunt in tests/v70cases.mjs, v69 pull tests/pre70.mjs. Tag checkpoint-before-v70. User wants to finish the movement, then connect map, sound and player model and release. User on v70: movement good; still a bit of delay, smoother turning, momentum must be built from zero, much better wind, new web look. 12-23 v71: switches armTrue (arm measured against your own body: pulls start 89 → 75 ms, all directions), turnSoft (cuts swell softer), earnSpeed (src/physics/momentum.js: a web adds only ~3 m/s while you are slow: 9 → 12 → 14 → 15 m/s from standing instead of 16 → 20 at once; free from 14 m/s on), webToon (src/render/webLook.js: braided, shaded web + star), windFlow (src/render/wind.js). Also: VR used a head one frame old (src/xrFrame.js reads this frame's). Probe tests/v71cases.mjs, v70 values tests/pre71.mjs. Tag checkpoint-before-v71. User on v71: a lot better; faster and simpler swing, easier to get in the middle, pull still a bit delayed and more control, new web look with a smaller star. 12-23 v72: switches swingFast (18.2 → 20.2 m/s, momentum builds sooner, firmer web), swingCenter (the rope hangs over the middle of the street: about 0.5 m from it after 5 webs, was 4.8), pullLead (90 % of the push after 229 ms, was 264; the hand decides 94 %), webComic (net cord, the star on the wall = 11 cord widths). Price: cuts 244 → 238 of 267, pulls up to 14.7 g (was 11.3). The pull cannot start before ~75 ms (that is the arm's own way): see NOTES.md v72 for what was tried. Probe tests/v72cases.mjs, v71 values tests/pre72.mjs. Tag checkpoint-before-v72. Next, only when the user says so: the huge map, then connecting map, sound and player model. User on v72: close to the end; cuts pushed them forward, starting too slow, pull too hard, wants a bigger test map with streets. 12-24 v73: switches cutTurn (a web into a side street with your eyes there, or shot clearly to the side, turns you into it: it had counted as a swing straight on; also when slow), quickStart (11 → 15.6 → 16.2 m/s from standing), pullGentle (at most 11.9 g, was 14.7), testCity (36 blocks with real streets, only a movement test map; ?mode=v27 and older tests keep the old street). Your own street must never count as a side street, and eyes under 30° must not turn you. Always check cuts with tests/v73cases.mjs (test city) and flyLike wall hits. v72 values tests/pre73.mjs. Tag checkpoint-before-v73. User played the monkey test link (v63 movement): that swing is "really good, clear"; wants it combined with the pull of now but a lot weaker, sharper left / right, much less wind. 12-25 v74: switches swingClear (v63's softer web, first web 13.4 m/s; momentum stays earned), cutSharp (a cut turns your speed instead of adding to it: bend 11.5 → 10.2 m, pulled back 17 → 8 of 267), pullLight (about half the lift, 6–9 g, start still 75 ms), windCalm (visual + sound, about half). Never raise circleCutPull or lower circleCutAhead (stuck / into the wall beside you). v73 values tests/pre74.mjs. Tag checkpoint-before-v74. User on v74: really good; more of v63's swing ("feeling amazing"), pull sharper left / right / down. 12-25 v75: switches swing63 (v63's straight swing, within 1 m/s: the web pulls evenly to the end, no speed allowance any more, at the user's word; cuts and street middle kept), pullKeen (side pulls turn you 75°, were 44°; down faster; straight back still gentle). Do not bring the speed allowance back. v74 values tests/pre75.mjs. Tag checkpoint-before-v75. Wind sound is being upgraded in the sound chat; add it only when the user says so. User on v75: close to the end; more circle motion, momentum build, a smoother 360. 12-25 v76: switch circleFlow (circleWeb.js) = the web takes over the bend before the nearest point with just the force the circle needs: speed stays from web to web (18.7 → 20 m/s, v75 fell to 12.5), circles stay round (nearest 7.9 m, was 3.2) and smooth, the 360 to the side goes right round when you look a bit into it (wide, at most 5 g). Cuts and pulls unchanged. Never let its softness reach cuts, never drop circleFast (35 m/s without it). Probe tests/v76cases.mjs, v75 values tests/pre76.mjs. Tag checkpoint-before-v76. User on v76: really good, v77 is the last movement update for now. 12-25 v77: switch aimMark (src/render/aimMark.js) = no green dot any more: a web-shaped mark (left yellow-green, right pink) on the REAL landing spot, the building's edge lights up when the web will catch it (the old dot was up to 11.3 m off there). landingSpot in web.js is used by attachWeb and the mark: never let them differ. Switch webHang (src/render/webHang.js, looks only) = webs you let go stay hanging 6 s, tight webs shiver. No movement number changed. Tag checkpoint-before-v77. User on v77: crosshairs too big, no 3D look. 12-26 v78: aimMark = a tiny flat aim that always faces you (dot + three ticks, markSize 0.012), a small bar on the edge the web will catch. Keep it tiny. Tag checkpoint-before-v78. User on v78: "We got the movement" = movement APPROVED, do not change it unless asked. 12-26 v79: the monkey (branch claude/player-model-e4fb05) merged into main, drawing only (src/render/playerModel.js, paw.js, handAnim.js, armIK.js, faceAnim.js, src/voice): webs start at his fist (webHolds / webEnd in main.js), test mirror at the spawn (?mirror=off), ?hands=old = no monkey, ?mode=v27 has neither. No movement number changed. Tag checkpoint-before-v79. Next, only when the user says so: map, sound, cosmetics, weapons, menu. User on v79: really good, only the web is too big. 12-26 v80: visual switch webSlim = web half as thick (22 mm), smaller star, net and pulse; tune toonWide. No movement number changed. Tag checkpoint-before-v80. Waiting for the user's Quest check.
- Menu (branch claude/menu-control-5c3c0b, not published, no version number yet): switch menu, values CONFIG.menu (never in featureValues). Y or B (desktop M) opens a wooden board that stays where it is; point + Trigger = press, handle + Grip = hold, throw = falls and disappears. src/ui: menuCore.js + menuPages.js + settings.js (pure, tested), menu.js (drawing). Pages: Quests ("coming soon"), Settings (sound groups through audio.setVolume(group, 0..1), numbers display). User wants next: Map with a mark, Weapons (all 50); not yet: skills, character, multiplayer.
