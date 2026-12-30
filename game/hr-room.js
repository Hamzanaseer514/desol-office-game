// Maria in the HR room: she works at her desk, and now and then gets up and walks about.
import { HR } from 'game/names.js';
import { makeAvatar } from 'game/avatar.js';
import { makeActor } from 'game/actor.js';
import { keyboardAt, sitSpot } from 'game/colleagues.js';

const ROOM = 'b-small';
const BESIDE = [-0.75, 1.2]; // where she gets up to, and sits down from
const STROLL = [[-0.55, 1.85], [-1.55, 1.85], [-0.6, 1.1]];
const SIT_FOR = [14, 30], PAUSE = [1.5, 4], CLOSE = 0.8;
const NEARER = 0.14; // the chair stands a little far from her desk
const between = ([a, b]) => a + Math.random() * (b - a);

export function makeHrRoom({ scene, world, nav, models, phys, sound }) {
  const seat = nav.seats.find(s => s.room === ROOM && s.kind === 'desk');
  const actor = makeActor(makeAvatar(scene, models, 'maria'), HR);
  actor.voice = 'hr';
  const solid = { here: true, x: seat.x, z: seat.z, y: 0, mode: 'sit', name: HR };
  phys?.person(solid);
  phys?.sitOn(seat, true);
  const entry = world.doors.find(d => d.id === 'A:entry');
  let state = 'sit', timer = 0, left = 0, opened = false;

  function sit() {
    const [x, z] = sitSpot(seat);
    actor.place(x + Math.sin(seat.yaw) * NEARER, z + Math.cos(seat.yaw) * NEARER, seat.yaw, true);
    actor.typing = true; actor.keys = keyboardAt(seat);
    state = 'sit'; timer = between(SIT_FOR);
  }
  const route = to => [...(nav.path(actor.x, actor.z, to[0], to[1]) || []).slice(1), to];
  const inRoom = () => world.roomAt(actor.x, actor.z)?.id === ROOM;
  sit();

  function think(dt) {
    // a scene has left her somewhere else: walk back
    if (state !== 'return' && state !== 'sit' && !inRoom()) { actor.go(route(BESIDE)); state = 'return'; }
    if (state === 'sit') {
      if ((timer -= dt) > 0) return;
      actor.place(...BESIDE, seat.yaw + Math.PI);
      state = 'stroll'; left = 2 + Math.floor(Math.random() * 2); timer = between(PAUSE);
    } else if (!actor.arrived) return;
    else if (state === 'return' || state === 'back') sit();
    else if ((timer -= dt) <= 0) {
      if (left-- > 0) { actor.go([STROLL[left % STROLL.length]]); timer = between(PAUSE); }
      else { actor.go([BESIDE]); state = 'back'; }
    }
  }

  // she opens what is shut in front of her, and shuts the front door again
  function doors() {
    for (const door of world.doors) {
      const far = Math.hypot(door.center[0] - actor.x, door.center[1] - actor.z);
      if (!actor.arrived && !door.open && !door.locked && far < 0.9) { door.open = true; opened ||= door === entry; sound.door(); }
    }
    if (opened && Math.hypot(entry.center[0] - actor.x, entry.center[1] - actor.z) > 2) { entry.open = false; opened = false; sound.door(); }
  }

  return {
    actor, solid,
    busy: false, // a scene has her
    // fetched for a scene: she is put where it starts from
    take(x, z) { actor.place(x, z, 0); state = 'out'; this.busy = true; },
    free() { this.busy = false; },
    update(dt, time, player) {
      if (!actor.avatar.root.visible) return;
      if (!this.busy) think(dt);
      doors();
      actor.update(dt, time);
      solid.mode = actor.sitting ? 'sit' : 'walk';
      // never a wall in his way
      solid.here = actor.sitting || Math.hypot(player.x - actor.x, player.z - actor.z) > CLOSE;
      solid.x = actor.x; solid.z = actor.z;
    },
    show(on) { actor.avatar.root.visible = on; solid.here = on; },
  };
}
