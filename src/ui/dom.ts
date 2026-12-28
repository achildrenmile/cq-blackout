import { LANG } from '../core/lang.ts';
/** A thing between two tags. An answer that is false or null leaves nothing. */
type Bit = Node | string | number | false | null | undefined;
export type Kids = (Bit | Bit[])[];
/** What an element is made with: attributes, properties, and what happens (onclick). */
type Props = { onclick?: ((e: MouseEvent & { currentTarget: HTMLElement }) => unknown) | null; [name: string]: unknown };
/** Tiny element builder. Strings always become text nodes, so nothing from the story can inject markup. */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...children: Kids): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v as EventListener);
    else if (k === 'class') el.className = v as string;
    else if (k in el && k !== 'list' && typeof v !== 'string') (el as unknown as Record<string, unknown>)[k] = v;
    else el.setAttribute(k, v === true ? '' : v as string);
  }
  el.append(...children.flat().filter((c) => c !== null && c !== undefined && c !== false).map((c) => (c instanceof Node ? c : String(c))));
  return el;
}

const PATHS: Record<string, string> = {
  radio: 'M9 7V2M7 7h10v15H7zM10 10h4M10 13h4M12 18.5v.01',
  log: 'M6 3h12v18H6zM9 8h6M9 12h6M9 16h3',
  map: 'M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14',
  menu: 'M4 7h16M4 12h16M4 17h16',
  arrow: 'M12 3l7 17-7-4-7 4z',
  back: 'M8 5L3.5 9.5 8 14M4 9.5h10a5.5 5.5 0 0 1 0 11H9', // turn around
  finger: 'M9 13V4.6a1.6 1.6 0 0 1 3.2 0V10l5 1.1a2.2 2.2 0 0 1 1.7 2.5l-.7 4.6a3.3 3.3 0 0 1-3.3 2.8h-3.2a3.3 3.3 0 0 1-2.7-1.4L5.3 15a1.5 1.5 0 0 1 2.2-2z',
  left: 'M10 5l-7 7 7 7', right: 'M14 5l7 7-7 7', up: 'M5 10l7-7 7 7', down: 'M5 14l7 7 7-7',
  sound: 'M4 9.5v5h3.5L12 19V5L7.5 9.5zM15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11',
  lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3',
  send: 'M3 11.5L21 4l-6 17-3.5-7.5zM11.5 13.5L21 4',
  // The devices, all to the same scale: PMR small with a stub, mesh with screen and keys, CB big with a whip, the amateur set with a keypad
  pmr: 'M9 10V7.5M7.5 10h9v12h-9zM10 13h4v2.5h-4zM10.5 19h3',
  mesh: 'M5.5 6h13v16h-13zM16.5 6V3M8 8.5h8v5H8zM8 16.5h.01M10.7 16.5h.01M13.4 16.5h.01M16 16.5h.01M8 19.3h.01M10.7 19.3h.01M13.4 19.3h.01M16 19.3h.01',
  cb: 'M8 8V1M6 8h12v14.5H6zM8.5 10.5h7V14h-7zM9 17h6M9 19.5h6M14.5 8V6.5',
  ham: 'M8.5 9V3M7 9h10v13H7zM9.5 11.5h5v2.5h-5zM9.8 17h.01M12 17h.01M14.2 17h.01M9.8 19.5h.01M12 19.5h.01M14.2 19.5h.01M14.5 9V7.2',
};
export function icon(name: string) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.classList.add('icon', `icon-${name}`);
  const path = document.createElementNS(ns, 'path');
  path.setAttribute('d', PATHS[name]);
  svg.append(path);
  return svg;
}

export const formatDistance = (m: number) => (m < 1000 ? `${Math.max(0, Math.round(m / 10) * 10)} m` : `${(m / 1000).toFixed(1).replace('.', LANG === 'de' ? ',' : '.')} km`);
