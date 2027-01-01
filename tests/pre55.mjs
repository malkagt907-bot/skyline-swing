// The live settings WITHOUT the v55 switches (= v54), for tests that check what older versions brought.
import { CONFIG as LIVE } from '../src/config.js';
export const CONFIG = { ...LIVE, features: { ...LIVE.features, circleLong: false, smallPlace: false, turnOpen: false, wallFlow: false, webGrab: false, trueWeb: false, circleWeb: false, swingFast: false, swingCenter: false, pullLead: false, cutTurn: false, quickStart: false, pullGentle: false, swingClear: false, cutSharp: false, pullLight: false, swing63: false, pullKeen: false, circleFlow: false } };
