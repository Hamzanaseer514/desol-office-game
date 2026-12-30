// The office is alive: Amjad (CTO) at his desk, and people who walk about.
import { turnDoors } from 'office/crowd.js';
import { makeAvatar } from 'game/avatar.js';
import { makeActor } from 'game/actor.js';
import { keyboardAt, sitSpot } from 'game/colleagues.js';
import { GREETING } from 'game/scene-lines.js';
import { makeHrRoom } from 'game/hr-room.js';
import { makeHussam } from 'game/hussam.js';
import { makeAhmad } from 'game/ahmad.js';
import { makeHassan } from 'game/hassan.js';
import { makeShafique } from 'game/shafique.js';
import { selfClosing } from 'game/self-closing.js';

export function makeAround({ scene, world, nav, models, phys, sound, talk, hassanHooks }) {
  const chair = nav.seats.filter(s => s.room === 'a-director' && s.kind === 'chair').sort((a, b) => b.x - a.x)[0];
  const amjad = makeActor(makeAvatar(scene, models, 'amjad'), 'Amjad (CTO)');
  amjad.voice = 'amjad';
  const solidFor = actor => { const solid = { here: true, x: actor.x, z: actor.z, y: 0, mode: 'walk', name: actor.name }; phys?.person(solid); return solid; };

  function seatAmjad() {
    const [x, z] = sitSpot(chair);
    phys?.sitOn(chair, true);
    amjad.place(x, z, chair.yaw, true); amjad.typing = true; amjad.keys = keyboardAt(chair);
  }
  seatAmjad();
  const amjadSolid = solidFor(amjad); amjadSolid.mode = 'sit';

  const hr = makeHrRoom({ scene, world, nav, models, phys, sound });
  const boys = { scene, world, nav, models, phys, sound }, ahmad = makeAhmad(boys), hassan = makeHassan(boys, talk, hassanHooks), shafique = makeShafique(boys, talk);
  let greeted = 0;
  const hussam = makeHussam({ scene, models, phys }), shutFrontDoors = selfClosing(world, sound);

  const route = (actor, to) => [...(nav.path(actor.x, actor.z, to[0], to[1]) || []).slice(1), to];

  return {
    amjad, hr, hussam, ahmad, hassan, shafique, seatAmjad,
    // the team as they are now, for their cards
    get people() {
      const seen = (key, actor) => ({ key, x: actor.x, z: actor.z, shown: actor.avatar.root.visible });
      return [seen('amjad', amjad), seen('hussam', hussam.actor), seen('maria', hr.actor), seen('ahmad', ahmad.walker.actor), seen('hassan', hassan.walker.actor), seen('shafique', shafique.actor)].filter(p => p.shown);
    },
    send(walker, to, face) { walker.actor.go(route(walker.actor, to), face); },
    // away while a scene borrows them
    show(on) { shafique.show(on); hr.show(on); ahmad.walker.show(on); hassan.show(on); },
    update(dt, time, player, ready) {
      hr.update(dt, time, player);
      ahmad.update(dt, time, player); hassan.update(dt, time, player, ready); shafique.update(dt, time, player);
      hussam.update(dt, time, player);
      if (ready) shutFrontDoors(dt, [player, hr.actor, hassan.walker.actor, ahmad.walker.actor, shafique.actor].filter(p => p === player || p.avatar.root.visible));
      const toAmjad = Math.atan2(player.x - amjad.x, player.z - amjad.z) - amjad.yaw;
      const angle = Math.atan2(Math.sin(toAmjad), Math.cos(toAmjad));
      const close = Math.hypot(player.x - amjad.x, player.z - amjad.z) < 2.4;
      amjad.glance = close ? Math.max(-1.1, Math.min(1.1, angle)) : 0; amjad.typing = !close;
      amjad.update(dt, time);
      turnDoors(world.doors, 0, []);
    },
    nearAmjad: (x, z) => Math.hypot(x - amjad.x, z - amjad.z) < 1.9,
    greeting: () => GREETING[greeted++ % GREETING.length],
  };
}
