// The grey hut in the Schulstraße that everybody walks past: a transformer, its door open, a crate before it, and the dial of Frau Stromberger. The needle in it moves with the one on the screen.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { climate } from '../core/climate.ts';
import { sunny } from './day3-glow.ts';
import type { Point } from '../core/events.ts';

/** Its middle, half its size, and which way the door looks: to the street, west. */
export const HUT = { x: -1796.9, z: -232.5, half: 1.05 };
/** Frau Stromberger on the crate, and the player before her. */
export const CRATE: Point = { x: -1798.75, z: -231.5 }, BEFORE: Point = { x: -1800.4, z: -233.6 };
export const SEAT = 0.42; // m, height of the crate
const GREY = '#8d918f', DARK = '#2b2f31', IRON = '#5c6163', LID = '#6a6e6d', H = 2.1;

// Not those of site.ts: it brings the worker of the crew along, which no test can load.
const dyed = (g: THREE.BufferGeometry, hex: string) => { const c = new THREE.Color(hex), e = g.toNonIndexed(), a = new Float32Array(e.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) a.set([c.r, c.g, c.b], i); e.setAttribute('color', new THREE.BufferAttribute(a, 3)); e.deleteAttribute('uv'); return e; };
const box = (w: number, h: number, d: number, x: number, y: number, z: number, hex: string, ry = 0) => dyed(new THREE.BoxGeometry(w, h, d).rotateY(ry).translate(x, y, z), hex), rod = (r: number, h: number, x: number, y: number, z: number, hex: string) => dyed(new THREE.CylinderGeometry(r, r, h, 8).translate(x, y, z), hex);

export function createHut(heightAt: (x: number, z: number) => number) {
  const y0 = Math.min(heightAt(HUT.x - 1, HUT.z), heightAt(HUT.x + 1, HUT.z), heightAt(HUT.x, HUT.z + 1)), g = new THREE.Group(), w = HUT.half * 2, foot = 0.9; g.position.set(HUT.x, y0, HUT.z); g.name = 'transformer';
  const parts = [
    box(w + 0.16, foot + 0.3, w + 0.16, 0, 0.15 - foot / 2, 0, '#9a9890'), // foundation, down into the slope
    box(0.1, H, w, HUT.half - 0.05, H / 2 + 0.3, 0, GREY), box(w, H, 0.1, 0, H / 2 + 0.3, HUT.half - 0.05, GREY), box(w, H, 0.1, 0, H / 2 + 0.3, -HUT.half + 0.05, GREY), box(w + 0.24, 0.12, w + 0.24, 0, H + 0.36, 0, LID),
    box(0.06, H - 0.1, 1.0, -HUT.half - 0.42, H / 2 + 0.3, -HUT.half - 0.1, IRON, 1.15), // the open door
    box(1.0, 1.35, 1.3, 0.3, 1.0, 0, DARK), ...[-0.4, 0, 0.4].map((z) => rod(0.07, 0.3, 0.3, 1.8, z, '#7b4a32')), ...[-0.5, -0.25, 0, 0.25, 0.5].map((z) => box(0.06, 1.1, 0.05, -0.24, 0.95, z, IRON)), // coils, insulators, ribs
    box(0.12, 0.62, 0.74, -0.62, 1.5, 0.45, sunny(climate) ? '#8f8c83' : '#d9d5c8' /* in the sun it would dazzle */), box(0.46, 0.36, 0.4, CRATE.x - HUT.x, SEAT - 0.18 + heightAt(CRATE.x, CRATE.z) - y0, CRATE.z - HUT.z, '#8a6a42'),
  ];
  g.add(new THREE.Mesh(mergeGeometries(parts), new THREE.MeshLambertMaterial({ vertexColors: true })));
  const flat = (hex: number) => new THREE.MeshBasicMaterial({ color: hex }), pivot = new THREE.Group(); pivot.position.set(-0.69, 1.3, 0.45); g.add(pivot);
  const pin = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.34, 0.016).translate(0, 0.17, 0), flat(0x16181a)); pivot.add(pin);
  const red = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.07, 0.12), flat(0xb3261e)); red.position.set(-0.686, 1.56, 0.45 + 0.24); g.add(red);
  return {
    group: g, /** 0..1, seen from the street: right is too much. */ turn(at: number) { pivot.rotation.x = (at - 0.5) * 2.23; },
    /** Nobody walks through it. */ collide<P extends Point>(p: P, r: number): P { const dx = p.x - HUT.x, dz = p.z - HUT.z, e = HUT.half + r; if (Math.abs(dx) >= e || Math.abs(dz) >= e) return p; if (Math.abs(dx) > Math.abs(dz)) return { ...p, x: HUT.x + Math.sign(dx || -1) * e }; return { ...p, z: HUT.z + Math.sign(dz || -1) * e }; },
  };
}
