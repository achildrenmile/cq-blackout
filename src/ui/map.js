// Simple canvas map, north up. Data is optional: { places, bounds, heightAt, roads }.
import { formatDistance } from './dom.js';

const COLORS = { land: '#1b2124', road: '#4a5358', grid: '#262d31', text: '#e6e3da', muted: '#a3abad', accent: '#e9a23b', halo: '#14181a' };

function shade({ bounds: b, heightAt }) {
  const n = 160;
  const c = document.createElement('canvas');
  c.width = c.height = n;
  const g = c.getContext('2d');
  const img = g.createImageData(n, n);
  const sx = (b.maxX - b.minX) / n;
  const sz = (b.maxZ - b.minZ) / n;
  const y = Array.from({ length: n * n }, (_, i) => heightAt(b.minX + ((i % n) + 0.5) * sx, b.minZ + (Math.floor(i / n) + 0.5) * sz) || 0);
  const low = Math.min(...y.filter((_, i) => i % 7 === 0));
  for (let i = 0; i < y.length; i++) {
    const right = i % n < n - 1 ? y[i + 1] : y[i];
    const down = y[i + n] ?? y[i];
    const slope = ((right - y[i]) / sx + (down - y[i]) / sz) * 60; // light from the north-west
    const v = 30 + Math.min(45, Math.max(0, (y[i] - low) * 0.16)) + Math.max(-16, Math.min(22, slope));
    img.data.set([v * 0.88, v, v * 1.03, 255], i * 4);
  }
  g.putImageData(img, 0, 0);
  return c;
}

export function createMap(canvas) {
  let data = {};
  let relief = null;
  return {
    setData(d) { data = { ...data, ...d }; relief = null; },
    draw({ player, target, node, path }) {
      const r = canvas.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) return;
      const ratio = Math.min(2, devicePixelRatio || 1);
      if (canvas.width !== Math.round(r.width * ratio) || canvas.height !== Math.round(r.height * ratio)) {
        canvas.width = Math.round(r.width * ratio);
        canvas.height = Math.round(r.height * ratio);
      }
      const g = canvas.getContext('2d');
      g.setTransform(ratio, 0, 0, ratio, 0, 0);
      g.fillStyle = COLORS.land;
      g.fillRect(0, 0, r.width, r.height);

      const places = data.places ?? [];
      const pts = (target ? [player, target, node] : [player, node, ...places]).filter(Boolean); // on the way, show the way
      if (!pts.length) pts.push({ x: 0, z: 0 });
      const xs = pts.map((p) => p.x);
      const zs = pts.map((p) => p.z);
      const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
      const cz = (Math.min(...zs) + Math.max(...zs)) / 2;
      const pad = 56;
      const k = Math.min((r.width - pad * 2) / Math.max(600, Math.max(...xs) - Math.min(...xs)), (r.height - pad * 2) / Math.max(600, Math.max(...zs) - Math.min(...zs)));
      const X = (x) => r.width / 2 + (x - cx) * k;
      const Z = (z) => r.height / 2 + (z - cz) * k;

      if (data.bounds && data.heightAt) {
        relief ??= shade(data);
        const b = data.bounds;
        g.imageSmoothingEnabled = true;
        g.drawImage(relief, X(b.minX), Z(b.minZ), (b.maxX - b.minX) * k, (b.maxZ - b.minZ) * k);
      } else {
        g.strokeStyle = COLORS.grid;
        g.beginPath();
        for (let x = X(Math.floor(cx / 250) * 250) % (250 * k); x < r.width; x += 250 * k) { g.moveTo(x, 0); g.lineTo(x, r.height); }
        for (let z = Z(Math.floor(cz / 250) * 250) % (250 * k); z < r.height; z += 250 * k) { g.moveTo(0, z); g.lineTo(r.width, z); }
        g.stroke();
      }
      g.strokeStyle = COLORS.road;
      g.lineWidth = 1;
      g.beginPath();
      for (const road of data.roads ?? []) road.forEach((p, i) => (i ? g.lineTo(X(p.x), Z(p.z)) : g.moveTo(X(p.x), Z(p.z))));
      g.stroke();

      if (path?.length > 1) {
        g.strokeStyle = COLORS.accent; g.lineWidth = 3; g.setLineDash([2, 7]); g.lineCap = 'round';
        g.beginPath(); path.forEach((p, i) => (i ? g.lineTo(X(p.x), Z(p.z)) : g.moveTo(X(p.x), Z(p.z)))); g.stroke();
        g.setLineDash([]); g.lineCap = 'butt';
      }

      g.font = '600 13px system-ui, sans-serif';
      g.textBaseline = 'middle';
      g.lineJoin = 'round';
      const label = (text, x, z, color) => {
        const w = g.measureText(text).width;
        const left = x + 20 + w > r.width - 6;
        g.textAlign = left ? 'right' : 'left';
        g.strokeStyle = COLORS.halo;
        g.lineWidth = 4;
        const tx = left ? Math.max(w + 6, x - 20) : x + 20;
        g.strokeText(text, tx, z);
        g.fillStyle = color;
        g.fillText(text, tx, z);
      };
      const targetOnPlace = target && places.some((p) => p.id === target.id);
      for (const p of places) {
        const on = target && p.id === target.id;
        g.fillStyle = on ? COLORS.accent : COLORS.muted;
        g.fillRect(X(p.x) - 5, Z(p.z) - 5, 10, 10);
        label(p.name, X(p.x), Z(p.z), on ? COLORS.accent : COLORS.text);
      }
      if (target && !targetOnPlace) {
        g.fillStyle = COLORS.accent;
        g.fillRect(X(target.x) - 5, Z(target.z) - 5, 10, 10);
        label(target.label, X(target.x), Z(target.z), COLORS.accent);
      }
      if (node) {
        g.strokeStyle = COLORS.accent;
        g.lineWidth = 2;
        for (const rad of [10, 15]) { g.beginPath(); g.arc(X(node.x), Z(node.z), rad, 0, Math.PI * 2); g.stroke(); }
      }
      if (player) {
        g.save();
        g.translate(X(player.x), Z(player.z));
        g.rotate(player.heading ?? 0);
        g.beginPath();
        g.moveTo(0, -12); g.lineTo(8, 9); g.lineTo(0, 4); g.lineTo(-8, 9); g.closePath();
        g.strokeStyle = COLORS.halo; g.lineWidth = 4; g.stroke();
        g.fillStyle = '#fff'; g.fill();
        g.restore();
      }
      // Scale bar and north.
      const step = [50, 100, 200, 500, 1000, 2000, 5000].find((m) => m * k > 60) ?? 5000;
      g.fillStyle = COLORS.text;
      g.fillRect(14, r.height - 16, step * k, 2);
      g.textAlign = 'left';
      g.strokeStyle = COLORS.halo; g.lineWidth = 4;
      g.strokeText(formatDistance(step), 14, r.height - 28);
      g.fillText(formatDistance(step), 14, r.height - 28);
      g.strokeText('N ↑', r.width - 38, 18);
      g.fillText('N ↑', r.width - 38, 18);
    },
  };
}
