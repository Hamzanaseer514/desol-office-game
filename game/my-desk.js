// The player's own desk: Office 1A, Employees room, on the right as you come in through the glass door.
import { toWorld } from 'office/scene.js';

const SPOT = { flat: 'A', x: -0.38, n: 7.35 }; // see office/layout.js

export function findMyDesk(world) {
  const [x, z] = toWorld(SPOT.flat, SPOT.x, SPOT.n);
  return world.items.find(item => item.type === 'workstation' && Math.hypot(item.x - x, item.z - z) < 0.1);
}

// its monitor is switched off in the model: put a lit picture just in front of the dark one
export function lightScreen(pen) {
  const turn = 0.12;
  pen.pic('screen', 0.522, 0.3, -0.05 + Math.sin(turn) * 0.011, 1.062, -0.12 + Math.cos(turn) * 0.011, { ry: turn, glow: true, m: 'screen' });
}
