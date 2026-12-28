// What only a test build has. The build writes the value in (vite.config.ts), so everything behind it is left out of the normal game; in tests under Node it is off.
declare const __TRIAL__: boolean;
declare const __DAY3__: boolean;
/** A test build, made with CQ_TEST=1. CQ_DAY3=1 makes one as well. */
export const TRIAL = typeof __TRIAL__ !== 'undefined' && __TRIAL__;
/** The second day, in every build since 0.6.0. */
export const DAY2 = true;
/** The third day, not finished. On with CQ_DAY3=1; a test build without it has the days that everybody gets. */
export const DAY3 = typeof __DAY3__ !== 'undefined' && __DAY3__;
/** Names in the browser's storage begin with this. A test build never touches the saves of the real game, even on the same address. */
export const SHELF = TRIAL ? 'cq-test-' : 'cq-';
