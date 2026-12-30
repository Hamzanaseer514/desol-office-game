// Behind the menus: the office, seen room by room with a slow drift.
import * as THREE from 'three';
import { VIEWS } from 'office/layout.js';
import { toWorld } from 'office/scene.js';

const SHOT = 9, DRIFT = 0.14; // seconds in a room, how far the camera moves towards what it looks at

export function makeMenuCamera() {
  const shots = VIEWS.map(v => {
    const at = toWorld(v.flat, v.at[0], v.at[1]), to = toWorld(v.flat, v.to[0], v.to[1]);
    return { at: new THREE.Vector3(at[0], v.at[2], at[1]), to: new THREE.Vector3(to[0], v.to[2], to[1]), fov: v.fov };
  });
  let time = 0;
  return (dt, view) => {
    time += dt;
    const shot = shots[Math.floor(time / SHOT) % shots.length], k = (time % SHOT) / SHOT;
    view.position.copy(shot.at).lerp(shot.to, k * DRIFT); view.lookAt(shot.to);
    view.fov = shot.fov; view.updateProjectionMatrix();
  };
}
