# Weapon models (50, original, made for this game)
- `weapons.glb`: all 50 in one file, one shared material + picture. **This is the one the game should load** (mesh name = `name` in `weapons.json`).
- `<name>.glb`: the same models one by one, for other programs. `weapons.json`: title, group, triangles, size.
- Look at them: open `Weapons-Gallery.html` (double click, no internet needed).

**Holding them:** metres, y up, the palm is at (0, 0, 0). Guns point to -z. Blades, clubs and fun things stand up along +y and hit towards -z.
On a WebXR grip object: `mesh.rotation.x = -Math.PI / 2` (from the WebXR spec, not yet tried on the Quest).

**Changing them:** `tools/weapons/` (`guns.py`, `melee.py`, `fun.py` = the shapes, `atlas.py` = the painted picture, `kit.py` = building blocks):
`blender -b --factory-startup -P tools/weapons/build.py -- --pack --singles`, then `node tools/weapons/gallery.mjs`.
Preview a few: `... -- --only ak47,fish --sheet out.png`. Check: `node --test tests/weapons.test.js`.
