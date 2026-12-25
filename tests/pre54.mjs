// The settings up to v53 (v54's switches off), for the older before/after tests of single switches. The live settings are checked in v54.test.js.
import { CONFIG as LIVE } from '../src/config.js';
export const CONFIG = { ...LIVE, features: { ...LIVE.features, webGrab: false, trueWeb: false, circleWeb: false, swingFast: false, swingCenter: false, pullLead: false, cutTurn: false, quickStart: false, pullGentle: false, swingClear: false, cutSharp: false, pullLight: false, turnOpen: false, wallFlow: false, webNext: false, swingSteer: false, pullRoof: false, pullEase: false } };
