// The live settings as in v70 (before v71 armTrue, earnSpeed, turnSoft).
import { CONFIG as LIVE } from '../src/config.js';
export const CONFIG = { ...LIVE, features: { ...LIVE.features, circleLong: false, smallPlace: false, armTrue: false, earnSpeed: false, turnSoft: false, swingFast: false, swingCenter: false, pullLead: false, cutTurn: false, quickStart: false, pullGentle: false, swingClear: false, cutSharp: false, pullLight: false, swing63: false, pullKeen: false, circleFlow: false, webToon: false, windFlow: false } };
