// Shut the door of his room, and soon HR opens it again and tells him not to.
import { DOOR } from 'game/scene-lines.js';

const WAIT = 3.5, FROM = [1.9, -3.9], OUTSIDE = [0.6, -5.85], INSIDE = [-0.45, -5.85];

export function makeDoorScene({ world, around, talk, sound }) {
  const door = world.doors.find(d => d.id === 'A:west-room'), hr = around.hr;
  let step = 'watch', timer = 0, wasOpen = door.open, heard = null;
  const say = ([who, ...line], me) => talk.say(who === 'hr' ? hr.actor : me, line);

  function done() { step = 'watch'; hr.free(); wasOpen = door.open; }

  return {
    get active() { return step !== 'watch'; },
    stop() { if (step !== 'watch') done(); },
    // me = someone with a name, a voice and headAt(); inside = he is in his room
    update(dt, me, inside, player) {
      if (step === 'watch') {
        if (wasOpen && !door.open && inside) { step = 'wait'; timer = WAIT; }
        wasOpen = door.open;
      } else if (step === 'wait') {
        if (door.open) done();
        else if ((timer -= dt) <= 0) { step = 'come'; hr.take(...FROM); around.send(hr, OUTSIDE, -Math.PI / 2); }
      } else if (step === 'come' && hr.actor.arrived) {
        door.open = true; sound.door(); step = 'open'; timer = 1.1;
      } else if (step === 'open' && (timer -= dt) <= 0) {
        hr.actor.go([INSIDE], Math.atan2(player.x - INSIDE[0], player.z - INSIDE[1])); step = 'enter';
      } else if (step === 'enter' && hr.actor.arrived) {
        say(DOOR[0], me); say(DOOR[1], me); heard = say(DOOR[2], me); step = 'talk';
      } else if (step === 'talk' && heard()) {
        hr.actor.go([OUTSIDE]); step = 'leave';
      } else if (step === 'leave' && hr.actor.arrived) done();
    },
  };
}
