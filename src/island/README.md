# Jungle City Island: rules for every builder

Goal: the user's map pack, built as a Three.js world for a standalone Quest 3S, shown first as one HTML file, later plugged
into the game "Skyline Swing". The user judged earlier versions "cheap": TEXTURE and shape quality matter most.

Pack: `C:/Users/oriah/AppData/Local/Temp/claude/s/698869641684/scratchpad/pack/Jungle-City-Island-Claude-Pack`
(`quest-vr-renders/` = the exact look to match; `concept-art-views/` = layout and variety; `specs/`). Look at the pictures for your part
before modelling, and compare your screenshots with them side by side.

## Look
- Chunky, smooth, friendly cartoon shapes; matte painted surfaces; warm sun, soft blue shade; no gloss, no black outlines, no thin fiddly parts.
- Nothing flat and empty: every big surface gets a painted tile, a soft ao0 contact shade, trim, edges (bevel), and a few dressing items.
- Use muted, slightly warm paint colours (as in the renders), not pure saturated ones. Palette in `L.PAINTS`. Sea #1AA8C6, jungle green #3B8E4A,
  ochre #E6A94A, coral #D95C41, wood ~#9a6a3f, metal ~#7f8c99, light stone ~#d8cbb0.
- Signs read only COMING SOON (tile `soon`), all others are pictures. No real brands, no names from other games or films.
- The player is a 0.82 m monkey, but the city is human scale (door 2.1 m, storey 3.2 m, car ~1.5 m high).

## Axes (the spec flips Z!)
+X east, -X west, **-Z NORTH, +Z SOUTH**, +Y up, metres. Street level y = 0. The written spec uses +Z = north: never copy its Z values,
use `layout.js` (ANCHOR, LOTS, ALLEYS, STREETS, AVENUES, zoneAt, edge, outline, onOutline, SPAWN).

## How to build
Your module is `src/island/mods/<name>.js` and may export:
`prefabs(w)` register reusable models · `build(w)` your own area · `dress(w)` runs after all build()s (w.roofs is filled then).
`w` is the World (`world.js`), shapes come from `kit.js` (read both files' comments first; they are short).
- `w.base(x,z)` big shapes, drawn from everywhere. `w.near(x,z)` details, drawn within ~130 m. `w.far(x,z)` cheap stand-in drawn only beyond that.
  They return a kit Builder; coordinates are world coordinates; always pass the place you build at so it lands in the right map cell.
- `w.solid(x0,y0,z0,x1,y1,z1)` collision. AXIS-ALIGNED BOXES ONLY (game physics). The boxes must match what you see: roofs, ledges, decks, trunks,
  crane arms. Round things = a few boxes. No solids for leaves, awning cloth under 0.3 m, cables.
- `w.put('taxi', x, y, z, rotY, scale, {tint})` places a prefab (its front faces +Z before rotation). Tint replaces pure white (0xffffff) paint.
  Other agents' prefabs may not exist yet: you get a pink box and a "missing prefabs" line. That is fine, use the agreed names below.
- `w.mover(key, build, update, range)` moving things. `w.custom((THREE, group, view) => …)` only when you need a shader of your own (water, sky, falls).
- `w.roof(x0,x1,z0,z1,y,info)` every flat roof area you build that others may decorate.
- Random: `const r = L.rng(number)`; never Math.random / Date.

Textures: pick names from `tiles.js` (one texture array, each tile repeats by metres). Tintable tiles are near-white, so always pass `c`.
`facade()/facadeBox()` put whole windows on walls; give `vary: 1` and a random whole `u0` per building so windows differ.
The textures are being painted at the same time by another agent, so early screenshots show flat tiles; take a fresh look at the end.

## Budgets (triangles for the whole module unless said otherwise)
Quest 3S draws ~350k triangles / ~120 draw calls comfortably. Put detail in `near`, keep `base` lean. Your prompt gives your numbers.
Avoid: unbevelled big boxes next to the player, tubes with many sides, hidden faces (use `no:'b'`).
Do not let two faces lie in the same plane (flicker): keep 2+ cm between layers, 5+ cm for big far-away ones.

## Who owns what
textures.js textures · coast (beach, wall, sea, sky, cliffs, pad, islet) · roads + monorail · traffic (all moving cars) · buildings + buildingKit · towers + giantTower · vehicles · foliage ·
props (street/roof props, rope bridges, roof dressing) · stadium + site · park (lagoon) + fair · plaza + arrival · west (lighthouse, airfield, beach shops) + docks · lobby · `tools/checkIsland.mjs` (map planner: run it, `node tools/checkIsland.mjs yourmodule`, once it exists).

## Agreed prefab names
- foliage.js: tree_big (rooftop jungle tree, 9 m, overhanging roots), tree_a, tree_b (round park trees 7-8 m), tree_small (4 m), tree_blossom, palm (8 m), palm_small (4 m),
  pine, willow, banana_plant, fern, bush, bush_flower, flowerbed (2 x 1), vine (hangs 4 m DOWN from y = 0, flat against a wall behind it at z = 0, facing +Z), lily (pads on y = 0), reeds, rock_a, rock_b, rock_small
- vehicles.js: taxi, car_compact, car_family, pickup_fruit, van_banana, icecream_truck, bus, jeep, scooter, boat_fishing, boat_speed, boat_yacht, plane (front +Z; boats float with waterline at y = 0)
- props.js: lamp (street), lamp_park, traffic_light (arm reaches +Z), bench, bus_stop, mailbox, hydrant, trash, planter, barrier, cone, news_stand, fruit_stand, crate, crate_stack, barrel,
  dumpster, water_tower, ac_unit, ac_window (sticks out to +Z, back at z = 0), stair_hut, antenna, billboard (faces +Z, 8 x 4 m on legs), helipad, trampoline, monkey_bars, solar, tire_swing (hangs DOWN from y = 0, 4 m),
  cafe_table, parasol, umbrella_beach, sunbed, kiosk (3 x 2.5 m, COMING SOON), rope_bridge (spans 5 m along X, centred, deck top at y = 0), clothes_line (5 m along X), vent_pipe, fence_wood (2 m along X), fence_park (3 m along X), lifebuoy, lantern, rope_coil, piling

## Checking your work
`node tools/islandShot.mjs <scratch>/<you>-x.jpg mods=yours,roads cams="x,y,z,tx,ty,tz;…"` or `prefab=taxi,bus gap=7 cam=0,3,9,0,1,0`; then Read the picture.
Use size=1000x640. Put pictures ONLY in `C:/Users/oriah/AppData/Local/Temp/claude/s/698869641684/scratchpad/shots/`, with your name in front. One shot at a time (12 agents share this PC); put several cams in one run.
Look at your pictures critically, as the user would, and improve at least three rounds: shape, proportion, colour, texture, anything floating, sunk, flickering or backwards.

## Teamwork
Edit ONLY your own files. Do not run git, do not touch src/physics, src/main.js, src/config.js, tests, index.html or the shared files (layout, kit, world, view, material, tiles).
If a shared file has a bug or lacks something, say it in your final report (or message main if it blocks you).
Final report: under 150 words: what you built, triangles base/near/far, what is still weak.

## The monkey people (`npcSim.js`, `mods/npcs.js`, `npcData.js`)
- Made from the user's NPC pack v6: `node tools/recordNpcs.mjs <game folder with the pack> <out>`, then `node tools/bakeNpcs.mjs <out>`. Never edit `npcData.js` by hand.
- `HOMES` = groups with a home, `WALKS` = street walkers, `WORKS` = builders at work (job, x, floor, z, direction) on the building site. Visitors stay outside the site's fence.
- A job = a clip of the builder + a model with the same clip for his tools (`tool: true`), so hands and tools always fit. Dust and sparks have recorded times.
- Drawing: 4 levels of detail (`RANGE`) with slack, so nobody flickers; visible up to 240 m, fading in from 205 m; outside your view = not drawn. No hard cut-offs: they make monkeys pop in and out.
- Where they go: `surfaces()` reads the drawn ground. Strolls stay on paths, sidewalks and plazas; `lawn` and `dance` groups stay put on the grass; nobody stands where the drawn ground is lower than their feet or missing (ponds).
- Blinking monkeys (Dec 23) came from the recording: the walk clip was read past its measured ends, so some poses had size nought. The bake now refuses such poses and a test checks every pose. When something "disappears", count real pixels frame by frame, not only the draw lists.
