// The weapons page (PURE): the 50 weapons in their groups, and where their pictures are.
// Made from the weapons branch (assets/weapons/weapons.json); the pictures (assets/menu/weapons.webp) are taken from the models, in this order.
export const PICTURE = { url: './assets/menu/weapons.webp', w: 256, h: 160, columns: 8 };
export const GROUPS = [['guns', 'Guns'], ['throw', 'Throw'], ['blades', 'Blades'], ['blunt', 'Smash'], ['fun', 'Fun']];
const LIST = {
  guns: [
    ['ak47', 'AK-47'], ['m4', 'M4'], ['glock', 'Glock'], ['desert_eagle', 'Golden Hand Cannon'],
    ['revolver', 'Revolver'], ['uzi', 'Uzi'], ['mp5', 'MP5'], ['p90', 'P90'],
    ['tommy_gun', 'Tommy Gun'], ['pump_shotgun', 'Pump Shotgun'], ['double_barrel', 'Double Barrel'], ['sniper', 'Sniper Rifle'],
    ['minigun', 'Minigun'], ['rocket_launcher', 'Rocket Launcher'], ['grenade_launcher', 'Grenade Launcher'], ['banana_blaster', 'Banana Blaster'],
    ['crossbow', 'Crossbow'],
  ],
  throw: [
    ['slingshot', 'Slingshot'], ['grenade', 'Grenade'], ['dynamite', 'Dynamite'], ['shuriken', 'Ninja Star'],
  ],
  blades: [
    ['katana', 'Katana'], ['combat_knife', 'Combat Knife'], ['kitchen_knife', 'Kitchen Knife'], ['cleaver', 'Cleaver'],
    ['machete', 'Machete'], ['sword', 'Knight Sword'], ['axe', 'Fire Axe'], ['kunai', 'Kunai'],
  ],
  blunt: [
    ['baseball_bat', 'Baseball Bat'], ['hammer', 'Hammer'], ['sledgehammer', 'Sledgehammer'], ['mace', 'Spiked Mace'],
    ['nunchucks', 'Nunchucks'], ['crowbar', 'Crowbar'], ['wrench', 'Wrench'], ['brass_knuckles', 'Brass Knuckles'],
  ],
  fun: [
    ['pen', 'Giant Pen'], ['pencil', 'Giant Pencil'], ['frying_pan', 'Frying Pan'], ['banana', 'Banana'],
    ['umbrella', 'Umbrella'], ['guitar', 'Electric Guitar'], ['plunger', 'Plunger'], ['fish', 'Slap Fish'],
    ['baguette', 'Baguette'], ['keyboard', 'Keyboard'], ['stop_sign', 'Stop Sign'], ['lollipop', 'Giant Lollipop'],
    ['scissors', 'Giant Scissors'],
  ],
};
export const WEAPONS = Object.entries(LIST).flatMap(([group, l]) => l.map(([name, title]) => ({ name, title, group }))).map((w, i) => ({ ...w, i }));
export const PER_PAGE = 12;
export const pagesOf = (group) => Math.ceil(LIST[group].length / PER_PAGE);
export const shown = (group, page) => WEAPONS.filter((w) => w.group === group).slice(page * PER_PAGE, (page + 1) * PER_PAGE);
