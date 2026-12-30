// A photo of the player's face, shown by the scanner.
import * as THREE from 'three';
import { makeAvatar } from 'game/avatar.js';
import { addLights } from 'game/lights.js';

export function takePortrait(renderer, models, id) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#07131f'); addLights(scene);
  const person = makeAvatar(scene, models, id);
  person.update(0.001, { x: 0, z: 0, yaw: 0, speed: 0, time: 0 });
  const head = person.root.getObjectByName('Bip01_Head').getWorldPosition(new THREE.Vector3());
  const camera = new THREE.PerspectiveCamera(26, 1.2, 0.05, 5);
  camera.position.set(head.x, head.y + 0.07, head.z + 1.08); camera.lookAt(head.x, head.y + 0.035, head.z);
  const picture = document.createElement('canvas'); picture.width = 360; picture.height = 300;
  renderer.setPixelRatio(1); renderer.setSize(360, 300, false);
  renderer.render(scene, camera);
  picture.getContext('2d').drawImage(renderer.domElement, 0, 0);
  return picture;
}
