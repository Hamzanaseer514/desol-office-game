// "Go!": the character walks to the next place by himself and does what is needed there.
const NEAR = 0.2;

export function makeAutowalk(walk, head, world, nav, sound) {
  let route = null, goal = null, arrived = null, from = [0, 0], still = 0;
  // only lets go of the key it was holding itself, never one the player is pressing
  const stop = () => { if (route) walk.keys.delete('KeyW'); route = goal = arrived = null; };
  return {
    get active() { return !!route; },
    stop,
    // to = [x, z]
    go(to, done) {
      const P = head.position, path = nav.path(P.x, P.z, to[0], to[1]);
      route = [...(path || []).slice(1), to]; goal = to; arrived = done; still = 0;
    },
    update(dt) {
      if (!route) return;
      const P = head.position;
      // held up by something (a chair, a person): find another way round it
      if (Math.hypot(P.x - from[0], P.z - from[1]) > 0.25) { from = [P.x, P.z]; still = 0; } else if ((still += dt) > 1.2) {
        const ahead = [P.x - Math.sin(walk.yaw) * 0.5, P.z - Math.cos(walk.yaw) * 0.5];
        const path = nav.path(P.x, P.z, goal[0], goal[1], [ahead]);
        route = [...(path || []).slice(1), goal]; still = 0;
      }
      const [x, z] = route[0], distance = Math.hypot(x - P.x, z - P.z);
      if (distance < NEAR) {
        route.shift();
        if (!route.length) { const done = arrived; stop(); done?.(); }
        return;
      }
      for (const door of world.doors) {
        if (!door.open && !door.locked && Math.hypot(door.center[0] - P.x, door.center[1] - P.z) < 1.1
          && Math.hypot(door.center[0] - goal[0], door.center[1] - goal[1]) < Math.hypot(P.x - goal[0], P.z - goal[1]) + 0.4) {
          if (door.thumb?.needs(P.x)) { door.thumb.start(); return; }
          door.open = true; sound.door();
        }
      }
      const yaw = Math.atan2(-(x - P.x), -(z - P.z));
      const turn = Math.atan2(Math.sin(yaw - walk.yaw), Math.cos(yaw - walk.yaw));
      walk.yaw += turn * Math.min(1, dt * 8);
      walk.pitch += (-0.12 - walk.pitch) * Math.min(1, dt * 4);
      if (Math.abs(turn) < 0.6) walk.keys.add('KeyW'); else walk.keys.delete('KeyW');
    },
  };
}
