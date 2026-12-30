// The map page (PURE): what part of the world you see, where a press lands, your mark. North (−z) is up, x to the right.
// range = the world the map picture shows: { x0, x1, z0, z1 } in metres. view = { cx, cz, zoom }: metres in the middle, picture points per metre.
export const AREA = { x: 56, y: 176, w: 1072, h: 576 };   // where the map is on the board (picture points)
export const ZOOMS = 4;                                  // steps from "everything" to "close"
export const SIDE = 150;                                  // points on the right where the buttons lie on the map: the city can be pushed out from under them
export const TILT = 0.2;                                  // the map is seen at a slant: what is 1 m higher is drawn this many metres further up
const CLOSE = 3.65;                                      // points per metre when closest
const TAP = 24;                                          // points your hand may move and it is still a press, not a push of the map

export function rangeOf(boxes, edge = 22) {
  const r = { x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity };
  for (const b of boxes) { r.x0 = Math.min(r.x0, b.min.x); r.x1 = Math.max(r.x1, b.max.x); r.z0 = Math.min(r.z0, b.min.z); r.z1 = Math.max(r.z1, b.max.z); }
  return { x0: r.x0 - edge, x1: r.x1 + edge, z0: r.z0 - edge, z1: r.z1 + edge };
}
const whole = (r) => Math.min((AREA.w - SIDE) / (r.x1 - r.x0), AREA.h / (r.z1 - r.z0), CLOSE);
/** Which box is painted after which (their numbers): from the back (north) to the front; what stands on a roof right after its house. */
export function drawOrder(boxes) {
  const roofs = new Map(), tops = [], out = [];   // houses by the height of their roof, and what stands on each: a big city has far too many to compare all with all
  boxes.forEach((b, i) => { const k = Math.round(b.max.y); if (!roofs.has(k)) roofs.set(k, []); roofs.get(k).push(i); });
  const under = (b, i) => { let best = -1; for (let k = Math.round(b.min.y) - 1; k <= Math.round(b.min.y) + 1; k++) for (const j of roofs.get(k) || []) { const a = boxes[j]; if (j !== i && (best < 0 || j < best) && Math.abs(a.max.y - b.min.y) < 0.5 && a.min.x < b.max.x && a.max.x > b.min.x && a.min.z < b.max.z && a.max.z > b.min.z) best = j; } return best; };
  const on = boxes.map((b, i) => { const j = b.min.y < 1 ? -1 : under(b, i); if (j >= 0) (tops[j] ||= []).push(i); return j; });
  const add = (i) => { out.push(i); tops[i]?.forEach(add); };
  boxes.map((b, i) => i).filter((i) => on[i] < 0).sort((i, j) => boxes[i].max.z - boxes[j].max.z || boxes[i].max.y - boxes[j].max.y).forEach(add); return out;
}
/** The place that is painted at (x, z) of the map: on a house (its roof or its front) it is on that house's roof, else on the ground. foot = height of the ground there. */
export function placeAt(m, x, z) {
  for (let k = m.order.length - 1; k >= 0; k--) {
    const { min: a, max: b } = m.boxes[m.order[k]]; if (x < a.x || x > b.x || z < a.z - b.y * TILT || z > b.z - a.y * TILT) continue;
    const q = Math.min(z + b.y * TILT, Math.max(b.z - 1, (a.z + b.z) / 2)); return { x, y: b.y, z: q, foot: m.ground(x, q) };
  }
  const foot = m.ground(x, z); return { x, y: foot, z: z + foot * TILT, foot };
}
/** boxes: the buildings on the picture. places: names on it { name, x, z, big?, start? }. */
export function createMap(range, boxes = [], places = []) { const m = { range, boxes, places, ground: () => 0, below: -Infinity, order: drawOrder(boxes), view: { cx: 0, cz: 0, zoom: 1 }, step: 2, mark: null, drag: null }; setZoom(m, 2); return m; }
/** The world turns out to be this one (the big city's plan is loaded after the game has started): plan = { range, boxes, start, height(x, z) of the ground, below }. */
export function setWorld(m, plan) {
  Object.assign(m, { range: plan.range, boxes: plan.boxes, order: drawOrder(plan.boxes), ground: plan.height, below: plan.below, places: m.places.map((p) => (p.start ? { ...p, ...plan.start } : p)) });
  if (m.mark) m.mark.foot = m.ground(m.mark.x, m.mark.z); setZoom(m, m.step);
}
/** Where you are on the map: { x, y, z, away }. Out on a bridge past the picture: at its edge. Far under the city (the lobby): the start, where you come up; away = true. */
export function whereYouAre(m, x, y, z, out = {}) {
  const { range: r } = m, s = y < m.below && m.places.find((p) => p.start); out.away = !!s; if (s) { x = s.x; z = s.z; y = 0; }
  out.x = Math.min(r.x1 - 8, Math.max(r.x0 + 8, x)); out.z = Math.min(r.z1 - 8, Math.max(r.z0 + 8, z)); out.y = Math.max(0, y); return out;
}
/** Where the name of a place is written: whole inside the map and not under the buttons, or null when the place itself is not to be seen. half = half its width. */
export function nameSpot(m, p, half, out = {}) {
  toPoint(m, p.x, p.z, out); if (!inArea(out, 4)) return null; const free = AREA.x + AREA.w - (out.y > AREA.y + 380 && out.y < AREA.y + AREA.h - 150 ? 0 : SIDE);
  out.at = Math.max(AREA.x + half + 8, Math.min(free - half - 8, out.x)); out.top = Math.min(AREA.y + AREA.h - 30, Math.max(AREA.y + 30, out.y + (p.start ? 40 : 0))); return out;
}

const within = (v, lo, hi, half) => (hi - lo <= 2 * half ? (lo + hi) / 2 : Math.min(hi - half, Math.max(lo + half, v)));
/** Looks at (x, z), but never past the edge of the world. */
export function lookAt(m, x, z) { const { range: r, view: v } = m; v.cx = within(x, r.x0, r.x1 + SIDE / v.zoom, AREA.w / 2 / v.zoom); v.cz = within(z, r.z0, r.z1, AREA.h / 2 / v.zoom); }
export function setZoom(m, step) {
  m.step = Math.min(ZOOMS - 1, Math.max(0, step)); const w = whole(m.range); m.view.zoom = w * Math.pow(CLOSE / w, m.step / (ZOOMS - 1)); lookAt(m, m.view.cx, m.view.cz);
}
/** y = how high above the ground. */
export function toPoint(m, x, z, out = {}, y = 0) { out.x = AREA.x + AREA.w / 2 + (x - m.view.cx) * m.view.zoom; out.y = AREA.y + AREA.h / 2 + (z - y * TILT - m.view.cz) * m.view.zoom; return out; }
export const toWorld = (m, px, py) => ({ x: m.view.cx + (px - AREA.x - AREA.w / 2) / m.view.zoom, z: m.view.cz + (py - AREA.y - AREA.h / 2) / m.view.zoom });
export const inArea = (p, edge = 0) => p.x >= AREA.x + edge && p.x <= AREA.x + AREA.w - edge && p.y >= AREA.y + edge && p.y <= AREA.y + AREA.h - edge;

// The Trigger on the map: hold and move = push the map along; a short press = mark (on your mark: take it away)
export function dragStart(m, px, py) { m.drag = { px, py, cx: m.view.cx, cz: m.view.cz, moved: false }; }
/** Returns true when the map moved. */
export function dragTo(m, px, py) {
  const d = m.drag; if (!d) return false; if (Math.hypot(px - d.px, py - d.py) > TAP) d.moved = true; if (!d.moved) return false;
  const { cx, cz } = m.view; lookAt(m, d.cx - (px - d.px) / m.view.zoom, d.cz - (py - d.py) / m.view.zoom); return cx !== m.view.cx || cz !== m.view.cz;
}
/** Returns 'mark', 'clear' or '' (it was a push of the map, or a press beside the world). */
export function dragEnd(m) {
  const d = m.drag; m.drag = null; if (!d || d.moved) return '';
  if (m.mark) { const p = toPoint(m, m.mark.x, m.mark.z, {}, m.mark.y); if (Math.abs(d.px - p.x) < 34 && d.py < p.y + 22 && d.py > p.y - 72) { m.mark = null; return 'clear'; } }   // the pin stands on its point
  const w = toWorld(m, d.px, d.py), r = m.range; if (w.x < r.x0 || w.x > r.x1 || w.z < r.z0 || w.z > r.z1) return '';
  m.mark = placeAt(m, w.x, w.z); return 'mark';
}
/** "85 m", "120 m", "1.2 km" */
export const farText = (d) => (d < 100 ? Math.round(d / 5) * 5 + ' m' : d < 995 ? Math.round(d / 10) * 10 + ' m' : (d / 1000).toFixed(1) + ' km');
