# City map + lobby (Milestone 4, map session, 2026-12-13)

Branch `claude/city-map-ad8d20` (never pushed to main). Movement code untouched.

## What the user chose
- Round 1: 600 m city, sunset, tower/park/river/plaza, lobby room with portal + practice area + map board.
- Round 2 (after 3 reference pictures, "the important thing is the texture and how it matches the player"):
  **sunny cartoon jungle city on a round island**, player will be a **monkey/gorilla**, features first =
  jungle city + street detail. Rebuilt as an island (river removed).

- Round 3 (picture of the player: soft rounded cartoon monkey, red mask, blue shirt, metal wrist cuffs):
  "make it match the texture". → soft 3D cartoon look everywhere (see softLook below).

- Round 4 (asset sheet picture: trees, walls & barriers, buildings, street props, extras): "more detailed, use
  the assets". The sheet is a picture, not 3D files, so every item is rebuilt in code in that style.

- Round 5 (2026-12-15, user: "basic of the whole map from the notes, then work hard on the lobby"; notes in
  docs/MAP_NOTES_battleglide.md, inspiration only): **long island** (940 x 320 m city + beach, rounded rectangle),
  tower core + giant landmark at the EAST end, heights going down to low waterfront blocks; two long avenues along
  the island with a green park band between them (lagoon with ponds + footbridge in the middle) leading to the
  giant tower; sun in the west at the end of the avenues; lighthouse on the west tip; sand islet in the south;
  wooden docks with boats on the north shore. Same cartoon look as before.
  **Lobby rebuilt** ("a room made for monke, stuff to do there", may be replaced later): wooden jungle clubhouse,
  practice course 1-4 (push-off log, colourful crate steps, web the branch + swing over the banana pit, web throw
  up to the banana ledge), 3D map table of the island, flat map on the wall, mirror (Reflector, drawn only when
  near; CONFIG.city.lobby.mirror), settings buttons SOUND / BUZZ / HUD (touch the top; kept in localStorage),
  big indoor tree, hammock, tire swing, potted palms, painted windows, stone portal arch.

- Round 6 (2026-12-16, two Gemini target pictures, user: "keep it long", whole map basic first, then upgrade each
  part; style = stylized but polished): landmarks from the picture as basic shapes (`src/world/cityLandmarks.js`,
  drawn by `src/render/landmarksView.js`, settings `CONFIG.city.landmarks`): monorail loop on pillars just outside
  the city edge with 2 moving trains (deck is solid = land on it / web it), sea wall with graffiti and gaps, stadium
  (two blocks across the island), fair with a turning Ferris wheel + carousel + tents in the park band (west),
  building site with climbable concrete floors and a tower crane (solid jib), small airfield on new land off the
  south-west shore (runway, hangar, control tower, plane), rocky east tip with a waterfall, and roof toys
  (helipads, trampolines, monkey bars). Own random stream; the stadium/fair/site blocks change the buildings after
  them in the old stream (spawn and streets unchanged). Next: real Blender art, part by part.

## How it fits together
- `src/world/cityGen.js` (pure, seeded): island (city circle `cityRadius` 280 m, beach to `islandRadius` 330 m, ocean),
  street grid clipped to the circle, districts by distance (downtown / midrise / low), tower, plaza, jungle park,
  lighthouse on the beach, jungle groves at the edge. Lots → buildings with a facade style; rope bridges across
  alleys (both roofs same height, walkable deck box); vines + tire swings across streets; awnings, wall signs,
  rooftop gardens, trees, water towers, AC units, rooftop billboards; street lamps, palms, benches, bins,
  hydrants, planters. Arrival roof = wide garden roof with taller neighbours for webs and the LOBBY portal.
- Collision is still only axis-aligned boxes (buildings, props, tree trunks, bridge decks, lighthouse); ground = y 0.
- `src/world/cityDetail.js` (pure, own random stream so the layout/spawn never move): shop signs, vertical
  HOTEL/OPEN boards, window AC units, roof huts + antennas, lantern lamps, traffic lights, STOP/crossing signs,
  bus stops, mailboxes, bollards, park walls (stone pillars, iron fence, hedges, graffiti), road works (jersey and
  orange barriers, crowd fences, cones, barrels), alley crates/barrels/dumpsters, lighthouse keeper's house,
  tree mix (oak, pine, pink blossom, ferns). Signs = flat cut-out pictures (`out.signs`, atlas `signAtlas()`).
- Small details are drawn only within `CONFIG.city.detailDist` (140 m), in smaller pieces (cityView `detail` chunks).
- Buildings also get stone corner blocks (quoins) in the shader.
- `src/render/cityTextures.js`: painted facade atlas (plaster, brick, balcony, fire escape, glass, office, shops,
  lobby) made on a canvas at start (no image files), billboard ads atlas, striped awnings.
- `src/render/cityMaterials.js` `buildingMaterial()`: picks atlas tiles by world position (one tile per window bay
  and floor), shop tile on the ground floor, fire-escape columns, cornice band, roof rim, dark corners.
- `src/render/softLook.js`: the shared "soft 3D cartoon" look to match the player: rounded edges on every
  box (bent normals, no extra triangles), soft rim light, painted ground variation. Metal (railings, fire
  escapes) is painted like the player's wrist cuffs; shopfronts and trunks use the fur brown.
- `src/render/jungle.js`: low-poly trees, palms, bushes, rocks, vine leaves, ropes, tires, clouds (instanced).
- `src/render/daySky.js`: sunny sky/fog/lights for the city only (`sky.js` untouched, arena keeps the sunset).
- `src/world/cityView.js`: draws it all; buildings/props per chunk with distance culling.
- `src/world/map.js`: `?map=city` (default) or `?map=arena`; lobby ↔ roof portals; swimming far out to sea → back to the roof.
- Lobby: `lobbyLayout.js` (pure data: parts, cards, course, buttons) / `lobbyView.js` (textures painted on canvases,
  mini island, mirror, buttons), `mapBoard.js` = island map on the wall. main.js passes hand positions to
  `map.update(dt, pos, hands)` and `map.setHooks({toggleHud, pulse})` for the buttons (2 small lines, not movement).
- Settings: `CONFIG.city` (end of config.js).

## Measured (desktop browser pane, not a headset)
- With landmarks (12-16): 80–97 draw calls, ~210–257k triangles (roof, high view).
- Long island (12-15): 72–95 draw calls, ~215–250k triangles (roof, avenue, whole island). Lobby: 26–46 draw calls, ~17k triangles. Generation ~25 ms.
- FPS in the pane (25–35) says nothing about the Quest: must be checked on the headset.

## Known issues / ideas
- Not yet tested on a Quest.
- Player hands are still the old look; monkey hands belong to the movement side (ask first).
- Later from the pictures: monorail ring, docks/boats, stadium, more signs.

## Fly mode (desktop)
M or `?fly`: WASD + mouse, Space/C up/down, Shift fast, wheel speed, 1 roof · 2 tower · 3 plaza · 4 lighthouse ·
5 park · 6 lobby · 7 stadium · 8 fair · 9 airfield · 0 whole island. `game.fly.goTo([x,y,z,yaw,pitch])` from the console.

## Round 7 (2026-12-16): first Blender art — the arrival block

- The arrival block (spawn roof + the 6 buildings around it + half of the 4 streets) is now a Blender model:
  `assets/city/arrival_block.glb` (Draco, vertex colours, ~68k triangles, 450 KB) + 3 baked shading pictures
  (`arrival_*_ao.jpg`, 1024², ambient occlusion). Drawn by `src/render/cityArt.js`.
- **Collision is unchanged**: `src/world/artZones.js` only removes the code-drawn pieces the model re-draws
  (buildings, street-level props, spawn-roof items) and the drawn-only wall dressing/road marks in the zone.
  Zones live in `CONFIG.city.art` (rect is for seed 7). Link `?art=0` = old code look, to compare.
- Rebuild: `node tools/exportArtZone.mjs arrival <tmp>/zone.json`, then in Blender (MCP) set ZONE_JSON / OUT /
  NAME / TOOLS and `exec(open(TOOLS + 'pipeline.py').read())` → builds (kit.py + build.py), bakes (Cycles CPU,
  ~40 s on this PC), exports. Lessons: flat quads must face outward (a face turned inward bakes black);
  tiny tile islands go speckled far away (mipmaps) → roof tiles share one white spot, street uses one top-down map;
  save the pictures with the Standard view (the film look turned white into grey).
- Measured in the browser (`?fly`): 80–92 draw calls, 286–318k triangles (was ~243–257k) — at the top of
  the ~300k budget; next blocks must be lighter or the far city simplified. Not tested on the Quest.

## Player size (from the player-model session, approved build v39-monkey7)
- The monkey is ~0.82 m tall; eye height 0.62 m desktop, ~0.60–0.70 m in VR (from the movement code, not the model).
- Shoulders ~0.25 m up, 0.5 m apart; torso ~0.7 m wide; arm reach ~0.8 m; hands reach ~1.1–1.2 m above the floor with arms up.
- Colliders: head radius 0.25 m, hands 0.05 m.
- For the map: human-size props look huge (a 2 m door is over twice its height). Hand-climb ledges under ~1.1 m; gaps to fit through at least ~0.6 m wide × 1 m tall.
  Keep the 22 m streets and the building heights (the movement tests use them).
- Lobby check for later: practice steps are 0.5 m (fine); room, doors and props are human-scale and could be sized down to the monkey.
