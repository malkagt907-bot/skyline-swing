// The small details of the city, unpacked only around you (switch readyCity). PURE: `ask(cell)` does the work somewhere else (readyWorker.js), `come(cell, b, d)` brings it.
export const AROUND = { load: 150, drop: 230, atOnce: 2 };      // m from the edge of a cell: from here on it is fetched, from there on forgotten; how many at the same time
export function makeNearCells(cells, ask, on, A = AROUND) {
  const list = cells.filter((c) => c.away), waiting = new Set(); let x0 = 1e9, z0 = 1e9, more = true;
  const far = (c, x, z) => Math.hypot(Math.max(c.i * 80 - x, 0, x - c.i * 80 - 80), Math.max(c.j * 80 - z, 0, z - c.j * 80 - 80));
  return {
    waiting,
    /** Every picture: where you are. The nearest missing cell first. */
    step(x, z) {
      if (!more && Math.abs(x - x0) + Math.abs(z - z0) < 4) return; x0 = x; z0 = z; more = false; let miss = [];
      for (const c of list) { const d = far(c, x, z); if (c.b && d > A.drop) { on.go(c); c.b = null; } else if (!c.b && d < A.load && !waiting.has(c)) miss.push([d, c]); }
      if (!miss.length) return; miss = miss.sort((a, b) => a[0] - b[0]); for (const [, c] of miss) { if (waiting.size >= A.atOnce) { more = true; break; } waiting.add(c); ask(c); }
    },
    come(c, b, d) { waiting.delete(c); more = true; if (!b) return; c.b = b; on.come(c, d); },
    /** Everything within r metres is there (tests, pictures). */
    ready: (x, z, r = 70) => list.every((c) => c.b || far(c, x, z) > r),
  };
}
