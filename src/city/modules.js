// Build order of the big city. Models first, then the ground, then everything that stands on it.
import * as foliage from '../island/mods/foliage.js';
import * as vehicles from '../island/mods/vehicles.js';
import * as props from '../island/mods/props.js';
import * as houses from './houses/buildings.js';
import * as towers from './houses/towers.js';
import { prefabs as parkThings } from '../island/mods/park.js';
import * as carModels from './carModels.js';
import * as lampPosts from './lampPosts.js';
import * as greens from './greens.js';
import * as lobby from './lobby.js';
import * as rail from './rail.js';
import * as sites from './sites.js';
import * as streets from './streets.js';
import * as cars from './cars.js';
import * as people from './people.js';
import * as water from './water.js';
import * as roads from './roads.js';
import * as trees from './trees.js';
import * as park from './park.js';
import * as harbor from './harbor.js';
import * as bridges from './bridges.js';
import * as far from './far.js';
import * as boats from './boats.js';
import { unflicker } from './bake.js';
import { settle } from './settle.js';
import { setFine } from '../island/kit.js';
/** Street props are looked at from an arm's length: rounder than on the old island. */
const round = (f, k = 1.5) => (w) => { setFine(k); try { f(w); } finally { setFine(1); } };
import { standIns } from './standins.js';
export const MODS = { water, roads, houses, towers, rail, sites, trees, park, harbor, bridges, far, boats, streets, lobby, cars, people };
export const setMod = (name, m) => { MODS[name] = m; };
export function plan(only) {
  const out = [['foliage', round(foliage.prefabs, 1.7)], ['greens', greens.prefabs], ['vehicles', vehicles.prefabs], ['cars', carModels.prefabs], ['props', round(props.prefabs)], ['lamps', round(lampPosts.prefabs, 1.3)], ['park things', round(parkThings)]], names = Object.keys(MODS);
  for (const step of ['prefabs', 'build', 'dress']) for (const n of names) if (MODS[n][step] && (step === 'prefabs' || !only || only.includes(n))) { if (n === 'people' && step === 'dress') out.push(['stand-ins', standIns], ['join', (w) => w.join()]); out.push([n + ':' + step, MODS[n][step]]); }
  if (only && !only.includes('people')) out.push(['stand-ins', standIns], ['join', (w) => w.join()]);
  out.push(['unflicker', unflicker], ['settle', settle], ['finish', (w) => w.finish()]);
  return out;
}
