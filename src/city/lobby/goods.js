// Which cosmetic goes to which stand of the mall, how big it is shown and on what wooden form it sits. PURE. The models themselves: cosmetics.js.
import { WARES } from './wares.js';
import { UPDATE, dropOf } from './drop.js';
export const PLACES = ['hat', 'face', 'badge', 'neck', 'back', 'shoulder', 'waist', 'tail', 'wrist', 'finger', 'held'];
export const SHOP_OF = { hat: 'hats', face: 'face', badge: 'badges', neck: 'neck', back: 'back', shoulder: 'back', waist: 'back', tail: 'back', wrist: 'hands', finger: 'hands', held: 'hands' };
export const ware = (name) => WARES.find((w) => w.name === name);
/** Fittings of each shop. floor = stands by name (see FLOOR in mall.js) with what stands on them, the first one in the middle; wall = two cabinets of n compartments, w metres wide, u from the middle, one row per height, H = height of a row. The rest of the shop's things fill the wall. Places with nothing on them say COMING SOON. */
export const FIT = {
  hats: { floor: { hero: 'crown', B1: 'astronaut_helmet', B2: 'sombrero', L1: 'banana_hat', L2: 'wizard_hat', L3: 'knight_helmet', R1: 'pirate_hat', R2: 'shark_hat' }, wall: { n: 6, w: 7.6, u: 5.7, rows: [0.8, 1.98] } },
  face: { floor: { hero: 'tiki_mask', B1: 'snorkel_mask', B2: 'beard', L2: 'duck_bill' }, wall: { n: 3, w: 5.4, u: 5.2, rows: [0.8, 1.98] } },
  badges: { floor: { hero: 'winner_rosette', B1: 'sheriff_badge', B2: 'crown_badge', L2: 'diamond_badge' }, wall: { n: 3, w: 5.4, u: 5.2, rows: [0.8, 1.98] } },
  neck: { floor: { hero: 'gold_medal', L2: 'gold_chain' }, wall: { n: 3, w: 6.0, u: 5.4, rows: [1.0], H: 1.4 } },
  back: { floor: { hero: 'angel_wings', B1: 'jetpack', B2: 'surfboard', L1: 'balloon_bunch', L3: 'hero_cape' }, wall: { n: 3, w: 5.4, u: 5.2, rows: [0.8, 1.98] } },
  hands: { floor: { hero: 'trophy', B1: 'boombox', B2: 'teddy_bear', L1: 'balloon', L3: 'banana_flag' }, wall: { n: 3, w: 5.4, u: 5.2, rows: [0.8, 1.98] } },
  drop: { floor: Object.fromEntries(['hero', 'B1', 'B2', 'L1', 'L2', 'L3', 'L4', 'R1', 'R2', 'R3'].map((p, i) => [p, dropOf(UPDATE)[i]])), wall: { n: 2, w: 4.6, u: 5.0, rows: [1.0], H: 1.4 } },
};
/** Shown a second time at the way in (window) and round the tree (new). Choosing one here is the same as in its shop. */
export const AGAIN = { window: ['top_hat', 'backpack', 'heart_glasses', 'torch'], new: dropOf(UPDATE).slice(1, 7) };
/** What hangs in the cabinets of a shop, in order. */
export const onWall = (shop) => { if (shop === 'drop') return dropOf(UPDATE).slice(10); const f = Object.values(FIT[shop].floor); return WARES.filter((w) => SHOP_OF[w.place] === shop && !f.includes(w.name)).map((w) => w.name); };

const CAP = { hat: 2.2, face: 2.4, badge: 6.2, neck: 2.8, back: 2, shoulder: 2, waist: 2, tail: 2, wrist: 3.4, finger: 7, held: 2.2 };
const TURN = { back: Math.PI, tail: Math.PI, held: Math.PI }, MORE = { banana_flag: -1.25, mohawk: 0.8, boombox: Math.PI / 2, shark_hat: 0.5, duck_hat: 0.5, dino_tail: 0.6, fox_tail: 0.6, monkey_tail: 0.6, parrot: -0.35, baby_ghost: -0.3, hero_cape: 0.35, jetpack: 0.35, backpack: 0.4, surfboard: 0.2, turtle_shell: 0.3, duck_bill: 0.6, eye_patch: 0.3, monocle: 0.2, wind_up_key: 0.35, diamond_ring: 0.5 };
/** On which part of the monkey a thing is shown: plain dummies cut from the player's own monkey (tools/monkeyShop.py), so everything sits as it will on the player. box = their size in the space of the monkey. */
export const DUMMY = { head: [[-0.214, 0.604, -0.185], [0.214, 0.927, 0.289]], body: [[-0.377, 0.013, -0.189], [0.377, 0.601, 0.224]] };
export const dummyOf = (place) => ({ hat: 'head', face: 'head', neck: 'body', back: 'body', shoulder: 'body', waist: 'body', tail: 'body' })[place] || null;
/** Wooden forms for the rest, in the space of the cosmetic (metres, (0, 0, 0) = where it sits on the monkey). Balls [x, y, z, rx, ry, rz], turned shapes { x, z, p: [[r, y], ...] }. */
export function form(w) {
  const pole = (x, z, r, y) => ({ x, z, p: [[r, w.min[1] - 0.02], [r, y], [0.001, y + r]] });
  if (dummyOf(w.place)) return []; switch (w.place) {
    case 'wrist': return [{ x: 0, z: 0, p: [[0.085, -0.15], [0.085, -0.13], [0.068, -0.11], [0.066, 0.06], [0.04, 0.1], [0.001, 0.11]] }];
    case 'finger': return [{ x: 0, z: 0, p: [[0.045, -0.06], [0.045, -0.05], [0.024, -0.04], [0.019, 0.035], [0.001, 0.05]] }];
    case 'badge': return [{ box: [0, -0.012, -0.024, 0.2, 0.225, 0.03], c: 0x3d4f86 }, { box: [0, -0.012, -0.036, 0.224, 0.249, 0.03], c: 0xfff6e2 }, { box: [0, -0.14, -0.04, 0.14, 0.02, 0.09], c: 0xdfae76 }];
    default: return [{ ...pole(0, 0, 0.02, w.min[1] + 0.02), p: [[0.055, w.min[1] - 0.025], [0.06, w.min[1] - 0.005], [0.05, w.min[1] + 0.012], [0.001, w.min[1] + 0.014]] }];
  }
}
/** Box round the thing and its form. */
function bounds(w, bare) {
  const a = [...w.min], b = [...w.max], D = !bare && DUMMY[dummyOf(w.place)]; if (D) for (let k = 0; k < 3; k++) { a[k] = Math.min(a[k], D[0][k] - w.at[k]); b[k] = Math.max(b[k], D[1][k] - w.at[k]); } if (!bare) for (const f of form(w)) { const lo = f.box ? [0, 1, 2].map((k) => f.box[k] - f.box[k + 3] / 2) : f.p ? [f.x - Math.max(...f.p.map((q) => q[0])), Math.min(...f.p.map((q) => q[1])), f.z - Math.max(...f.p.map((q) => q[0]))] : [0, 1, 2].map((k) => f[k] - f[k + 3]), hi = f.box ? [0, 1, 2].map((k) => f.box[k] + f.box[k + 3] / 2) : f.p ? [f.x + Math.max(...f.p.map((q) => q[0])), Math.max(...f.p.map((q) => q[1])), f.z + Math.max(...f.p.map((q) => q[0]))] : [0, 1, 2].map((k) => f[k] + f[k + 3]); for (let k = 0; k < 3; k++) { a[k] = Math.min(a[k], lo[k]); b[k] = Math.max(b[k], hi[k]); } } return [a, b];
}
/** How a thing stands in a free box W x H x D (its bottom in the middle at 0, 0, 0, front +z): { s scale, ry turn, x y z where its own (0, 0, 0) goes, h height, r half width }. bare = without its dummy or form. */
export function pose(name, W, H, D, bare = false) {
  const w = ware(name), [a, b] = bounds(w, bare), ry = (TURN[w.place] || 0) + (MORE[name] || 0), c = Math.cos(ry), n = Math.sin(ry); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (const x of [a[0], b[0]]) for (const z of [a[2], b[2]]) { const X = c * x + n * z, Z = -n * x + c * z; x0 = Math.min(x0, X); x1 = Math.max(x1, X); z0 = Math.min(z0, Z); z1 = Math.max(z1, Z); }
  const s = Math.min(CAP[w.place], W / (x1 - x0), H / (b[1] - a[1]), D / (z1 - z0)); return { s, ry, x: (-s * (x0 + x1)) / 2, y: -s * a[1], z: (-s * (z0 + z1)) / 2, h: s * (b[1] - a[1]), r: (s * Math.max(x1 - x0, z1 - z0)) / 2 };
}
