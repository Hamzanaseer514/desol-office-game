// The fight camera: side on to the two of them, player one always on the left.
import * as THREE from 'three';

const UP = new THREE.Vector3(0, 1, 0), clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export function makeFightCamera(stage) {
  const camera = new THREE.PerspectiveCamera(36, 16 / 9, 0.05, 60);
  const mid = new THREE.Vector3(0, 0, 0), right = new THREE.Vector3(1, 0, 0), back = new THREE.Vector3(0, 0, 1), look = new THREE.Vector3();
  let far = 4, high = 1.25, aim = 1.02, angle = 0, shake = 0, turn = 0, settled = false;
  return {
    camera,
    shake(amount) { shake = Math.max(shake, amount); },
    cut() { settled = false; },
    // a, b: the fighters. shot: { ko: 0..1 closer, orbit: radians round them, focus: a fighter or null }
    update(dt, a, b, shot = {}) {
      const dx = b.x - a.x, dz = b.z - a.z, gap = Math.hypot(dx, dz), ease = settled ? 1 - Math.exp(-dt * 6) : 1;
      const wanted = Math.atan2(-dz, dx), off = Math.atan2(Math.sin(wanted - angle), Math.cos(wanted - angle));
      if (gap > 0.25) angle += off * ease;
      turn += ((shot.orbit || 0) - turn) * (settled ? 1 - Math.exp(-dt * 3) : 1);
      const at = angle + turn; right.set(Math.cos(at), 0, -Math.sin(at)); back.set(Math.sin(at), 0, Math.cos(at));
      const f = shot.focus, tx = f ? f.x : (a.x + b.x) / 2, tz = f ? f.z : (a.z + b.z) / 2;
      mid.x += (tx - mid.x) * ease; mid.z += (tz - mid.z) * ease;
      // a narrow window needs more distance to keep both in it
      const wide = Math.max(1, 1.6 / camera.aspect), air = Math.max(a.y, b.y);
      const goal = f ? 2.6 * wide : clamp(2.75 + gap * 0.95, 3.4, 7) * wide * (1 - 0.28 * (shot.ko || 0));
      far += (goal - far) * ease; high += ((f ? 1.35 : 1.22 + air * 0.25 - (shot.ko || 0) * 0.45) - high) * ease; aim += ((f ? 1.25 : 1.0 + air * 0.3) - aim) * ease;
      settled = true; shake = Math.max(0, shake - dt * 0.35);
      camera.position.copy(mid).addScaledVector(back, far); camera.position.y = high;
      look.copy(mid); look.y = aim;
      if (shake > 0) { camera.position.addScaledVector(right, (Math.random() - 0.5) * shake); camera.position.y += (Math.random() - 0.5) * shake; }
      camera.up.copy(UP); camera.lookAt(look);
      stage.light(mid, right, back);
    },
  };
}
