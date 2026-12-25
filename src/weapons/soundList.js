// Every weapon sound, written down once. PURE data: the sound chat makes the files from it, sounds.js plays them, the tests check it.
// id: [takes, seconds, text]. File = assets/weapons/sounds/<id>_<take>.mp3 ('loop' = <id>.ogg, seamless).
// A file that is not there yet is no problem: sounds.js then plays the sound made in code.
const L = 'loop';

/** The weapon's own sounds, by weapon. Endings: _shot _reload _swing _hit _throw _land = used by itself; the rest is wired in sounds.js. */
export const OWN = {
  // --- guns: _shot = one shot with a short tail (the next shot comes over it), _reload lasts as long as the reload in specs.js
  ak47: { shot: [3, 0.6, 'heavy rifle shot outdoors: hard wooden-metal crack, deep punch, short echo off a wall'], reload: [1, 1.2, 'curved steel magazine out, new one rocked in, bolt pulled and let go'] },
  m4: { shot: [3, 0.5, 'modern rifle shot: tight, dry, bright crack, less bass than the AK-47'], reload: [1, 1.2, 'light magazine drops, new one clicks in, small slap on the bolt catch'] },
  glock: { shot: [2, 0.4, 'small pistol: short snappy pop with a tiny slide click'], reload: [1, 0.8, 'pistol magazine in, slide snaps forward'] },
  desert_eagle: { shot: [2, 0.9, 'huge hand cannon: one massive deep boom, slide clank, a faint golden ring at the end'], reload: [1, 1.2, 'big heavy pistol magazine, heavy slide racked slowly'] },
  revolver: { shot: [2, 0.8, 'western revolver: loud round bang with a dusty echo'], reload: [1, 1.6, 'cylinder opens, shells drop out, cylinder spins and clicks shut'] },
  uzi: { shot: [3, 0.3, 'tiny fast submachine gun shot: dry, thin, clacky (played 18 times a second)'], reload: [1, 1.2, 'long thin magazine clicks into the grip, bolt pulled'] },
  mp5: { shot: [3, 0.3, 'soft smooth submachine gun shot: muffled tock, very clean (13 a second)'], reload: [1, 1.2, 'magazine in, handle slapped down: the famous slap'] },
  p90: { shot: [3, 0.3, 'light high futuristic little gun shot, plastic body (15 a second)'], reload: [1, 1.2, 'long plastic magazine laid on top, two plastic clicks'] },
  tommy_gun: { shot: [3, 0.4, 'old gangster gun: chunky round dakka shot with wooden body, 1920s'], reload: [1, 1.7, 'round drum taken off and a new full drum locked on, bolt back'] },
  pump_shotgun: { shot: [2, 0.9, 'shotgun blast: wide deep boom, outdoor tail (no pump in it)'], pump: [2, 0.45, 'shotgun pump: chk-chk'], reload: [1, 1.9, 'four shells pushed in one after another, then chk-chk'] },
  double_barrel: { shot: [2, 1.1, 'old double shotgun: the biggest, roughest blast of all guns'], reload: [1, 1.4, 'gun breaks open, two empty shells plop out, two in, clack shut'] },
  sniper: { shot: [2, 1.6, 'sniper rifle: sharp whip crack, then a long rolling echo far away over the city'], reload: [1, 1.9, 'bolt up, back, magazine in, bolt forward, down: slow and precise'] },
  minigun: { motor: [L, 1, 'electric motor and turning barrels at full speed, no shots (we bend the pitch for spinning up and down)'], fire: [L, 1.5, 'six barrels firing 30 shots a second: thick tearing brrrrt, each shot just still to be heard, no motor'], tail: [2, 1.2, 'the last shot echoes away, warm barrels tick'], shells: [L, 1.5, 'rain of small brass shells on a stone floor'], reload: [1, 2.8, 'big box taken off, heavy chain of bullets pulled in, lid shut, short motor test'] },
  rocket_launcher: { shot: [2, 1.4, 'rocket leaves the tube: hollow thump, then a roaring whoosh going away'], fly: [L, 1.2, 'rocket motor flying by: steady burning roar'], reload: [1, 1.5, 'new rocket slides into the metal tube and locks'] },
  grenade_launcher: { shot: [2, 0.5, 'hollow PLOONK out of a short fat tube, funny and round'], reload: [1, 2.2, 'drum opens, six fat shells dropped in tock tock tock, drum spins shut'] },
  banana_blaster: { shot: [3, 0.35, 'squishy air-gun pop: a banana squeezed out of its peel and blown out of a tube, juicy, funny, real'], giant: [2, 0.8, 'the GIANT banana: very deep rubbery pop-whoomp with a wet end'], splat: [3, 0.4, 'soft ripe banana bursts on something: thick wet splat, not disgusting'], reload: [1, 1.3, 'bunch of bananas stuffed into a rubber tube, squeak, air pump twice'] },
  crossbow: { shot: [2, 0.5, 'crossbow string: hard wooden snap, short hum of the bow'], reload: [1, 0.9, 'string cranked back with ratchet clicks, bolt laid in'] },
  slingshot: { shot: [2, 0.4, 'rubber band snaps, small whip of air'], reload: [1, 0.4, 'rubber stretches, a tiny creak'], hit: [2, 0.25, 'hard little ball bonks off a head: tock'] },
  // --- to throw
  grenade: { arm: [1, 0.5, 'grenade pin pulled out, spring lever pings away'], tick: [1, 0.08, 'small electronic blink beep'] , land: [2, 0.4, 'heavy small iron ball bounces on stone and rolls a bit'] },
  dynamite: { arm: [1, 0.6, 'match struck, fuse catches fire'], fuse: [L, 2, 'fuse burning: hiss and crackling sparks'], land: [2, 0.35, 'bundle of cardboard sticks drops on stone'] },
  shuriken: { throw: [2, 0.4, 'thin steel star leaves the hand, spinning hum: zzing'], hit: [2, 0.25, 'steel star sticks: short thin tk'], land: [2, 0.4, 'steel star bites into wood and rings very shortly'] },
  // --- blades. _hit = the cut on a cloth-dressed, furry monkey: clean and dry, NO wet or gory sound (kids play this)
  katana: { swing: [3, 0.35, 'long thin very sharp sword cuts the air: fine singing swish'], hit: [2, 0.5, 'one perfectly clean slice through cloth, thin ringing steel after it'], draw: [1, 0.7, 'katana drawn from its wooden sheath'] },
  combat_knife: { swing: [2, 0.2, 'small quick knife swish'], hit: [2, 0.3, 'firm knife stab into thick cloth: tup'], draw: [1, 0.35, 'knife out of a hard plastic holder'] },
  kitchen_knife: { swing: [2, 0.2, 'thin light kitchen knife swish'], hit: [2, 0.25, 'quick chop like through a crisp cucumber'], draw: [1, 0.4, 'kitchen knife pulled out of a wooden knife block'] },
  cleaver: { swing: [2, 0.3, 'wide flat heavy blade, low swish'], hit: [2, 0.4, 'butcher chop on a wooden board: TOCK'] },
  machete: { swing: [2, 0.35, 'wide jungle blade, leafy broad swish'], hit: [2, 0.4, 'machete chops through a thick green plant stem'] },
  sword: { swing: [2, 0.45, 'heavy knight sword, broad slow whoosh'], hit: [2, 0.6, 'heavy sword hits a leather coat, deep thud with steel ring'], draw: [1, 0.8, 'knight sword drawn from a metal sheath'] },
  axe: { swing: [2, 0.45, 'heavy axe through the air, low whoom'], hit: [2, 0.45, 'axe bites deep into wood: heavy THOCK'] },
  kunai: { throw: [2, 0.35, 'small throwing knife with a cloth ribbon fluttering, straight fast fip'], hit: [2, 0.25, 'small pointed iron sticks: thp'] },
  // --- smash: _hit = real things hitting something soft with fur, plus the thing itself ringing
  baseball_bat: { swing: [2, 0.35, 'wooden bat fast swing'], hit: [3, 0.45, 'wooden baseball bat CRACK, full hit'], homerun: [2, 1.4, 'the perfect home run crack, then something flies far away and a tiny twinkle at the end'] },
  hammer: { hit: [3, 0.35, 'carpenter hammer bonks something soft, short steel tonk'], squash: [1, 0.9, 'something soft is squashed flat like an accordion, then pops up again'] },
  sledgehammer: { swing: [2, 0.55, 'very heavy slow swing, deep air'], hit: [2, 0.6, 'sledgehammer hit: massive deep thump'], quake: [2, 1.3, 'sledgehammer on the stone floor: ground shakes, stones rattle'] },
  mace: { swing: [2, 0.45, 'heavy iron ball on a stick swings'], hit: [2, 0.5, 'spiked iron ball crunches into a leather cushion, dull clank'] },
  nunchucks: { swing: [3, 0.3, 'nunchucks whirl: whup with chain rattle'], hit: [3, 0.2, 'short hard wooden tok'] },
  crowbar: { hit: [3, 0.6, 'steel crowbar hits: hard ringing clang on something padded'], crate: [2, 0.8, 'crowbar breaks a wooden crate open: creak, crack'] },
  wrench: { hit: [3, 0.5, 'big wrench clonk: brighter and shorter than the crowbar'] },
  brass_knuckles: { hit: [3, 0.3, 'hard dry punch with a small metal click'], uppercut: [2, 0.8, 'huge punch upwards, then something whooshes up into the sky'] },
  // --- fun stuff: each its own joke, but like the real thing
  pen: { hit: [2, 0.35, 'ball pen click, then a poke'], ink: [2, 0.3, 'small squirt of ink'] },
  pencil: { hit: [2, 0.3, 'wooden pencil pokes paper, tiny crack of the tip'], throw: [1, 0.3, 'light wooden dart flies'] },
  frying_pan: { swing: [2, 0.4, 'flat pan through the air, hollow whoosh'], hit: [3, 1.4, 'iron frying pan on a head: GONG, warm and long ringing'] },
  banana: { hit: [3, 0.3, 'soft fruity slap with a banana peel'], throw: [1, 0.9, 'banana spins like a boomerang: wup wup wup wup'], slip: [2, 0.9, 'foot slips on a banana peel: squeaky slide, then a short fall'] },
  umbrella: { swing: [1, 0.3, 'closed umbrella pokes forward, cloth flaps'], hit: [2, 0.4, 'poke with an umbrella tip, folded cloth rustles'], open: [1, 0.5, 'umbrella springs open: fwump'] },
  guitar: { swing: [2, 0.5, 'guitar swung, strings hum softly in the wind'], hit: [3, 1.6, 'electric guitar smashed on something: wooden crash and a wild distorted rock chord'] , spark: [2, 0.4, 'electric cable sparks'] },
  plunger: { hit: [2, 0.4, 'rubber plunger sticks on: thwop, sucking'], plop: [2, 0.5, 'plunger pulled off: big round PLOP'], land: [1, 0.4, 'rubber plunger sticks to a smooth wall, wobbles'] },
  fish: { swing: [2, 0.35, 'wet floppy fish flies through the air, drops of water'], hit: [3, 0.45, 'big wet fish slap in the face'] },
  baguette: { hit: [3, 0.35, 'fresh crusty baguette breaks on a head: crunchy bonk, crumbs fall'] },
  keyboard: { hit: [3, 0.7, 'computer keyboard smashed: plastic clack, keys fly and rattle on the floor'] },
  stop_sign: { swing: [2, 0.5, 'big flat metal sign wobbles in the wind'], hit: [2, 1.0, 'metal traffic sign BWANG, wobbling sheet metal'], stop: [1, 0.5, 'one short traffic police whistle'] },
  lollipop: { hit: [3, 0.4, 'hard candy tonk with a tiny sugar crackle'] },
  scissors: { hit: [3, 0.3, 'big sharp scissors: snip snip'], swing: [2, 0.25, 'scissors open: shhk'] },
};

/** Sounds that many weapons use together. */
export const SHARED = {
  swing_light: [3, 0.25, 'light thing swung quickly through the air'], swing_heavy: [3, 0.45, 'heavy thing swung through the air'], throw: [3, 0.35, 'something thrown hard, turning over in the air'], catch: [2, 0.2, 'thing lands in a furry hand'],
  bullet_body: [3, 0.2, 'bullet hits a thick jacket: soft dull pff, no wet sound'], bullet_wall: [4, 0.35, 'bullet hits a plaster wall, grains of dust fall'], bullet_wood: [3, 0.35, 'bullet hits a wooden crate, splinter'], shell: [3, 0.5, 'one brass shell falls on stone, tings twice'],
  stick_wood: [3, 0.35, 'blade sticks in wood and shakes: thunk-dddr'], clash_blade: [3, 0.6, 'steel blade scrapes a stone wall, small spark'], clash_metal: [3, 0.5, 'metal thing hits a stone wall'], clash_soft: [3, 0.3, 'wooden or plastic thing hits a stone wall'], land_metal: [2, 0.5, 'metal thing drops on stone'], land_soft: [2, 0.35, 'light thing drops on stone'],
  boom_small: [2, 1.4, 'small round explosion with a pop, light gravel'], boom_big: [2, 2.4, 'grenade explosion outdoors: hard thump, deep body, stones rain down'], boom_huge: [2, 3.2, 'dynamite: very big slow deep explosion, long rolling echo, debris'], crate_break: [3, 0.9, 'wooden crate bursts, boards fall'],
  fall: [3, 0.35, 'furry body with clothes falls softly on sand and stone'], ko: [2, 1.3, 'little birds twitter in a circle round a dizzy head'], poof: [2, 0.5, 'soft puff of smoke, someone vanishes'], bat_back: [1, 0.5, 'a grenade is hit back with a bat: tonk'],
};

export const LOOP = L;
/** All files: { id, file, takes, loop, sec, text, weapon }. */
export const SOUNDS = [...Object.entries(OWN).flatMap(([w, o]) => Object.entries(o).map(([k, v]) => [`${w}_${k}`, v, w])), ...Object.entries(SHARED).map(([k, v]) => [k, v, null])]
  .map(([id, [n, sec, text], weapon]) => ({ id, weapon, loop: n === L, takes: n === L ? 1 : n, sec, text, files: n === L ? [`${id}.ogg`] : Array.from({ length: n }, (_, i) => `${id}_${i + 1}.mp3`) }));
