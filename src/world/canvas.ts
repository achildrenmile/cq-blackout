/** Only a canvas of the page can be shown; both can be painted and read. */
export type Sheet = HTMLCanvasElement | OffscreenCanvas;
/** A canvas for painting, in a worker or on the page. Where a worker cannot have one it throws, and crew.ts paints on the page. */
export const canvas = (w: number, h: number) => (typeof document === 'undefined' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h }));
