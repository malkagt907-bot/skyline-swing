// The trims (mid) and small details (near) of the city, unpacked only around you (switch readyCity). PURE: `ask(cell)` does the work somewhere else (readyWorker.js), `come(cell, b, d)` brings it.
// m from the edge of a cell: from `load` on it is unpacked, from `drop` on forgotten; size of a cell; how many at the same time
export const AROUND = { near: { load: 150, drop: 230, size: 80 }, mid: { load: 260, drop: 340, size: 160 }, atOnce: 2 };
export function makeNearCells(cells, ask, on, A = AROUND) {
  const list = cells.filter((c) => c.away), waiting = new Set(), here = new Set(); let x0 = 1e9, z0 = 1e9, more = true;
  const far = (c, x, z) => { const s = A[c.layer].size; return Math.hypot(Math.max(c.i * s - x, 0, x - c.i * s - s), Math.max(c.j * s - z, 0, z - c.j * s - s)); };
  return {
    waiting,
    /** The file with this layer has been downloaded: from now on its cells can be asked for. */
    have(layer) { here.add(layer); more = true; },
    /** Every picture: where you are. The nearest missing cell first, trims before details. */
    step(x, z) {
      if (!more && Math.abs(x - x0) + Math.abs(z - z0) < 4) return; x0 = x; z0 = z; more = false; const miss = [];
      for (const c of list) { if (!here.has(c.layer)) continue; const d = far(c, x, z), a = A[c.layer]; if (c.b && d > a.drop) { on.go(c); c.b = null; } else if (!c.b && d < a.load && !waiting.has(c)) miss.push([d - (c.layer === 'mid' ? 60 : 0), c]); }
      if (!miss.length) return; miss.sort((a, b) => a[0] - b[0]); for (const [, c] of miss) { if (waiting.size >= A.atOnce) { more = true; break; } waiting.add(c); ask(c); }
    },
    come(c, b, d) { waiting.delete(c); more = true; if (!b) return; c.b = b; on.come(c, d); },
    /** Everything you should see from here is there (tests, pictures). */
    ready: (x, z, r = 70) => list.every((c) => c.b || far(c, x, z) > (c.layer === 'mid' ? r + 100 : r)),
  };
}
