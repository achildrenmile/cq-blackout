import * as THREE from 'three';
import type { Context } from '../core/context.ts';
export type Signs = { image: TexImageSource; flipY: boolean; position: Float32Array; normal: Float32Array; uv: Float32Array };
/** Street signs and house numbers. a: { image, flipY, position, normal, uv } from signs-mesh.ts */
export function createSigns(ctx: Context, a: Signs) {
  const map = new THREE.Texture(a.image); map.flipY = a.flipY; map.needsUpdate = true; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = ctx.quality.name === 'low' ? 2 : 8;
  const geo = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2]] as const) geo.setAttribute(k, new THREE.BufferAttribute(a[k], n));
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map, roughness: .3, metalness: .05, side: THREE.DoubleSide })); mesh.name = 'signs'; mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; ctx.scene.add(mesh); return { mesh };
}
