// The live settings WITHOUT the v56 switch (= v55).
import { CONFIG as LIVE } from '../src/config.js';
export const CONFIG = { ...LIVE, features: { ...LIVE.features, circleLong: false, smallPlace: false, webGrab: false, trueWeb: false, circleWeb: false, swingFast: false, swingCenter: false, pullLead: false, cutTurn: false, quickStart: false, pullGentle: false, swingClear: false, cutSharp: false, pullLight: false, swing63: false, pullKeen: false, circleFlow: false } };
