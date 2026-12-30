// The skirt of a kameez: the painted trousers alone would look like a tucked shirt. Centimetres, z up in the mesh.
import * as THREE from 'three';

const WAIST = 99, HEM = 58;

export function kameezSkirt(bodyMesh, colour) {
  const p = bodyMesh.geometry.attributes.position, box = new THREE.Box2();
  for (let i = 0; i < p.count; i++) if (Math.abs(p.getZ(i) - WAIST) < 4 && Math.abs(p.getX(i)) < 24) box.expandByPoint(new THREE.Vector2(p.getX(i), p.getY(i)));
  const size = box.getSize(new THREE.Vector2()), mid = box.getCenter(new THREE.Vector2()), tall = WAIST - HEM + 5;
  const geometry = new THREE.CylinderGeometry(1, 1.22, tall, 48, 10, true), at = geometry.attributes.position;
  for (let i = 0; i < at.count; i++) { // soft folds, deeper towards the hem
    const x = at.getX(i), z = at.getZ(i), down = 0.5 - at.getY(i) / tall, a = Math.atan2(z, x), fold = 1 + 0.035 * down * Math.sin(a * 9) + 0.02 * down * Math.sin(a * 17);
    at.setXYZ(i, x * fold * (size.x / 2 + 0.9), at.getY(i), z * fold * (size.y / 2 + 0.9 + down * 2.5));
  }
  geometry.computeVertexNormals();
  const skirt = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color: colour, roughness: 0.85, side: THREE.DoubleSide }));
  skirt.name = 'kameez';
  return [skirt, [mid.x, WAIST + 5 - tall / 2, -mid.y]];
}
