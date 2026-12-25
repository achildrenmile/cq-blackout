import * as THREE from 'three';
/** Street signs and house numbers. a: { image, flipY, position, normal, uv } from signs-mesh.js */
export function createSigns(ctx, a) {
  const map = new THREE.Texture(a.image); map.flipY = a.flipY; map.needsUpdate = true; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = ctx.quality.name === 'low' ? 2 : 8;
  const geo = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2]]) geo.setAttribute(k, new THREE.BufferAttribute(a[k], n));
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map, roughness: .3, metalness: .05, side: THREE.DoubleSide })); mesh.name = 'signs'; mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; ctx.scene.add(mesh); return { mesh };
}
