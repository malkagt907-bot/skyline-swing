// The shop of the mall: bag, try on, check out, wardrobe. PURE (no three.js, no page). Lives in w.data.lobby.closet.
//   Button at a stand → the thing goes into your bag. Upstairs: button at a bag place → you wear it in the mirror. CHECK OUT → it is yours and stays on. Wardrobe → change between your own things.
//   closet.chosen = { hat: 'crown', face: null, ... } = what the player wears for good, closet.look() = the same with what is being tried on (for the mirror)
//   closet.bag = [names], closet.owned = [names], closet.onChange.push(() => ...), closet.words = last message for the boards
//   closet.aim(o, d) = what you point at (o = eye or hand, d = direction of length 1; world metres) or null, closet.choose() = press that. closet.touch(p, who) = a hand at p presses a button it reaches (once until it leaves)
//   Money later: closet.price(name) = 0 for now, closet.pay(sum, names) = true when paid. Both can be replaced from outside.
import { PLACES, ware } from './goods.js';
import { LOBBY } from './plan.js';
export const KEY = 'skyline-cosmetics', REACH = 7, BAG = 8;
const none = () => Object.fromEntries(PLACES.map((p) => [p, null]));
/** Saved things, checked: only known ones, each once, worn ones in their own place and owned. Older saves were only the worn things. */
export function clean(q) {
  const out = { chosen: none(), owned: [], bag: [] }; if (!q || typeof q !== 'object') return out; const list = (l) => (Array.isArray(l) ? [...new Set(l.filter((n) => typeof n === 'string' && ware(n)))] : []), worn = q.chosen && typeof q.chosen === 'object' ? q.chosen : q;
  out.owned = list(q.owned); for (const p of PLACES) { const w = typeof worn[p] === 'string' && ware(worn[p]); if (w && w.place === p) { out.chosen[p] = w.name; if (!out.owned.includes(w.name)) out.owned.push(w.name); } } out.bag = list(q.bag).filter((n) => !out.owned.includes(n)).slice(0, BAG); return out;
}
const browserStore = () => { try { return typeof document === 'undefined' ? null : globalThis.localStorage || null; } catch { return null; } };
/** stands = places in the shops, fit = { slots, buttons } upstairs. blocked(o, d, t) = is something solid nearer than t metres? */
export function makeCloset(stands, blocked = () => false, store = browserStore(), fit = { slots: [], buttons: [] }) {
  let saved = null; try { saved = JSON.parse(store && store.getItem(KEY)); } catch { /* nothing saved, or not readable */ }
  const c = { ...clean(saved), trying: {}, onChange: [], target: null, words: '', price: () => 0, pay: () => true }, title = (n) => ware(n).title;
  const done = (words) => { c.words = words; fit.slots.forEach((s, i) => { s.item = c.bag[i] || null; }); try { if (store) store.setItem(KEY, JSON.stringify({ chosen: c.chosen, owned: c.owned, bag: c.bag })); } catch { /* private window: it lasts until you leave */ } for (const f of c.onChange) f(c); return words; };
  fit.slots.forEach((s, i) => { s.item = c.bag[i] || null; });
  c.look = () => ({ ...c.chosen, ...c.trying }); c.sum = () => c.bag.reduce((n, q) => n + c.price(q), 0);
  /** new | bag | mine | worn (yours and on) */
  c.state = (name) => (c.owned.includes(name) ? (c.chosen[ware(name).place] === name ? 'worn' : 'mine') : c.bag.includes(name) ? 'bag' : 'new'); c.isTried = (name) => c.trying[ware(name).place] === name;
  const drop = (name) => { c.bag = c.bag.filter((n) => n !== name); if (c.isTried(name)) delete c.trying[ware(name).place]; };
  /** The button at a stand. */
  c.take = (name) => {
    const w = ware(name); if (!w) return null; const s = c.state(name);
    if (s === 'mine' || s === 'worn') { delete c.trying[w.place]; c.chosen[w.place] = s === 'mine' ? name : null; return done(s === 'mine' ? `You wear: ${w.title}` : `Taken off: ${w.title}`); }
    if (s === 'bag') { drop(name); return done(`Put back: ${w.title}`); }
    if (c.bag.length >= BAG) return done('Your bag is full! Go upstairs to the mirror'); c.bag.push(name); return done(`In your bag: ${w.title}`);
  };
  c.tryOn = (name) => { if (!name || !c.bag.includes(name)) return null; const p = ware(name).place; if (c.isTried(name)) { delete c.trying[p]; return done(`Off: ${title(name)}`); } c.trying[p] = name; return done(`Look in the mirror: ${title(name)}`); };
  /** Everything in the bag becomes yours; what you are trying on stays on. */
  c.checkOut = () => { if (!c.bag.length) return done('Your bag is empty'); if (!c.pay(c.sum(), [...c.bag])) return done('Not enough money yet'); const n = c.bag.length; c.owned.push(...c.bag); Object.assign(c.chosen, c.trying); c.trying = {}; c.bag = []; return done(n === 1 ? 'It is yours now!' : `All ${n} are yours now!`); };
  c.putBack = () => { if (!c.bag.length) return done('Your bag is empty'); c.bag = []; c.trying = {}; return done('Everything is back in the shops'); };
  /** Wardrobe: next (1) or last (-1) of your own things for this place; one of them is "nothing". */
  c.change = (place, dir) => { const l = [null, ...c.owned.filter((n) => ware(n).place === place)]; if (l.length < 2) return done('Nothing here yet: check out something first'); delete c.trying[place]; const n = l[(l.indexOf(c.chosen[place]) + dir + l.length) % l.length]; c.chosen[place] = n; return done(n ? `You wear: ${title(n)}` : 'Taken off'); };
  c.allOff = () => { c.trying = {}; for (const p of PLACES) c.chosen[p] = null; return done('Everything is off'); };
  /** You walked away from the mirror: things that are not yours go back into the bag. */
  c.leave = () => { if (Object.keys(c.trying).length) { c.trying = {}; done(c.words); } };
  c.press = (t) => { if (!t) return null; if (t.kind === 'slot') return c.tryOn(t.item); if (t.act) return t.act === 'out' ? c.checkOut() : t.act === 'back' ? c.putBack() : t.act === 'off' ? c.allOff() : c.change(t.place, t.dir); return c.take(t.item); };
  c.choose = () => c.press(c.target);
  const ball = (o, d, b, r) => { const x = b.x - o.x, y = b.y + LOBBY.y - o.y, z = b.z - o.z, t = x * d.x + y * d.y + z * d.z; return t > 0.1 && Math.hypot(x - d.x * t, y - d.y * t, z - d.z * t) < r ? t : Infinity; };
  c.aim = (o, d) => {
    let best = null, near = REACH; const y0 = LOBBY.y, seen = (q, t, m) => { if (t < near && !blocked(o, d, t - m)) { best = q; near = t; } };
    for (const s of [...stands, ...fit.slots]) {      // ray against the round pillar the thing stands in, and against its button
      const x = s.x - o.x, z = s.z - o.z; if (x * x + z * z > (REACH + 1) ** 2) continue; seen(s, ball(o, d, s.btn, s.btn.r + 0.03), s.kind === 'wall' ? 0.3 : 0.6); if (!s.item) continue; const r = Math.max(0.2, s.r * 0.9), t = x * d.x + (s.y + y0 + s.h / 2 - o.y) * d.y + z * d.z; if (t < 0.1) continue;
      if (Math.hypot(o.x + d.x * t - s.x, o.z + d.z * t - s.z) > r || Math.abs(o.y + d.y * t - s.y - y0 - s.h / 2) > Math.max(0.2, s.h / 2 + 0.05)) continue; seen(s, t, r + 0.1);
    }
    for (const b of fit.buttons) seen(b, ball(o, d, b.btn, b.btn.r + 0.04), 0.35); return (c.target = best);
  };
  const down = {}; c.touch = (p, who = 0) => { let hit = null; for (const q of [...stands, ...fit.slots, ...fit.buttons]) if (Math.hypot(q.btn.x - p.x, q.btn.y + LOBBY.y - p.y, q.btn.z - p.z) < q.btn.r + 0.06) { hit = q; break; } if (hit === down[who]) return null; down[who] = hit; if (hit) c.press(hit); return hit; };
  return c;
}
