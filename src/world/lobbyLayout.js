// Lobby (PURE data): the monkey clubhouse where you spawn. A closed wooden jungle room, far from the city.
//   South  : where you arrive (welcome mat, first card).
//   East   : practice course 1-4: push off a log · climb the crate steps · web the branch and swing over the
//            banana pit · pull your web hand back to throw yourself up to the banana ledge.
//   West   : big 3D map table of the island · mirror + settings buttons (sound, buzz, HUD).
//   North  : stone jungle arch with the portal into the city.
// Collision = axis-aligned boxes (makeBox), same as the city. Floor = the normal ground (y = 0).

import { makeBox } from '../physics/collision.js';

export const LOBBY_COL = {
  wall: 0x9c6a3e, wallDark: 0x7d5230, beam: 0x6e4526, plank: 0xb98552, crate: 0xc88a4a, crateDark: 0x9a6532,
  stone: 0xc9bfa6, moss: 0x5aa83a, leaf: 0x4fae3a, banana: 0xffd23f, rope: 0xd8b27a, red: 0xe0453a, cuff: 0x8fa3b8,
  mat: 0xe0453a, table: 0x8a5a32, post: 0x6e4526, pit: 0xffd23f,
};
const C = LOBBY_COL;

export function lobbyLayout(L) {
  // bright banana stripes on platform edges, so you see where they end
  const edgeStripe = (P) => { for (const [ax, az, bx, bz] of [[P.x0, P.z0, P.x1, P.z0 + 0.25], [P.x0, P.z1 - 0.25, P.x1, P.z1], [P.x0, P.z0, P.x0 + 0.25, P.z1]]) dec(ax - 0.02, P.h - 0.02, az - 0.02, bx + 0.02, P.h + 0.03, bz + 0.02, C.banana); };
  const hw = L.width / 2, hd = L.depth / 2, H = L.height, T = 1;
  const x0 = L.x - hw, x1 = L.x + hw, z0 = L.z - hd, z1 = L.z + hd, X = L.x, Z = L.z;
  const parts = [], deco = [], cards = [], vines = [], ropes = [], tires = [], trees = [], lamps = [];
  const add = (ax, ay, az, bx, by, bz, color) => { const b = { ...makeBox(ax, ay, az, bx, by, bz), color }; parts.push(b); return b; };
  const dec = (ax, ay, az, bx, by, bz, color) => deco.push({ ...makeBox(ax, ay, az, bx, by, bz), color });
  const card = (x, y, z, yaw, w, h, lines, accent = '#ffd23f') => cards.push({ x, y, z, yaw, w, h, lines, accent });
  const vine = (x, top, z, len, ph = 0) => { const pts = []; for (let t = 0; t <= len; t += 0.6) pts.push([x + Math.sin(ph + t * 0.8) * 0.25, top - t, z + Math.cos(ph + t * 0.6) * 0.2]); vines.push({ pts, kind: 'hang' }); };

  // --- shell: walls, ceiling (webs stick everywhere) ---
  add(x0 - T, 0, z0 - T, x0, H + T, z1 + T, C.wall);   // west
  add(x1, 0, z0 - T, x1 + T, H + T, z1 + T, C.wall);   // east
  add(x0, 0, z0 - T, x1, H + T, z0, C.wall);           // north (portal wall)
  add(x0, 0, z1, x1, H + T, z1 + T, C.wall);           // south
  add(x0, H, z0, x1, H + T, z1, C.wallDark);           // ceiling
  // skirting (a small ledge for hands) + corner posts
  add(x0, 0, z0, x0 + 0.2, 0.5, z1, C.wallDark); add(x1 - 0.2, 0, z0, x1, 0.5, z1, C.wallDark);
  add(x0, 0, z1 - 0.2, x1, 0.5, z1, C.wallDark); add(x0, 0, z0, x1, 0.5, z0 + 0.2, C.wallDark);
  for (const [cx, cz] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) add(cx - 0.6, 0, cz - 0.6, cx + 0.6, H, cz + 0.6, C.beam);
  // ceiling beams across the room (web targets) with lanterns and vines
  for (const bz of [Z - 18, Z - 6, Z + 6, Z + 18]) {
    add(x0, H - 1.3, bz - 0.4, x1, H - 0.5, bz + 0.4, C.beam);
    for (const lx of [X - 13, X, X + 13]) lamps.push({ x: lx, y: H - 3.2, z: bz });
    for (let i = 0; i < 4; i++) vine(X - 19 + i * 12.5 + (bz % 7), H - 1.3, bz + 0.5, 2.5 + ((i * 7 + bz) % 4), i + bz);
  }

  // --- arrival (south) ---
  const spawn = { x: X, y: 0, z: z1 - 6 };
  dec(X - 2.2, 0, z1 - 8.2, X + 2.2, 0.04, z1 - 3.8, C.mat);                 // welcome mat
  dec(X - 1.9, 0.04, z1 - 7.9, X + 1.9, 0.05, z1 - 4.1, 0xf4c542);
  card(X, 2.6, z1 - 0.35, Math.PI, 8, 2.3, ['WELCOME TO THE CLUBHOUSE', 'practice on the right · map on the left · city portal ahead'], '#ffd23f');
  card(X - 4.5, 1.9, z1 - 11, 0, 3.4, 1.5, ['PUSH THE FLOOR', 'with your hands to move'], '#8fe36b');

  // --- 3D map table (west) ---
  const table = { x: X - 10, z: Z - 1, w: 8.4, d: 5, y: 1.0 };
  add(table.x - table.w / 2, 0.9, table.z - table.d / 2, table.x + table.w / 2, table.y, table.z + table.d / 2, C.table);   // top (push off it)
  dec(table.x - table.w / 2 - 0.12, 0.82, table.z - table.d / 2 - 0.12, table.x + table.w / 2 + 0.12, 0.9, table.z + table.d / 2 + 0.12, C.beam);   // rim
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) add(table.x + sx * (table.w / 2 - 0.5) - 0.2, 0, table.z + sz * (table.d / 2 - 0.4) - 0.2, table.x + sx * (table.w / 2 - 0.5) + 0.2, 0.9, table.z + sz * (table.d / 2 - 0.4) + 0.2, C.post);
  card(table.x, 3.4, table.z - table.d / 2 - 0.6, 0, 4.2, 1.2, ['MAP OF SKYLINE ISLAND', 'walk around the table'], '#7fd3ff');
  const board = { x: x0 + 0.06, y: 4.2, z: Z - 1, w: 10, h: 5 };   // flat map on the west wall, behind the table

  // --- mirror + settings corner (west, near the arrival) ---
  const mirror = { x: x0 + 0.25, y: 0.5, z: Z + 15, w: 3.2, h: 4.6 };   // faces +x
  add(x0, 0, mirror.z - mirror.w / 2 - 0.35, x0 + 0.4, mirror.y + mirror.h + 0.35, mirror.z - mirror.w / 2, C.beam);   // frame
  add(x0, 0, mirror.z + mirror.w / 2, x0 + 0.4, mirror.y + mirror.h + 0.35, mirror.z + mirror.w / 2 + 0.35, C.beam);
  add(x0, mirror.y + mirror.h, mirror.z - mirror.w / 2, x0 + 0.4, mirror.y + mirror.h + 0.35, mirror.z + mirror.w / 2, C.beam);
  add(x0, 0, mirror.z - mirror.w / 2, x0 + 0.4, mirror.y, mirror.z + mirror.w / 2, C.beam);
  card(x0 + 0.5, 5.9, mirror.z, Math.PI / 2, 3.2, 0.8, ['MIRROR'], '#ffd23f');
  const buttons = [];   // touch the top of a button with a hand
  ['sound', 'buzz', 'hud'].forEach((id, i) => {
    const bx = x0 + 2.2, bz = Z + 8.5 - i * 1.6;
    add(bx - 0.18, 0, bz - 0.18, bx + 0.18, 1.0, bz + 0.18, C.post);          // post
    buttons.push({ id, x: bx, y: 1.0, z: bz, r: 0.32 });
  });
  card(x0 + 0.3, 2.5, Z + 6.9, Math.PI / 2, 4, 1.1, ['SETTINGS', 'touch a button'], '#ff8fb1');

  // --- practice course (east) ---
  // 1 · push-off log
  add(X + 4, 0, Z + 13, X + 10, 0.9, Z + 13.8, C.crateDark);
  card(X + 7, 2.2, Z + 14, 0, 3.2, 1.3, ['1 · PUSH OFF', 'the log to jump'], '#8fe36b');
  // 2 · crate steps along the east wall up to platform A (3 m)
  const steps = [[0.5, Z + 22], [1.0, Z + 18.5], [1.5, Z + 15], [2.0, Z + 11.5], [2.5, Z + 8]];
  const FUN = [0xe0453a, 0xf4c542, 0x3fb6b2, 0xf39a3c, 0x5fd35a];   // playground colours, like a monkey gym
  steps.forEach(([h, sz], i) => {
    add(x1 - 7, 0, sz - 3.5, x1, h, sz, FUN[i]);
    dec(x1 - 7.05, h - 0.14, sz - 3.55, x1, h + 0.02, sz - 3.32, 0xfff1d0);   // bright front edge
    dec(x1 - 7.05, 0, sz - 1.85, x1, h + 0.01, sz - 1.65, C.crateDark);       // strap
  });
  const A = { x0: x1 - 10, x1, z0: Z - 6, z1: Z + 4.5, h: 3 };
  add(A.x0, 0, A.z0, A.x1, A.h, A.z1, C.plank);
  edgeStripe(A);
  card(x1 - 0.3, 3.4, Z + 24, -Math.PI / 2, 3.6, 1.3, ['2 · CLIMB', 'push down on the crates'], '#8fe36b');
  // 3 · swing over the banana pit: branch overhead, platform B across the gap
  const B = { x0: x1 - 10, x1, z0: Z - 26, z1: Z - 16, h: 3 };
  add(B.x0, 0, B.z0, B.x1, B.h, B.z1, C.plank);
  edgeStripe(B);
  dec(B.x0 + 0.5, 0, A.z0 - 0.4, x1 - 0.5, 0.06, B.z1 + 0.4, C.pit);            // banana pit (soft, just paint)
  for (let i = 0; i < 26; i++) { const bx = B.x0 + 1 + (i * 3.7) % 8.5, bz = B.z1 + 0.8 + (i * 2.3) % 8.4; dec(bx - 0.35, 0.06, bz - 0.12, bx + 0.35, 0.2, bz + 0.12, C.banana); }
  const branch = add(X + 4, 9.6, Z - 11.6, x1, 10.4, Z - 10.4, C.beam);          // the branch to web
  for (let i = 0; i < 5; i++) trees.push({ x: X + 6 + i * 3.4, y: 10.3, z: Z - 11 + (i % 2 ? 0.3 : -0.3), kind: 'bush', s: 1.1, seed: 50 + i });   // leaves on the branch
  for (let i = 0; i < 4; i++) vine(X + 7 + i * 3.5, 9.6, Z - 11, 1.5 + (i % 3), i);
  card(x1 - 0.3, 5, Z - 1, -Math.PI / 2, 4.6, 1.5, ['3 · SWING', 'hold TRIGGER on the branch · let go to fly'], '#ffd23f');
  // 4 · web throw up to the banana ledge (high in the north-east corner)
  const ledge = { x0: x1 - 9, x1, z0: z0, z1: z0 + 5, h: 9 };
  add(ledge.x0, ledge.h - 0.6, ledge.z0, ledge.x1, ledge.h, ledge.z1, C.plank);
  add(ledge.x0, ledge.h, ledge.z1 - 0.15, ledge.x1, ledge.h + 0.6, ledge.z1, C.beam);   // lip
  for (let i = 0; i < 4; i++) { const bx = ledge.x0 + 1.5 + i * 1.9; add(bx - 0.5, ledge.h, ledge.z0 + 1, bx + 0.5, ledge.h + 0.8, ledge.z0 + 2, C.crate); dec(bx - 0.4, ledge.h + 0.8, ledge.z0 + 1.1, bx + 0.4, ledge.h + 1.05, ledge.z0 + 1.9, C.banana); }
  card(x1 - 0.3, 5.5, Z - 21, -Math.PI / 2, 4.6, 1.5, ['4 · WEB THROW', 'web the ledge · pull your hand back fast'], '#ff8fb1');
  ropes.push([X + 10, H - 1.3, Z + 2, X + 10, 0.8, Z + 2]);                         // climbing rope (looks only)
  // tire swing on the west side + hammock in the south-west corner
  ropes.push([X + 1, H - 1.3, Z + 6, X + 1, 2.6, Z + 6]);
  tires.push({ x: X + 1, y: 2.15, z: Z + 6, rot: 0.6 });
  // a big jungle tree growing in the room (trunk = something to push and web)
  trees.push({ x: X - 8, y: 0, z: Z - 15, kind: 'round', s: 2.3, seed: 4242 });
  add(X - 8 - 0.75, 0, Z - 15 - 0.75, X - 8 + 0.75, 7.4, Z - 15 + 0.75, C.beam);
  // rug in the middle
  dec(X - 6, 0, Z + 1, X + 6, 0.03, Z + 11, 0xf4c542); dec(X - 5.4, 0.03, Z + 1.6, X + 5.4, 0.045, Z + 10.4, 0xe0453a); dec(X - 3.6, 0.045, Z + 3.4, X + 3.6, 0.055, Z + 8.6, 0x3fb6b2);
  {
    const hx0 = x0 + 2, hx1 = x0 + 7.5, hz = z1 - 2.5;
    add(hx0 - 0.2, 0, hz - 0.2, hx0 + 0.2, 2.4, hz + 0.2, C.post); add(hx1 - 0.2, 0, hz - 0.2, hx1 + 0.2, 2.4, hz + 0.2, C.post);
    for (let i = 0; i < 8; i++) { const t0 = i / 8, t1 = (i + 1) / 8, s0 = 0.9 * 4 * t0 * (1 - t0), s1 = 0.9 * 4 * t1 * (1 - t1); dec(hx0 + (hx1 - hx0) * t0, 1.9 - s0 - 0.05, hz - 0.6, hx0 + (hx1 - hx0) * t1, 1.9 - Math.max(s0, s1) + 0.05, hz + 0.6, i % 2 ? 0xe0453a : 0xf4c542); }
  }
  // banana crates + barrels + potted palms around the room
  for (const [cx, cz, s] of [[x0 + 2, Z - 24, 1.2], [x0 + 3.4, Z - 24.3, 0.9], [x0 + 2.2, Z - 22.4, 0.8], [X - 6, z1 - 2, 1], [X + 14, z1 - 2, 1]]) {
    add(cx - s / 2, 0, cz - s / 2, cx + s / 2, s, cz + s / 2, C.crate);
    dec(cx - s / 2 + 0.08, s, cz - s / 2 + 0.08, cx + s / 2 - 0.08, s + 0.18, cz + s / 2 - 0.08, C.banana);
  }
  for (const [tx, tz] of [[x0 + 2.5, z0 + 3], [x0 + 2.5, Z + 22], [X - 9, z0 + 2.5], [X + 9, z0 + 2.5]]) {
    add(tx - 0.7, 0, tz - 0.7, tx + 0.7, 0.9, tz + 0.7, 0xc4553f);   // pot
    trees.push({ x: tx, y: 0.9, z: tz, kind: 'palm', s: 0.62, seed: Math.round(tx * 31 + tz * 7) });
  }

  // --- north: stone jungle arch with the portal into the city ---
  const portal = { x: X, y: 0, z: z0 + 0.3, facing: 1, to: 'city' };
  add(X - 4.4, 0, z0, X - 2.9, 6.2, z0 + 1.4, C.stone); add(X + 2.9, 0, z0, X + 4.4, 6.2, z0 + 1.4, C.stone);   // pillars
  add(X - 5, 6.2, z0, X + 5, 7.6, z0 + 1.6, C.stone);                                                            // lintel
  dec(X - 5.1, 7.6, z0, X + 5.1, 7.85, z0 + 1.7, C.moss);
  for (const [px, ph] of [[-4.6, 1], [-3, 2], [3.4, 0.5], [4.4, 3]]) vine(X + px, 7.6, z0 + 1.7, 2.5 + ph, ph);
  card(X, 11.2, z0 + 0.3, 0, 12, 2.2, ['SKYLINE SWING'], '#ffd23f');

  return {
    parts, deco, cards, vines, ropes, tires, trees, lamps,
    boxes: parts.map((p) => makeBox(p.min.x, p.min.y, p.min.z, p.max.x, p.max.y, p.max.z)),
    spawn, portal, board, table, mirror, buttons, branch, platforms: { A, B, ledge },
    bounds: { x0, x1, z0, z1, H },
  };
}

/** Portal trigger: your feet inside the ring opening (a thin slab in front of the portal). */
export function inPortal(p, portal) {
  return Math.abs(p.x - portal.x) < 2 && p.y > portal.y - 1 && p.y < portal.y + 4.4 &&
    (p.z - portal.z) * portal.facing > -0.2 && (p.z - portal.z) * portal.facing < 0.9;
}

/** Which settings button (if any) a hand at p is pressing: inside the button's top cap. */
export function pressedButton(buttons, p) {
  for (const b of buttons) {
    const dx = p.x - b.x, dz = p.z - b.z;
    if (dx * dx + dz * dz < b.r * b.r && p.y > b.y - 0.05 && p.y < b.y + 0.35) return b.id;
  }
  return null;
}
