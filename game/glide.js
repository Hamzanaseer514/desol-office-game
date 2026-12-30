// Sitting down and getting up take time: the body and the camera move there smoothly.
import * as THREE from 'three';

const ease = k => k * k * (3 - 2 * k);

export function makeGlide() {
  const position = new THREE.Vector3(), turn = new THREE.Quaternion();
  let k = 1, seconds = 1, from = [0, 0];

  return {
    get active() { return k < 1; },
    // view = the camera as it is now, body = [x, z] where he stands or sits now
    start(view, body, time) { position.copy(view.position); turn.copy(view.quaternion); from = [...body]; seconds = time; k = 0; },
    stop() { k = 1; },
    update(dt) { k = Math.min(1, k + dt / seconds); },
    // [x, z] on the way to `to`
    body(to) { const e = ease(k); return [from[0] + (to[0] - from[0]) * e, from[1] + (to[1] - from[1]) * e]; },
    // blends the camera from where it was to where it should be now
    camera(view) {
      if (k >= 1) return;
      const e = ease(k);
      view.position.lerpVectors(position, view.position.clone(), e);
      view.quaternion.copy(turn.clone().slerp(view.quaternion, e));
    },
  };
}
