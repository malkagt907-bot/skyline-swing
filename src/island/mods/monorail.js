// MONORAIL: closed elevated loop 8 m outside the sea wall, station at the west end, three 4-car trains.
import { onOutline, outlineLength, DIM, rng } from '../layout.js';

const D = DIM.railOut, Y = DIM.deckY, PER = outlineLength(D), R = 160 + D, ARC = Math.PI * R, WEST = 1240 + 1.5 * ARC;    // WEST = s of the station
const CON = { c: 0xa9b2b8, t: 'concrete' }, TRIM = { c: 0xc9cfd0, t: 'concrete' }, STEEL = { c: 0x7f93a3, t: 'metal' }, WHITE = 0xf0eee8, BLUE = 0x3f7fb0, GLASS = 0x34546b, DARK = 0x4b525b;
const P = (s, off, y) => { const p = onOutline(D, s); return [p.x + p.nx * off, y, p.z + p.nz * off]; };        // off > 0 = towards the sea

// ---------------------------------------------------------------- timetable: s(t) with a soft stop at the station
const V = 21, SLOW = 13, STOP = 7, ease = (u) => u * u * u - (u * u * u * u) / 2;            // distance share while speeding up
const CRUISE = (PER - V * SLOW) / V, T = CRUISE + 2 * SLOW + STOP;
const travel = (t) => { t = ((t % T) + T) % T; if (t < STOP) return 0; t -= STOP; if (t < SLOW) return V * SLOW * ease(t / SLOW); t -= SLOW; if (t < CRUISE) return V * (SLOW / 2 + t); t -= CRUISE; return PER - V * SLOW * ease(1 - t / SLOW); };
export const CARS = 4, PITCH = 10.1, TRAINS = 3;
/** Where every car is at time t (s): [{ train, car, x, y, z, ry, s }]. ry turns the car's +Z to the driving direction. */
export function trainAt(t) {
  const out = []; for (let k = 0; k < TRAINS; k++) for (let c = 0; c < CARS; c++) out.push(carAt(t, k, c)); return out;
}
function carAt(t, k, c) {
  const s = WEST + travel(t + 4 + (k * T) / TRAINS) + ((CARS - 1) / 2 - c) * PITCH, a = onOutline(D, s + 3.2), b = onOutline(D, s - 3.2);
  return { train: k, car: c, s, x: (a.x + b.x) / 2, y: Y, z: (a.z + b.z) / 2, ry: Math.atan2(a.x - b.x, a.z - b.z) };
}

// ---------------------------------------------------------------- skin along a row of cross-sections
/** rows[i][j] = [x,y,z]; opt(i, j) = look of the piece between j and j+1 (null = hole); flat(j) = hard edge at point j. */
function skin(b, rows, opt, flat = () => false, side = 1) {
  const sub = (p, q) => [p[0] - q[0], p[1] - q[1], p[2] - q[2]], nm = (v) => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  const N = (i, j, j0, j1) => { const u = sub(rows[Math.min(rows.length - 1, i + 1)][j], rows[Math.max(0, i - 1)][j]), v = sub(rows[i][j1], rows[i][j0]); return nm([side * (u[1] * v[2] - u[2] * v[1]), side * (u[2] * v[0] - u[0] * v[2]), side * (u[0] * v[1] - u[1] * v[0])]); };
  const n = rows[0].length; let U = 0;
  for (let i = 0; i + 1 < rows.length; i++) {
    const l = Math.hypot(...sub(rows[i + 1][0], rows[i][0])); let v = 0;
    for (let j = 0; j + 1 < n; j++) {
      const h = Math.hypot(...sub(rows[i][j + 1], rows[i][j])), o = opt(i, j), a0 = flat(j) ? j : Math.max(0, j - 1), a1 = j + 1, b0 = j, b1 = flat(j + 1) ? j + 1 : Math.min(n - 1, j + 2), m = o ? b.mOf(o) : 1;
      if (o) { const A = b.vert(rows[i][j], N(i, j, a0, a1), U / m, v / m, o), B = b.vert(rows[i + 1][j], N(i + 1, j, a0, a1), (U + l) / m, v / m, o), C = b.vert(rows[i + 1][j + 1], N(i + 1, j + 1, b0, b1), (U + l) / m, (v + h) / m, o), E = b.vert(rows[i][j + 1], N(i, j + 1, b0, b1), U / m, (v + h) / m, o); side > 0 ? b.tri(A, B, C).tri(A, C, E) : b.tri(A, C, B).tri(A, E, C); }
      v += h;
    }
    U += l;
  }
}

// ---------------------------------------------------------------- deck and pillars
// cross-section [off, y], going round: sea-side lip → outside → belly → city side → lip → running surface
const SEC = [[1.12, Y], [1.14, Y + 0.3], [1.4, Y + 0.3], [1.46, Y - 0.55], [1.2, Y - 1.05], [0.6, Y - 1.5], [-0.6, Y - 1.5], [-1.2, Y - 1.05], [-1.46, Y - 0.55], [-1.4, Y + 0.3], [-1.14, Y + 0.3], [-1.12, Y], [1.12, Y]];
function deckStops() { const o = [], add = (a, b, st) => { const n = Math.round((b - a) / st); for (let i = 0; i < n; i++) o.push(a + ((b - a) * i) / n); }; add(0, 620, 31); add(620, 620 + ARC, 6.2); add(620 + ARC, 1240 + ARC, 31); add(1240 + ARC, PER, 6.2); o.push(PER); return o; }
const OPENINGS = [[-260, -1, 10], [-90, -1, 10], [80, -1, 10], [-310, 1, 12]];
const PIERS = [-14, 14];                       // station piers, metres along the deck from its middle
export function pillarSpots() {
  const n = Math.round(PER / DIM.pillarStep), out = [];
  for (let i = 0; i < n; i++) {
    let s = (i / n) * PER; if (Math.abs(s - WEST) < 27) continue; let p = onOutline(D, s);
    for (const [x, k, w] of OPENINGS) if (Math.sign(p.z) === k && Math.abs(p.z) > 150 && Math.abs(p.x - x) < w) { const d = (p.x >= x ? 1 : -1) * w + x - p.x; s += k > 0 ? d : -d; p = onOutline(D, s); }
    out.push({ ...p, s });
  }
  return out;
}
export function build(w) {
  const S = deckStops(), rim = (j) => j !== 4 && j !== 5 && j !== 6 && j !== 7 && j !== 3 && j !== 8;
  for (let i = 0; i + 1 < S.length; i++) { const rows = [P(0, 0, 0), 0] && [S[i], S[i + 1]].map((s) => SEC.map(([o, y]) => P(s, o, y))), c = P((S[i] + S[i + 1]) / 2, 0, 0);
    // one piece at a time: normals come from the straight piece, smooth enough at 2 degrees a step
    skin(w.base(c[0], c[2]), rows, (q, j) => ({ ...(j === 11 ? { c: 0x8f979c, t: 'concrete' } : j < 2 || j === 9 || j === 10 ? TRIM : { ...CON, ao: j >= 4 && j <= 6 ? 0.78 : 1 }), shadow: j === 11 ? true : undefined }), rim, -1);
  }
  for (const p of pillarSpots()) pillar(w, p);
  // near: running rail down the middle, joints and cable brackets
  for (let s = 0; s < PER; s += 15.95) { const c = P(s + 8, 0, 0), b = w.near(c[0], c[2]), k = Math.abs(onOutline(D, s + 8).nz) < 0.9999 ? 3 : 1;
    for (let i = 0; i < k; i++) { const a = P(s + (15.95 * i) / k, 0, Y + 0.07), e = P(s + (15.95 * (i + 1)) / k, 0, Y + 0.07); b.bar(a, e, 0.42, { h: 0.16, ends: false, ...STEEL, shadow: false }); }
    const f = onOutline(D, s); b.at(f.x, 0, f.z, Math.atan2(f.nx, f.nz), () => { for (const q of [-1, 1]) { b.box(0, Y - 0.5, q * 1.47, 0.34, 0.84, 0.1, { ...TRIM, bevel: 0.04, shadow: false }); b.box(0, Y - 0.62, q * 1.5, 1.1, 0.14, 0.14, { ...STEEL, shadow: false }); } });
  }
  deckSolids(w); station(w); trains(w);
}
function pillar(w, p, top = Y - 1.42) {
  const b = w.base(p.x, p.z), h = top + 2.6;
  b.at(p.x, -2.6, p.z, Math.atan2(p.nx, p.nz), () => {
    b.lathe(0, 0, 0, [[1.75, 0], [1.75, 2.9], [1.55, 3.15], [1.08, 3.4], [0.98, 5], [0.95, h - 3.4], [1.05, h - 2.3], [1.35, h - 1.1], [1.62, h - 0.35], [1.62, h]], { ...CON, seg: 10, rz: 1, ao0: 0.72 });
  });
  w.solid(p.x - 1.5, -2.6, p.z - 1.5, p.x + 1.5, 0.6, p.z + 1.5); w.solid(p.x - 0.85, 0.6, p.z - 0.85, p.x + 0.85, top - 1.8, p.z + 0.85); w.solid(p.x - 1.2, top - 1.8, p.z - 1.2, p.x + 1.2, top, p.z + 1.2);
}
/** Boxes for a curved band lo..hi (offsets from the deck middle) round one end: thin slices, each exactly as wide as the band there. */
function bandSolids(w, lo, hi, y0, y1, zMax = 1e9, sides = [-1, 1]) {
  const a = R + lo, b = R + hi, st = 1.2, M = a * Math.SQRT1_2;
  for (const sx of sides) {
    for (let z = 0; z < Math.min(M, zMax); z += st) { const z1 = Math.min(z + st, zMax), m = (z + z1) / 2, x0 = 310 + Math.sqrt(a * a - m * m), x1 = 310 + Math.sqrt(b * b - m * m); for (const k of [-1, 1]) w.solid(sx * x0, y0, k * z, sx * x1, y1, k * z1); }
    if (zMax > 1e8) for (let x = 0; x < b * Math.SQRT1_2; x += st) { const m = x + st / 2, z0 = Math.sqrt(a * a - m * m), z1 = Math.sqrt(b * b - m * m); for (const k of [-1, 1]) w.solid(sx * (310 + x), y0, k * z0, sx * (310 + x + st), y1, k * z1); }
  }
}
function deckSolids(w) { for (let x = -310; x < 310; x += 31) for (const k of [-1, 1]) w.solid(x, Y - 1.5, k * (R - 1.4), x + 31, Y, k * (R + 1.4)); bandSolids(w, -1.4, 1.4, Y - 1.5, Y); }

// ---------------------------------------------------------------- station: arched glass-and-steel hall, platform on the city side, bridge over the ring street, stairs into the grove
const HALF = 22, PY = Y + 1, IN = -9.4, PE = -1.72, SF = { c: 0xcfc8ba, t: 'sidewalk' }, EDGE = { c: 0xe6b23f, t: 'plain' };       // platform from PE (rails) to IN (city)
function station(w) {
  const st = (u) => WEST + u, N = 10, us = Array.from({ length: N + 1 }, (_, i) => -HALF + (2 * HALF * i) / N), B = (u, o = 0) => { const p = P(st(u), o, 0); return w.base(p[0], p[2]); }, F = (u) => { const p = P(st(u), 0, 0); return w.near(p[0], p[2]); };
  // platform slab (closed section) + yellow line
  const sec = [[PE, PY - 0.75], [PE, PY], [PE - 0.35, PY], [PE - 0.75, PY], [IN, PY], [IN - 0.05, PY - 0.75], [PE, PY - 0.75]];
  for (let i = 0; i < N; i++) skin(B(us[i] + 1), [us[i], us[i + 1]].map((u) => sec.map(([o, y]) => P(st(u), o, y))), (q, j) => (j === 0 || j === 4 ? { ...TRIM, ao: 0.85 } : j === 5 ? { ...CON, ao: 0.7 } : j === 2 ? EDGE : SF), () => true, 1);
  for (const u of [-HALF, HALF]) { const k = Math.sign(u), q = [[PE, PY - 0.75], [IN, PY - 0.75], [IN, PY], [PE, PY]].map(([o, y]) => P(st(u), o, y)); k > 0 ? B(u).quad(q[0], q[1], q[2], q[3], TRIM) : B(u).quad(q[1], q[0], q[3], q[2], TRIM); }
  bandSolids(w, IN, PE, PY - 0.75, PY, HALF, [-1]);
  // piers: the normal pillar + a slim column on the sea-side sidewalk + a deep cross beam
  for (const u of PIERS) {
    const p = onOutline(D, st(u)); pillar(w, p); const b = w.base(p.x, p.z), a = P(st(u), 1.5, PY - 1.35), c = P(st(u), IN + 0.5, PY - 1.35); b.bar(a, c, 1.5, { h: 1.2, ...CON }); const x = [Math.min(a[0], c[0]), Math.max(a[0], c[0])]; w.solid(x[0], PY - 1.95, p.z - 0.9, x[1], PY - 0.75, p.z + 0.9);
    const q = P(st(u), -9.5, 0); b.lathe(q[0], 0, q[2], [[0.62, 0], [0.62, 0.7], [0.45, 0.95], [0.42, 14.6], [0.62, 16], [0.8, PY - 1.95]], { ...CON, seg: 10, ao0: 0.7 }); w.solid(q[0] - 0.42, 0, q[2] - 0.42, q[0] + 0.42, PY - 1.95, q[2] + 0.42);
  }
  // arch: from the sea side (off +2.7) over to the city edge (IN + 0.25)
  const o0 = 2.75, o1 = IN + 0.3, mid = (o0 + o1) / 2, rad = (o0 - o1) / 2, K = 14, H = 7.1, arch = (u, g) => Array.from({ length: K + 1 }, (_, i) => { const a = (Math.PI * i) / K; return P(st(u), mid + Math.cos(a) * (rad + g), PY + 0.1 + Math.pow(Math.sin(a), 0.8) * (H + g)); });
  const look = (q, j) => (j < 1 || j >= K - 1 ? null : j < 2 || j === K - 2 ? { c: 0x9fb0ba, t: 'corrugated' } : j === 6 || j === 7 ? { c: 0x8fa3b0, t: 'corrugated' } : { c: j % 2 ? 0x8fc0d4 : 0x9ccbdb, t: 'win_glass', m: 2.2 });
  for (let i = 0; i < N; i++) { const b = B(us[i] + 1), rows = [arch(us[i], 0), arch(us[i + 1], 0)], rin = [arch(us[i], -0.12), arch(us[i + 1], -0.12)]; skin(b, rows, look, undefined, 1); skin(b, rin, (q, j) => { const o = look(q, j); return o && { ...o, ao: 0.82, shadow: false }; }, undefined, -1); }
  for (let i = 0; i <= N; i++) { const end = i === 0 || i === N, g = end ? 0.3 : 0.12, t = end ? 0.5 : 0.24, b = B(Math.max(-HALF + 1, Math.min(HALF - 1, us[i]))), u0 = us[i] - t, u1 = us[i] + t;      // steel ribs, wider at both ends
    const A0 = arch(u0, g), A1 = arch(u1, g), I0 = arch(u0, -0.28), I1 = arch(u1, -0.28), O = { c: end ? 0xe4e0d6 : 0x8496a4, t: end ? 'plain' : 'metal' }; skin(b, [A0, A1], () => O, undefined, 1); skin(b, [I0, I1], () => ({ ...O, ao: 0.8, shadow: false }), undefined, -1); for (let j = 0; j < K; j++) { b.quad(A0[j], A0[j + 1], I0[j + 1], I0[j], { ...O, shadow: false }); b.quad(A1[j + 1], A1[j], I1[j], I1[j + 1], { ...O, shadow: false }); } }
  // arch solids: stepped boxes following the curve (no boxes at the low sides where people walk in from the bridge)
  for (let z = -HALF; z < HALF - 0.1; z += 5.5) { const cx = -310 - Math.sqrt(R * R - (z + 2.75) ** 2); for (let j = 1; j < K - 1; j++) { const a = (Math.PI * j) / K, e = (Math.PI * (j + 1)) / K, xa = cx - (mid + Math.cos(a) * rad), xb = cx - (mid + Math.cos(e) * rad), ya = PY + 0.1 + Math.sin(a) ** 0.8 * H, yb = PY + 0.1 + Math.sin(e) ** 0.8 * H; w.solid(xa, Math.min(ya, yb) - 0.2, z, xb, Math.max(ya, yb), z + 5.5); } }
  // low side walls: sea side all along, city side open in the middle (bridge)
  for (let i = 0; i < N; i++) for (const [o, open] of [[o0, false], [o1, true]]) { if (open && (i === 4 || i === 5)) continue; const a = P(st(us[i]), o, PY - 0.2), c = P(st(us[i + 1]), o, PY - 0.2), b = B(us[i] + 1); b.bar([a[0], PY + 0.55, a[2]], [c[0], PY + 0.55, c[2]], 0.34, { h: 1.5, ...TRIM }); b.bar([a[0], PY + 1.36, a[2]], [c[0], PY + 1.36, c[2]], 0.46, { h: 0.16, c: BLUE, t: 'metal' }); w.solid(Math.min(a[0], c[0]) - 0.17, PY - 0.2, Math.min(a[2], c[2]), Math.max(a[0], c[0]) + 0.17, PY + 1.42, Math.max(a[2], c[2])); }
  for (let i = 0; i < N; i++) { const a = P(st(us[i]), o0, 0), c = P(st(us[i + 1]), o0, 0); B(us[i] + 1).bar([a[0] + 0.5, PY - 0.75, a[2]], [c[0] + 0.5, PY - 0.75, c[2]], 1.3, { h: 0.5, ...CON }); }
  // bridge east over the ring street, then three flights of stairs down to the grove yard (foot at x = -418)
  const xb0 = -310 - (R + IN) - 0.35, xb1 = -452.4, W2 = 2.5, b = w.base(-460, 0), rail = (x0, y0, x1, y1) => { for (const k of [-1, 1]) { const B2 = w.base((x0 + x1) / 2, 0), z = k * (W2 - 0.1); B2.bar([x0, y0 + 0.42, z], [x1, y1 + 0.42, z], 0.2, { h: 0.9, ...TRIM, ends: true }); B2.bar([x0, y0 + 0.95, z], [x1, y1 + 0.95, z], 0.32, { h: 0.14, c: BLUE, t: 'metal' }); } };
  b.box((xb0 + xb1) / 2, PY - 0.7, 0, xb1 - xb0, 0.7, W2 * 2, { ...CON, top: SF, no: 'w' }); w.solid(xb0, PY - 0.7, -W2, xb1, PY, W2); rail(xb0 + 0.3, PY, xb1, PY); for (const k of [-1, 1]) w.solid(xb0 + 0.3, PY, k * (W2 - 0.2), xb1, PY + 1, k * W2);
  const FL = 3, NS = 16, LAND = 2.2, run = (-418 - xb1 - LAND * (FL - 1)) / (FL * NS), rise = PY / (FL * NS); let x = xb1, y = PY;
  for (let f = 0; f < FL; f++) {
    const xs = x, ys = y;
    for (let i = 0; i < NS; i++) { y -= rise; const n = w.near(x, 0); n.quad([x, y, W2 - 0.2], [x + run, y, W2 - 0.2], [x + run, y, -W2 + 0.2], [x, y, -W2 + 0.2], { ...SF }); n.quad([x, y, W2 - 0.2], [x, y, -W2 + 0.2], [x, y + rise, -W2 + 0.2], [x, y + rise, W2 - 0.2].slice(), { c: 0xb3aa9a, t: 'concrete' }); w.solid(x, y - 0.9, -W2, x + run, y, W2); x += run; }
    const n = w.far(x, 0); n.quad([xs, ys - rise, W2 - 0.2], [x, y, W2 - 0.2], [x, y, -W2 + 0.2], [xs, ys - rise, -W2 + 0.2], SF);
    // side beams and belly of the flight
    const B2 = w.base((xs + x) / 2, 0), lo = Math.max(y - 1.3, -0.1); for (const k of [-1, 1]) B2.bar([xs, ys - 0.5, k * (W2 - 0.1)], [x, y - 0.35, k * (W2 - 0.1)], 0.22, { h: 1.1, ...CON }); void lo;
    if (f < FL) B2.quad([xs, ys - 1, -W2], [x, y - 0.85, -W2], [x, y - 0.85, W2], [xs, ys - 1, W2], { ...CON, ao: 0.65 });
    rail(xs, ys, x, y); for (let i = 0; i < NS; i += 2) for (const k of [-1, 1]) w.solid(xs + i * run, ys - (i + 2) * rise, k * (W2 - 0.2), xs + (i + 2) * run, ys - (i + 1) * rise + 0.95, k * W2);
    if (f < FL - 1) { B2.box(x + LAND / 2, y - 0.85, 0, LAND, 0.85, W2 * 2, { ...CON, top: SF }); w.solid(x, y - 0.85, -W2, x + LAND, y, W2); rail(x, y, x + LAND, y); column(w, x + LAND / 2, y - 0.85); x += LAND; }
  }
  column(w, xb1 - 1, PY - 0.7); void run;
  // furniture: benches, sign band, lamps, clock
  for (const u of [-17, -11, 11, 17]) { const p = P(st(u), IN + 1.3, 0); w.put('bench', p[0], PY, p[2], -Math.PI / 2); const q = P(st(u + (u > 0 ? -3 : 3)), IN + 1.1, 0); w.put(Math.abs(u) > 12 ? 'planter' : 'trash', q[0], PY, q[2], 0); }
  for (const u of us.slice(1, -1)) { const p = P(st(u), mid, PY + H - 0.9), n = F(u); n.box(p[0], p[1], p[2], 0.5, 0.22, 1.5, { c: 0xfff0c8, glow: 0.85, bevel: 0.08, shadow: false }); n.box(p[0], p[1] + 0.2, p[2], 0.12, 0.6, 0.12, { ...STEEL, shadow: false }); }
  for (const k of [-1, 1]) { const u = k * (HALF + 0.75), p = P(st(u), mid, 0), n = F(u * 0.95); n.at(p[0], PY + H - 1.6, p[2], k > 0 ? 0 : Math.PI, () => { void n; }); const z0 = p[2]; w.base(p[0], z0 * 0.95).at(p[0], PY + H - 2.05, z0, z0 > 0 ? 0 : Math.PI, (q) => { q.box(0, 0, -0.15, 5.4, 1.5, 0.3, { c: BLUE, t: 'plain', bevel: 0.1 }); q.quad([-2.5, 0.12, 0.02], [2.5, 0.12, 0.02], [2.5, 1.37, 0.02], [-2.5, 1.37, 0.02], { t: 'soon', uv: [0, 0.75, 1, 1], shadow: false }); }); }
}
function column(w, x, top) { for (const k of [-1, 1]) { w.base(x, 0).lathe(x, -0.1, k * 1.7, [[0.5, 0], [0.5, 0.6], [0.34, 0.85], [0.32, top - 1], [0.52, top - 0.1], [0.52, top + 0.1]], { ...CON, seg: 8, ao0: 0.7 }); w.solid(x - 0.32, 0, k * 1.7 - 0.32, x + 0.32, top, k * 1.7 + 0.32); } }

// ---------------------------------------------------------------- trains (built along Z, front = +Z, y = 0 on the deck)
// half cross-section [x, y], bottom to roof middle, mirrored for the other side
const BODY = [[1.0, 0.22], [1.32, 0.34], [1.4, 0.75], [1.42, 1.15], [1.43, 1.32], [1.4, 1.52], [1.31, 2.42], [1.1, 2.82], [0.7, 3.04], [0, 3.1]];
function carModel(b, nose) {
  const half = 4.86, rows = [], zs = [], st = [];                              // st = [z, width factor, roof drop, belly lift]
  const win = [-4.3, -3.15, -2.95, -1.8, -1.2, -0.05, 0.05, 1.2, 1.8, 2.95, 3.15, nose ? 3.6 : 4.3]; st.push([-half, 0.9, 0.12], [-half + 0.14, 0.97, 0.03], [-half + 0.35, 1, 0]); for (const z of win) st.push([z, 1, 0]);
  if (nose) st.push([4.0, 0.985, 0.05], [4.45, 0.95, 0.2], [4.85, 0.88, 0.5], [5.2, 0.77, 0.95], [5.45, 0.62, 1.45], [5.58, 0.42, 1.8]); else st.push([half - 0.35, 1, 0], [half - 0.14, 0.97, 0.03], [half, 0.9, 0.12]);
  for (const [z, k, drop] of st) { const prof = BODY.map(([x, y]) => [x * k, y > 1.3 ? 1.3 + (y - 1.3) * (1 - drop / 1.95) : y + (nose && z > 4.4 ? (1.3 - y) * (z - 4.4) * 0.22 : 0)]), full = [...prof, ...prof.slice(0, -1).reverse().map(([x, y]) => [-x, y])]; rows.push(full.map(([x, y]) => [x, y, z])); zs.push(z); }
  const n = rows[0].length - 1, W = { c: WHITE, t: 'plain' }, BL = { c: BLUE, t: 'plain' }, G = { c: GLASS, t: 'plain' }, door = (z) => Math.abs(Math.abs(z) - 1.5) < 0.31, front = nose ? 3.65 : 99;
  skin(b, rows, (i, j) => {
    const J = Math.min(j, n - 1 - j), z = (zs[i] + zs[i + 1]) / 2; if (J === 0) return { c: DARK, t: 'plain' }; if (J === 3) return BL; if (J === 5) return z > front ? G : Math.abs(z) > 4.3 || Math.abs(z) < 0.04 || Math.abs(Math.abs(z) - 3.05) < 0.11 ? W : door(z) ? BL : G;
    if (J === 6 && z > 4.0 && nose) return G; if (J > 6 && nose && z > 4.4 && z < 5.4) return G; if (J === 8) return { c: 0xd9dedf, t: 'plain' }; return W;
  }, (j) => false, -1);
  // end caps, gangway, belly, lamps
  const cap = (r, k) => { const o = { c: k < 0 ? DARK : nose ? BLUE : DARK, t: 'plain' }, c = [0, 1.5, r[0][2]], m = b.vert(c, [0, 0, k], 0, 0, o), v = r.map((p) => b.vert(p, [0, 0, k], p[0] / 4, p[1] / 4, o)); for (let i = 0; i + 1 < v.length; i++) k > 0 ? b.tri(m, v[i], v[i + 1]) : b.tri(m, v[i + 1], v[i]); };
  cap(rows[0], -1); cap(rows[rows.length - 1], 1); b.box(0, 0.55, -half - 0.14, 1.7, 2.05, 0.5, { c: 0x3d444c, no: 'ns' }); if (!nose) b.box(0, 0.55, half + 0.14, 1.7, 2.05, 0.5, { c: 0x3d444c, no: 'ns' });
  b.box(0, 0.16, 0, 1.9, 0.2, 8.6, { c: DARK, ao: 0.7 }); for (const z of [-3.2, 3.2]) for (const k of [-1, 1]) b.box(k * 0.75, 0.02, z, 0.45, 0.5, 1.7, { c: 0x3a3f46, bevel: 0.1 });
  b.box(0, 3.02, -1.5, 1.3, 0.24, 2.2, { c: 0xc5ccd0, t: 'metal', bevel: 0.08, no: 'b' }); if (!nose) b.box(0, 3.02, 2, 1.3, 0.24, 2.2, { c: 0xc5ccd0, t: 'metal', bevel: 0.08, no: 'b' });
  if (nose) for (const k of [-1, 1]) b.blob(k * 0.72, 1.02, 5.28, 0.24, 0.16, 0.2, { c: 0xfff3cf, glow: 0.8, seg: 8, rings: 5 });
}
function trains(w) {
  for (let k = 0; k < TRAINS; k++) for (let c = 0; c < CARS; c++) { const nose = c === 0 || c === CARS - 1;
    w.mover(nose ? 'mono_nose' : 'mono_mid', (b) => carModel(b, nose), (o, t) => { const q = carAt(t, k, c); o.position.set(q.x, q.y + 0.1, q.z); o.rotation.y = q.ry + (c === CARS - 1 ? Math.PI : 0); }); }
  w.data.trainAt = trainAt; void rng;
}
