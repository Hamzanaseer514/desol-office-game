// A cup of chai and a glass of water that people carry, set down and drink.
import * as THREE from 'three';
import { material, mesh } from 'game/game-kit.js';

export function makeDrink(scene, kind) {
  const group = new THREE.Group(), chai = kind === 'chai'; group.visible = false; scene.add(group);
  const china = chai ? material('#e9e6df', { side: THREE.DoubleSide, roughness: 0.3 }) : material('#dff1f7', { side: THREE.DoubleSide, roughness: 0.05, transparent: true, opacity: 0.45 });
  const tall = chai ? 0.08 : 0.12;
  mesh(new THREE.CylinderGeometry(chai ? 0.043 : 0.036, chai ? 0.035 : 0.03, tall, 24, 1, true), china, group, 0, tall / 2, 0);
  mesh(new THREE.CircleGeometry(0.033, 20).rotateX(-Math.PI / 2), china, group, 0, 0.003, 0);
  if (chai) mesh(new THREE.TorusGeometry(0.024, 0.007, 8, 18), china, group, -0.05, 0.042, 0);
  mesh(new THREE.CylinderGeometry(chai ? 0.038 : 0.033, 0.032, chai ? 0.006 : 0.085, 24), material(chai ? '#c98a52' : '#9fc7dd', { roughness: 0.2, transparent: !chai, opacity: chai ? 1 : 0.6 }), group, 0, chai ? 0.066 : 0.047, 0);
  const steam = !chai ? [] : [0, 1, 2].map(() => mesh(new THREE.SphereGeometry(0.014, 8, 8), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false }), group, 0, 0, 0));
  return {
    group,
    show(on) { group.visible = on; },
    at(point, tilt = 0) { group.position.copy(point); group.rotation.x = tilt; group.visible = true; },
    update(time) {
      steam.forEach((s, i) => { const t = (time * 0.4 + i / 3) % 1; s.position.set(Math.sin(i * 7 + time) * 0.02 * t, 0.08 + t * 0.2, 0); s.material.opacity = 0.2 * (1 - t); s.scale.setScalar(0.6 + t * 1.5); });
    },
  };
}
