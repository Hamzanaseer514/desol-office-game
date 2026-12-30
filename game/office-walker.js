// Someone who walks all over the office: finds the way, opens the doors, shuts the front ones behind him.
import { makeAvatar } from 'game/avatar.js';
import { makeActor } from 'game/actor.js';

const CLOSE = 0.75, FRONT = ['A:entry'];

export function makeWalker({ scene, world, nav, models, phys, sound }, key, name) {
  const actor = makeActor(makeAvatar(scene, models, key), name);
  actor.voice = actor.key = key;
  const solid = { here: true, x: 0, z: 0, y: 0, mode: 'walk', name, calm: true };
  phys?.person(solid);
  const opened = new Set(), skirt = actor.avatar.root.getObjectByName('kameez');

  function doors() {
    for (const door of world.doors) {
      const far = Math.hypot(door.center[0] - actor.x, door.center[1] - actor.z);
      if (!actor.arrived && !door.open && !door.locked && far < 0.9) { door.open = true; opened.add(door); sound.door(); }
      if (opened.has(door) && far > 1.6) { opened.delete(door); if (FRONT.includes(door.id) && door.open) { door.open = false; sound.door(); } }
    }
  }
  return {
    actor, solid,
    get room() { return world.roomAt(actor.x, actor.z)?.id; },
    // to = [x, z]; pace in metres a second
    go(to, face = null, pace = 1.25) {
      const goal = nav.free(...to) ? to : nav.nearest(...to);
      actor.pace = pace;
      actor.go([...(nav.path(actor.x, actor.z, ...goal) || []).slice(1), goal], face);
    },
    from: player => Math.hypot(player.x - actor.x, player.z - actor.z),
    look(player) {
      const to = Math.atan2(player.x - actor.x, player.z - actor.z) - actor.yaw;
      return Math.max(-1.1, Math.min(1.1, Math.atan2(Math.sin(to), Math.cos(to))));
    },
    update(dt, time, player) {
      doors(); actor.update(dt, time);
      if (skirt) skirt.visible = !actor.sitting; // it cannot bend over the chair
      solid.mode = actor.sitting ? 'sit' : 'walk'; solid.x = actor.x; solid.z = actor.z;
      solid.here = actor.avatar.root.visible && (actor.sitting || this.from(player) > CLOSE); // never a wall in his way
    },
    show(on) { actor.avatar.root.visible = on; solid.here = on; },
  };
}
