// The live settings with v62's values of circleWeb (before v63: corner webs, quicker cuts, no pull sideways into a plain wall).
import { CONFIG as LIVE } from '../src/config.js';
const V = { circleTurn: 28, circleWind: 4, circleCorner: 0, circleCutRamp: 0.3, circleCutPull: 18, circleCutTurn: 28, circleCutFast: 0, circleCutStiff: 25, circleCutPass: -9, circleCutPress: 38, circleCutNear: 5, circleCutSmooth: 0.06, circleOpenWide: 0, circleLookBack: -2, circleLookWeb: 0 };
export const CONFIG = { ...LIVE, featureValues: { ...LIVE.featureValues, circleWeb: { ...LIVE.featureValues.circleWeb, ...V } } };
