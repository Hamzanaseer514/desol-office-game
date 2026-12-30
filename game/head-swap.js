// Puts another figure's head (for its hair) on this body. All figures share one skeleton by bone names.
import * as THREE from 'three';

export function swapHead(mesh, donor) {
  let other; donor.scene.traverse(o => { if (o.isMesh && o.material.name === 'head') other = o; });
  const geometry = other.geometry.clone(), from = geometry.attributes.skinIndex;
  const here = mesh.skeleton.bones.map(b => b.name), index = new Uint16Array(from.count * 4);
  for (let i = 0; i < from.count; i++) {
    ['X', 'Y', 'Z', 'W'].forEach((part, k) => { index[i * 4 + k] = Math.max(0, here.indexOf(other.skeleton.bones[from['get' + part](i)].name)); });
  }
  // the neck is drawn in a little so it stays inside this body's collar
  const at = geometry.attributes.position;
  for (let i = 0; i < at.count; i++) {
    const narrow = 1 - 0.13 * Math.min(1, Math.max(0, (156 - at.getZ(i)) / 4));
    at.setXY(i, at.getX(i) * narrow, at.getY(i) * narrow);
  }
  geometry.setAttribute('skinIndex', new THREE.BufferAttribute(index, 4));
  mesh.geometry = geometry; mesh.material = other.material;
}
