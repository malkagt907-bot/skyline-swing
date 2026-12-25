// The map page (PURE): what part of the world you see, where a press lands, your mark. North (−z) is up, x to the right.
// range = the world the map picture shows: { x0, x1, z0, z1 } in metres. view = { cx, cz, zoom }: metres in the middle, picture points per metre.
export const AREA = { x: 56, y: 176, w: 800, h: 576 };   // where the map is on the board (picture points)
export const ZOOMS = 4;                                  // steps from "everything" to "close"
const CLOSE = 4.2;                                       // points per metre when closest
const TAP = 24;                                          // points your hand may move and it is still a press, not a push of the map

export function rangeOf(boxes, edge = 22) {
  const r = { x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity };
  for (const b of boxes) { r.x0 = Math.min(r.x0, b.min.x); r.x1 = Math.max(r.x1, b.max.x); r.z0 = Math.min(r.z0, b.min.z); r.z1 = Math.max(r.z1, b.max.z); }
  return { x0: r.x0 - edge, x1: r.x1 + edge, z0: r.z0 - edge, z1: r.z1 + edge };
}
const whole = (r) => Math.min(AREA.w / (r.x1 - r.x0), AREA.h / (r.z1 - r.z0), CLOSE);
export function createMap(range) { const m = { range, view: { cx: 0, cz: 0, zoom: 1 }, step: 1, mark: null, drag: null }; setZoom(m, 1); return m; }

const within = (v, lo, hi, half) => (hi - lo <= 2 * half ? (lo + hi) / 2 : Math.min(hi - half, Math.max(lo + half, v)));
/** Looks at (x, z), but never past the edge of the world. */
export function lookAt(m, x, z) { const { range: r, view: v } = m; v.cx = within(x, r.x0, r.x1, AREA.w / 2 / v.zoom); v.cz = within(z, r.z0, r.z1, AREA.h / 2 / v.zoom); }
export function setZoom(m, step) {
  m.step = Math.min(ZOOMS - 1, Math.max(0, step)); const w = whole(m.range); m.view.zoom = w * Math.pow(CLOSE / w, m.step / (ZOOMS - 1)); lookAt(m, m.view.cx, m.view.cz);
}
export function toPoint(m, x, z, out = {}) { out.x = AREA.x + AREA.w / 2 + (x - m.view.cx) * m.view.zoom; out.y = AREA.y + AREA.h / 2 + (z - m.view.cz) * m.view.zoom; return out; }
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
  if (m.mark) { const p = toPoint(m, m.mark.x, m.mark.z); if (Math.abs(d.px - p.x) < 34 && d.py < p.y + 22 && d.py > p.y - 72) { m.mark = null; return 'clear'; } }   // the pin stands on its point
  const w = toWorld(m, d.px, d.py), r = m.range; if (w.x < r.x0 || w.x > r.x1 || w.z < r.z0 || w.z > r.z1) return '';
  m.mark = w; return 'mark';
}
/** "85 m", "120 m", "1.2 km" */
export const farText = (d) => (d < 100 ? Math.round(d / 5) * 5 + ' m' : d < 995 ? Math.round(d / 10) * 10 + ' m' : (d / 1000).toFixed(1) + ' km');
