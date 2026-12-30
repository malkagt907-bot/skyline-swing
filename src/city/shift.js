/** A stand-in for the world that moves everything a maker builds by (dx, dy, dz). done() must be called at the end. */
export function shifted(w, dx, dz, dy = 0) {
  const used = new Set(), T = (b) => { if (!used.has(b)) { used.add(b); b.push().move(dx, dy, dz); } return b; }, o = Object.create(w);
  for (const k of ['base', 'near', 'far']) o[k] = (x, z) => T(w[k](x + dx, z + dz));
  o.solid = (x0, y0, z0, x1, y1, z1, tag) => w.solid(x0 + dx, y0 + dy, z0 + dz, x1 + dx, y1 + dy, z1 + dz, tag);
  o.put = (n, x, y, z, ...r) => { const open = [...used]; for (const b of open) b.push(), (b.M = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]); w.put(n, x + dx, y + dy, z + dz, ...r); for (const b of open) b.pop(); };
  o.roof = (x0, x1, z0, z1, y, i) => w.roof(x0 + dx, x1 + dx, z0 + dz, z1 + dz, y + dy, i);
  o.done = () => { for (const b of used) b.pop(); }; return o;
}
