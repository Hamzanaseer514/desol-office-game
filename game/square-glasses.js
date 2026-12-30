// Spectacles with rounded-square lenses, in clear plastic or thin metal. Centimetres; placed in front of the eyes.
import * as THREE from 'three';

const PLASTIC = { apart: 3.5, wide: 2.45, tall: 2.3, drop: -0.5 }, METAL = { apart: 3.95, wide: 2.9, tall: 2.3, drop: -0.4 };

class Rim extends THREE.Curve {
  constructor(lens) { super(); this.lens = lens; }
  getPoint(t, target = new THREE.Vector3()) {
    const a = t * Math.PI * 2, square = v => Math.sign(v) * Math.abs(v) ** 0.62; // between an ellipse and a box
    return target.set(square(Math.cos(a)) * this.lens.wide, square(Math.sin(a)) * this.lens.tall, 0);
  }
}

export function squareGlasses([ex, ey, ez], metal) {
  const group = new THREE.Group(), lens = metal ? METAL : PLASTIC;
  const frame = new THREE.MeshStandardMaterial({ color: metal || '#d9cdb4', roughness: 0.25, metalness: metal ? 0.5 : 0, transparent: !metal, opacity: metal ? 1 : 0.85 });
  const add = (geometry, x, y, z, ry = 0) => { const mesh = new THREE.Mesh(geometry, frame); mesh.position.set(x, y, z); mesh.rotation.y = ry; group.add(mesh); };
  const rim = new THREE.TubeGeometry(new Rim(lens), 64, metal ? 0.09 : 0.15, 8, true), arm = new THREE.BoxGeometry(0.2, 0.45, 10);
  for (const side of [-1, 1]) {
    add(rim, side * lens.apart, lens.drop, 0);
    add(new THREE.BoxGeometry(1.0, 0.5, 0.25), side * 6.35, 1.1, -0.1);
    add(arm, side * 6.95, 1.1, -5.1, -side * 0.1);
  }
  add(new THREE.BoxGeometry(2.3, 0.3, 0.28), 0, 0.95, 0);
  return [group, [ex, ez, 1.5 - ey]];
}
