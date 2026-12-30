// Build order. Prefab libraries first, then the ground, buildings (they register roofs), landmarks, and last the props that sit on them.
import * as foliage from './mods/foliage.js';
import * as vehicles from './mods/vehicles.js';
import * as props from './mods/props.js';
import * as coast from './mods/coast.js';
import * as roads from './mods/roads.js';
import * as monorail from './mods/monorail.js';
import * as buildings from './mods/buildings.js';
import * as towers from './mods/towers.js';
import * as stadium from './mods/stadium.js';
import * as site from './mods/site.js';
import * as park from './mods/park.js';
import * as plaza from './mods/plaza.js';
import * as fair from './mods/fair.js';
import * as arrival from './mods/arrival.js';
import * as west from './mods/west.js';
import * as docks from './mods/docks.js';
import * as lobby from './mods/lobby.js';
import * as traffic from './mods/traffic.js';
import * as npcs from './mods/npcs.js';
import { unflicker, unsmear } from './unflicker.js';
export const MODS = { foliage, vehicles, props, coast, roads, monorail, buildings, towers, stadium, site, park, plaza, fair, arrival, west, docks, lobby, traffic, npcs };
/** [name, fn] list: first every module's prefabs(w), then every module's build(w), then every module's dress(w) (decorating what others built). */
export function plan(only) {
  const out = [], names = Object.keys(MODS);
  for (const n of names) if (MODS[n].prefabs) out.push([n + ':prefabs', MODS[n].prefabs]);
  for (const step of ['build', 'dress']) for (const n of names) if (MODS[n][step] && (!only || only.includes(n))) out.push([n + ':' + step, MODS[n][step]]);
  out.push(['unsmear', unsmear], ['unflicker', unflicker]);
  return out;
}
