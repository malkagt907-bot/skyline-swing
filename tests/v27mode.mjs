// v30: the older test files check v27 movement (webs, Gorilla, pulls as they were in v27). Since v30
// the game runs new features by default, so those files import this first: it switches the shared
// CONFIG to v27 mode for that test process (= every new feature off, exactly v27).
// New-feature tests use { ...CONFIG, v27Mode: false } explicitly.
import { CONFIG } from '../src/config.js';
CONFIG.v27Mode = true;
export {};
