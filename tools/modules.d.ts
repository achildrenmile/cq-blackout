// Packages without types of their own: only what is used here.

/** Not in package.json: only tools/smoke.ts needs it, GitHub installs it there. */
declare module 'playwright-core' {
  type Box = { x: number; y: number; width: number; height: number };
  type Wait = { timeout?: number; polling?: number };
  export type Screen = { viewport: { width: number; height: number }; hasTouch?: boolean; isMobile?: boolean };
  export interface Locator {
    first(): Locator; textContent(): Promise<string | null>; boundingBox(): Promise<Box | null>; waitFor(o?: Wait): Promise<void>;
    tap(o?: Wait): Promise<void>; click(o?: Wait): Promise<void>;
  }
  export interface Response { status(): number; url(): string }
  export interface Route { request(): { url(): string }; abort(): Promise<void> }
  export interface Page {
    keyboard: { down(key: string): Promise<void>; up(key: string): Promise<void> };
    context(): Context; url(): string; goto(url: string, o?: Wait): Promise<unknown>; locator(what: string, o?: { hasText?: string }): Locator;
    on(event: 'pageerror', go: (e: Error) => void): void; on(event: 'response', go: (r: Response) => void): void;
    evaluate<R>(run: () => R): Promise<R>; waitForFunction<R, A>(run: (arg: A) => R, arg: A, o?: Wait): Promise<{ jsonValue(): Promise<R> }>;
    screenshot(o?: { timeout?: number; path?: string }): Promise<Buffer>;
  }
  export interface Context {
    newPage(): Promise<Page>; newCDPSession(page: Page): Promise<{ send(method: string, params: object): Promise<unknown> }>;
    route(which: (url: URL) => boolean, go: (r: Route) => unknown): Promise<void>; close(): Promise<void>;
  }
  export const chromium: { launch(o: { executablePath?: string; channel?: string; args?: string[] }): Promise<{ newContext(s: Screen): Promise<Context>; close(): Promise<void> }> };
}

declare module 'three/examples/jsm/libs/meshopt_simplifier.module.js' {
  type Simplified = [index: Uint32Array, error: number];
  export const MeshoptSimplifier: {
    ready: Promise<void>;
    simplify(index: Uint32Array, positions: Float32Array, stride: number, target: number, error: number, flags?: string[]): Simplified;
    simplifySloppy(index: Uint32Array, positions: Float32Array, stride: number, lock: Uint8Array | null, target: number, error: number): Simplified;
    simplifyWithAttributes(index: Uint32Array, positions: Float32Array, stride: number, attributes: Float32Array, attributeStride: number, weights: number[], lock: Uint8Array | null, target: number, error: number, flags?: string[]): Simplified;
  };
}
