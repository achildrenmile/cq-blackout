import * as THREE from 'three';
import { handShape } from './crew.js';
// The radio in the player's right hand. Drawn into the nearest hundredth of the depth range, so no wall can cut through it.
export function createHand(ctx, { player, site }) {
  const { camera, bus, quality } = ctx, root = new THREE.Group(), low = quality.name === 'low', inside = { value: 0 }; camera.add(root); root.visible = false; let gl = null;
  // Received light is compressed: the head torch is only half a metre away.
  const mat = new (low ? THREE.MeshLambertMaterial : THREE.MeshStandardMaterial)({ vertexColors: true, ...(low ? {} : { roughness: .62, metalness: 0 }) });
  mat.onBeforeCompile = (s) => { s.uniforms.uInside = inside; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uInside;').replace('#include <opaque_fragment>', `const vec3 LW = vec3(.3, .59, .11); float own = max(.01, dot(diffuseColor.rgb, LW)), lit = max(1e-4, dot(outgoingLight, LW) / own), over = max(0., lit - .10); outgoingLight *= (min(lit, .10) + over / (1. + over * 1.9)) / lit; vec3 HN = normalize(normal);
    outgoingLight *= .55 + .45 * smoothstep(-.7, .6, dot(HN, normalize(vec3(-.35, .75, .55)))); outgoingLight = mix(outgoingLight, diffuseColor.rgb * vec3(.95, .80, .62) * (.55 + .5 * dot(HN, vec3(-.2, .85, .3))), uInside * .85);
    outgoingLight += vec3(.05, .065, .09) * pow(1. - max(0., dot(HN, normalize(vViewPosition))), 3.);\n#include <opaque_fragment>`); };
  const near = (o, order) => { o.frustumCulled = false; o.renderOrder = order; o.onBeforeRender = (r) => { gl = r.getContext(); gl.depthRange(0, .01); }; o.onAfterRender = () => gl.depthRange(0, 1); root.add(o); return o; };
  const mesh = near(new THREE.Mesh(new THREE.BufferGeometry(), mat), -5); const ready = handShape().then((a) => { for (const k in a) mesh.geometry.setAttribute(k, new THREE.BufferAttribute(a[k], 3)); });
  const cv = document.createElement('canvas'); cv.width = 192; cv.height = 136; const g = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const face = near(new THREE.Mesh(new THREE.PlaneGeometry(.040, .0283), new THREE.MeshBasicMaterial({ map: tex })), -4); face.position.set(0, .026, .0191);
  const led = near(new THREE.Mesh(new THREE.SphereGeometry(.0022, 8, 6), new THREE.MeshBasicMaterial({ color: 0x220000 })), -4); led.position.set(.021, .0485, .0166);
  let radio = {}, shown = ''; const NAME = { pmr: 'PMR', mesh: 'MESH', cb: 'CB', vhf: '2 m', uhf: '70 cm' }, SUB = { pmr: '446 MHz', mesh: '868 MHz', cb: '27 MHz', vhf: '144 MHz', uhf: '430 MHz' };
  function draw(tx) {
    const bars = Math.round((radio.quality ?? 0) * 5), key = [radio.mode, bars, tx, Math.round((radio.battery ?? 1) * 5)].join(); if (key === shown) return; shown = key;
    g.fillStyle = tx ? '#e8892f' : '#b7c66a'; g.fillRect(0, 0, 192, 136); const v = g.createLinearGradient(0, 0, 0, 136); v.addColorStop(0, '#0000'); v.addColorStop(1, '#0004'); g.fillStyle = v; g.fillRect(0, 0, 192, 136); g.fillStyle = '#12180c';
    for (let i = 0; i < 5; i++) g[i < bars ? 'fillRect' : 'strokeRect'](12 + i * 11, 26 - i * 3.4, 7, 6 + i * 3.4); g.strokeStyle = '#12180c'; g.lineWidth = 2; g.strokeRect(144, 12, 32, 16); const b = radio.battery > 1 ? radio.battery / 100 : radio.battery ?? 1; g.fillRect(147, 15, 26 * b, 10); g.fillRect(177, 17, 4, 6);
    g.font = '800 46px system-ui,sans-serif'; g.textBaseline = 'middle'; g.fillText(NAME[radio.mode] ?? 'PMR', 12, 68, 168); g.font = '700 24px system-ui,sans-serif'; g.fillText(tx ? 'SENDEN' : SUB[radio.mode] ?? '446 MHz', 13, 110, 168); tex.needsUpdate = true;
  }
  let ptt = false, up = 0, lift = 0, walk = 0, sx = 0, sy = 0, lastYaw = 0, lastPitch = 0, side = 0; const el = () => document.querySelector('.cq-ui');
  bus.on('radio:state', (s) => { radio = { ...radio, ...s }; }); bus.on('radio:ptt', ({ on }) => { ptt = on; }); bus.on('prompt', ({ text }) => { hint = !!text; }); let hint = false;
  return { root, ready, update(dt, { active, blocked }) {
    const W = innerWidth, H = innerHeight, small = H < 480 || W < 640, touch = !!el()?.classList.contains('touch'), open = !!el()?.classList.contains('radio-open'), on = active && !blocked && W >= H && !(open && small) && !(touch && hint); // on a phone it makes room for the prompt
    up += ((on ? 1 : 0) - up) * (1 - Math.exp(-dt * (on ? 6 : 14))); root.visible = up > .02 && W >= H; if (!root.visible) { lastYaw = player.yaw; lastPitch = player.pitch; return; }
    const tx = ptt && on; lift += ((tx ? 1 : 0) - lift) * (1 - Math.exp(-dt * 9)); side += ((open ? 1 : 0) - side) * (1 - Math.exp(-dt * 8)); walk += dt * Math.min(1.6, player.speed / 2.4); inside.value = site.inside;
    let dy = player.yaw - lastYaw; dy -= Math.PI * 2 * Math.round(dy / (Math.PI * 2)); const dp = player.pitch - lastPitch; lastYaw = player.yaw; lastPitch = player.pitch; const k = 1 - Math.exp(-dt * 9), cl = (v) => Math.max(-.035, Math.min(.035, v)); sx += (cl(dy * .35) - sx) * k; sy += (cl(-dp * .3) - sy) * k;
    const s = Math.min(1, player.speed / 3), w = walk * Math.PI * 2, z = -.40, half = Math.tan(camera.fov * Math.PI / 360) * -z, asp = camera.aspect; // place it in parts of the picture, so every window size shows the same
    const px = touch ? .46 : .66 - side * .36, py = touch ? -.80 : -.70; // of half the width and height
    root.position.set(px * half * asp + sx + Math.sin(w * .5) * .006 * s - lift * .012, py * half + sy + (Math.abs(Math.sin(w * .5)) - .5) * .009 * s + Math.sin(performance.now() * .0011) * .0012 + lift * .040 - (1 - up) * .26, z + lift * .03);
    root.rotation.set(-.20 + lift * .10 + sy * 1.5, -.30 - sx * 2 + side * .16, .13 + Math.sin(w * .5) * .012 * s + lift * .10); root.scale.setScalar(touch ? .86 : 1);
    draw(tx); led.material.color.setRGB(...(tx ? [7, .25, .12] : radio.busy ? [.2, 4, .5] : [.05, .09, .05]));
  } };
}
