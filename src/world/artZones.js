// ART ZONES (PURE, no Three.js): places where a Blender model (.glb) replaces the code-drawn city.
// Collision never changes: city.boxes stay exactly as generated. Only the DRAWN lists are filtered.
//
// For each zone (CONFIG.city.art[i]):
//  replaced = what the Blender model re-draws in the same spots (buildings, street-level props /
//             decorations / cylinders / trees, sidewalk + spawn-roof slabs). tools/ exports exactly this
//             list for Blender, so every solid prop that is hidden is drawn again by the model.
//  dropped  = drawn-only things the model makes its own way (wall decorations, signs, awnings,
//             road marks). Nothing solid is ever dropped.

const LOW = 1;   // m: "street level" = bottom below this

export function artZoneSplit(city, zone) {
  const [x0, z0, x1, z1] = zone.rect;
  const inR = (x, z) => x >= x0 && x <= x1 && z >= z0 && z <= z1;
  const mid = (o) => [(o.min.x + o.max.x) / 2, (o.min.z + o.max.z) / 2];
  const s = city.spawn;
  const sp = zone.spawnRoof && s ? city.buildings.find((b) => Math.abs((b.min.x + b.max.x) / 2 - s.x) < 1 && b.max.y === s.y) : null;
  const onRoof = (x, z, y) => !!sp && inR(x, z) && Math.abs(y - s.y) < 0.6 && x > sp.min.x - 0.1 && x < sp.max.x + 0.1 && z > sp.min.z - 0.1 && z < sp.max.z + 0.1;
  const take = (x, z, y) => inR(x, z) && (y < LOW || onRoof(x, z, y));
  const buildings = city.buildings.filter((b) => inR(...mid(b)));
  // drawn-only items stuck to the walls of the replaced buildings (window ACs, wall signs, shop signs...)
  const onWall = (x, y, z) => buildings.some((b) => x > b.min.x - 1.6 && x < b.max.x + 1.6 && z > b.min.z - 1.6 && z < b.max.z + 1.6 && y > b.min.y - 0.1 && y < b.max.y - 0.3);
  const boxY = (o) => (o.min.y + o.max.y) / 2;
  const replaced = {
    buildings,
    props: city.props.filter((p) => take(...mid(p), p.min.y)),
    deco: city.deco.filter((p) => take(...mid(p), p.min.y)),
    cyls: city.cyls.filter((k) => take(k.x, k.z, k.y0)),
    trees: city.trees.filter((t) => take(t.x, t.z, t.y)),
    // only slabs wholly inside (the long avenue slabs cross the zone edge and must stay)
    slabs: city.slabs.filter((q) => inR(q.x0, q.z0) && inR(q.x1, q.z1) && take((q.x0 + q.x1) / 2, (q.z0 + q.z1) / 2, q.y0)),
  };
  const rDeco = new Set(replaced.deco), rCyls = new Set(replaced.cyls);
  const dropped = {
    deco: city.deco.filter((p) => !rDeco.has(p) && inR(...mid(p)) && onWall(mid(p)[0], boxY(p), mid(p)[1])),
    cyls: city.cyls.filter((k) => !rCyls.has(k) && inR(k.x, k.z) && k.r < 0.6 && onWall(k.x, k.y0 + k.h / 2, k.z) && !city.boxes.some((b) => Math.abs(b.min.x - (k.x - k.r)) < 1e-6 && Math.abs(b.min.z - (k.z - k.r)) < 1e-6 && Math.abs(b.min.y - k.y0) < 1e-6)),
    signs: (city.signs || []).filter((g) => inR(g.x, g.z)),
    awnings: city.awnings.filter((a) => { const m = (a.a + a.b) / 2; return a.axis === 'x' ? inR(a.at, m) : inR(m, a.at); }),
    billboards: city.billboards.filter((b) => { const [x, z] = b.axis === 'x' ? [b.p, b.mid] : [b.mid, b.p]; return inR(x, z) && onWall(x, b.y + b.h / 2, z); }),
    marks: city.marks.filter((m) => inR((m.x0 + m.x1) / 2, (m.z0 + m.z1) / 2)),
  };
  return { replaced, dropped };
}

/** A copy of the city for DRAWING, with every art zone's replaced + dropped items taken out. */
export function withoutArtZones(city, zones) {
  if (!zones || !zones.length) return city;
  const gone = new Set();
  for (const z of zones) {
    const { replaced, dropped } = artZoneSplit(city, z);
    for (const list of [...Object.values(replaced), ...Object.values(dropped)]) for (const it of list) gone.add(it);
  }
  const keep = (arr) => (arr ? arr.filter((it) => !gone.has(it)) : arr);
  return { ...city, buildings: keep(city.buildings), props: keep(city.props), deco: keep(city.deco), cyls: keep(city.cyls),
    trees: keep(city.trees), slabs: keep(city.slabs), signs: keep(city.signs), awnings: keep(city.awnings),
    billboards: keep(city.billboards), marks: keep(city.marks) };
}
