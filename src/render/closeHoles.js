// v91: the wrist armour in the model file has cracks (its corners do not meet), you could see dark slits in it. This closes them (PURE): every open edge loop gets a lid.
/** pos = 3 numbers per point, idx = 3 per triangle. Gives [[point, point, point], …]: new triangles made of points that are already there, and loops = how many holes. most = m, a longer way round is not a crack. */
export function closeHoles(pos, idx, most = 1) {
  const id = new Map(), w = []; for (let i = 0; i < pos.length / 3; i++) { const k = [0, 1, 2].map((c) => Math.round(pos[i * 3 + c] * 2e4)).join(); if (!id.has(k)) id.set(k, i); w.push(id.get(k)); }
  const open = new Map(); for (let t = 0; t < idx.length; t += 3) for (let k = 0; k < 3; k++) { const a = w[idx[t + k]], b = w[idx[t + (k + 1) % 3]]; if (a === b) continue; const back = b + '_' + a; if (open.get(back)) open.set(back, open.get(back) - 1); else open.set(a + '_' + b, (open.get(a + '_' + b) || 0) + 1); }
  const next = new Map(); for (const [k, n] of open) if (n > 0) { const [a, b] = k.split('_').map(Number); for (let i = 0; i < n; i++) (next.get(b) || next.set(b, []).get(b)).push(a); }   // the lid runs the other way round
  const far = (a, b) => Math.hypot(pos[a * 3] - pos[b * 3], pos[a * 3 + 1] - pos[b * 3 + 1], pos[a * 3 + 2] - pos[b * 3 + 2]), out = []; let loops = 0;
  for (const s of [...next.keys()]) while (next.get(s)?.length) {
    const path = [s]; let at = s, way = 0; for (;;) { const l = next.get(at); if (!l?.length) break; const b = l.pop(); way += far(at, b); at = b; const k = path.indexOf(b); if (k >= 0) { const loop = path.splice(k); path.push(b); if (loop.length > 2 && way <= most) { loops++; lid(loop); } if (k === 0) break; } else path.push(b); }
  }
  /** The shortest cut first: thin cracks get thin triangles, never a fan across the plate. */
  function lid(l) { l = l.slice(); while (l.length > 3) { let best = 0, d = 1e9; for (let i = 0; i < l.length; i++) { const e = far(l[(i + l.length - 1) % l.length], l[(i + 1) % l.length]); if (e < d) { d = e; best = i; } } const n = l.length; out.push([l[(best + n - 1) % n], l[best], l[(best + 1) % n]]); l.splice(best, 1); } out.push(l); }
  return { tris: out, loops };
}
