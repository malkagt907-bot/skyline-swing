// The v16–v20 "hold Grip / yank = continuous pull while still attached" mode. v21 replaced it by the
// zip THROW (pull-back throws you and lets go of the web; Grip does nothing) — the user's choice after
// the reference videos. The old mode is still in the code behind these switches, so its tests run
// with this config to keep it working (and so the swing/rope tests that used pulls keep checking).
import { LEGACY27 as CONFIG } from './legacyWeb.mjs';
export const LEGACY = { ...CONFIG, zipThrow: false, webGripPull: true, webYankPull: true, webArmPull: true, airMaxSpeed: 0, webReleaseLift: 0 };   // (v26 air speed limit + release lift are new: the old mode keeps v25 behaviour)
