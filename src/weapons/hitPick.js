// Which sound belongs to a body or a thing that hits the ground, a bullet, a blade, a grab. PURE (tests/hitSounds.test.js); hitSounds.js plays it. Values: CONFIG.audio.hits.
// An event of combat.js in, a list of { id, k: loudness, at, rate, low: Hz (muffled) } out. null = not ours: the older sound plays. [] = ours, but nothing to hear now.
// The events may say what the ground is made of: ground = a material name of the map ('grass', 'wood', 'metal', 'asphalt' …). Without it: stone.
import { WEAPONS } from './specs.js';
import { OWN } from './soundList.js';
import { tapOf } from '../citySoundMap.js';

/** Files: sounds/hits/<id>_<take>.mp3 → [takes, what it is]. Made by sounds/build-hits.cjs. */
export const HITS = {
  body_soft: [3, 'a body sinks down'], body_hard: [3, 'a body is thrown on the ground'], body_limb: [3, 'an arm or a leg follows'],
  floor_grass: [2, 'under the body: grass'], floor_stone: [2, 'under the body: grit on stone'], floor_wood: [2, 'under the body: boards'], floor_metal: [2, 'under the body: sheet metal'],
  drop_blade: [3, 'knife on stone, short and bright'], drop_wood: [3, 'bat on stone'], drop_gun: [3, 'gun on stone, heavy with a small rattle'], drop_metal: [3, 'iron tool on stone'], drop_soft: [2, 'light or soft thing'],
  body_tick: [3, 'bullet in a body, dull'], blade_in: [3, 'blade slides in, cloth'], blade_out: [3, 'blade slides out'], blade_tock: [3, 'blade sticks in the ground or in wood'], grab_cloth: [3, 'a hand takes hold of clothes'],
  web_body: [3, 'the web slaps onto clothes'], yank_body: [3, 'a body is torn away by the webs'], blade_deep: [3, 'the blade slides on inside'], fly_by: [2, 'a body flies past you: air, flapping clothes'], fly_to: [2, 'you fly to a monkey'],   // v98, made by sounds/build-pull.cjs
};
export const takesOf = (id) => HITS[id][0];

const FLOOR = { grass: 'grass', leaves: 'grass', dirt: 'grass', sand: 'grass', cloth: 'grass', wood: 'wood', plastic: 'wood', metal: 'metal' };
const floorOf = (ground) => (ground && FLOOR[tapOf(ground)[0]]) || 'stone';

const list = (id, o) => Object.fromEntries(Object.entries(o).map(([n, rate]) => [n, { id, rate }]));
const DROP = {   // 1 = as recorded; heavier = lower
  ...list('drop_blade', { combat_knife: 1, kitchen_knife: 1.08, kunai: 1.12, scissors: 1.15, cleaver: 0.86, machete: 0.84, katana: 0.88, sword: 0.76 }),
  ...list('drop_wood', { baseball_bat: 1, nunchucks: 1.15, guitar: 0.82, slingshot: 1.3, pencil: 1.6, pen: 1.6, crossbow: 0.88, lollipop: 1.2, umbrella: 1.1 }),
  ...list('drop_metal', { hammer: 1.05, sledgehammer: 0.72, mace: 0.82, crowbar: 0.95, wrench: 1.08, brass_knuckles: 1.25, frying_pan: 0.92, stop_sign: 0.8, axe: 0.86 }),
  ...list('drop_soft', { banana: 1.05, fish: 0.9, baguette: 1, keyboard: 1.1, banana_blaster: 0.95 }),
  ...list('drop_gun', { glock: 1.15, uzi: 1.1, revolver: 1.12, desert_eagle: 1.06, mp5: 1.04, p90: 1.02, minigun: 0.74, rocket_launcher: 0.76, sniper: 0.9, grenade_launcher: 0.88 }),
};
/** How a weapon sounds when it falls: { id, rate }. */
export const dropOf = (kind) => DROP[kind] || (WEAPONS[kind]?.use === 'gun' ? { id: 'drop_gun', rate: 1 } : { id: 'drop_soft', rate: 1 });
const isBlade = (name) => DROP[name]?.id === 'drop_blade' || name === 'axe';

const SHOT = new Set(['ball', 'nade', 'bat']);   // slingshot ball, launched grenade, a grenade hit back
/** One per game. rnd = 0..1. */
export function createHits(C, rnd = Math.random, pulls = false) {   // pulls = CONFIG.features.pullSounds
  const falls = new Map(), rattles = {}, lastTake = {}, held = new WeakMap(), by = new WeakMap(); let tickT = -9, deepT = -9;
  const V = C.loud, loud = (speed, full) => C.quiet + (1 - C.quiet) * Math.min(1, speed / full);
  const limb = (f, k) => { f.due = null; return { id: 'body_limb', k: V.limb * k, at: f.at }; };

  function thud({ npc, at, speed, ground }, t) {
    let f = falls.get(npc); const same = f && t - f.touch < C.fallFor && speed < f.speed * (t - f.t < C.fallFor ? C.harder : C.again); if (f) f.touch = t;   // still the same fall: it is not faster than the landing
    if (same || f && t - f.t < C.partGap) {
      if (t - f.heard < C.partGap || f.parts >= C.limbs) return [];            // many parts at once: one thump
      f.heard = t; f.parts++; f.at = at; return [limb(f, loud(speed, C.fullFall))];
    }
    const k = loud(speed, C.fullFall), hard = speed >= C.hardFrom, on = floorOf(ground);
    f = { t, touch: t, speed, heard: t, parts: 0, at, k, due: t + C.limbAfter[0] + (C.limbAfter[1] - C.limbAfter[0]) * rnd() }; falls.set(npc, f);
    return [{ id: hard ? 'body_hard' : 'body_soft', k: V.body * k, at }, { id: 'floor_' + on, k: V.floor * k, at }];
  }
  function bounce({ kind, at, speed, ground }, t) {
    if (SHOT.has(kind) || OWN[kind]?.land) return null;       // bouncing grenades and the like have their own sound
    const r = rattles[kind] ||= { t: -9, heard: -9, n: 0 }; if (t - r.t > C.rattleRest) r.n = 0; r.t = t;
    if (r.n >= C.rattle || r.n && t - r.heard < C.rattleGap) return [];
    const { id, rate } = dropOf(kind), on = floorOf(ground), k = V.drop * loud(speed, C.fullDrop) * C.rattleFade ** r.n++; r.heard = t;
    if (on === 'grass') return [{ id, k: k * 0.6, at, rate, low: C.grassLow }, { id: 'floor_grass', k: V.floor * loud(speed, C.fullDrop) * 0.5, at }];
    return on === 'stone' ? [{ id, k, at, rate }] : [{ id, k, at, rate }, { id: 'floor_' + on, k: k * 0.5, at }];
  }
  function hit(e, t) {
    const W = WEAPONS[e.weapon]; if (!W || e.mess || e.bonk) return null;
    if (W.use === 'gun' && e.weapon !== 'slingshot') { if (t - tickT < C.tickGap) return []; tickT = t; return [{ id: 'body_tick', k: V.tick, at: e.at }]; }
    if (e.stab && isBlade(e.weapon)) return [{ id: 'blade_in', k: V.blade * (pulls ? Math.max(C.bladeLeast, loud(e.speed ?? 6, C.fullStab)) : loud(e.speed ?? 6, C.fullStab)), at: e.at, rate: Math.sqrt(dropOf(e.weapon).rate) }];
    return null;
  }
  const near = (n, ear) => Math.hypot(n.p.x - ear.x, n.p.y - ear.y, n.p.z - ear.z);
  const PULL = !pulls ? null : {
    web: (e) => [{ id: 'web_body', k: V.web, at: e.at }], yank: (e) => [{ id: 'yank_body', k: V.yank, at: e.at }], flyto: () => [{ id: 'fly_to', k: V.flyTo }],
    bleed: (e, t) => { if (t - deepT < C.deepGap) return []; deepT = t; return [{ id: 'blade_deep', k: V.blade * 0.8, at: e.at }]; } };
  const ON = { ...PULL, thud, bounce, hit,
    pull: (e) => (e.W?.hit === 'cut' ? [{ id: 'blade_out', k: V.blade, at: e.at, rate: Math.sqrt(dropOf(e.W.name).rate) }] : null),
    stick: (e) => (e.name && OWN[e.name]?.land ? null : [{ id: 'blade_tock', k: V.tock, at: e.at, rate: e.name ? Math.sqrt(dropOf(e.name).rate) : 1.1 }]) };

  return {
    /** t = seconds, any clock that only runs forward. */
    on: (e, t) => (ON[e.type] ? ON[e.type](e, t) : null),
    /** Every picture: the limbs that still follow, and monkeys a hand has just taken hold of (n.held = hands on it). */
    step(t, npcs = [], ear = null) {
      const out = [];
      for (const [n, f] of falls) { if (f.due !== null && t >= f.due) { f.parts++; f.heard = t; out.push(limb(f, f.k * C.limbSoft)); } if (t - f.touch > C.fallFor) falls.delete(n); }
      for (const n of npcs) { const h = n.held || 0; if (h > (held.get(n) || 0)) out.push({ id: 'grab_cloth', k: V.grab, at: n.p }); if (h || held.has(n)) held.set(n, h); }
      if (pulls && ear) for (const n of npcs) {   // it comes flying: heard once, just before it is beside you
        if (n.state !== 'air' || n.held) { by.delete(n); continue; } if (by.has(n)) continue; const v = n.vel, d = near(n, ear), fast = Math.hypot(v.x, v.y, v.z); if (fast < C.byFrom || d > fast * C.byLead + 1) continue;
        if ((n.p.x - ear.x) * v.x + (n.p.z - ear.z) * v.z < 0) { by.set(n, true); out.push({ id: 'fly_by', k: V.flyBy * Math.min(1, fast / C.byFull) }); }
      }
      return out;
    },
    /** Which recording, 1 …: never the same one twice in a row. */
    take(id) { const m = takesOf(id), l = lastTake[id]; let n = 1 + Math.min(m - 1, Math.floor(rnd() * m)); if (l && m > 1) { n = 1 + Math.min(m - 2, Math.floor(rnd() * (m - 1))); if (n >= l) n++; } return (lastTake[id] = n); },
  };
}
