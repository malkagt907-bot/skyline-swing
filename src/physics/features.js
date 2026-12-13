// Feature switches (PURE). The approved plan (v29+): v27 movement is the foundation; each new
// movement feature is added NEXT to it, behind its own switch in CONFIG.features, and does nothing
// while off. v27Mode (link ?mode=v27) turns every feature off at once = exactly v27.

/** Is new movement feature `name` on? Always false in v27 mode. */
export function featureOn(cfg, name) {
  return !cfg.v27Mode && !!(cfg.features && cfg.features[name]);
}

/** The settings the simulation runs with: the config plus the values of every feature that is on
 *  (CONFIG.featureValues[name]). v27 mode / nothing on = the config itself, untouched. gorilla1210 is
 *  not mixed in here: it only applies while no web is involved (gorillaConfig below). */
export function effectiveConfig(cfg) {
  if (cfg.v27Mode || !cfg.features) return cfg;
  let out = cfg;
  for (const k of Object.keys(cfg.features)) {
    if (!cfg.features[k] || k === 'gorilla1210' || !cfg.featureValues || !cfg.featureValues[k]) continue;
    if (out === cfg) out = { ...cfg };
    Object.assign(out, cfg.featureValues[k]);
  }
  return out;
}

/** gorilla1210 on: the settings for moving with your hands when no web is involved (the 12-10
 *  approved Gorilla values over the running settings). Off: null. */
export function gorillaConfig(cfg) {
  return featureOn(cfg, 'gorilla1210') ? { ...cfg, ...cfg.featureValues.gorilla1210 } : null;
}

/** Label for the wrist HUD: which movement is running. */
export function modeLabel(cfg) {
  if (cfg.v27Mode) return 'v27 mode';
  const on = cfg.features ? Object.keys(cfg.features).filter((k) => cfg.features[k]) : [];
  return on.length ? 'new: ' + on.length + ' on' : 'v27 (no new on)';
}
