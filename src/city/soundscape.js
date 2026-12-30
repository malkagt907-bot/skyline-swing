// What you hear in the big city. PURE of three.js and of the browser: it only asks the sound player (createCitySounds in ../citySounds.js) for sounds.
//   const S = makeSoundscape(world, city);
//   S.update(dt, { x, y, z, yaw })               every picture, with the place of your head (yaw: 0 looks north, as three.js): traffic, trains, boats, building sites, water, portals, monkeys that greet you
//   S.touch(x, y, z, nx, ny, nz, box, speed)     once per NEW touch of a hand (or foot); box = the solid that was hit, may be null
//   S.stick(x, y, z, nx, ny, nz, box, side)      a hand takes hold of something (side -1 left, 1 right); S.letGo(side) when it lets go
//   makeSoundscape(world, city, Math.random, { game: true }) in the real game: there the monkeys speak through weapons/mind.js and the landing is played by audio.js, so both are left out here
//   S.portal()                                   when you go through a portal
import * as L from './layout.js';
import { FALL } from './parkPlan.js';
import { waterTop } from './waters.js';
import { createLanding, landingStep } from '../audioLanding.js';
/** m/s and seconds, for the walker of this page (it falls faster than the game: give the game's own numbers, CONFIG.audio, there). */
export const FALLING = { gravity: 28, landFrom: 4, landAirFrom: 10, landLead: 0.95, landFull: 20 };
import { beachEdge } from './harborPlan.js';
import { BOATS, boatAt, SEA_Y } from './boats.js';
import { makeMaterialAt } from './materials.js';
import { CITY_LEVELS } from '../citySounds.js';
import { carSound } from '../citySoundMap.js';

export const HEAR = { cars: 3, trains: 2, tools: 3, boats: 2, tick: 0.1, bump: 1.1, bumpSpeed: 2.5, wave: 5.5, horn: 12, ice: 60, cheer: 18, shipHorn: 70, ship: 420 };
const FAR = CITY_LEVELS.far, ROAD = CITY_LEVELS.vehicleFar, farOf = (name) => (['car', 'bus', 'train', 'boat'].includes(name) ? ROAD : FAR), out = (v, a, b) => Math.max(a - v, 0, v - b);

/** Metres to the nearest water of the sea (0 above it); 99 = too far to hear. L.edge is only exact in the last 20 m before the water. */
export function toSea(x, z) { let d = Math.max(0, -L.edge(x, z)); if (d > 19) d = 99; if (x < L.BEACH.x + 60 && x > L.BEACH.x - 260) d = Math.min(d, Math.max(0, -beachEdge(x, z))); return d; }

export function makeSoundscape(world, city, rand = Math.random, { game = false } = {}) {
  const D = world.data, N = D.npcs, T = D.traffic, materialAt = makeMaterialAt(world), playing = new Map(), trains = (D.trains && D.trains.cars) || [], was = new Map(), hammer = new Map();
  const F = world.boxes.filter((b) => b.tag === 'fountain'), fountains = [];
  for (const b of F) { const x = (b.min.x + b.max.x) / 2, z = (b.min.z + b.max.z) / 2; if (!fountains.some((f) => Math.hypot(f.x - x, f.z - z) < 25)) fountains.push({ x, y: b.max.y, z }); }
  const parties = ((N && N.groups) || []).filter((g) => g.m.length >= (g.mode === 'dance' ? 3 : 4));      // where monkeys chatter; the dancing ones also cheer
  const held = new Map(), hands = new Map(), landing = createLanding(); let time = 0, wait = 0, fast = 0, horn = 4, ice = 2, cheer = 5, ship = 25, old = null, wet = false;
  /** The nearest few of a list that can be heard. */
  const nearest = (list, count, at, far = FAR) => { const best = []; for (const o of list) { const d = at(o); if (d >= far) continue; let i = best.length; while (i > 0 && best[i - 1].d > d) i--; if (i < count) { best.splice(i, 0, { o, d }); if (best.length > count) best.pop(); } } return best; };
  const want = new Map(), loop = (id, name, d, volume, rate) => { if (d < farOf(name)) want.set(id, { name, d, volume, rate }); };
  /** Starts and moves what is wanted; what is not wanted any more fades for a moment, so nothing stops with a click. */
  const flush = () => {
    for (const [id, q] of want) { city.loop(id, q.name, q.d, q.volume, undefined, q.rate); playing.set(id, { ...q, left: 5 }); }
    for (const [id, q] of playing) if (!want.has(id)) { if (--q.left <= 0) { city.stopLoop(id); playing.delete(id); } else city.loop(id, q.name, Math.max(q.d, farOf(q.name) * 0.8), q.volume, undefined, q.rate); } want.clear();
  };
  /** How fast a train goes now, from its timetable. */
  const speedOf = (T) => { if (!T || !T.pos) return 15; const t = D.trains.t || 0, v = Math.abs(T.pos(t + 0.1) - T.pos(t - 0.1)) / 0.2; return v > 40 ? 15 : v; };
  const S = {
    playing, materialAt, onSplash: null,
    update(dt, p) {
      time += dt; if (old && dt > 0) { const v = Math.hypot(p.x - old.x, p.y - old.y, p.z - old.z) / dt; fast = v > 80 ? 0 : Math.max(v, fast * Math.exp(-dt * 4)); } old = { x: p.x, y: p.y, z: p.z };      // the fastest you were a moment ago (a teleport is no speed)
      const at = (o, up = 0) => Math.hypot(o.x - p.x, (o.y || 0) + up - p.y, o.z - p.z), low = p.y < SEA_Y + 1.2 && p.y > -100 && L.edge(p.x, p.z) > 0; if (low && !wet && time > 1 && !S.body) S.splash(p.x, SEA_Y, p.z, 5, true); wet = low;
      if (city.follow && !game) { const c = Math.cos(p.yaw || 0), q = Math.sin(p.yaw || 0); city.follow((o) => { const dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, o.y + 0.7 - p.y, dz); return { d, pan: (dx * c - dz * q) / Math.max(1.5, d) }; }); }
      wait -= dt; if (wait > 0) return; wait = HEAR.tick; horn -= HEAR.tick; ice -= HEAR.tick; cheer -= HEAR.tick; ship -= HEAR.tick;
      for (const t of D.teleports || []) loop('portal ' + t.id, 'portalhum', at(t) * 2);      // a quiet hum, only close by
      if (p.y > -100) {
        if (T) {
          const cars = nearest(T.cars, HEAR.cars, (c) => at(c, 1), ROAD); for (const { o, d } of cars) { const k = Math.min(1, (o.v || 0) / 9); loop('car ' + o.id, carSound(o.type), d, CITY_LEVELS.vehicle * (0.35 + 0.65 * k), 0.85 + 0.25 * k); }      // standing cars only hum
          if (ice <= 0) { const c = cars.find(({ o, d }) => o.type === 'icecream_truck' && d < 18); if (c) { city.once('icecream', 0.14, c.d * 0.6); ice = HEAR.ice * (0.8 + rand() * 0.6); } }
          if (horn <= 0) { const c = cars.find(({ o, d }) => d < 14 && (o.byPlayer || (o.still > 5 && !o.red))); if (c) { city.once('horn', CITY_LEVELS.horn, c.d); horn = HEAR.horn * (0.7 + rand() * 0.8); } }
        }
        const seen = new Set(); for (const { o, d } of nearest(trains.map((c) => ({ x: c.x, y: L.RAIL.y, z: c.z, c })), 12, (c) => at(c, 1), ROAD)) {
          const id = trains.indexOf(o.c), key = o.c.train; if (seen.has(key) || seen.size >= HEAR.trains) continue; seen.add(key); const q = was.get(id), v = q && time - q.t < 0.4 ? Math.hypot(o.x - q.x, o.z - q.z) / (time - q.t) : null;
          const go = Math.min(1, speedOf(key) / 15); if (go > 0.03) loop('train ' + trains.findIndex((c) => c.train === key), 'train', d, CITY_LEVELS.vehicle * (0.2 + 0.8 * go), 0.75 + 0.3 * go); if (q && q.v > 1 && v !== null && v < 0.5) city.once('trainstop', 0.35, Math.max(0, d - 2)); was.set(id, { x: o.x, z: o.z, t: time, v: v === null ? 0 : v });
        }
        const boats = BOATS.map((_, i) => ({ i, ...boatAt(i, time) })); for (const { o, d } of nearest(boats, HEAR.boats, (b) => at(b, 1) - (b.kind === 'boat_ship' ? 25 : 3), ROAD)) loop('boat ' + o.i, 'boat', Math.max(0, d));
        if (ship <= 0) { const b = boats.filter((q) => q.kind === 'boat_ship').map((q) => at(q)).sort((a, c) => a - c)[0]; if (b < HEAR.ship) { city.once('shiphorn', 0.1 * (1 - b / HEAR.ship) + 0.015, 0); ship = HEAR.shipHorn * (0.7 + rand() * 0.8); } }
        L.SITES.forEach((b, i) => loop('site ' + i, 'building', Math.hypot(out(p.x, b.x0, b.x1), Math.max(0, p.y - 40), out(p.z, b.z0, b.z1)), CITY_LEVELS.place * 0.7));
        fountains.forEach((f, i) => loop('fountain ' + i, 'fountain', Math.max(0, at(f) - 7))); loop('fall', 'waterfall', Math.max(0, at({ x: FALL.x0, y: 0, z: FALL.z }) - 4) * 0.25);      // big water carries further
        loop('waves', 'waves', Math.hypot(toSea(p.x, p.z), Math.max(0, p.y - 3)));
        if (N) {
          for (const { o, d } of nearest(N.workers || [], HEAR.tools, (q) => at(q, 1))) {
            if (o.drop) continue;
            if (o.job === 'hammer' || o.job === 'bricks') { const k = Math.floor(o.ct / o.T.clips[o.job].sec * (o.job === 'hammer' ? Math.max(1, Math.round(o.T.clips[o.job].sec / 0.8)) : 1)); if (hammer.has(o.id) && hammer.get(o.id) !== k) city.once(o.job === 'hammer' ? 'hammer' : 'brick', CITY_LEVELS.hit * 0.45, d); hammer.set(o.id, k); }
            else loop('tool ' + o.id, o.job, d);
          }
          const party = nearest(parties, 1, (g) => at(g.m[0], 1))[0]; if (party) { loop('party', 'monkeys', party.d, 0.1); if (cheer <= 0 && party.o.mode === 'dance' && party.d < 14) { city.once('monkeyhoot', 0.16, party.d); cheer = HEAR.cheer * (0.7 + rand() * 0.8); } }
          if (!game) { let hi = null, hd = HEAR.wave, bump = null, bd = HEAR.bump; for (const list of [N.list, N.workers || []]) for (const o of list) { if (Math.abs(o.x - p.x) > HEAR.wave || Math.abs(o.z - p.z) > HEAR.wave || Math.abs(o.y + 1 - p.y) > 2.2) continue; const d = Math.hypot(o.x - p.x, o.z - p.z); if (o.clip === 'wave' && d < hd) { hd = d; hi = o; } if (d < bd) { bd = d; bump = o; } }
          if (bump && fast > HEAR.bumpSpeed) city.monkey(bump, 'bump', bd); else if (hi) city.monkey(hi, 'hi', hd); }
        }
      }
      flush();
    },
    touch(x, y, z, nx, ny, nz, box, speed = 2, side = 0, rate = 1) {
      const head = old;
      const d = head ? Math.hypot(x - head.x, y - head.y, z - head.z) : 0, m = materialAt(x, y, z, nx, ny, nz, box);
      if (m === 'monkey') { if (game) return m; let best = null, bd = 2; if (!N) return m; for (const list of [N.list, N.workers || []]) for (const o of list) { const q = Math.hypot(o.x - x, o.y + 0.7 - y, o.z - z); if (q < bd) { bd = q; best = o; } } if (best) city.monkey(best, speed > HEAR.bumpSpeed ? 'bump' : 'hi', d); } else if (m === 'water') S.splash(x, waterTop(x, y, z), z, speed, false, side); else city.hit(m, speed, d, side * 0.35, rate);
      return m;
    },
    stick(x, y, z, nx, ny, nz, box, side = 0) { held.set(side, S.touch(x, y, z, nx, ny, nz, box, 2.2, side, 0.88)); return held.get(side); },
    letGo(side = 0) { const m = held.get(side); held.delete(side); if (m && m !== 'monkey') city.hit(m, 0, 0, side * 0.35, 1.25); },
    portal() { city.once('portal', 0.2, 0); },
    /** Every picture: standing or not, up / down speed (m/s), metres to the ground below, held by a web. Soft air just before you land, a tiny tap when you do; water below = only the splash. */
    fall(x, y, z, grounded, vy, height, held = false, A = FALLING) { if (game) return; const top = waterTop(x, Math.max(-1e4, y - height), z), wet = top !== null && top > y - height, l = landingStep(landing, grounded, vy, wet ? Infinity : height, held, A.gravity, A); if (l.stop) city.stopAir(); if (l.air) city.landAir(l.air, l.skip); if (l.tap && !wet) city.landTap(l.tap); },
    /** Something hits the water: sound and drops (onSplash is set by whoever draws them). */
    splash(x, y, z, speed, big = false, side = 0) { const d = old ? Math.hypot(x - old.x, y - old.y, z - old.z) : 0; if (city.splash) city.splash(speed, big, big ? 0 : d, side * 0.35); else city.once('splash', 0.3, 0); if (S.onSplash) S.onSplash(x, y, z, Math.min(1, speed / (big ? 12 : 6)) * (big ? 1 : 0.45)); },
    /** A hand near water, every picture (also for the VR game): splashes when it goes in, swirls while it moves under water. key = one name per hand. */
    paddle(key, x, y, z, dt, side = 0, big = false) {
      const q = hands.get(key) || { x, y, z, in: false, rest: 0 }, v = dt > 0 ? Math.hypot(x - q.x, y - q.y, z - q.z) / dt : 0, top = waterTop(x, y, z), wet = top !== null && y < top; q.rest = Math.max(0, q.rest - dt);
      if (wet !== q.in && q.rest <= 0 && v < 60) { if (wet || v > 1.5) S.splash(x, wet ? top : waterTop(q.x, q.y, q.z) ?? q.y, z, wet ? v : v * 0.6, big && v > 4, side); q.rest = 0.15; } else if (wet && v > 1.2 && v < 60 && q.rest <= 0 && top - y < 1.6) { if (S.onSplash && top - y < 0.5) S.onSplash(x, top, z, 0.12); q.rest = 0.55 + 0.3 * rand(); }
      q.x = x; q.y = y; q.z = z; q.in = wet; hands.set(key, q); return wet;
    },
    /** Silence (menu, leaving). */
    stop() { for (const id of playing.keys()) city.stopLoop(id); playing.clear(); },
  };
  return S;
}
