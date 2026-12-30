// Camera behind the character. It comes closer instead of going through a wall or a door.
import { leafGap } from 'office/crowd.js';

const BACK = 1.75, SIDE = 0.34, UP = 0.34, GAP = 0.14, STEP = 0.05;

export function followCamera(view, head, walk, world) {
  const blocked = (x, z) => !world.roomAt(x, z)
    || world.walls.some(w => x > w.x1 - GAP && x < w.x2 + GAP && z > w.z1 - GAP && z < w.z2 + GAP)
    || world.doors.some(d => Math.hypot(d.center[0] - x, d.center[1] - z) < 1.4 && leafGap(d, x, z) < 0.1);
  let distance = BACK;
  return {
    update(dt, firstPerson) {
      const h = head.position, cp = Math.cos(walk.pitch);
      const fx = -Math.sin(walk.yaw) * cp, fy = Math.sin(walk.pitch), fz = -Math.cos(walk.yaw) * cp;
      const rx = Math.cos(walk.yaw), rz = -Math.sin(walk.yaw);
      const at = d => { const k = d / BACK; return [h.x - fx * d + rx * SIDE * k, h.y - fy * d + UP * k, h.z - fz * d + rz * SIDE * k]; };
      let free = 0;
      if (!firstPerson) for (let d = STEP; d <= BACK; d += STEP) { const [x, , z] = at(d); if (blocked(x, z)) break; free = d; }
      // come closer at once, move back softly
      distance = free < distance ? free : distance + (free - distance) * Math.min(1, dt * 4);
      const [x, y, z] = at(distance);
      view.position.set(x, Math.min(2.6, Math.max(0.5, y)), z);
      view.rotation.set(walk.pitch, walk.yaw, 0, 'YXZ');
      return distance;
    },
  };
}

// over the right shoulder of a person who sits at a desk
export function seatCamera(view, seat) {
  const fx = Math.sin(seat.yaw), fz = Math.cos(seat.yaw), rx = -fz, rz = fx;
  view.position.set(seat.x - fx * 0.7 + rx * 0.55, 1.62, seat.z - fz * 0.7 + rz * 0.55);
  view.lookAt(seat.x + fx * 0.55, 0.92, seat.z + fz * 0.55);
}
