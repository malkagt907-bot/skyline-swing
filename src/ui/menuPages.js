// What is on the menu board (PURE): the parts of every page and where they are, in picture points (0, 0 = top left).
import { AREA } from './mapCore.js';
export const W = 1184, H = 800;
export const TABS = [['quests', 'Quests'], ['map', 'Map'], ['settings', 'Settings']];
const ROW = 118, TOP = 206, slider = (id, label, i) => ({ id, type: 'slider', label, x: 56, y: TOP + i * ROW, w: W - 112, h: 98, from: 470, to: 960 });

/** marked: is there a mark on the map? (then it can be taken away) */
export function parts(page, marked = false) {
  const tw = 260, out = TABS.map(([id, label], i) => ({ id: 'tab:' + id, type: 'tab', label, on: id === page, x: 48 + i * (tw + 16), y: 40, w: tw, h: 108 }));
  // Settings = the sounds (more groups come with the city's sounds) and the numbers display, which Y switched before the menu
  if (page === 'settings') out.push(slider('all', 'Everything', 0), slider('web', 'Web', 1), slider('wind', 'Wind', 2),
    { id: 'numbers', type: 'toggle', label: 'Show numbers', x: 56, y: TOP + 3 * ROW + 24, w: W - 112, h: 98 });
  if (page === 'map') {
    const x = AREA.x + AREA.w + 24, w = W - 56 - x, btn = (id, label, bx, y, bw, h) => ({ id, type: 'button', label, x: bx, y, w: bw, h });
    out.push({ id: 'map', type: 'map', ...AREA }, btn('zoomOut', '−', x, AREA.y, w / 2 - 8, 116), btn('zoomIn', '+', x + w / 2 + 8, AREA.y, w / 2 - 8, 116), btn('findMe', 'Find me', x, AREA.y + 136, w, 104));
    if (marked) out.push(btn('unmark', 'Remove', x, AREA.y + AREA.h - 104, w, 104));
  }
  return out;
}
/** Big quiet words on a page that has nothing to press yet. */
export const NOTE = { quests: 'Coming soon' };
export const partAt = (list, x, y) => list.find((p) => x >= p.x && x <= p.x + p.w && y >= p.y && y <= p.y + p.h) || null;
/** Board metres → picture points. */
export const toPicture = (h, C) => ({ x: (h.x / C.width + 0.5) * W, y: (0.5 - h.y / C.height) * H });
export const slideTo = (p, x) => Math.round(Math.min(1, Math.max(0, (x - p.from) / (p.to - p.from))) * 20) / 20;

/** A press on a part. Changes the settings; returns what happened: { page?, set?, map? }. */
export function press(p, x, s) {
  if (p.type === 'tab') return { page: p.id.slice(4) };
  if (p.type === 'button' || p.type === 'map') return { map: p.id };
  if (p.type === 'slider') { s[p.id] = slideTo(p, x); return { set: p.id }; }
  s[p.id] = !s[p.id]; return { set: p.id };
}
