// Ahmad bhai (office support): mostly sits in the lunch room, and now and then takes a walk round it.
import { makeWalker } from 'game/office-walker.js';
import { sitSpot } from 'game/colleagues.js';
import { AHMAD } from 'game/boys-lines.js';

const CHAIR = [10.54, -4.2], STOPS = [[11.6, -2.4], [13.2, -2.8], [8.6, -3.7], [11.3, -1.2], [13.2, -5.6]];
const SIT_FOR = [40, 80], PAUSE = [3, 8];
const between = ([a, b]) => a + Math.random() * (b - a);

export function makeAhmad(ctx) {
  const walker = makeWalker(ctx, 'ahmad', 'Ahmad bhai'), { actor } = walker, { nav, phys } = ctx;
  const seat = nav.seats.filter(s => s.kind === 'cafe').sort((a, b) => Math.hypot(a.x - CHAIR[0], a.z - CHAIR[1]) - Math.hypot(b.x - CHAIR[0], b.z - CHAIR[1]))[0];
  const beside = nav.nearest(seat.x - Math.sin(seat.yaw) * 0.55, seat.z - Math.cos(seat.yaw) * 0.55);
  let state = 'sit', timer = 0, left = 0, said = 0;
  function sit() { const [x, z] = sitSpot(seat); actor.place(x, z, seat.yaw, true); state = 'sit'; timer = between(SIT_FOR); }
  phys?.sitOn(seat, true); sit();

  return {
    walker,
    near: player => walker.from(player) < 1.6,
    line: () => AHMAD[said++ % AHMAD.length],
    update(dt, time, player) {
      if (!actor.avatar.root.visible) return;
      const talking = walker.from(player) < 1.6;
      actor.glance = walker.from(player) < 2.4 && actor.arrived ? walker.look(player) : 0;
      if (actor.arrived && !talking && (timer -= dt) <= 0) {
        if (state === 'sit') { actor.place(...beside, seat.yaw); state = 'walk'; left = 2 + Math.floor(Math.random() * 2); }
        if (state === 'back') sit();
        else if (left-- > 0) { walker.go(STOPS[Math.floor(Math.random() * STOPS.length)]); timer = between(PAUSE); }
        else { walker.go(beside, seat.yaw); state = 'back'; timer = 0; }
      }
      walker.update(dt, time, player);
    },
  };
}
