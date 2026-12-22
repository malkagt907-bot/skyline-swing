// The live settings with v61's values of circleWeb (before v62: slower, stretchier, easier cuts and circles).
import { CONFIG as LIVE } from '../src/config.js';
const V = { circlePull: 20, circleRamp: 0.25, circleFull: 24, circleSpeed: 30, circleBearAt: 6, circleTurn: 28, circleWind: 0, circleWindCut: 0, circleStiff: 60, circleDamp: 11, circleLookFrom: 35, circleLookFull: 60, circleLookTime: 0.5 };
const { airMaxSpeed, ...now } = LIVE.featureValues.circleWeb;
export const CONFIG = { ...LIVE, featureValues: { ...LIVE.featureValues, circleWeb: { ...now, ...V } } };
