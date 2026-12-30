// The mobile phone he holds: a slim smartphone, 7.2 x 15 cm, screen on the -z face.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'vendor/RoundedBoxGeometry.js';

const WIDTH = 0.072, HEIGHT = 0.15, DEPTH = 0.009;

function screenTexture() {
  const c = document.createElement('canvas'); c.width = 144; c.height = 312;
  const g = c.getContext('2d'), fill = g.createLinearGradient(0, 0, 0, 312);
  fill.addColorStop(0, '#20406e'); fill.addColorStop(1, '#0b1424'); g.fillStyle = fill; g.fillRect(0, 0, 144, 312);
  g.fillStyle = '#dbe6f7'; g.beginPath(); g.arc(72, 92, 30, 0, 7); g.fill();
  g.textAlign = 'center'; g.font = '600 17px Segoe UI, sans-serif'; g.fillStyle = '#fff'; g.fillText('Desol Int.', 72, 152);
  for (const [x, colour] of [[40, '#e5484d'], [104, '#30a46c']]) { g.fillStyle = colour; g.beginPath(); g.arc(x, 260, 18, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function makePhoneModel() {
  const phone = new THREE.Group();
  const frame = new THREE.MeshStandardMaterial({ color: '#8d9199', metalness: 0.9, roughness: 0.3 });
  const back = new THREE.MeshStandardMaterial({ color: '#1b1d22', metalness: 0.4, roughness: 0.25 });
  phone.add(new THREE.Mesh(new RoundedBoxGeometry(WIDTH, HEIGHT, DEPTH, 3, 0.004), [frame, frame, frame, frame, back, back]));
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(WIDTH - 0.006, HEIGHT - 0.008), new THREE.MeshBasicMaterial({ map: screenTexture() }));
  screen.position.z = -DEPTH / 2 - 0.0003; screen.rotation.y = Math.PI; phone.add(screen);
  // camera bumps on the back
  const lens = new THREE.MeshStandardMaterial({ color: '#05070a', metalness: 0.6, roughness: 0.1 });
  for (const y of [0.056, 0.036]) {
    const bump = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.003, 20), lens);
    bump.rotation.x = Math.PI / 2; bump.position.set(-0.018, y, DEPTH / 2 + 0.001); phone.add(bump);
  }
  return phone;
}
