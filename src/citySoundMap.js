// Which file in sounds/city/ belongs to what in the big city (branch claude/city-map-ad8d20). PURE, not wired into the game yet.
// The city has no material field: a box only has a `tag` (model or builder name), and windows are painted on,
// so a tower is one sound for glass and wall alike.
const BY_TAG = [
  [/^houses:|seawall|pillar|chimney|fountain|floor|step|helipad|rock/, 'brick'],
  [/^towers:/, 'glass'],
  [/car|taxi|bus|van_|truck|jeep|scooter/, 'carbody'],
  [/steel|rail|bridge(?!_long)|lamp|traffic_light|ac_unit|vent|antenna|solar|dumpster|trash|hydrant|mailbox|fence|monkey_bars|crane|train/, 'metal'],
  [/trampoline/, 'trampoline'],
  [/parasol|clothes_line/, 'cloth'],
  [/lawn/, 'grass'],
  [/^(tree_|climb_)|palm|pine|willow/, 'wood'],
  [/bench|water_tower|crate|picnic_table|pergola|rope_bridge_long|boardwalk|post|lobby/, 'wood'],
];
/** Sound for a hand hit on a solid box. */
export const surfaceSound = (tag = '') => (BY_TAG.find(([re]) => re.test(tag)) || [null, 'brick'])[1];
/** Sound for a hand hit on open ground (no box there). kind: 'beach' | 'water' | 'grass' | 'road' | 'paving'. */
export const groundSound = (kind) => ({ beach: 'sand', water: 'splash', grass: 'grass', road: 'pavement', paving: 'pavement' })[kind] || 'pavement';
/** Loop for a builder's job (w.data.npcs.workers[].job). 'hammer' and 'bricks' are one-shots timed to the work. */
export const jobSound = { hammer: 'hammer', bricks: 'brick', jackhammer: 'jackhammer', welder: 'welder', excavator: 'excavator' };
/** Engine loop for a car type. */
export const carSound = (type = '') => (/bus/.test(type) ? 'bus' : 'car');
/** Files that loop (.ogg); every other name is a one-shot .mp3. */
export const LOOPS = ['car', 'bus', 'train', 'boat', 'monkeys', 'building', 'jackhammer', 'welder', 'excavator', 'fountain', 'waterfall', 'waves', 'portalhum'];

/** One sound per material name from the map's materialAt() (src/city/materials.js on the map branch). Use this first;
 *  surfaceSound / groundSound above are the fallback where there is no material. */
export const MATERIAL_SOUND = {
  brick: 'brick', stone: 'stone', plaster: 'plaster', concrete: 'concrete', glass: 'glass', roof: 'roof', rooftile: 'rooftile',
  metal: 'metal', sheetmetal: 'sheetmetal', wood: 'wood', crate: 'crate', bark: 'bark',
  leaves: 'leaves', grass: 'grass', dirt: 'dirt', sand: 'sand', rock: 'rock',
  asphalt: 'asphalt', sidewalk: 'pavement', paving: 'paving',
  cloth: 'cloth', rope: 'rope', sign: 'sign', plastic: 'plastic', rubber: 'rubber', car: 'carbody',
  carpet: 'carpet', trampoline: 'trampoline', monkey: 'monkeyoi',
};
export const materialSound = (name) => MATERIAL_SOUND[name] || 'brick';

/** Hands and feet: three recordings per family (tap_<family>_1..3.mp3, the set the user approved on 2026-12-25, all equally loud). material → [family, pitch]. */
export const TAPS = {
  grass: ['grass', 1], leaves: ['leaves', 1], dirt: ['dirt', 1], sand: ['sand', 1],
  stone: ['stone', 1], rock: ['stone', 0.92], brick: ['stone', 1.04], concrete: ['stone', 0.96], sidewalk: ['stone', 1], paving: ['stone', 1.05], asphalt: ['stone', 0.9], plaster: ['stone', 1.08], roof: ['dirt', 1.06], rooftile: ['stone', 1.1],
  wood: ['wood', 1], crate: ['wood', 1.06], bark: ['wood', 0.92], sign: ['wood', 1.1],
  metal: ['metal', 1], sheetmetal: ['metal', 0.95], car: ['metal', 0.9], glass: ['glass', 1],
  cloth: ['cloth', 1], carpet: ['cloth', 0.95], rope: ['cloth', 1.08], trampoline: ['cloth', 0.9], rubber: ['plastic', 0.9], plastic: ['plastic', 1], water: ['water', 1],
};
export const tapOf = (material) => TAPS[material] || TAPS.stone;
export const TAP_FAMILIES = [...new Set(Object.values(TAPS).map((t) => t[0]))];
/** Files with two or three recordings (name + number): how many. */
export const TAKES = { 'land-air': 2, 'land-tap': 2, ...Object.fromEntries(TAP_FAMILIES.map((f) => ['tap_' + f + '_', 3])) };

/** Who each monkey is, by NPC type on the map (npc.name there is the type). Voice files: voice_<name>_hi / _bump. */
export const MONKEY_NAMES = {
  dad_green: 'marco', mom_red: 'rosa', kid_cap: 'benny', girl_bow: 'lulu', grandpa: 'gus', grandma: 'mabel',
  hippie: 'sunny', hipster: 'theo', tourist: 'frankie', baller: 'dex', runner: 'zoe', builder: 'hank',
};
/** Every line each monkey has: its name once, short hellos, met before, bumped, hit, getting up, afraid of you, for a friend that was hit. */
export const VOICE_LINES = ['hi', 'hey1', 'hey2', 'again', 'bump', 'bump2', 'ouch1', 'ouch2', 'up1', 'up2', 'back', 'friend'];
/** Voice line of a monkey. kind: 'hi' (greets you) | 'bump' (you flew into them). */
export const monkeyVoice = (type, kind = 'hi') => 'voice_' + (MONKEY_NAMES[type] || 'marco') + '_' + (VOICE_LINES.includes(kind) ? kind : 'hi');
