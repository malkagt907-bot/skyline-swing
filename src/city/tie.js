// Things that point at each other (roads, crossings, lanes) as plain text and back. PURE. tie(x, skip) → JSON-able list, untie(list) → the same things, pointing at each other again.
// Known: numbers, words, true / false, null, undefined (numbers to `digits` places), lists, plain objects, sets and number lists (Float32Array ...).
const KINDS = { Float64Array, Float32Array, Int32Array, Uint32Array, Int16Array, Uint16Array, Uint8Array, Int8Array };
/** Points along a line (x, z, x, z ...) in steps of 1 / by: how much each differs from where the two before it point. On a straight road that is nearly always 0. */
const bend = (v, by) => { const n = Array.from(v, (x) => Math.round(x * by)); return n.map((x, i) => (i < 4 ? x : x - 2 * n[i - 2] + n[i - 4])); };
const unbend = (d, by) => { const n = d.slice(); for (let i = 4; i < n.length; i++) n[i] += 2 * n[i - 2] - n[i - 4]; return n.map((x) => x / by); };
export function tie(x, skip = [], digits = 5, inLists = digits) {
  const short = (v) => (Number.isInteger(v) ? v : +v.toFixed(digits));
  const all = [], known = new Map(), no = new Set(skip);
  const ref = (v) => {
    if (v === undefined) return { u: 1 }; if (v === null || typeof v === 'boolean' || typeof v === 'string') return v; if (typeof v === 'number') { if (!Number.isFinite(v)) return { n: String(v) }; return short(v); } if (typeof v !== 'object') throw new Error('cannot tie a ' + typeof v);
    let k = known.get(v); if (k === undefined) { k = all.length; known.set(v, k); all.push(null); const c = v.constructor.name;
      if (c.startsWith('Float') && v.every(Number.isFinite)) all[k] = { t: c, by: 10 ** inLists, d: bend(v, 10 ** inLists) }; else if (KINDS[c]) all[k] = { t: c, a: Array.from(v) }; else if (Array.isArray(v)) { all[k] = { l: v.length }; todo.push(() => { const e = []; for (const i of Object.keys(v)) e.push(+i, ref(v[i])); const full = e.length === v.length * 2; all[k] = full ? { l: e.filter((_, i) => i % 2) } : { l: v.length, e }; }); } else if (c === 'Object') todo.push(() => { const o = {}; for (const q of Object.keys(v)) if (!no.has(q)) o[q] = ref(v[q]); all[k] = { o }; }); else if (c === 'Set') todo.push(() => { all[k] = { s: [...v].map(ref) }; }); else throw new Error('cannot tie a ' + c); } return { r: k };
  }, todo = [], first = ref(x); while (todo.length) todo.pop()(); return { first, all };
}
export function untie({ first, all }) {
  const made = all.map((a) => (a.t ? KINDS[a.t].from(a.d ? unbend(a.d, a.by) : a.a) : a.o ? {} : a.s ? new Set() : new Array(Array.isArray(a.l) ? a.l.length : a.l))), val = (v) => (v !== null && typeof v === 'object' ? (v.r !== undefined ? made[v.r] : v.n !== undefined ? Number(v.n) : undefined) : v);
  all.forEach((a, k) => { const m = made[k]; if (a.s) for (const v of a.s) m.add(val(v)); else if (a.o) for (const q in a.o) m[q] = val(a.o[q]); else if (Array.isArray(a.l)) a.l.forEach((v, i) => { m[i] = val(v); }); else if (a.e) for (let i = 0; i < a.e.length; i += 2) m[a.e[i]] = val(a.e[i + 1]); }); return val(first);
}
