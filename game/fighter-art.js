// Pictures of the fighters without a background, for tools/make-fighters.mjs.
import * as THREE from 'three';
import { makeFighter } from 'game/fighter.js';

const W = 420, H = 480;

export async function fighterArt(renderer, models, id) {
  const scene = new THREE.Scene(), fighter = makeFighter(scene, models, id, false);
  scene.add(new THREE.HemisphereLight('#ffffff', '#8a7f78', 2.1));
  for (const [color, power, x, y, z] of [['#fffaf2', 1.0, 0.4, 2.2, 4], ['#ffc79a', 0.8, -3, 2, -1.5], ['#a8ccff', 0.8, 3, 2, -1.5]]) { const l = new THREE.DirectionalLight(color, power); l.position.set(x, y, z); scene.add(l); }
  const still = { who: 'you', x: 0, z: 0, y: 0, vy: 0, face: 0.14, hp: 100, move: null, t: 0, stun: 0, walk: 0, dash: 0, down: 0, rise: 0 };
  for (let i = 0; i < 60; i++) fighter.update(1 / 30, still, { state: 'select', T: 0, guardUp: true });
  await new Promise(done => { setTimeout(done, 700); }); // the face picture is still being read
  const top = fighter.root.getObjectByName('Bip01_Head').getWorldPosition(new THREE.Vector3());
  const camera = new THREE.PerspectiveCamera(22, W / H, 0.05, 20); camera.position.set(top.x * 0.7, top.y - 0.12, 2.75); camera.lookAt(top.x * 0.7, top.y - 0.19, 0);
  const size = renderer.getSize(new THREE.Vector2()), ratio = renderer.getPixelRatio();
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  // over black and over white: the difference is how much shows through
  const [dark, light] = ['#000000', '#ffffff'].map(color => {
    scene.background = new THREE.Color(color); renderer.render(scene, camera);
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.drawImage(renderer.domElement, 0, 0);
    return g.getImageData(0, 0, W, H);
  });
  for (let i = 0; i < dark.data.length; i += 4) {
    const a = 1 - Math.max(0, light.data[i + 1] - dark.data[i + 1]) / 255;
    for (let k = 0; k < 3; k++) dark.data[i + k] = a > 0.02 ? Math.min(255, dark.data[i + k] / a) : 0;
    dark.data[i + 3] = a * 255;
  }
  const out = document.createElement('canvas'); out.width = W; out.height = H; out.getContext('2d').putImageData(dark, 0, 0);
  renderer.setPixelRatio(ratio); renderer.setSize(size.x, size.y, false);
  return out.toDataURL('image/webp', 0.86);
}
