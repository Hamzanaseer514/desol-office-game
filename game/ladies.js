// The ladies' washroom off the lobby: its door stays shut to him, and says so.
import * as THREE from 'three';

const DOOR = 'A:wc';

function sign() {
  const canvas = document.createElement('canvas'); canvas.width = 256; canvas.height = 128;
  const g = canvas.getContext('2d');
  g.fillStyle = '#7b2d5e'; g.fillRect(0, 0, 256, 128);
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = 'bold 52px sans-serif'; g.fillText('LADIES', 128, 46);
  g.font = '30px sans-serif'; g.fillText('♀ Washroom', 128, 96);
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.17), new THREE.MeshBasicMaterial({ map, toneMapped: false }));
}

export function lockLadies(world, scene, vis) {
  const door = world.doors.find(d => d.id === DOOR);
  Object.assign(door, { open: false, locked: true, note: 'Ladies washroom: andar jana mana hai' });
  door.set(0);
  // on the lobby side of the door
  const plate = sign(), [x, z] = door.center;
  plate.position.set(x, 1.9, z + 0.07);
  scene.add(plate);
  vis.tag(plate, world.roomNo(x, z + 0.3));
}
