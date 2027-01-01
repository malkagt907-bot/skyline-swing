// The live settings as they were in v74 (before v75: v63's whole swing, sharper pulls to the side and down).
import { CONFIG as LIVE } from '../src/config.js';
export const CONFIG = { ...LIVE, features: { ...LIVE.features, circleLong: false, smallPlace: false, swing63: false, pullKeen: false, circleFlow: false } };
