// What only a test build has. The build writes the value in (vite.config.ts), so everything behind it is left out of the normal game; in tests under Node it is off.
declare const __DAY2__: boolean;
/** The second day. On with CQ_DAY2=1 when building. */
export const DAY2 = typeof __DAY2__ !== 'undefined' && __DAY2__;
declare const __DAY3__: boolean;
/** The third day, on top of the second. On with CQ_DAY3=1 when building; so far only the light of the town, src/world/day3-power.ts. */
export const DAY3 = typeof __DAY3__ !== 'undefined' && __DAY3__;
/** Names in the browser's storage begin with this. A test build never touches the saves of the real game, even on the same address. */
export const SHELF = DAY2 ? 'cq-test-' : 'cq-';
