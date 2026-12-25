// The live settings as in v64: the pull goes to the web (before v65 pullAim360: where your hand hauls).
import { CONFIG as LIVE } from '../src/config.js';
export const CONFIG = { ...LIVE, features: { ...LIVE.features, pullAim360: false, pullStrong: false, pullSharp: false, pullFlow: false, turnBack: false, pullSteady: false, armTrue: false, earnSpeed: false, turnSoft: false, swingFast: false, swingCenter: false, pullLead: false, cutTurn: false, quickStart: false, pullGentle: false, swingClear: false, cutSharp: false, pullLight: false, swing63: false, pullKeen: false, circleFlow: false } };
