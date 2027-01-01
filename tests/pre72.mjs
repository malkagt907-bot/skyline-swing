// The live settings as in v71 (before v72 swingFast, swingCenter, pullLead, webComic).
import { CONFIG as LIVE } from '../src/config.js';
export const CONFIG = { ...LIVE, features: { ...LIVE.features, circleLong: false, smallPlace: false, swingFast: false, swingCenter: false, pullLead: false, cutTurn: false, quickStart: false, pullGentle: false, swingClear: false, cutSharp: false, pullLight: false, swing63: false, pullKeen: false, circleFlow: false, webComic: false } };
