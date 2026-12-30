// Three wooden piers on the north shore with moored boats, a fishing hut and a COMING SOON stall.
import { facadeless } from './dockParts.js';
import { onOutline, outlineLength } from '../layout.js';
const DECK = 0.9, SEA = -2, SHADES = [0x9a6a3f, 0xa8774a, 0x8c5f39, 0xb08153, 0x96683f];
export function build(w) {
  const { xs, z0, z1 } = w.L.ANCHOR.docks, r = w.L.rng(4711);
  const deck = (x0, x1, za, zb, y, along = 'x') => {       // planks across the walking direction
    const b = w.base(x0, zb), n = w.near(x0, zb), cx = (x0 + x1) / 2, cz = (za + zb) / 2; b.box(cx, y - 0.22, cz, x1 - x0 - 0.1, 0.17, zb - za - 0.1, { t: 'wood', c: 0x7a5233 });
    const L = along === 'x' ? zb - za : x1 - x0, N = Math.round(L / 0.62), s = L / N;
    for (let i = 0; i < N; i++) { const c = SHADES[Math.floor(r() * 5)], o = { t: 'wood', c, u0: r() * 3, no: 'b', ao0: 0.6 }, k = r() * 0.16; if (along === 'x') n.box(cx + k - 0.08, y - 0.05, za + (i + 0.5) * s, x1 - x0 + 0.1, 0.06 + r() * 0.015, s - 0.06, o); else n.box(x0 + (i + 0.5) * s, y - 0.05, cz + k - 0.08, s - 0.06, 0.06 + r() * 0.015, zb - za + 0.1, o); }
    w.far(x0, zb).box(cx, y - 0.05, cz, x1 - x0, 0.06, zb - za, { t: 'wood', c: 0x9a6a3f, no: 'b' }); w.solid(x0, y - 0.25, za, x1, y, zb);
  };
  const pile = (x, z, top, rope) => {
    w.base(x, z).cyl(x, -3.2, z, 0.24, 0.21, top + 3.2, { t: 'bark', c: 0x7d5738, seg: 7, cap: 't' }); w.solid(x - 0.2, -3.2, z - 0.2, x + 0.2, top, z + 0.2);
    const n = w.near(x, z); n.cyl(x, top, z, 0.25, 0.12, 0.12, { c: 0xe8dcc0, seg: 7, cap: 't' }); if (rope) for (let i = 0; i < 4; i++) n.cyl(x, top - 0.62 + i * 0.095, z, 0.275, 0.275, 0.085, { t: 'rope', c: 0xd9bd86, seg: 8 });
  };
  const boats = [['boat_fishing', 'boat_speed'], ['boat_yacht', 'boat_fishing'], ['boat_speed', 'boat_yacht']], tints = [0xd98a5c, 0x5fb3a1];
  xs.forEach((x, d) => {
    for (let i = 0; i < 3; i++) deck(x - 2.4, x + 2.4, -161.5 - (i + 1) * 1.6, -161.5 - i * 1.6, 0.3 * (i + 0.8));      // steps up from the gap in the sea wall
    deck(x - 2.4, x + 2.4, z0, -166.3, DECK); deck(x - 3, x + 3, z1, z0, DECK); const side = d % 2 ? -1 : 1;
    deck(x - 10, x - 3, z1, z1 + 4, DECK, 'z'); deck(x + 3, x + 10, z1, z1 + 4, DECK, 'z');                            // T at the end
    for (let z = -170; z > z1 + 5; z -= 8) for (const s of [-1, 1]) { const in2 = z > z0; pile(x + s * (in2 ? 2.55 : 3.2), z, DECK + (in2 ? 0.75 : 1.05), !in2); }
    for (const X of [-10, -4.5, 4.5, 10]) pile(x + X, z1 + 0.1, DECK + 1.05, true); for (const X of [-10, 10]) pile(x + X, z1 + 4, DECK + 1.05, true);
    const n = w.near(x, z0); for (let z = -170; z > z0 - 2; z -= 8) for (const s of [-1, 1]) { const X = x + s * 2.55; n.tube([[X, DECK + 0.62, z], [X, DECK + 0.4, z - 4], [X, DECK + 0.62, z - 8]], 0.045, { t: 'rope', c: 0xd9bd86, seg: 5, shadow: false }); }
    for (const [Z, s] of [[-178, 1], [-200, -1], [-216, 1], [-232, -1]]) w.put('lantern', x + s * 2.6, DECK, Z, 0);
    w.put('lantern', x - 9.4, DECK, z1 + 0.7, 0); w.put('lantern', x + 9.4, DECK, z1 + 0.7, 0);
    w.put('crate_stack', x + side * 8, DECK, z1 + 2, 0.2); w.put('barrel', x + side * 5.8, DECK, z1 + 1, 0); w.put('barrel', x + side * 5.2, DECK, z1 + 1.8, 0); w.put('crate', x - side * 2.3, DECK, -197.5, 0.3); w.put('rope_coil', x - side * 2.2, DECK, -209, 0); w.put('rope_coil', x + side * 2.2, DECK, -224, 1); w.put('lifebuoy', x - side * 2.5, DECK, -221, side > 0 ? -Math.PI / 2 : Math.PI / 2);
    // boats along both sides, tied to the piles, rocking a little on the waves; the solid boxes stay still, so webs stay true
    boats[d].forEach((name, i) => { const s = i ? -1 : 1, p = w.prefabs.get(name); let hw = 2; if (p) { const q = (p.near || p.base).pos, m = []; for (let k = 0; k < q.length; k += 3) m.push(Math.abs(q[k])); hw = m.reduce((a, b) => Math.max(a, b), 0); } const X = x + s * (3.7 + hw), Z = -216 - i * 5; w.put(name, X, SEA, Z, i ? 0 : Math.PI, 1, { ghost: true }); floating(w, name, tints[d % 2], 330, (o, t) => { const q = d * 2.1 + i * 1.3; o.position.set(X, SEA + Math.sin(t * 0.9 + q) * 0.07, Z); o.rotation.set(Math.sin(t * 0.8 + q * 2) * 0.014, i ? 0 : Math.PI, Math.sin(t * 1.1 + q) * 0.026, 'YXZ'); }); for (const e of [-3.2, 3.2]) w.near(X, Z).tube([[x + s * 3.2, DECK + 0.5, Z + e * 1.4], [x + s * 3.9, DECK - 0.5, Z + e * 1.1], [X - s * hw * 0.7, DECK - 0.5, Z + e]], 0.04, { t: 'rope', c: 0xd9bd86, seg: 4, shadow: false }); });
    for (const [a, b, c] of [[13, -226, 0xd95c41], [-14, -236, 0xe6a94a]]) { const q = w.near(x + a, b); q.blob(x + a, SEA + 0.15, b, 0.5, 0.5, 0.5, { c, seg: 9, rings: 6 }); q.cyl(x + a, SEA + 0.5, b, 0.1, 0.07, 0.7, { c: 0xefe2c4, seg: 6, cap: 't' }); }
    for (const Z of [-206, -238]) for (const k of [-0.25, 0.25]) { const q = w.near(x, Z), X = x - side * 3.12; q.box(X, -2.6, Z + k, 0.09, 3.9, 0.09, { t: 'wood', c: 0x7a5233 }); if (k > 0) for (let j = 0; j < 8; j++) q.box(X, -2.1 + j * 0.4, Z, 0.07, 0.07, 0.5, { t: 'wood', c: 0xb08153 }); }
  });
  sailing(w);
  facadeless(w, xs[1] + 6.4, z1 + 2.2, DECK);                                            // fishing hut on the middle pier
  w.put('kiosk', xs[0] - 8.5, 0.02, -170, Math.PI / 2); w.put('kiosk', xs[2] + 8.5, 0.02, -170, -Math.PI / 2);
}
/** A boat as a moving model. */
function floating(w, name, tint, range, update) {
  const p = w.prefabs.get(name); if (p) w.mover(name + '|' + tint, (b) => { for (const k of ['base', 'near']) if (p[k]) b.add(p[k], 0, 0, 0, 0, 1, tint); }, update, range);
}
/** Three boats that sail round the island, far enough out to pass the airfield and the islet. */
function sailing(w) {
  const E = 205;
  [['boat_yacht', 0x5fb3a1, 7], ['boat_fishing', 0xd98a5c, 5], ['boat_speed', 0xd98a5c, 13]].forEach(([name, tint, v], i) => floating(w, name, tint, 1100, (o, t) => {
    const e = E + i * 16, L = outlineLength(e), s = (i / 3) * L + t * v, a = onOutline(e, s), b = onOutline(e, s + 4);
    o.position.set(a.x, SEA + Math.sin(t * 1.1 + i) * 0.1, a.z); o.rotation.set(Math.sin(t * 1.0 + i * 2) * 0.03 - (v > 10 ? 0.05 : 0), Math.atan2(b.x - a.x, b.z - a.z), Math.sin(t * 0.8 + i) * 0.04, 'YXZ');
  }));
}
