// Points a chain of two bones (upper arm, forearm) so that its end reaches a target.
import * as THREE from 'three';

const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), elbow = new THREE.Vector3(), along = new THREE.Vector3(), side = new THREE.Vector3();
const from = new THREE.Vector3(), to = new THREE.Vector3(), turn = new THREE.Quaternion(), world = new THREE.Quaternion(), parent = new THREE.Quaternion(), still = new THREE.Quaternion();

// turns `bone` so the line bone -> child points at `target`
export function aim(bone, child, target, weight = 1) {
  bone.updateWorldMatrix(true, true);
  bone.getWorldPosition(a); child.getWorldPosition(b);
  turn.setFromUnitVectors(from.copy(b).sub(a).normalize(), to.copy(target).sub(a).normalize());
  turn.slerp(still, 1 - weight);
  bone.getWorldQuaternion(world); bone.parent.getWorldQuaternion(parent);
  bone.quaternion.copy(parent.invert().multiply(turn).multiply(world));
  bone.updateWorldMatrix(false, true);
}

export function reach(upper, lower, end, target, pole, weight = 1) {
  upper.updateWorldMatrix(true, true);
  upper.getWorldPosition(a); lower.getWorldPosition(b); end.getWorldPosition(c);
  const l1 = a.distanceTo(b), l2 = b.distanceTo(c);
  along.copy(target).sub(a);
  const d = THREE.MathUtils.clamp(along.length(), Math.abs(l1 - l2) + 0.01, l1 + l2 - 0.005);
  along.normalize();
  side.copy(pole).sub(a).addScaledVector(along, -side.dot(along)).normalize();
  const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  elbow.copy(a).addScaledVector(along, x).addScaledVector(side, Math.sqrt(Math.max(0, l1 * l1 - x * x)));
  const bend = elbow.clone();
  aim(upper, lower, bend, weight);
  aim(lower, end, target.clone(), weight);
}
