// The big map, north up: the same printed sheet as in the corner, unfolded. Data: see sheet.ts.
import type { Point } from '../core/events.ts';
import type { Pt } from '../world/city-data.ts';
import { formatDistance } from './dom.ts';
import { compassArrow } from './compass.ts';
import { INK, ahead, atRim, drawGoal, drawLink, drawMe, drawPlace, drawWay, frame, nearestOn, print, settle, type Paper, type Place } from './sheet.ts';

type Label = { text: string; look: string[] | null; x: number; y: number; gap: number; up?: number; w: number; h: number };
/** What the big map shows. distance: metres on foot to the target; linked: the node carries the radio over the hill. */
export type MapView = { player: Point & { heading?: number } | null; target: Point & { label: string } | null; node: Point | null; path?: Point[] | null; distance?: number; linked: boolean };

export function createMap(canvas: HTMLCanvasElement) {
  let data: Paper = {}, sheet: { key: string; canvas: HTMLCanvasElement } | null = null;
  return {
    setData(d: Paper) { data = { ...data, ...d }; sheet = null; },
    draw({ player, target, node, path, distance, linked }: MapView) {
      const box = canvas.getBoundingClientRect(), W = box.width, H = box.height; if (W < 2 || H < 2) return;
      const ratio = Math.min(2, devicePixelRatio || 1), w = Math.round(W * ratio), hh = Math.round(H * ratio); if (canvas.width !== w || canvas.height !== hh) { canvas.width = w; canvas.height = hh; }
      const g = canvas.getContext('2d')!, places = data.places ?? [], close = places.filter((p) => p.id !== 'leitstelle'), short = H < 330;
      // The Leuchtturm and the hill are always on it, so it looks the same whenever it is opened.
      const hq = places.find((p) => p.id === 'leitstelle'), home = places.find((p) => p.id === 'leuchtturm'), kogel = places.find((p) => p.id === 'kogel');
      const beyond = hq && kogel && { x: kogel.x, z: kogel.z + Math.sign(hq.z - kogel.z) * 130 }; // room behind the hill, so that the line is seen to end there
      const v = frame([player, target, node, beyond, ...close], W, H, { pad: short ? 34 : 62 }), key = [v.x, v.z].map(Math.round).join() + v.k.toFixed(3) + w + hh;
      if (sheet?.key !== key) { sheet = { key, canvas: sheet?.canvas ?? document.createElement('canvas') }; for (const _ of print(sheet.canvas, data, [v.x - W / 2 / v.k, v.z - H / 2 / v.k, v.x + W / 2 / v.k, v.z + H / 2 / v.k], v.k * ratio)); }
      g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(sheet.canvas, 0, 0); g.setTransform(ratio, 0, 0, ratio, 0, 0);
      const at = (p: Point): Pt => [W / 2 + (p.x - v.x) * v.k, H / 2 + (p.z - v.z) * v.k], labels: Label[] = [], font = (size: number) => `650 ${size}px system-ui, sans-serif`;
      const label = (text: string, [x, y]: Pt, look: string[] | null, gap: number, up?: number) => { g.font = font(look ? 15 : 14); labels.push({ text, look, x, y, gap, up, w: g.measureText(text).width + (look ? 16 : 4), h: look ? 25 : 18 }); };
      // Why you climb: the straight line to the Leitstelle runs into the hill, over the node it gets there.
      let rim: Pt & { out?: boolean } | null = null;
      if (hq) { const [x, y] = at(hq), r = atRim(x - W / 2, y - H / 2, W / 2 - 26, H / 2 - 26); rim = [W / 2 + r.x, H / 2 + r.y]; if (r.out) for (const o of [target, player]) if (o) { const [ox, oy] = at(o); if (Math.abs(ox - rim[0]) < 34 && Math.abs(oy - 14 - rim[1]) < 40) rim[0] = ox + (ox < W / 2 + 60 ? 44 : -44); } rim.out = r.out; } // the pin stays free
      const stop = rim && home && kogel && !linked ? nearestOn(at(home), rim, at(kogel)) : null;
      if (rim && home) { if (linked && node) drawLink(g, [at(home), at(node), rim]); else if (stop) drawLink(g, [at(home), rim], stop); }
      drawWay(g, player && ahead(path, player)?.map(at), 3.6);
      const same = (p: Place) => target?.label === p.name || node && p.id === 'kogel' && Math.hypot(p.x - node.x, p.z - node.z) < 15;
      if (player) label('Du bist hier', at(player), ['#12313f', '#fff'], 19);
      if (target) label(distance && distance >= 8 ? `${target.label}, ${formatDistance(distance)}` : target.label, at(target), [INK.goal, INK.ink], 16, 30);
      for (const p of places) if (!same(p)) {
        const [x, y] = at(p), r = p === hq ? rim! : atRim(x - W / 2, y - H / 2, W / 2 - 26, H / 2 - 26), q: Pt = p === hq ? rim! : [W / 2 + (r as ReturnType<typeof atRim>).x, H / 2 + (r as ReturnType<typeof atRim>).y];
        if (!r.out) { drawPlace(g, p.id, ...q); label(p.name, q, null, 15); }
        else if (player) { drawPlace(g, p.id, ...q, 0.9); label(`${compassArrow(player, p)} ${p.name}, ${formatDistance(Math.hypot(p.x - player.x, p.z - player.z))}${W < 500 ? '' : ' Luftlinie'}`, q, null, 15); }
      }
      if (stop) label('Kein Funk durch den Berg', stop, null, 15); else if (linked && node && rim) label('Mesh über deinen Node', [(at(node)[0] + rim[0]) / 2, (at(node)[1] + rim[1]) / 2], null, 12);
      if (node) { drawPlace(g, 'node', ...at(node)); label('Dein Node', at(node), null, 15); }
      if (target) drawGoal(g, ...at(target), 10);
      if (player) drawMe(g, ...at(player), player.heading ?? 0, 12);
      settle(labels, W, H).forEach(({ left, top }, i) => {
        const l = labels[i]; g.font = font(l.look ? 15 : 14); g.textAlign = 'left'; g.textBaseline = 'middle';
        if (l.look) { g.beginPath(); g.roundRect(left, top, l.w, l.h, 5); g.fillStyle = l.look[0]; g.fill(); g.fillStyle = l.look[1]; g.fillText(l.text, left + 8, top + l.h / 2 + 0.5); }
        else { g.lineJoin = 'round'; g.strokeStyle = INK.halo; g.lineWidth = 4; g.strokeText(l.text, left + 2, top + l.h / 2); g.fillStyle = INK.ink; g.fillText(l.text, left + 2, top + l.h / 2); }
      });
      // Scale and north
      const step = [50, 100, 200, 500, 1000, 2000].find((m) => m * v.k > 60) ?? 5000; g.font = font(13); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.strokeStyle = INK.halo; g.fillStyle = INK.ink; g.lineWidth = 4;
      g.strokeText(formatDistance(step), 14, H - 21); g.fillText(formatDistance(step), 14, H - 21); g.fillRect(14, H - 15, step * v.k, 2.5); g.fillRect(14, H - 19, 1.5, 7); g.fillRect(12.5 + step * v.k, H - 19, 1.5, 7);
      g.save(); g.translate(W - 24, 32); g.beginPath(); g.moveTo(0, -20); g.lineTo(7, 4); g.lineTo(0, 0); g.lineTo(-7, 4); g.closePath(); g.lineWidth = 4; g.stroke(); g.fill(); g.textAlign = 'center'; g.strokeText('N', 0, 18); g.fillText('N', 0, 18); g.restore();
    },
  };
}
