/** A canvas for painting, in a worker or on the page. Where a worker cannot have one it throws, and crew.js paints on the page. */
export const canvas = (w, h) => (typeof document === 'undefined' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h }));
