import { climate } from './climate.ts';
// The still picture behind the menu while the world is built. index.html puts it there; here it gives way to the world and is kept for the next visit.
/** Call right after the first picture was drawn, in the same turn (second: it shows day two): the canvas does not keep it longer. */
export function reveal(canvas: HTMLCanvasElement, store: { set: (key: 'view', value: { key: string; src: FileReader['result'] }) => void }, second = false) {
  const el = document.getElementById('poster'); if (!el) return;
  try { const k = Math.min(1, 1100 / Math.max(canvas.width, canvas.height)), c = Object.assign(document.createElement('canvas'), { width: canvas.width * k | 0, height: canvas.height * k | 0 }); c.getContext('2d')!.drawImage(canvas, 0, 0, c.width, c.height);
    setTimeout(() => c.toBlob((b) => { const r = new FileReader(); r.onload = () => store.set('view', { key: `${climate.season} ${innerWidth > innerHeight ? 'wide' : 'tall'}${second ? ' 2' : ''}`, /* index.html looks for the same */ src: r.result }); if (b) r.readAsDataURL(b); }, 'image/jpeg', 0.72), 2500); } catch { /* only for the next visit */ }
  el.style.opacity = '0'; setTimeout(() => el.remove(), 1000);
}
