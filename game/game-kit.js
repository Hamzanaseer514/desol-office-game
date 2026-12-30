// Small helpers the games share: places relative to a piece of furniture, and simple parts.
import * as THREE from 'three';

// turns table-local [x, y, z] into the world, for a piece of furniture
export function frame(item) {
  const c = Math.cos(item.yaw), s = Math.sin(item.yaw);
  const at = (x, y, z, out = new THREE.Vector3()) => out.set(item.x + c * x + s * z, y, item.z - s * x + c * z);
  // the way someone faces (model yaw) when they look along local (x, z)
  const facing = (x, z) => Math.atan2(c * x + s * z, -s * x + c * z);
  return { at, facing };
}

export const material = (color, more = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...more });
export function mesh(geometry, mat, parent, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geometry, mat);
  m.position.set(x, y, z); parent.add(m);
  return m;
}
export const box = (w, h, d, mat, parent, x, y, z) => mesh(new THREE.BoxGeometry(w, h, d), mat, parent, x, y, z);
