// The live settings as in v67: the slow swelling pull that keeps the web (before v68 pullSharp).
import { CONFIG as LIVE } from '../src/config.js';
export const CONFIG = { ...LIVE, features: { ...LIVE.features, circleLong: false, smallPlace: false, pullSharp: false, pullFlow: false, turnBack: false, pullSteady: false, armTrue: false, earnSpeed: false, turnSoft: false, swingFast: false, swingCenter: false, pullLead: false, cutTurn: false, quickStart: false, pullGentle: false, swingClear: false, cutSharp: false, pullLight: false, swing63: false, pullKeen: false, circleFlow: false } };
