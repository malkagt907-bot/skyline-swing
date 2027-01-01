# How the weapons work
In the game since 2026-12-26 (menu branch): carry.js = taking, dropping, throwing; inGame.js = everything joined with the game. Try them without it: open `Weapons-Range.html` (double click) = gallery + range in one: press a weapon and it shows itself on the monkeys, press the picture to use it yourself. Rebuild it: `node tools/weapons/range.mjs`.
The same page online (private to the user): https://claude.ai/artifact/9BN7XF2iXB2TCy6EPYUHbu, update it with the files in `build/weapons/`.

- `specs.js` = ALL numbers and the description of each of the 50 (damage, push, speed, spread, blood...). Tune here.
- `combat.js` = the rules: shots, throws, swings, explosions, what happens to monkeys and crates. Pure, tested in `tests/weaponsCombat.test.js`. Tells everything through `on(event)`.
- `fx.js` = what you see, `sounds.js` = what you hear. Both only listen to the events.
- Sounds: `soundList.js` = every sound written down once (to read: docs/WEAPON_SOUNDS.md, `node tools/weapons/soundlist.mjs`), `soundPick.js` = which moment plays which sound and how loud. Files go in `assets/weapons/sounds/` (made by the sound chat, handed over in the shared notes, weapon-sounds-v1/files); what is missing is made in code. Then run range.mjs.

## Rules for everybody
- A slow hand (< 1.6 m/s) hurts nobody, so climbing and swinging cause no accidents. A faster swing hits harder.
- Sharp things and bullets: a few red drops and a small spot that fades (`RULES.blood` 0 = off). Blunt and fun things: stars and comic words, no blood. Pen = blue ink.
- 100 health. Knocked out = stars round the head, then a puff, and a new monkey comes. Nobody comes apart.
- The children (`CHILDREN`, Ben and Lulu) fall, are grabbed, pulled and thrown like everybody, but are never wounded: no health lost, no blood, no blade goes in (v116).
- Weapons never push the player (`shotPushesPlayer` is only a reserved name, nothing reads it): the movement stays untouched.

## Putting it in the game
1. `const c = createCombat({ on, sizes, ray })`; `sizes` = weapons.json by name, `ray(origin, dir, max)` → `{ t, n, box }` or null = the city's own ray.
2. One `c.createHand()` per hand. `hand.take(name)`; every frame `hand.update(dt, position, turn, trigger)`; letting go: `hand.toss(hand speed)`. `turn` = grip turn × (-90° about x), see assets/weapons/README.md. NOT tried on a headset yet.
3. `c.step(1/120)` in the fixed step. `c.addNpc({ name, x, z, h })` for monkeys close to you; draw them from `n.p`, `n.q`, `n.bend`, `n.squash`, `n.soot`, `n.state`. The city's crowd (map branch) must hand a monkey over when it is hit.
4. The floor is y = 0 for monkeys, peels and floor spots. Roofs and hills need the city's floor height there first.
5. Still open: which button takes a weapon while Trigger = web, two-hand grip, pulling the slingshot back, haptics.

`tools/weapons/npcs.json` = 6 of the city's monkeys for the range, made by `tools/weapons/npcs.mjs` from the map branch.

## The two weapons with loose parts (12-26)

- **Slingshot**, switch `slingPull`, rules `slingshot.js` + the pouch part of `carry.js`: one hand holds the fork, the other takes the pouch with Grip or Trigger, pulls back and lets that button go. Trigger on the holding hand does nothing. The ball flies from the pouch through the fork; further back = faster and harder.
- **Nunchucks**, switch `chuckSwing`, rules `nunchucks.js`: the free stick is two weights on a stiff line, moved only by the chain, gravity, floor and walls. It is worked out next to your body, so flying never makes it hit. Grip takes either stick; the second hand can take the other one.
- `moving.js` draws both by cutting the finished models into pieces. Numbers: `CONFIG.featureValues.slingPull` / `chuckSwing`. Both switches off = v86.
- Without a headset: hold E (or Q) to keep the weapon, then hold **P** = pull the slingshot, let go = shoot; hold **O** = whirl the nunchucks.
- Tests: `tests/slingshot.test.js`, `tests/nunchucks.test.js` (shared set-up: `tests/twoHands.mjs`).
