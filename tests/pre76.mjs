// The live settings as they were in v75 (before v76: rounder, smoother circles and speed that builds up from web to web).
import { CONFIG as LIVE } from '../src/config.js';
export const CONFIG = { ...LIVE, features: { ...LIVE.features, circleLong: false, smallPlace: false, circleFlow: false } };
