// Which sound belongs to which moment. PURE: an event of combat.js in, a list of { id, k: loudness, at: place or null = in your hand, wait: s, rate } out.
// The first one is the main sound: when its file is missing, sounds.js plays the sound made in code instead. Loudness is tuned HERE.
import { WEAPONS, SHOTS } from './specs.js';
import { OWN } from './soundList.js';

// The files already come with their levels between the groups (shots loudest, swings softest), so these stay close together.
export const VOL = { shot: 0.85, hit: 0.9, swing: 0.75, reload: 0.7, wall: 0.4, body: 0.5, shell: 0.2, land: 0.6, stick: 0.6, clash: 0.6, boom: 1, throw: 0.7, small: 0.5, fall: 0.6, motor: 0.35, fire: 0.7 };
/** Quieter or louder than its group. */
const TRIM = { banana_blaster_splat: 1.6, banana_blaster_reload: 1.4, land_soft: 1.5, crossbow_shot: 1.3, combat_knife_draw: 1.4, machete_hit: 1.4, banana_hit: 1.4, baguette_hit: 1.4, lollipop_hit: 1.4, desert_eagle_shot: 1.15, double_barrel_shot: 1.2, sniper_shot: 1.15 };
const SHELLS = new Set(['ak47', 'm4', 'glock', 'desert_eagle', 'uzi', 'mp5', 'p90', 'tommy_gun', 'pump_shotgun', 'sniper']);
const METAL = new Set(['hammer', 'sledgehammer', 'mace', 'crowbar', 'wrench', 'brass_knuckles', 'frying_pan', 'stop_sign']);
const own = (w, k) => (OWN[w]?.[k] ? `${w}_${k}` : null), metal = (w) => METAL.has(w) || WEAPONS[w]?.hit === 'cut' && !['pen', 'pencil'].includes(w) || WEAPONS[w]?.use === 'gun' && !['slingshot', 'banana_blaster'].includes(w);

const ON = {
  shoot({ W, boss, draw }, rnd) {
    if (W.name === 'minigun') return [{ id: 'minigun_fire', loop: true }];                      // one running sound, see loops()
    const out = [{ id: boss ? own(W.name, 'giant') : own(W.name, 'shot'), k: VOL.shot * (draw === undefined ? 1 : 0.45 + 0.55 * draw) }];
    if (own(W.name, 'pump')) out.push({ id: own(W.name, 'pump'), k: 0.5, wait: 0.38 });
    if (SHELLS.has(W.name) && rnd() < Math.min(1, 6 / W.rate)) out.push({ id: 'shell', k: VOL.shell, wait: 0.45 + rnd() * 0.15 + (W.mode === 'pump' ? 0.3 : 0) });
    return out;
  },
  reload: ({ name }) => [{ id: own(name, 'reload'), k: VOL.reload }],
  stretch: ({ draw }) => [{ id: 'slingshot_reload', k: VOL.reload * (0.35 + 0.65 * draw), rate: 0.85 + 0.45 * draw }], slack: () => [{ id: 'slingshot_shot', k: 0.15, rate: 0.8 }],
  arm: ({ name }) => [{ id: own(name, 'arm'), k: 0.6 }],
  hit(e) {
    const W = WEAPONS[e.weapon], at = e.at; if (!W) return [{ id: 'bullet_body', k: 0 }];      // an explosion: the boom says it all
    if (W.use === 'gun') { if (e.mess === 'banana') return [{ id: 'banana_blaster_splat', k: 0.6, at }]; if (e.weapon === 'slingshot') return [{ id: 'slingshot_hit', k: VOL.hit, at }]; return [{ id: e.bonk ? 'hammer_hit' : 'bullet_body', k: e.bonk ? 0.5 : VOL.body, at }]; }
    if (W.use === 'bomb') return [{ id: own(e.weapon, 'land'), k: VOL.land, at }];
    if (e.weapon === 'brass_knuckles' && e.push.y > 4) return [{ id: 'brass_knuckles_uppercut', k: VOL.hit, at }];
    const out = [{ id: own(e.weapon, 'hit'), k: VOL.hit, at }]; for (const [x, wait] of [['ink', 0.05], ['spark', 0.12]]) if (own(e.weapon, x)) out.push({ id: own(e.weapon, x), k: 0.4, at, wait }); return out;
  },
  homerun: ({ at }) => [{ id: 'baseball_bat_homerun', k: 1, at, instead: 'baseball_bat_hit' }],
  squash: ({ npc }) => [{ id: 'hammer_squash', k: 0.5, at: npc.p }], stop: ({ npc }) => [{ id: 'stop_sign_stop', k: 0.4, at: npc.p, wait: 0.15 }], plop: ({ npc }) => [{ id: 'plunger_plop', k: 0.8, at: npc.p }],
  whoosh({ W, speed }) { const id = own(W.name, 'swing') || (W.push >= 4 ? 'swing_heavy' : 'swing_light'); return [{ id, k: VOL.swing * Math.min(1.3, 0.5 + speed / 14), rate: Math.min(1.15, 0.88 + speed / 60) }]; },
  throw: ({ item }) => [{ id: own(item.name, 'throw') || 'throw', k: VOL.throw }], catch: () => [{ id: 'catch', k: VOL.small }],
  clash: ({ W, at, crate, speed }) => [{ id: crate && W.name === 'crowbar' ? 'crowbar_crate' : W.hit === 'cut' && metal(W.name) ? 'clash_blade' : metal(W.name) ? 'clash_metal' : 'clash_soft', k: VOL.clash * Math.min(1, speed / 6), at }],
  stick: ({ name, at }) => [{ id: name && own(name, 'land') || 'stick_wood', k: VOL.stick, at }],
  bounce({ kind, at, speed }) { if (kind === 'bat') return [{ id: 'bat_back', k: 0.8, at }]; const k = VOL.land * Math.min(1, 0.2 + speed / 6); return [{ id: kind === 'ball' ? 'slingshot_hit' : kind === 'nade' ? 'grenade_land' : own(kind, 'land') || (metal(kind) ? 'land_metal' : 'land_soft'), k: kind in SHOTS ? k * 0.6 : k, at }]; },
  impact: ({ at, crate, kind }) => [{ id: crate ? 'bullet_wood' : 'bullet_wall', k: VOL.wall * (kind === 'pellet' ? 0.6 : 1), at }], splat: ({ at }) => [{ id: 'banana_blaster_splat', k: 0.5, at }],
  boom: ({ at, R }) => [{ id: R <= 3.2 ? 'boom_small' : R <= 5.5 ? 'boom_big' : 'boom_huge', k: VOL.boom, at }], quake: ({ at }) => [{ id: 'sledgehammer_quake', k: 0.9, at }], break: ({ box }) => [{ id: 'crate_break', k: 0.7, at: box.min }],
  slip: ({ at }) => [{ id: 'banana_slip', k: 0.6, at }], thud: ({ at, speed }) => [{ id: 'fall', k: VOL.fall * Math.min(1.3, speed / 5), at }], ko: ({ npc }) => [{ id: 'ko', k: 0.35, at: npc.p, wait: 0.7 }], poof: ({ at }) => [{ id: 'poof', k: 0.4, at }],
};
export function pick(e, rnd = Math.random) { const l = ON[e.type]?.(e, rnd) || []; for (const s of l) if (TRIM[s.id]) s.k *= TRIM[s.id]; return l; }

/** Sounds of one weapon that others use too: loaded from the start, like the shared ones. */
export const BORROWED = new Set(['hammer_hit', 'grenade_land', 'banana_slip']);
/** Taking a weapon in the hand. */
export const pickTake = (name) => { const id = own(name, 'draw') || own(name, 'open'); return id ? [{ id, k: 0.4 }] : []; };
/** Running sounds right now: { id: { k, rate, at } }. */
export function loops(hands, combat, firing) {
  const o = {};
  for (const H of hands) {
    if (H.name === 'minigun') { if (H.spin > 0.02) o.minigun_motor = { k: VOL.motor * Math.min(1, H.spin * 2), rate: 0.35 + 0.65 * H.spin }; if (firing) { o.minigun_fire = { k: VOL.fire, rate: 1 }; o.minigun_shells = { k: 0.15, rate: 1 }; } }
    if (H.name === 'dynamite' && H.armed !== undefined) o.dynamite_fuse = { k: 0.35, rate: 1 };
  }
  for (const i of combat?.items || []) if (i.name === 'dynamite' && i.fuse > 0) o.dynamite_fuse = { k: 0.35, rate: 1, at: i.p };
  for (const s of combat?.shots || []) if (s.kind === 'rocket') o.rocket_launcher_fly = { k: 0.6, rate: 1, at: s.p };
  return o;
}
/** The grenade whose pin is out: { left, at } or null; it blinks faster and faster (tickGap = seconds between two blinks). */
export function ticking(hands, combat) { for (const H of hands) if (H.name === 'grenade' && H.armed !== undefined) return { left: H.armed, at: null }; for (const i of combat?.items || []) if (i.name === 'grenade' && i.fuse > 0) return { left: i.fuse, at: i.p }; return null; }
export const tickGap = (left) => Math.max(0.09, Math.min(0.5, left * 0.22));
