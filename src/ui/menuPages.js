// What is on the menu board (PURE): the parts of every page and where they are, in picture points (0, 0 = top left).
import { AREA } from './mapCore.js';
import { GROUPS, pagesOf, shown } from './weaponList.js';
import { SOUNDS, DEFAULTS } from './settings.js';
export const W = 1184, H = 800;
export const TABS = [['quests', 'Quests'], ['map', 'Map'], ['weapons', 'Weapons'], ['settings', 'Settings']];
export const SETS = [['sound', 'Sound'], ['game', 'Game']];
const SX = 280, SW = W - 56 - SX;   // the settings' rows, right of the two groups
/** The rows of a settings group. sounds = the volume groups that can be heard now (settings.js heard()): with more of them the rows get lower, never too small to hit. */
function rows(set) {
  const list = set.group === 'sound' ? SOUNDS.filter(([id]) => set.sounds.includes(id)).map(([id, label]) => ({ id, type: 'slider', label })) : [
    { id: 'hand', type: 'choice', label: 'Main hand', note: 'Weapons appear on this side', options: [{ value: 'left', label: 'Left', x: 706, w: 196 }, { value: 'right', label: 'Right', x: 914, w: 196 }] },
    { id: 'buzz', type: 'slider', label: 'Vibration', note: 'How strong the controllers shake' },
    { id: 'numbers', type: 'toggle', label: 'Numbers', note: 'Speed and pictures per second' }];
  const step = Math.min(set.group === 'sound' ? 116 : 140, AREA.h / list.length);
  return list.map((p, i) => ({ ...p, x: SX, y: Math.round(AREA.y + i * step), w: SW, h: Math.round(step - 14), ...(p.type === 'slider' ? { from: p.note ? 800 : 590, to: 950 } : {}) }));
}

/** marked: is there a mark on the map? (then it can be taken away). arms: which weapons you look at { group, page }. set: which settings { group, sounds } */
export function parts(page, marked = false, arms = { group: 'guns', page: 0 }, set = { group: 'sound', sounds: SOUNDS.map(([id]) => id) }) {
  const tw = 228, out = TABS.map(([id, label], i) => ({ id: 'tab:' + id, type: 'tab', label, on: id === page, x: 48 + i * (tw + 14), y: 40, w: tw, h: 108 }));
  out.push({ id: 'close', type: 'close', label: 'Close', x: 1024, y: 38, w: 112, h: 112 });
  if (page === 'settings') {
    SETS.forEach(([id, label], i) => out.push({ id: 'set:' + id, type: 'tab', label, on: id === set.group, x: 56, y: AREA.y + i * 94, w: 200, h: 82 }));
    out.push(...rows(set), { id: 'normal', type: 'button', label: 'Back to normal', small: true, x: 56, y: AREA.y + AREA.h - 130, w: 200, h: 130 });
  }
  if (page === 'map') {
    const w = 118, x = AREA.x + AREA.w - w - 18, btn = (id, label, y, h, small) => ({ id, type: 'button', label, small, x, y: AREA.y + y, w, h });   // the buttons lie on the map: it can be as big as the board
    out.push({ id: 'map', type: 'map', ...AREA }, btn('zoomIn', '+', 18, 104), btn('zoomOut', '−', 134, 104), btn('findMe', 'Find me', 250, 104, true));
    if (marked) out.push(btn('unmark', 'Remove mark', AREA.h - 122, 104, true));
  }
  if (page === 'weapons') {   // groups on the left, twelve pictures on the right, arrows when there are more
    GROUPS.forEach(([id, label], i) => out.push({ id: 'group:' + id, type: 'tab', label, on: id === arms.group, x: 56, y: AREA.y + i * 94, w: 200, h: 82 }));
    if (pagesOf(arms.group) > 1) out.push({ id: 'less', type: 'button', label: '‹', x: 56, y: AREA.y + 480, w: 94, h: 96 }, { id: 'more', type: 'button', label: '›', x: 162, y: AREA.y + 480, w: 94, h: 96 });
    const w = 202, h = 183; shown(arms.group, arms.page).forEach((weapon, i) => out.push({ id: 'weapon:' + weapon.name, type: 'weapon', label: weapon.title, weapon, x: 280 + (i % 4) * (w + 13), y: AREA.y + Math.floor(i / 4) * (h + 13), w, h }));
  }
  return out;
}
/** Which weapons you look at after a press on a group or an arrow (the arrows go round). */
export const turnTo = (arms, id) => (id.startsWith('group:') ? { group: id.slice(6), page: 0 } : { group: arms.group, page: (arms.page + (id === 'more' ? 1 : -1) + pagesOf(arms.group)) % pagesOf(arms.group) });
/** Big quiet words on a page that has nothing to press yet. */
export const NOTE = { quests: 'Coming soon' };
/** What is at this point (the buttons lie on top of the map: the last one counts). */
export const partAt = (list, x, y) => list.findLast((p) => x >= p.x && x <= p.x + p.w && y >= p.y && y <= p.y + p.h) || null;
/** Board metres → picture points. */
export const toPicture = (h, C) => ({ x: (h.x / C.width + 0.5) * W, y: (0.5 - h.y / C.height) * H });
export const slideTo = (p, x) => Math.round(Math.min(1, Math.max(0, (x - p.from) / (p.to - p.from))) * 20) / 20;

/** Can a press at x change this row? Not on its words: a press on "Everything" must not switch all sound off. */
export const takes = (p, x) => (p.type === 'slider' ? x >= p.from - 40 && x <= p.to + 40 : p.type === 'choice' ? p.options.some((o) => x >= o.x && x <= o.x + o.w) : true);

/** A press on a part. Changes the settings; returns what happened: { page?, group?, set?, map?, arms?, weapon?, close? }. set = the settings that may have changed. list = all parts of the page. */
export function press(p, x, s, list = []) {
  if (p.type === 'close') return { close: true };
  if (p.id === 'normal') { const set = list.filter((r) => r.id in DEFAULTS).map((r) => r.id); for (const id of set) s[id] = DEFAULTS[id]; return { set }; }   // only what you see on this page
  if (p.id.startsWith('set:')) return { group: p.id.slice(4) };
  if (p.type === 'choice') { const o = p.options.find((q) => x >= q.x && x <= q.x + q.w); if (o) s[p.id] = o.value; return { set: [p.id] }; }
  if (p.type === 'weapon') return { weapon: p.weapon };
  if (p.id.startsWith('group:') || p.id === 'less' || p.id === 'more') return { arms: p.id };
  if (p.type === 'tab') return { page: p.id.slice(4) };
  if (p.type === 'button' || p.type === 'map') return { map: p.id };
  if (p.type === 'slider') { s[p.id] = slideTo(p, x); return { set: [p.id] }; }
  s[p.id] = !s[p.id]; return { set: [p.id] };
}
