// What the player sets in the menu, kept between visits (PURE: the storage is handed in).
const KEY = 'skyline-settings';
export const DEFAULTS = { all: 0.8, web: 1, wind: 1, weapons: 1, numbers: true };

/** Only known names with sane values get in, so an old or broken save can never break the game. */
export function clean(raw) {
  const out = { ...DEFAULTS };
  if (raw && typeof raw === 'object') for (const k of Object.keys(DEFAULTS)) {
    const v = raw[k];
    if (typeof v !== typeof DEFAULTS[k]) continue;
    if (typeof v !== 'number') out[k] = v; else if (Number.isFinite(v)) out[k] = Math.min(1, Math.max(0, v));
  }
  return out;
}
export function loadSettings(storage) { try { return clean(JSON.parse(storage.getItem(KEY))); } catch { return clean(null); } }
export function saveSettings(storage, s) { try { storage.setItem(KEY, JSON.stringify(s)); return true; } catch { return false; } }
