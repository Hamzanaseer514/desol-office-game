// Hussam (COO), at the desk by the "To the moon" poster.
import { makeAvatar } from 'game/avatar.js';
import { makeActor } from 'game/actor.js';
import { keyboardAt, sitSpot } from 'game/colleagues.js';
import { HUSSAM_TALK } from 'game/chat-lines.js';

// the chair of that desk, where it stands (the office has no seat listed for it)
const SEAT = { x: 0.75, z: 0.62, yaw: Math.PI / 2, kind: 'desk' };
const NOTICE = 2.4, TALK = 1.9;

export function makeHussam({ scene, models, phys }) {
  const actor = makeActor(makeAvatar(scene, models, 'hussam'), 'Hussam (COO)');
  actor.voice = 'hussam';
  phys?.sitOn(SEAT, true);
  const [x, z] = sitSpot(SEAT);
  actor.place(x, z, SEAT.yaw, true); actor.keys = keyboardAt(SEAT);
  phys?.person({ here: true, x, z, y: 0, mode: 'sit', name: actor.name });
  let said = 0;

  return {
    actor,
    range: TALK, far: (px, pz) => Math.hypot(px - x, pz - z),
    // the next short talk: the player's line and his answer
    talk: () => HUSSAM_TALK[said++ % HUSSAM_TALK.length],
    update(dt, time, player) {
      const to = Math.atan2(player.x - x, player.z - z) - SEAT.yaw, angle = Math.atan2(Math.sin(to), Math.cos(to));
      const close = Math.hypot(player.x - x, player.z - z) < NOTICE;
      actor.glance = close ? Math.max(-1.1, Math.min(1.1, angle)) : 0; actor.typing = !close;
      actor.update(dt, time);
    },
  };
}
