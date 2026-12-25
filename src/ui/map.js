// The big map, north up: the same printed sheet as in the corner, unfolded. Data: see sheet.js.
import { formatDistance } from './dom.js';
import { INK, ahead, atRim, drawGoal, drawMe, drawPlace, drawWay, frame, print, settle } from './sheet.js';

export function createMap(canvas) {
  let data = {}, sheet = null;
  return {
    setData(d) { data = { ...data, ...d }; sheet = null; },
    /** distance: metres on foot to the target */
    draw({ player, target, node, path, distance }) {
      const box = canvas.getBoundingClientRect(), W = box.width, H = box.height; if (W < 2 || H < 2) return;
      const ratio = Math.min(2, devicePixelRatio || 1), w = Math.round(W * ratio), hh = Math.round(H * ratio); if (canvas.width !== w || canvas.height !== hh) { canvas.width = w; canvas.height = hh; }
      const g = canvas.getContext('2d'), places = data.places ?? [], close = places.filter((p) => p.id !== 'leitstelle'), short = H < 330;
      // The Leuchtturm and the hill are always on it, so it looks the same whenever it is opened.
      const v = frame([player, target, node, ...close], W, H, { pad: short ? 34 : 62 }), key = [v.x, v.z].map(Math.round).join() + v.k.toFixed(3) + w + hh;
      if (sheet?.key !== key) { sheet = { key, canvas: sheet?.canvas ?? document.createElement('canvas') }; for (const _ of print(sheet.canvas, data, [v.x - W / 2 / v.k, v.z - H / 2 / v.k, v.x + W / 2 / v.k, v.z + H / 2 / v.k], v.k * ratio)); }
      g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(sheet.canvas, 0, 0); g.setTransform(ratio, 0, 0, ratio, 0, 0);
      const at = (p) => [W / 2 + (p.x - v.x) * v.k, H / 2 + (p.z - v.z) * v.k], labels = [], font = (size) => `650 ${size}px system-ui, sans-serif`;
      const label = (text, [x, y], look, gap, up) => { g.font = font(look ? 15 : 14); labels.push({ text, look, x, y, gap, up, w: g.measureText(text).width + (look ? 16 : 4), h: look ? 25 : 18 }); };
      drawWay(g, player && ahead(path, player)?.map(at), 3.6);
      const same = (p) => target?.label === p.name || node && p.id === 'kogel' && Math.hypot(p.x - node.x, p.z - node.z) < 15;
      if (player) label('Du bist hier', at(player), ['#12313f', '#fff'], 19);
      if (target) label(Number.isFinite(distance) ? `${target.label}, ${formatDistance(distance)}` : target.label, at(target), [INK.goal, INK.ink], 16, 30);
      for (const p of places) if (!same(p)) {
        const [x, y] = at(p), r = atRim(x - W / 2, y - H / 2, W / 2 - 26, H / 2 - 26), q = [W / 2 + r.x, H / 2 + r.y];
        if (r.out) for (const o of [target, player]) if (o) { const [ox, oy] = at(o); if (Math.abs(ox - q[0]) < 34 && Math.abs(oy - 14 - q[1]) < 40) q[0] = ox + (ox < W / 2 + 60 ? 44 : -44); } // the pin stays free
        if (!r.out) { drawPlace(g, p.id, ...q); label(p.name, q, null, 15); }
        else if (player) { drawPlace(g, p.id, ...q, 0.9); label(`${'↑↗→↘↓↙←↖'[(Math.round(Math.atan2(x - W / 2, H / 2 - y) / Math.PI * 4) + 8) % 8]} ${p.name}, ${formatDistance(Math.hypot(p.x - player.x, p.z - player.z))}${W < 500 ? '' : ' Luftlinie'}`, q, null, 15); }
      }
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
