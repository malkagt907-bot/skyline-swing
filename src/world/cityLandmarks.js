// LANDMARKS from the user's target picture (2026-12-16, "keep the island long"), PURE data, no Three.js:
// monorail loop on pillars around the city, sea wall with graffiti under it, stadium, fair with a
// Ferris wheel, building site with a tower crane, small airfield off the south-west shore, rocky
// cliffs with a waterfall at the east tip, helipads / trampolines / monkey bars on roofs.
// Basic shapes first; real art replaces the look later, the collision boxes stay.
//
// Own random stream (like cityDetail.js). Everything solid is still an axis-aligned box, so movement
// and webs work unchanged. Drawn-only pieces go to out.sweeps / trains / wheels / stadiums / arches /
// planes / falls (render/landmarksView.js).

import { mulberry32, outline } from './cityGen.js';

const C_ = {
  concrete: 0xd5d8de, pillar: 0xc3c7ce, steel: 0x7b8794, yellow: 0xf5c518, orange: 0xe8742a, white: 0xf7f4ee,
  site: 0xbdb6aa, fence: 0xf0a23a, dark: 0x3a3f48, grass: 0x74c452, asphalt: 0x50545b, tent: [0xe0453a, 0x2f8fd8, 0xf4c542, 0x3aa65a, 0xef6f8a],
  pad: 0x4a5058, gym: [0xe0453a, 0x2f8fd8, 0xf4c542, 0x3aa65a], tramp: 0x2f6fd0, rock: 0x8f8a84, wall: 0xdcd3c3,
};
const GRAFFITI = ['G_JUNGLE', 'G_SWING', 'G_MONKEY', 'G_WOW'];

export function createLandmarks(c, h) {
  const L = c.landmarks, { out, prop, deco, solidBox, cyl, slab, tree, S, halfZ } = h;
  const lr = mulberry32(c.seed * 104729 + 7);
  const lerp = (a, b, t) => a + (b - a) * t;
  const pick = (arr) => arr[Math.floor(lr() * arr.length) % arr.length];
  Object.assign(out, { sweeps: [], trains: [], wheels: [], stadiums: [], arches: [], planes: [], falls: [], pads: [] });

  // does a box overlap anything solid already there? (keeps new pieces out of buildings, trees, props)
  const blocked = (x0, y0, z0, x1, y1, z1) => out.boxes.some((b) => b.min.x < x1 && b.max.x > x0 && b.min.y < y1 && b.max.y > y0 && b.min.z < z1 && b.max.z > z0);

  /** Evenly spaced points (every `step` m) around the island outline, `grow` m outside the city edge. */
  function ring(grow, step) {
    const raw = outline(S, grow, 1440), pts = [raw[0]];
    let need = step;
    for (let i = 0; i < raw.length; i++) {
      const [ax, az] = raw[i], [bx, bz] = raw[(i + 1) % raw.length];
      let segLen = Math.hypot(bx - ax, bz - az), t0 = 0;
      while (segLen - t0 >= need) { t0 += need; const t = t0 / Math.hypot(bx - ax, bz - az); pts.push([lerp(ax, bx, t), lerp(az, bz, t)]); need = step; }
      need -= segLen - t0;
    }
    if (Math.hypot(pts[pts.length - 1][0] - pts[0][0], pts[pts.length - 1][1] - pts[0][1]) < step * 0.5) pts.pop();
    return pts;
  }
  /** Collision along a path: nearly straight runs become one long box; curves get one box per piece. */
  function pathBoxes(pts, closed, half, y0, y1) {
    const n = pts.length, last = closed ? n : n - 1;
    let bx0 = Infinity, bx1 = -Infinity, bz0 = Infinity, bz1 = -Infinity, count = 0;
    const flush = () => { if (count) solidBox(bx0 - half, y0, bz0 - half, bx1 + half, y1, bz1 + half); };
    const grow = ([x, z]) => { bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x); bz0 = Math.min(bz0, z); bz1 = Math.max(bz1, z); };
    grow(pts[0]);
    for (let i = 1; i <= last; i++) {
      const p = pts[i % n];
      const nx0 = Math.min(bx0, p[0]), nx1 = Math.max(bx1, p[0]), nz0 = Math.min(bz0, p[1]), nz1 = Math.max(bz1, p[1]);
      if (Math.min(nx1 - nx0, nz1 - nz0) <= 0.6) { bx0 = nx0; bx1 = nx1; bz0 = nz0; bz1 = nz1; count++; continue; }
      flush();
      const q = pts[(i - 1) % n];
      bx0 = bx1 = q[0]; bz0 = bz1 = q[1]; grow(p); count = 1;
    }
    flush();
  }
  const outward = (pts, i) => {   // unit normal pointing away from the island centre
    const n = pts.length, a = pts[(i - 1 + n) % n], b = pts[(i + 1) % n];
    let tx = b[0] - a[0], tz = b[1] - a[1]; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
    let nx = tz, nz = -tx;
    if (nx * pts[i][0] + nz * pts[i][1] < 0) { nx = -nx; nz = -nz; }
    return [nx, nz];
  };

  let stadiumRect = null;
  // --- claim blocks for the big pieces (called before the city fills its blocks) ------------------
  function claim(cells, nearest, isCity) {
    const big = (k, w, d) => k.x1 - k.x0 >= w && k.z1 - k.z0 >= d;
    // stadium = two blocks, one behind the other across the island, over the street between them
    const below = (k, o) => isCity(o) && o !== k && Math.abs(o.x0 - k.x0) < 0.1 && o.z0 > k.z1 && o.z0 - k.z1 < 20;
    const st = nearest(L.stadium.x, L.stadium.z, (k) => isCity(k) && big(k, 60, 36) && cells.some((o) => below(k, o)));
    if (st) {
      const nb = cells.find((o) => below(st, o));
      st.district = 'stadium'; st.special = true; nb.district = 'stadium2'; nb.special = true;
      stadiumRect = [st.x0, st.z0, st.x1, nb.z1];
    }
    const fair = nearest(L.fair.x, 0, (k) => k.band && !k.special && k.district === 'park');
    if (fair) { fair.district = 'fair'; fair.special = true; }
    const site = nearest(L.site.x, L.site.z, (k) => isCity(k) && big(k, 50, 40));
    if (site) { site.district = 'site'; site.special = true; }
  }
  /** Build a claimed block. Returns false for ordinary blocks. */
  function build(district, x0, z0, x1, z1) {
    if (district === 'stadium') { const [a, b, c2, d] = stadiumRect, sw = c.sidewalk; stadium(a + sw, b + sw, c2 - sw, d - sw); }
    else if (district === 'stadium2') return true;
    else if (district === 'fair') fair(x0, z0, x1, z1);
    else if (district === 'site') site(x0, z0, x1, z1);
    else return false;
    return true;
  }

  // --- stadium: oval bowl, field, floodlights ------------------------------------------------------
  function stadium(x0, z0, x1, z1) {
    slab(x0 - c.sidewalk, z0 - c.sidewalk, x1 + c.sidewalk, z1 + c.sidewalk, 0xe6d3ae, 0.22);
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, rx = (x1 - x0) / 2 - 1, rz = (z1 - z0) / 2 - 0.5, H = L.stadiumHeight;
    out.stadiums.push({ x: cx, z: cz, rx, rz, h: H });
    const N = 20;   // the outer wall + top of the stands = a ring of boxes (you can land on the rim)
    for (let i = 0; i < N; i++) {
      const a0 = i / N * Math.PI * 2, a1 = (i + 1) / N * Math.PI * 2, xs = [], zs = [];
      for (const a of [a0, a1]) for (const r of [1, 0.86]) { xs.push(cx + Math.cos(a) * rx * r); zs.push(cz + Math.sin(a) * rz * r); }
      solidBox(Math.min(...xs), 0, Math.min(...zs), Math.max(...xs), H, Math.max(...zs));
    }
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {   // floodlight towers outside the corners
      const fx = cx + dx * (rx + 0.5), fz = cz + dz * (rz + 0.5);
      prop(fx - 0.35, 0, fz - 0.35, fx + 0.35, H + 12, fz + 0.35, C_.steel);
      prop(fx - 1.8, H + 12, fz - 0.4, fx + 1.8, H + 14.2, fz + 0.4, C_.dark);
      deco(fx - 1.6, H + 12.2, fz + dz * 0.42 - 0.03, fx + 1.6, H + 14, fz + dz * 0.42 + 0.03, 0xfff6c8);
    }
    out.landmarks.stadium = { x: cx, z: cz };
  }

  // --- fair: Ferris wheel, carousel, tents -----------------------------------------------------------
  function fair(x0, z0, x1, z1) {
    slab(x0, z0, x1, z1, C_.grass, 0.22);
    slab(x0 + 2, z0 + 2, x1 - 2, z1 - 2, 0xe9d6ad, 0.24);
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, W = L.wheel, wx = cx + (x1 - x0) * 0.18;
    out.wheels.push({ x: wx, z: cz, r: W.radius, hub: W.hub, n: W.cabins });
    // A-frame legs (both sides of the wheel), collision as stacked boxes along each leg
    for (const sx of [-1.6, 1.6]) for (const sz of [-1, 1]) {
      const footZ = cz + sz * W.radius * 0.62, steps = 8;
      for (let s = 0; s < steps; s++) {
        const t0 = s / steps, t1 = (s + 1) / steps;
        const za = lerp(footZ, cz, t0), zb = lerp(footZ, cz, t1);
        solidBox(wx + sx - 0.35, W.hub * t0, Math.min(za, zb) - 0.35, wx + sx + 0.35, W.hub * t1, Math.max(za, zb) + 0.35);
      }
    }
    solidBox(wx - 2, W.hub - 1, cz - 1, wx + 2, W.hub + 1, cz + 1);   // hub
    prop(wx - 3, 0, cz - W.radius * 0.7, wx + 3, 0.5, cz + W.radius * 0.7, C_.concrete);   // base platform
    // carousel
    const kx = cx - (x1 - x0) * 0.22, kz = cz;
    cyl(kx, 0.24, kz, 5, 0.6, 0xf3e3c3, true, 20);
    cyl(kx, 0.84, kz, 0.4, 4, 0xf5c518, true, 10);
    out.cyls.push({ x: kx, y0: 4.6, z: kz, r: 6, h: 2.6, color: 0xe0453a, sides: 20, cone: true });
    out.cyls.push({ x: kx, y0: 4.2, z: kz, r: 6, h: 0.4, color: 0xf7f4ee, sides: 20 });
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, px = kx + Math.cos(a) * 3.6, pz = kz + Math.sin(a) * 3.6; deco(px - 0.06, 0.84, pz - 0.06, px + 0.06, 4.3, pz + 0.06, 0xf5c518); deco(px - 0.25, 1.6, pz - 0.6, px + 0.25, 2.3, pz + 0.6, pick(C_.tent)); }
    // striped tents along the sides
    for (let i = 0; i < 4; i++) {
      const tx = lerp(x0 + 6, x1 - 6, (i + 0.5) / 4), tz = i % 2 ? z0 + 5 : z1 - 5, col = C_.tent[i % C_.tent.length];
      if (Math.abs(tx - wx) < 5) continue;
      cyl(tx, 0.24, tz, 3, 2.4, C_.white, true, 12);
      out.cyls.push({ x: tx, y0: 2.64, z: tz, r: 3.4, h: 2.6, color: col, sides: 12, cone: true });
    }
    out.landmarks.fair = { x: wx, z: cz };
  }

  // --- building site: concrete frame (climbable floors) + tower crane --------------------------------
  function site(x0, z0, x1, z1) {
    slab(x0, z0, x1, z1, 0xc7b08a, 0.2);
    for (let x = x0; x < x1 - 0.5; x += 2.5) deco(x, 0.2, z0, Math.min(x + 2.4, x1), 2, z0 + 0.08, x % 5 < 2.5 ? C_.fence : C_.white);   // fence (street side)
    for (let x = x0; x < x1 - 0.5; x += 2.5) deco(x, 0.2, z1 - 0.08, Math.min(x + 2.4, x1), 2, z1, x % 5 < 2.5 ? C_.fence : C_.white);
    const S_ = L.site, fx0 = x0 + 5, fz0 = z0 + 5, fx1 = x1 - 12, fz1 = z1 - 5, top = S_.floors * 4;
    const nx = Math.max(2, Math.round((fx1 - fx0) / 7)), nz = Math.max(2, Math.round((fz1 - fz0) / 7));
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) {   // columns (upper floors: steel, orange)
      const x = lerp(fx0, fx1, i / nx), z = lerp(fz0, fz1, j / nz);
      prop(x - 0.35, 0, z - 0.35, x + 0.35, top - 8, z + 0.35, C_.site);
      if ((i + j) % 2 === 0 || i === 0 || j === 0) prop(x - 0.2, top - 8, z - 0.2, x + 0.2, top, z + 0.2, C_.orange);
    }
    for (let f = 1; f <= S_.floors; f++) {   // floor slabs (solid: land on them); the top two only half done
      const y = f * 4, part = f > S_.floors - 2;
      prop(fx0 - 0.5, y - 0.35, fz0 - 0.5, part ? lerp(fx0, fx1, 0.5) : fx1 + 0.5, y, fz1 + 0.5, part ? 0xd0a57a : C_.site);
      if (part) prop(lerp(fx0, fx1, 0.5), y - 0.3, fz0 - 0.2, fx1 + 0.2, y - 0.05, fz0 + 0.2, C_.orange);   // edge beam
    }
    // tower crane: mast, jib toward the street with the most room, counter-jib, cab, hook
    const mx = x1 - 6, mz = (z0 + z1) / 2, mh = top + L.site.craneAbove;
    prop(mx - 1, 0, mz - 1, mx + 1, mh, mz + 1, C_.yellow);
    const jl = L.site.jib, dir = blocked(mx - jl, mh, mz - 1, mx, mh + 2, mz + 1) ? 1 : -1;
    const ja = dir > 0 ? mx : mx - jl, jb = dir > 0 ? mx + jl : mx;
    prop(ja, mh, mz - 0.8, jb, mh + 1.6, mz + 0.8, C_.yellow);   // jib (solid: web it!)
    prop(dir > 0 ? mx - 12 : mx, mh, mz - 0.8, dir > 0 ? mx : mx + 12, mh + 1.6, mz + 0.8, C_.yellow);   // counter-jib
    prop(dir > 0 ? mx - 11 : mx + 7, mh - 2.5, mz - 1.2, dir > 0 ? mx - 7 : mx + 11, mh, mz + 1.2, 0x9aa0a8);   // counter weights
    prop(mx - 1.4, mh - 3, mz + 1, mx + 1.4, mh, mz + 2.8, C_.white);   // cab
    deco(mx - 0.15, mh + 1.6, mz - 0.15, mx + 0.15, mh + 7, mz + 0.15, C_.yellow);   // top mast
    const hx = mx + dir * jl * 0.62, hy = mh - L.site.hookDrop;
    out.ropes.push([hx, mh, mz, hx, hy + 0.8, mz]);
    deco(hx - 0.4, hy, mz - 0.4, hx + 0.4, hy + 0.8, mz + 0.4, C_.orange);
    prop(hx - 2, hy - 1.4, mz - 1.2, hx + 2, hy - 0.2, mz + 1.2, 0xb07a45);   // hanging pallet of planks
    out.ropes.push([hx, hy, mz, hx - 1.8, hy - 0.2, mz - 1], [hx, hy, mz, hx + 1.8, hy - 0.2, mz + 1]);
    out.landmarks.site = { x: (x0 + x1) / 2, z: (z0 + z1) / 2 };
  }

  // --- after the city is built: monorail, sea wall, airfield, cliffs, roof toys ----------------------
  function finish() {
    monorailAndWall();
    airfield();
    cliffs();
    roofToys();
  }

  function monorailAndWall() {
    const M = L.monorail, track = ring(M.grow, 4);
    out.sweeps.push({ kind: 'track', pts: track, closed: true, y: M.height, w: M.width });
    pathBoxes(track, true, M.width / 2, M.height - 1.2, M.height + 0.6);
    const every = Math.round(M.pillarEvery / 4);
    for (let i = 0; i < track.length; i += every) {
      const [x, z] = track[i];
      if (blocked(x - 1.1, 0, z - 1.1, x + 1.1, M.height - 1.3, z + 1.1)) continue;
      cyl(x, 0, z, 1.1, M.height - 1.2, C_.pillar, true, 12);
      out.cyls.push({ x, y0: M.height - 2.6, z, r: 1.7, h: 1.4, color: C_.pillar, sides: 12 });   // cap
    }
    for (let k = 0; k < M.trains; k++) out.trains.push({ start: k / M.trains, cars: M.cars, speed: M.speed, color: [0x2f6fd0, 0xe0453a, 0x3aa65a][k % 3] });

    // sea wall just outside the pillars, with gaps (avenues, paths to the beach, airfield, lighthouse)
    const W = L.seaWall, wall = ring(M.grow + W.offset, 4), gaps = W.gaps;
    let piece = [], walked = 0;
    const close = () => { if (piece.length > 2) { out.sweeps.push({ kind: 'wall', pts: piece, closed: false, y: W.height }); pathBoxes(piece, false, 0.45, 0, W.height); } piece = []; };
    for (let i = 0; i < wall.length; i++) {
      const [x, z] = wall[i];
      walked += 4;
      const gap = walked % W.gapEvery < W.gapWidth || gaps.some(([gx, gz, r]) => Math.hypot(x - gx, z - gz) < r)
        || blocked(x - 1.6, 0, z - 1.6, x + 1.6, W.height, z + 1.6);
      if (gap) { close(); continue; }
      piece.push([x, z]);
      if (i % 4 === 2 && lr() < 0.75) {   // graffiti on both faces
        const [nx, nz] = outward(wall, i), f = lr() < 0.5 ? 1 : -1;
        out.signs.push({ x: x + f * nx * 0.5, y: 1.65, z: z + f * nz * 0.5, yaw: Math.atan2(f * nx, f * nz), roll: 0, w: 4.6, h: 2.3, design: pick(GRAFFITI) });
      }
    }
    close();
  }

  function airfield() {
    const A = L.airfield, x0 = A.x0, x1 = A.x1, z0 = halfZ(S, x1, S.beach) - 8, z1 = z0 + A.depth;
    out.pads.push({ x0, z0, x1, z1 });
    slab(x0, z0, x1, z1, 0xd9c79b, 0.16);            // quay edge
    slab(x0 + 1.5, z0 + 1.5, x1 - 1.5, z1 - 1.5, C_.grass, 0.2);
    const rz = z1 - 26, rw = 11;                       // runway along the island
    slab(x0 + 8, rz - rw, x1 - 8, rz + rw, C_.asphalt, 0.26);
    for (let x = x0 + 30; x < x1 - 30; x += 14) deco(x, 0.26, rz - 0.3, x + 7, 0.28, rz + 0.3, C_.white);
    for (const ex of [x0 + 12, x1 - 22]) for (let z = rz - rw + 1.5; z < rz + rw - 1.5; z += 2.2) deco(ex, 0.26, z, ex + 10, 0.28, z + 1.2, C_.white);
    slab(x1 - 70, z0 + 6, x1 - 8, rz - rw, C_.asphalt, 0.24);   // apron in front of the hangar
    // hangar (arched roof drawn by the view; collision = box)
    const hx = x1 - 30, hz = z0 + 14;
    out.arches.push({ x: hx, z: hz, len: 22, r: 10, color: 0x8fa9c4 });
    prop(hx - 10, 0, hz - 11, hx + 10, 8.5, hz + 11, 0x8fa9c4);
    // control tower
    const tx = x1 - 62, tz = z0 + 10;
    cyl(tx, 0.24, tz, 2.2, 15, C_.white, true, 14);
    out.cyls.push({ x: tx, y0: 15.2, z: tz, r: 3.4, h: 3, color: 0x7fd0f0, sides: 14 });
    out.cyls.push({ x: tx, y0: 18.2, z: tz, r: 3.7, h: 0.6, color: C_.dark, sides: 14 });
    solidBox(tx - 3.4, 15.2, tz - 3.4, tx + 3.4, 18.8, tz + 3.4);
    // a plane on the apron + windsock
    const px = x1 - 48, pz = rz - rw - 9;
    out.planes.push({ x: px, z: pz, yaw: 0 });
    solidBox(px - 8, 0, pz - 1.4, px + 8, 3.6, pz + 1.4);      // fuselage
    solidBox(px - 2, 1.6, pz - 8, px + 1.5, 2.1, pz + 8);       // wings
    prop(x0 + 20, 0, z0 + 8, x0 + 20.2, 6, z0 + 8.2, C_.steel);
    deco(x0 + 20.2, 5, z0 + 8, x0 + 22.6, 5.6, z0 + 8.2, C_.orange);
    out.landmarks.airfield = { x: (x0 + x1) / 2, z: (z0 + z1) / 2 };
  }

  function cliffs() {
    // a rocky headland at the east tip: a tall rock in the middle with a waterfall down its sea face,
    // rock walls on both sides, smaller rocks along the east beach
    const F = L.cliffs, tip = S.A + S.beach - 4, rock = (x, z, s, palm, force) => {
      if (!force && blocked(x - s * 0.8, 0, z - s * 0.8, x + s * 0.8, s * 1.1, z + s * 0.8)) return false;
      out.trees.push({ x, y: 0, z, kind: 'rock', s, seed: Math.floor(lr() * 1e6) });
      solidBox(x - s * 0.8, 0, z - s * 0.8, x + s * 0.8, s * 1.1, z + s * 0.8);
      if (palm) tree(x - s * 0.2, s * 1.08, z + (lr() - 0.5) * s * 0.6, lr() < 0.6 ? 'palm' : 'bush', 0.9 + lr() * 0.4, false);
      return true;
    };
    const H = F.height / 1.1, bx = tip - H * 0.5;
    rock(bx, 0, H, true, true);   // the big one always (beach pebbles may overlap it)
    for (const side of [-1, 1]) for (let i = 0; i < 6; i++) {
      const s = lerp(H * 0.8, H * 0.4, i / 6) * (0.85 + lr() * 0.3), z = side * (H * 0.8 + s * 0.8 + 0.5 + i * 7);
      rock(tip - s * 0.5 - i * 1.5, z, s, lr() < 0.6);
    }
    for (const [x, z] of ring(F.grow, 9)) if (x > F.fromX && Math.abs(z) > 60 && lr() < 0.6) rock(x, z, lerp(2.5, 6, lr()), lr() < 0.4);
    out.falls.push({ x: bx + H * 0.97, z: 0, top: F.height * 0.8, w: F.fallHalf * 2 });
    out.landmarks.cliffs = { x: bx, z: 0 };
  }

  // --- roof toys: helipads on big roofs, trampolines + monkey bars on low roofs -------------------------
  function roofToys() {
    const T = L.roofToys, roofs = (out.roofs || []).slice();
    for (let i = roofs.length - 1; i > 0; i--) { const j = Math.floor(lr() * (i + 1)); [roofs[i], roofs[j]] = [roofs[j], roofs[i]]; }
    const freeAt = (x, z, r, y) => !blocked(x - r, y + 0.05, z - r, x + r, y + 3, z + r)
      && !out.trees.some((t) => Math.abs(t.y - y) < 1 && Math.hypot(t.x - x, t.z - z) < r + 2);
    let heli = 0, tramp = 0, bars = 0;
    for (const R of roofs) {
      const w = R.x1 - R.x0, d = R.z1 - R.z0, cx = (R.x0 + R.x1) / 2, cz = (R.z0 + R.z1) / 2, y = R.y;
      if (heli < T.helipads && (R.district === 'downtown' || R.district === 'midrise') && w >= 15 && d >= 15 && freeAt(cx, cz, 6, y)) {
        heli++;
        out.cyls.push({ x: cx, y0: y, z: cz, r: 6, h: 0.05, color: C_.yellow, sides: 24 });
        out.cyls.push({ x: cx, y0: y + 0.01, z: cz, r: 5.5, h: 0.05, color: C_.pad, sides: 24 });
        deco(cx - 2, y + 0.06, cz - 2.4, cx - 1.2, y + 0.08, cz + 2.4, C_.white);
        deco(cx + 1.2, y + 0.06, cz - 2.4, cx + 2, y + 0.08, cz + 2.4, C_.white);
        deco(cx - 1.2, y + 0.06, cz - 0.4, cx + 1.2, y + 0.08, cz + 0.4, C_.white);
        continue;
      }
      if (R.district !== 'low' && R.district !== 'midrise') continue;
      if (w < 10 || d < 10) continue;
      const x = lerp(R.x0 + 3.5, R.x1 - 3.5, lr()), z = lerp(R.z0 + 3.5, R.z1 - 3.5, lr());
      if (tramp < T.trampolines && lr() < 0.5 && freeAt(x, z, 2.2, y)) {
        tramp++;
        cyl(x, y, z, 1.8, 0.55, C_.tramp, true, 16);
        out.cyls.push({ x, y0: y + 0.55, z, r: 1.5, h: 0.03, color: 0x23272e, sides: 16 });
      } else if (bars < T.monkeyBars && freeAt(x, z, 3, y)) {
        bars++;
        const along = w > d, col = pick(C_.gym), L2 = 2.6, hh = 2.3;
        for (const s of [-L2, L2]) for (const o of [-0.6, 0.6]) {
          const px = along ? x + s : x + o, pz = along ? z + o : z + s;
          prop(px - 0.07, y, pz - 0.07, px + 0.07, y + hh, pz + 0.07, col);
        }
        for (const o of [-0.6, 0.6]) along ? prop(x - L2, y + hh - 0.1, z + o - 0.05, x + L2, y + hh, z + o + 0.05, col) : prop(x + o - 0.05, y + hh - 0.1, z - L2, x + o + 0.05, y + hh, z + L2, col);
        for (let s = -L2 + 0.4; s < L2; s += 0.45) along ? deco(x + s - 0.03, y + hh - 0.08, z - 0.6, x + s + 0.03, y + hh - 0.02, z + 0.6, 0xf7f4ee) : deco(x - 0.6, y + hh - 0.08, z + s - 0.03, x + 0.6, y + hh - 0.02, z + s + 0.03, 0xf7f4ee);
      }
      if (heli >= T.helipads && tramp >= T.trampolines && bars >= T.monkeyBars) break;
    }
    out.landmarks.roofToys = { heli, tramp, bars };
  }

  return { claim, build, finish };
}
