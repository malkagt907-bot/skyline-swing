// Feature switches (PURE). The approved plan (v29+): v27 movement is the foundation; each new
// movement feature is added NEXT to it, behind its own switch in CONFIG.features, and does nothing
// while off. v27Mode (link ?mode=v27) turns every feature off at once = exactly v27.

/** Is new movement feature `name` on? Always false in v27 mode. */
export function featureOn(cfg, name) {
  return !cfg.v27Mode && !!(cfg.features && cfg.features[name]);
}

/** Label for the wrist HUD: which movement is running. */
export function modeLabel(cfg) {
  if (cfg.v27Mode) return 'v27 mode';
  const on = cfg.features ? Object.keys(cfg.features).filter((k) => cfg.features[k]) : [];
  return on.length ? 'new: ' + on.join(',') : 'v27 (no new yet)';
}
