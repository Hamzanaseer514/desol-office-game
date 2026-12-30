// The front doors shut themselves once nobody is near. The left one on the landing never opens (left-door.js).
const DOORS = ['A:entry', 'C:entry'], CLEAR = 1.6, STAY = 1.5;

export function selfClosing(world, sound) {
  const doors = DOORS.map(id => ({ door: world.doors.find(d => d.id === id), clear: 0 }));
  return (dt, people) => {
    for (const d of doors) {
      const { door } = d;
      if (!door.open || people.some(p => Math.hypot(door.center[0] - p.x, door.center[1] - p.z) < CLEAR)) { d.clear = 0; continue; }
      if ((d.clear += dt) > STAY) { door.open = false; d.clear = 0; sound.door(); }
    }
  };
}
