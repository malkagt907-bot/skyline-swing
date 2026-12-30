# Real monkeys in the big city: plan (2026-12-29; BUILT, see the last section of NOTES.md)

Task from the main chat: all NPC behaviour of the game (v88 to v102) for every monkey of the big city, behind `?map=big`, off by default. Never push to main.

1. DONE: main (v102) merged into this branch. Our older `cityView.js` is now `src/world/cityMapView.js`; `windLoad.js` reads `CONFIG.audio.wind`.
2. `?map=big`: main.js loads a new `src/city/inGame.js` only with that address. It builds CityWorld and its view (as viewer.js does) and gives boxes, grid, spawn, update.
   - Ground: the physics know ONE height (`world.groundY`). Do not change `src/physics`. Idea: `src/city/gameGrid.js`, a grid object of the same shape (`key`, `cells.get`, `boxes`, `stamp`, `stampId`, `cellSize`) whose `cells.get` makes ground boxes (0.5 m tiles) for hills when asked. Cars, trains and boats go in as moving boxes. Leave out `lobby_air` for webs.
   - `world.groundY` is read in main.js (grabs, landing sound, floorUnder, goTo) and by inGame.js (combat floor).
   - Camera far is 600 in the game and 12000 in the viewer.
3. Pool of 6 to 8 real monkeys (`combat.addNpc` + folk.js) taking over the nearest ones of `npcSim`; `src/island/mods/npcs.js` skips the ones taken over. Also by web aim and by thrown or shot things. No giving back while held, webbed, lying, bleeding, cross, bladed, talking or in view.
4. All 12 looks and builders: folkRecord, folkBake, folkPack, folkDoll (names and SIZE are written into them). The crowd has 1.5 to 2.4 times as many poses as folk.bin; clothes colour, fur (`coat`) and city light must match folk.js.
5. Found in combat.js, must change for the big map: `walls()`, `boom`, `smashBox`, the hand's blade check and the crate check in `step` loop over ALL boxes (use `near`); the free fall of bodies without a rig and `quake` use y = 0; `bodies.js` line 96 calls a body lost 3 m under `world.floor`.
   inGame.js only updates monkeys when you are within `testFolk.awake` of the world's ORIGIN or 30 m of a monkey.
   mind.js remembers people by NAME: in the city many share one name, it needs an id.
6. Check with tools/vrPlay.mjs (needs a way to pick a city monkey), on sidewalk, park, platform and building site; frame times before and after.
