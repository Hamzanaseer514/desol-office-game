// A switch plate you can see, on the wall at every board, with a lamp that shows on or off.
import * as THREE from 'three';

const ON = new THREE.Color('#2ecc71'), OFF = new THREE.Color('#e74c3c');
const flat = color => new THREE.MeshBasicMaterial({ color, toneMapped: false });

function part(w, h, d, color, x, y, z, parent) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), flat(color));
  mesh.position.set(x, y, z); parent.add(mesh);
  return mesh;
}

export function makePlate(scene, vis, board) {
  const group = new THREE.Group();
  group.position.set(board.x, board.y, board.z); group.rotation.y = board.yaw;
  part(0.19, 0.14, 0.014, '#2b2d31', 0, 0, 0.012, group);
  part(0.17, 0.12, 0.008, '#d9d7d0', 0, 0, 0.02, group);
  const rockers = [-0.035, 0.035].map(x => part(0.05, 0.072, 0.014, '#fbfaf6', x, -0.012, 0.028, group));
  const lamp = part(0.03, 0.012, 0.008, ON, 0, 0.042, 0.027, group);
  scene.add(group);
  vis.tag(group, board.roomNo);
  return {
    show(on) {
      lamp.material.color.copy(on ? ON : OFF);
      rockers.forEach(r => { r.rotation.x = on ? -0.2 : 0.2; });
    },
  };
}
