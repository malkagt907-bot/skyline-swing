// What the player sets in the menu, kept between visits (PURE: the storage is handed in).
const KEY = 'skyline-settings', VERSION = 2;   // 2: 'all' = 1 is as loud as the game was made (before, 0.8 was)
/** The volume groups, in the order of the menu. The same names as SOUND_GROUPS of the sound chat (soundGroups.js). */
export const SOUNDS = [['all', 'Everything'], ['web', 'Web'], ['wind', 'Wind'], ['touch', 'Hands'], ['city', 'City'], ['cars', 'Cars'], ['people', 'Monkeys'], ['weapons', 'Weapons']];
const CHOICES = { hand: ['left', 'right'] };
/** Volumes 0 (silent) … 1 (as loud as the game was made). hand = your main hand. buzz = how strong the controllers shake. */
export const DEFAULTS = { ...Object.fromEntries(SOUNDS.map(([id]) => [id, 1])), hand: 'right', buzz: 1, numbers: true };

/** Only known names with sane values get in, so an old or broken save can never break the game. */
export function clean(raw) {
  const out = { ...DEFAULTS };
  if (raw && typeof raw === 'object') for (const k of Object.keys(DEFAULTS)) {
    const v = raw[k];
    if (typeof v !== typeof DEFAULTS[k] || CHOICES[k] && !CHOICES[k].includes(v)) continue;
    if (typeof v !== 'number') out[k] = v; else if (Number.isFinite(v)) out[k] = Math.min(1, Math.max(0, v));
  }
  return out;
}
export function loadSettings(storage) {
  try {
    const raw = JSON.parse(storage.getItem(KEY));
    if (raw && raw.version === undefined && Number.isFinite(raw.all)) raw.all = Math.round(raw.all / 0.8 * 20) / 20;   // saved by v81 / v82: it stays as loud as it was
    return clean(raw);
  } catch { return clean(null); }
}
export function saveSettings(storage, s) { try { storage.setItem(KEY, JSON.stringify({ ...s, version: VERSION })); return true; } catch { return false; } }
/** Which volumes the menu shows: only groups that can be heard in this game. has(id) = the sound code knows the group. silent = groups it knows, but nothing plays in them yet. */
export const heard = (has, silent = []) => SOUNDS.map(([id]) => id).filter((id) => has(id) && !silent.includes(id));
