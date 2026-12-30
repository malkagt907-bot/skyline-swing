# Cosmetics (100 original models, made for this game's monkey)
- `<name>.glb`: one file per cosmetic, with its picture inside. `<name>.png`: a 256 px icon without background (for the store later).
- `cosmetics.glb`: all 100 in one file with one shared material + picture. **This is the one the game should load** (mesh name = `name` in the list).
- `cosmetics.json`: the list: name, title, place, triangles, size, and where it goes on the monkey (`at`, `turn`).
- Look at them on the monkey: open `Cosmetics-Gallery.html` (double click, no internet needed).

**Places:** hat, face, badge, neck, back, shoulder, waist, tail, wrist, finger, held.

**Putting one on (everything except held things):** metres, y up, front = +z. Sizes match `monkey.glb` (player-model branch) as it is in its file, before the game scales it.
(0, 0, 0) of a cosmetic is the attach point of its place. Put it at `at` (metres) and turn it by `turn` (radians, x y z), both in the space of the whole monkey file.
If you hang it on a moving part, use three.js `attach` (it keeps the place): hat, face → head; wrist → `Forearm_L`; finger → `Hand_L`; the rest → `Body`.
Wrist, finger and shoulder are made for the monkey's left side (+x).

**Held things** go straight into the hand: add them to the left hand (`on`: `Hand_L`, the game's own hand from `buildSculptHand`), at `at`, turned by `turn` (in the hand's space).
`fingers` = the 12 angles for `hand.setFingers(fingers, [0, 0, 0, 0])`, so that the fingers close exactly round it (index, middle, pinky, thumb, 3 each).
`arm`: `up` = made for a bent arm, it stands up in the fist. `down` = made for a hanging arm (the boombox hangs from its handle).
(0, 0, 0) of a held thing is the middle of the fist, it stands up along +y and looks towards -z.

The monkey's hair tuft can poke through closed hats: hide the tuft or push the hat up a little.

**Changing them:** `tools/cosmetics/` (`hats.py`, `face.py`, `body.py`, `held.py` = the shapes, `catlas.py` = the painted picture, `ckit.py` = building blocks and attach points):
`blender -b --factory-startup -P tools/cosmetics/build.py -- --pack --singles`, the same with `--icons`, then `node tools/cosmetics/gallery.mjs <monkey.glb>`.
The closed hands: `held.json` = how thick each handle is, `node tools/cosmetics/hand.mjs <player-model folder>` makes `hand.json` from it (run it before the build).
Preview a few: `... -- --only crown,scarf --sheet out.png --monkey <monkey.glb>`. Check: `node --test tests/cosmetics.test.js`.

**After changing a cosmetic:** build the pack, then `node tools/cosmeticsList.mjs` (list of the mall), then `blender -b --factory-startup -P tools/cosmeticsFar.py` (light copies for further away; it checks itself for holes and smeared colours and keeps to a triangle budget, about 2 minutes).
Look for holes and flicker with `blender -b --factory-startup -P tools/cosmetics/look.py -- assets/cosmetics/cosmetics.glb` (also for `cosmetics-far.bin`, there the names are like `scarf level 2`, and for `assets/weapons/weapons.glb`). Check: `node --test tests/modelFaults.test.js`.
The single `<name>.glb` / `<name>.png` files and the gallery are only on the cosmetics branch, the game does not need them.
