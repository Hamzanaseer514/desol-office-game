// The office has baked light; these lights are only for the people.
import * as THREE from 'three';

export function addLights(scene) {
  scene.add(new THREE.HemisphereLight('#fff6e8', '#6b5f50', 1.9));
  const sun = new THREE.DirectionalLight('#ffffff', 1.1);
  sun.position.set(2, 4, 1); scene.add(sun);
  return { hemi: scene.children.find(o => o.isHemisphereLight), sun };
}
