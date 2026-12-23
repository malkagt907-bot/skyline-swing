// The live settings with v63's values of circleWeb (before v64: every web gave full speed, full circles for free, cuts took you back).
import { CONFIG as LIVE } from '../src/config.js';
const V = { circleFirst: 99, circleBearLeft: 1, circleWindFrom: -9, circleWindFull: -8, circleWind: 5, circleWindTo: 7, circleCutPull: 46, circleCutPress: 48, circleCutDone: 998, circleCutGone: 999 };
export const CONFIG = { ...LIVE, features: { ...LIVE.features, pullAim360: false, pullStrong: false, pullSharp: false, pullFlow: false, turnBack: false, pullSteady: false, armTrue: false, earnSpeed: false, turnSoft: false, swingFast: false, swingCenter: false, pullLead: false }, featureValues: { ...LIVE.featureValues, circleWeb: { ...LIVE.featureValues.circleWeb, ...V } } };
