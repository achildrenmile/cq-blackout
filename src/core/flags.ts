// What only a test build has. The build writes the value in (vite.config.ts), so everything behind it is left out of the normal game; in tests under Node it is off.
declare const __TRIAL__: boolean;
/** A test build, made with CQ_TEST=1. A day that is not finished hangs on this, as the second one did until 0.6.0: `export const DAY3 = TRIAL`. */
export const TRIAL = typeof __TRIAL__ !== 'undefined' && __TRIAL__;
/** The second day, in every build since 0.6.0. */
export const DAY2 = true;
/** Names in the browser's storage begin with this. A test build never touches the saves of the real game, even on the same address. */
export const SHELF = TRIAL ? 'cq-test-' : 'cq-';
