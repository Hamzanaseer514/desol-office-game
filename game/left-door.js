// The left door on the landing is never used in the real office: it stays shut to everyone.
const DOOR = 'B:entry', HALF = 0.55;

// before the paths are worked out, so that nobody is sent through it
export function lockLeftDoor(world) {
  const door = world.doors.find(d => d.id === DOOR), [x, z] = door.center;
  Object.assign(door, { open: false, locked: true, note: 'Ye darwaza hamesha band rehta hai, scanner wala use karein' });
  door.set(0);
  world.colliders.push({ x1: x - 0.06, x2: x + 0.06, z1: z - HALF, z2: z + HALF });
}
