// How every weapon works. PURE data (no three.js): the game, the test range and the tests all read this one table.
// Units: metres, seconds, degrees. Weapon space: y up, forward -z, the palm at 0,0,0 (assets/weapons/README.md).
// A monkey has 100 health. push = how fast (m/s) it is sent flying. Children are never hurt (see canHurt).

export const RULES = {
  health: 100, headBonus: 1.35,
  flopPush: 2.6,          // pushes stronger than this throw a monkey off its feet, weaker ones only make it stagger
  downTime: 1.6,          // s on the floor before it gets up
  koTime: 3.2,            // s knocked out with stars, then it vanishes in a puff and a new one comes
  swingMin: 1.6,          // m/s: a slower hand does not hurt anybody (no accidents while you climb or swing)
  swingFull: 6,           // m/s: a normal swing = the numbers in the table; faster hits harder, up to swingMax times
  swingMax: 1.4,
  blood: 1,               // 0 = off, 1 = light: a few drops and a small spot that fades
  bloodDrops: 7, bloodFade: 5,
  gravity: 9.81,
  shotPushesPlayer: false,  // shotguns could push you back in the air: only after the user asks (never touch the movement)
};

/** The two children (Ben and Lulu) fall, hang in your hand and fly like everybody (v116), but nothing wounds them: no health lost, no blood, no blade goes in. */
export const CHILDREN = ['kid_cap', 'girl_bow'];
export const canHurt = (npcName) => !CHILDREN.includes(npcName);

// --- what comes out of a gun -------------------------------------------------------------------
// g = gravity share, r = size for hitting, look = how it is drawn, boom = explosion radius, bounce = times it jumps on, pierce = monkeys it goes through
export const SHOTS = {
  bullet: { g: 0, r: 0.02, look: 'tracer', life: 1.2, blood: 1 },
  pellet: { g: 0, r: 0.02, look: 'tracer', life: 0.35, blood: 0.35 },
  slug: { g: 0, r: 0.03, look: 'beam', life: 1.2, blood: 1.3, pierce: 3 },
  banana: { g: 0.45, r: 0.07, look: 'banana', life: 4, splat: 0xffd63a, peel: 0.34 },
  rocket: { g: 0, r: 0.1, look: 'rocket', life: 5, boom: 4.2, trail: 'smoke', speedUp: 26 },
  nade: { g: 1, r: 0.05, look: 'nade', life: 1.8, boom: 3, bounce: 9, popOnHit: true, trail: 'thin' },
  bolt: { g: 0.25, r: 0.03, look: 'bolt', life: 5, stick: true, blood: 0.8 },
  ball: { g: 0.6, r: 0.03, look: 'ball', life: 4, bounce: 3 },
};

const W = {};
const gun = (name, title, o) => { W[name] = { name, title, use: 'gun', shot: 'bullet', n: 1, spread: 1, push: 1.2, speed: 95, mag: 30, reload: 1.3, kick: 0.5, flash: 1, tint: 0xffc14a, sound: 'shot', pitch: 1, club: 12, throw: { how: 'bounce', speed: 11 }, ...o }; };
const melee = (name, title, o) => { W[name] = { name, title, use: 'melee', r: 0.05, rest: 0.3, sound: 'thump', pitch: 1, throw: { how: 'bounce', speed: 13 }, ...o }; };

// --- guns: trigger shoots ------------------------------------------------------------------------
gun('ak47', 'AK-47', { mode: 'auto', rate: 10, dmg: 15, spread: 1.7, push: 1.6, kick: 0.75, muzzle: [0, 0.07, -0.56], tint: 0xff9a3a, pitch: 0.85, how: 'Hold to fire. Hits hard, climbs up while you hold it.' });
gun('m4', 'M4', { mode: 'auto', rate: 12.5, dmg: 11, spread: 0.7, kick: 0.4, muzzle: [0, 0.087, -0.54], pitch: 1.05, how: 'Hold to fire. Straight and calm, best far away.' });
gun('glock', 'Glock', { mode: 'semi', rate: 7, dmg: 16, spread: 0.8, mag: 15, reload: 0.9, muzzle: [0, 0.071, -0.165], pitch: 1.25, how: 'One shot per pull. Quick and light.' });
gun('desert_eagle', 'Golden Hand Cannon', { mode: 'semi', rate: 3, dmg: 55, spread: 0.6, push: 5, mag: 7, kick: 1.7, flash: 1.7, muzzle: [0, 0.084, -0.22], tint: 0xffe27a, pitch: 0.62, how: 'One huge golden shot. Throws a monkey off its feet.' });
gun('revolver', 'Revolver', { mode: 'semi', rate: 2.6, dmg: 48, spread: 0.5, push: 4, mag: 6, reload: 1.7, kick: 1.3, flash: 1.4, muzzle: [0, 0.092, -0.265], pitch: 0.75, how: 'Six strong shots, then all six are loaded again.' });
gun('uzi', 'Uzi', { mode: 'auto', rate: 18, dmg: 7, spread: 4.5, push: 0.8, mag: 32, kick: 0.45, flash: 0.8, muzzle: [0, 0.084, -0.245], pitch: 1.35, how: 'Sprays very fast. For close by, one in each hand.' });
gun('mp5', 'MP5', { mode: 'auto', rate: 13, dmg: 9, spread: 1.3, push: 0.9, kick: 0.28, flash: 0.7, muzzle: [0, 0.086, -0.385], pitch: 1.2, how: 'Fast and almost no shake.' });
gun('p90', 'P90', { mode: 'auto', rate: 15, dmg: 8, spread: 2, push: 0.8, mag: 50, kick: 0.3, flash: 0.7, muzzle: [0, 0.074, -0.265], tint: 0x9dff7a, pitch: 1.45, how: '50 green shots in one go.' });
gun('tommy_gun', 'Tommy Gun', { mode: 'auto', rate: 11, dmg: 12, spread: 2.8, push: 1.4, mag: 50, reload: 1.8, kick: 0.6, muzzle: [0, 0.082, -0.455], pitch: 0.95, how: 'The gangster drum: 50 loud shots.' });
gun('pump_shotgun', 'Pump Shotgun', { mode: 'pump', rate: 1.25, dmg: 11, n: 8, shot: 'pellet', spread: 5, push: 1.5, speed: 75, mag: 6, reload: 2, kick: 1.9, flash: 1.8, muzzle: [0, 0.092, -0.535], sound: 'shotgun', how: '8 pellets. Close up it blows a monkey away, far away it only tickles. It pumps itself after each shot.' });
gun('double_barrel', 'Double Barrel', { mode: 'semi', rate: 4, dmg: 11, n: 12, shot: 'pellet', spread: 8, push: 1.7, speed: 70, mag: 2, reload: 1.5, kick: 2.6, flash: 2.3, muzzle: [0, 0.101, -0.47], sound: 'shotgun', pitch: 0.8, how: 'Two giant blasts, then it reloads.' });
gun('sniper', 'Sniper Rifle', { mode: 'semi', rate: 0.9, dmg: 100, shot: 'slug', spread: 0, push: 6, speed: 220, mag: 5, reload: 2, kick: 2.2, flash: 1.8, muzzle: [0, 0.09, -0.715], tint: 0xbfe9ff, sound: 'sniper', how: 'One shot, one knock-out. Leaves a line in the air and goes through three in a row.' });
gun('minigun', 'Minigun', { mode: 'auto', rate: 30, dmg: 7, spread: 3.2, push: 1.1, mag: 300, reload: 3, spinUp: 0.7, kick: 0.35, flash: 1.3, muzzle: [0, 0.08, -0.625], tint: 0xffd23a, pitch: 0.95, shells: 2,
  part: { how: 'spin', box: [[-0.06, 0.02, -0.63], [0.06, 0.14, -0.275]], axis: 0.08 }, how: 'The barrels spin up first (0.7 s), then a stream of 30 shots a second with shells raining down. The barrels keep turning when you let go.' });
gun('rocket_launcher', 'Rocket Launcher', { mode: 'semi', rate: 1, dmg: 90, shot: 'rocket', spread: 0.3, push: 11, speed: 16, mag: 1, reload: 1.6, kick: 1.6, flash: 1.2, muzzle: [0, 0.1, -0.45], tint: 0xff7a2a, sound: 'rocket',
  part: { how: 'hide', box: [[-0.06, 0.04, -0.6], [0.06, 0.16, -0.275]] }, how: 'The red rocket really leaves the tube, gets faster with a smoke tail and blows up. Smoke also puffs out of the back.' });
gun('grenade_launcher', 'Grenade Launcher', { mode: 'semi', rate: 2.4, dmg: 60, shot: 'nade', spread: 0.6, push: 8, speed: 17, mag: 6, reload: 2.4, kick: 1.1, flash: 0.9, muzzle: [0, 0.118, -0.37], tint: 0x8dff6a, sound: 'thunk', how: 'Plop! Little green balls fly in an arc, jump on the floor and pop. On a monkey they pop at once.' });
gun('banana_blaster', 'Banana Blaster', { mode: 'auto', rate: 7, dmg: 14, shot: 'banana', spread: 1.8, push: 2.2, speed: 24, mag: 40, reload: 1.4, kick: 0.6, flash: 0.9, muzzle: [0, 0.063, -0.405], tint: 0xfff06a, sound: 'pop', every: { n: 10, size: 3, dmg: 60, push: 9 },
  how: 'Shoots tumbling bananas that burst into yellow mush. Some leave a peel on the floor: who steps on it slips. Every 10th shot is a GIANT banana.' });
gun('crossbow', 'Crossbow', { mode: 'semi', rate: 1.1, dmg: 70, shot: 'bolt', spread: 0.2, push: 3.2, speed: 42, mag: 1, reload: 0.9, kick: 0.5, flash: 0, muzzle: [0, 0.097, -0.3], sound: 'twang',
  part: { how: 'hide', box: [[-0.09, 0.0905, -0.38], [0.09, 0.19, -0.0]] }, how: 'Silent. The arrow stays stuck in the wall or in the monkey.' });

// --- to throw ------------------------------------------------------------------------------------
W.slingshot = { name: 'slingshot', title: 'Slingshot', use: 'gun', mode: 'semi', rate: 2.2, dmg: 26, n: 1, shot: 'ball', spread: 0.4, push: 2.8, speed: 32, mag: 99, reload: 0.5, kick: 0.4, flash: 0, tint: 0xc3cfdb, muzzle: [0, 0.14, -0.02], sound: 'twang', pitch: 1.4, club: 8, throw: { how: 'bounce', speed: 11 }, how: 'In VR you pull the ball back with the other hand and let go: further = faster. The ball bonks and jumps on.' };
W.grenade = { name: 'grenade', title: 'Grenade', use: 'bomb', fuse: 2.6, boom: 5, dmg: 110, push: 11, sound: 'pin', club: 8, throw: { how: 'bounce', speed: 12 }, how: 'Trigger pulls the pin, then throw. It rolls and blinks red faster and faster, then BOOM: flash, fire ball, smoke ring, and everybody flies away. The bat can hit it back.' };
W.dynamite = { name: 'dynamite', title: 'Dynamite', use: 'bomb', fuse: 3.6, boom: 7, dmg: 140, push: 14, sound: 'fuse', club: 8, throw: { how: 'bounce', speed: 10 }, how: 'Trigger lights the fuse, it hisses and sparks. Longer wait, much bigger BOOM.' };
W.shuriken = { name: 'shuriken', title: 'Ninja Star', use: 'throw', dmg: 38, push: 1.2, blood: 0.7, rest: 0.22, club: 6, sound: 'zing', throw: { how: 'star', speed: 27, spin: 34, seek: 7 }, how: 'Flies flat, spinning so fast it hums, bends a little toward the monkey you aim at and sticks. The next star is in your hand at once.' };

// --- blades: go through, light blood ----------------------------------------------------------------
const stick = (speed, spin = 13) => ({ how: 'stick', speed, spin });
melee('katana', 'Katana', { hit: 'cut', swing: 'slash', from: 0.08, to: 0.76, dmg: 70, push: 1.4, stab: true, special: 'late', sound: 'slice', pitch: 1.2, throw: stick(16, 10), how: 'Slices clean through with a white line. The monkey stands still for a moment... then falls over.' });
melee('combat_knife', 'Combat Knife', { hit: 'cut', swing: 'stab', from: 0.06, to: 0.25, dmg: 42, push: 0.9, stab: true, rest: 0.18, sound: 'slice', pitch: 1.5, throw: stick(19, 18), how: 'Goes through when you slice, stays in when you stab. Pull it out again. Great to throw: turns over and lands tip first.' });
melee('kitchen_knife', 'Kitchen Knife', { hit: 'cut', swing: 'slash', from: 0.07, to: 0.3, dmg: 36, push: 0.8, stab: true, rest: 0.18, sound: 'slice', pitch: 1.6, throw: stick(17, 16), how: 'Fast little cuts, or stab.' });
melee('cleaver', 'Cleaver', { hit: 'cut', swing: 'chop', from: 0.1, to: 0.26, dmg: 60, push: 1.6, r: 0.1, sound: 'chop', throw: stick(15, 12), how: 'CHOP from above. Heavy, sticks in wood when thrown.' });
melee('machete', 'Machete', { hit: 'cut', swing: 'slash', from: 0.08, to: 0.49, dmg: 52, push: 1.8, stab: true, sound: 'slice', throw: stick(15, 11), how: 'Wide jungle cuts, hits everybody in the way. The point goes in and stays.' });
melee('sword', 'Knight Sword', { hit: 'cut', swing: 'slash', from: 0.08, to: 0.64, dmg: 62, push: 3.2, stab: true, sound: 'slice', pitch: 0.8, throw: stick(14, 9), how: 'Heavy cut that also pushes them over. Stab works too.' });
melee('axe', 'Fire Axe', { hit: 'cut', swing: 'chop', from: 0.24, to: 0.4, dmg: 80, push: 3.6, r: 0.13, sound: 'chop', pitch: 0.8, throw: stick(15, 11), how: 'Big swing. Thrown, it turns over and over and stays stuck.' });
melee('kunai', 'Kunai', { hit: 'cut', swing: 'stab', from: 0.06, to: 0.25, dmg: 36, push: 0.8, stab: true, rest: 0.18, sound: 'slice', pitch: 1.7, throw: stick(24, 0), how: 'Made to throw: flies straight like an arrow with its red ribbon behind it.' });

// --- smash: no blood, stars and flying monkeys ----------------------------------------------------------
melee('baseball_bat', 'Baseball Bat', { hit: 'smash', swing: 'side', from: 0.25, to: 0.59, dmg: 45, push: 6.5, special: 'homerun', sound: 'bat', how: 'CRACK! A really fast swing is a home run: the monkey flies far away with a twinkle. Also hits grenades back.' });
melee('hammer', 'Hammer', { hit: 'smash', swing: 'chop', from: 0.17, to: 0.25, dmg: 48, push: 2.8, r: 0.08, special: 'squash', sound: 'bonk', how: 'On the head from above: the monkey is squashed flat and pops back up.' });
melee('sledgehammer', 'Sledgehammer', { hit: 'smash', swing: 'chop', from: 0.34, to: 0.47, dmg: 85, push: 7, r: 0.1, rest: 0.5, special: 'quake', sound: 'bonk', pitch: 0.6, how: 'Slow and super strong. Hit the floor: a shock wave makes everybody near you jump.' });
melee('mace', 'Spiked Mace', { hit: 'smash', swing: 'side', from: 0.24, to: 0.42, dmg: 65, push: 5, r: 0.1, blood: 0.5, sound: 'bonk', pitch: 0.8, how: 'Heavy smash with a few drops from the spikes.' });
melee('nunchucks', 'Nunchucks', { hit: 'smash', swing: 'side', from: 0.02, to: 0.24, dmg: 16, push: 1.7, r: 0.09, rest: 0.07, sound: 'bonk', pitch: 1.6, how: 'Many quick bonks in one swing: bok-bok-bok.' });
melee('crowbar', 'Crowbar', { hit: 'smash', swing: 'side', from: 0.2, to: 0.4, dmg: 45, push: 4, sound: 'clang', how: 'Hard clang. Its hook can break crates open.' });
melee('wrench', 'Wrench', { hit: 'smash', swing: 'chop', from: 0.13, to: 0.27, dmg: 40, push: 3.4, sound: 'clang', pitch: 1.3, how: 'Clonk! Good to throw: it bounces off one head and on to the next.' });
melee('brass_knuckles', 'Brass Knuckles', { hit: 'smash', swing: 'punch', from: -0.05, to: 0.05, dmg: 34, push: 3.6, r: 0.08, rest: 0.16, special: 'uppercut', sound: 'thump', pitch: 1.2, how: 'Your punch, three times as strong. A punch upwards sends them into the sky.' });

// --- fun stuff: each with its own joke ------------------------------------------------------------------
melee('pen', 'Giant Pen', { hit: 'cut', swing: 'stab', from: 0.05, to: 0.225, dmg: 34, push: 1, stab: true, mess: 'ink', sound: 'slice', pitch: 1.8, throw: stick(20, 0), how: 'Stabs with blue ink instead of blood. Leaves ink spots on everything.' });
melee('pencil', 'Giant Pencil', { hit: 'cut', swing: 'stab', from: 0.05, to: 0.27, dmg: 40, push: 1, stab: true, sound: 'slice', pitch: 1.4, throw: stick(20, 0), how: 'The sharp end stabs and stays in. Flies like a dart.' });
melee('frying_pan', 'Frying Pan', { hit: 'smash', swing: 'side', from: 0.15, to: 0.36, dmg: 46, push: 4.6, r: 0.11, special: 'dizzy', sound: 'gong', how: 'GONG! The monkey sees stars and walks in circles. Also knocks things back at them.' });
melee('banana', 'Banana', { hit: 'smash', swing: 'side', from: 0.04, to: 0.18, dmg: 20, push: 2.8, mess: 'banana', special: 'peel', sound: 'splat', throw: { how: 'boomerang', speed: 14, spin: 16 }, how: 'Slaps, and thrown it comes back like a boomerang. Drops a peel where it hits: slippery!' });
melee('umbrella', 'Umbrella', { hit: 'smash', swing: 'stab', from: 0.1, to: 0.62, dmg: 28, push: 4.2, sound: 'thump', pitch: 1.4, throw: stick(17, 0), how: 'Poke them away from you. Thrown, it flies like a spear.' });
melee('guitar', 'Electric Guitar', { hit: 'smash', swing: 'chop', from: 0.2, to: 0.48, dmg: 75, push: 7.5, r: 0.12, rest: 0.45, mess: 'spark', sound: 'chord', how: 'KRANGG! A loud rock chord and electric sparks with every smash.' });
melee('plunger', 'Plunger', { hit: 'smash', swing: 'stab', from: 0.24, to: 0.35, dmg: 18, push: 4, r: 0.09, rest: 0.9, special: 'suck', sound: 'plop', throw: stick(16, 0), how: 'Sticks to the monkey, drags it along, then PLOP it flies off. Thrown, it stays on walls.' });
melee('fish', 'Slap Fish', { hit: 'smash', swing: 'side', from: 0.08, to: 0.34, dmg: 22, push: 3.6, r: 0.08, rest: 0.2, mess: 'water', special: 'spin', sound: 'slap', how: 'Wet slap! The monkey spins around like a top.' });
melee('baguette', 'Baguette', { hit: 'smash', swing: 'side', from: 0.06, to: 0.44, dmg: 26, push: 3.4, mess: 'crumbs', sound: 'thump', pitch: 1.6, how: 'Crunchy bonk, crumbs everywhere.' });
melee('keyboard', 'Keyboard', { hit: 'smash', swing: 'chop', from: 0.05, to: 0.36, dmg: 44, push: 4, r: 0.08, mess: 'keys', sound: 'clack', how: 'The keys fly off in all directions.' });
melee('stop_sign', 'Stop Sign', { hit: 'smash', swing: 'side', from: 0.32, to: 0.6, dmg: 60, push: 7, r: 0.13, rest: 0.45, special: 'stop', sound: 'clang', pitch: 0.7, how: 'STOP! The monkey freezes for a second... and then it flies.' });
melee('lollipop', 'Giant Lollipop', { hit: 'smash', swing: 'side', from: 0.2, to: 0.37, dmg: 30, push: 4, r: 0.09, mess: 'candy', sound: 'bonk', pitch: 1.9, how: 'Sweet bonk with a rain of pink sugar.' });
melee('scissors', 'Giant Scissors', { hit: 'cut', swing: 'stab', from: 0.08, to: 0.32, dmg: 44, push: 1, stab: true, rest: 0.14, sound: 'snip', throw: stick(17, 14), how: 'Snip snip! Quick cuts, or throw them.' });

export const WEAPONS = W;
