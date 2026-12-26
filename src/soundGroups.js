// The volume groups of the sound page in the menu, and which group each sound belongs to. PURE.
// audio.js makes one volume knob (gain node) per group; 'all' is the master knob behind them.
export const SOUND_GROUPS = ['all', 'web', 'wind', 'touch', 'people', 'cars', 'city', 'weapons'];

const BY_NAME = [
  [/^(voice_|monkey)/, 'people'],
  [/^(car|bus|train|trainstop|horn|icecream)$/, 'cars'],
  // 'brick' here = a bricklayer at work; a hand on a brick wall plays a tap_ file
  [/^(building|jackhammer|welder|excavator|hammer|brick|fountain|waterfall|waves|boat|shiphorn|portal|portalhum)$/, 'city'],
];
/** Group of a file in sounds/city/ (name without .mp3 / .ogg). What you cause yourself (hands, feet, landing, falling into water) is 'touch'. */
export const citySoundGroup = (name) => (BY_NAME.find(([re]) => re.test(name)) || [null, 'touch'])[1];
