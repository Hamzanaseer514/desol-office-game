// Hamza Shafique (SQA): his desk is in the room across from the meeting room, by its door. He sits there most of
// the time and gets up for a walk. Asked for a selfie he runs, until he is talked into it.
import { makeWalker } from 'game/office-walker.js';
import { keyboardAt, sitSpot } from 'game/colleagues.js';
import { SELFIE } from 'game/shafique-lines.js';

const DESK = [-1.06, 6.97], SIT_FOR = [60, 110], PAUSE = [4, 9], SETTLE = 0.7, NEAR = 1.7;
const STOPS = [[-2.4, 6.9], [1.3, 5.3], [1.6, 3.2], [5.4, 3.0], [3.4, -2.6], [8.2, -3.0]];
const HIDE = [[1.3, 5.3], [5.6, 3.0], [-3.6, 2.9], [1.6, 2.6]], RUN = 3.3, SULK = 40; // where he runs to
const between = ([a, b]) => a + Math.random() * (b - a), ease = k => k * k * (3 - 2 * k);

export function makeShafique(ctx, talk) {
  const hooks = { selfie() {} }; // hooks.selfie(): he has agreed to one
  const walker = makeWalker(ctx, 'shafique', 'Hamza Shafique'), { actor } = walker, { nav, phys } = ctx;
  const seat = nav.seats.filter(s => s.kind === 'desk').sort((a, b) => Math.hypot(a.x - DESK[0], a.z - DESK[1]) - Math.hypot(b.x - DESK[0], b.z - DESK[1]))[0];
  const chair = sitSpot(seat), keys = keyboardAt(seat);
  const beside = nav.nearest(seat.x + Math.cos(seat.yaw) * 0.62, seat.z - Math.sin(seat.yaw) * 0.62); // the open side of the chair
  let state = 'sit', timer = between(SIT_FOR), left = 0, me = null, asked = 0, running = false, face = null;
  actor.avatar.root.traverse(o => { if (o.isMesh && o.material.name === 'head') face = o; });

  const say = ([who, ...line]) => talk.say(who === 'you' ? me : actor, line);
  function sit() { actor.place(...chair, seat.yaw, true); actor.keys = keys; state = 'sit'; timer = between(SIT_FOR); }
  function getUp() { actor.sitting = actor.typing = false; actor.keys = null; state = 'up'; timer = 0; }
  // into the chair and out of it
  function slide(dt, from, to) {
    timer += dt / SETTLE; const k = ease(Math.min(1, timer));
    actor.x = from[0] + (to[0] - from[0]) * k; actor.z = from[1] + (to[1] - from[1]) * k;
    return timer >= 1;
  }
  function flee(player) {
    const far = ([x, z]) => Math.hypot(x - player.x, z - player.z);
    const to = HIDE.filter(([x, z]) => Math.hypot(x - actor.x, z - actor.z) > 1.5).sort((a, b) => far(b) - far(a))[0];
    walker.go(to, null, RUN); state = 'flee';
  }
  // the first time he always runs, the second time perhaps, the third time he gives in
  function ask(player, voice) {
    me = voice; talk.hush(); say(asked ? SELFIE.again : SELFIE.ask); asked++;
    if (asked > 2 || (asked === 2 && Math.random() < 0.5)) { say(SELFIE.yes); asked = 0; state = 'selfie'; hooks.selfie(); return; }
    say(asked === 1 ? SELFIE.no : SELFIE.noAgain);
    if (state === 'sit') { getUp(); running = true; } else flee(player);
  }
  phys?.sitOn(seat, true); sit();

  return {
    walker, actor, seat, hooks,
    get state() { return state; },
    // his selfie face, 0..1
    pose(k) { if (face?.userData.posing) face.userData.posing.value = k; },
    // the picture is taken: back to his desk
    posed() { if (state === 'selfie') { state = 'walk'; left = 0; timer = 1.5; } },
    // what can be done with him from here: { text, act } or null. voice: the player, as a speaker
    target(player, voice) {
      if (!actor.avatar.root.visible || walker.from(player) > NEAR || nav.wallBetween(player.x, player.z, actor.x, actor.z)) return null;
      if (!['sit', 'walk', 'shy'].includes(state)) return null;
      return { text: state === 'shy' ? 'Zabardasti selfie lein' : 'Aao Hamza, selfie lein', act: () => ask(player, voice) };
    },
    show(on) { walker.show(on); },
    update(dt, time, player) {
      if (!actor.avatar.root.visible) return;
      if (state === 'selfie') { walker.update(dt, time, player); return; } // selfie.js moves him
      const far = walker.from(player);
      actor.glance = actor.arrived && far < 2.4 ? walker.look(player) : 0;
      if (state === 'sit') {
        actor.typing = far > NEAR + 0.5;
        if (actor.typing && (timer -= dt) <= 0) getUp();
      } else if (state === 'up') {
        if (slide(dt * (running ? 2 : 1), chair, beside)) {
          if (running) { running = false; flee(player); } else { state = 'walk'; left = 2 + Math.floor(Math.random() * 2); timer = 0; }
        }
      } else if (state === 'flee') {
        if (actor.arrived) { state = 'shy'; timer = SULK; actor.yaw = Math.atan2(player.x - actor.x, player.z - actor.z); }
      } else if (state === 'shy') {
        if ((timer -= dt) <= 0 && far > NEAR) { asked = 0; state = 'walk'; left = 0; timer = 0; }
      } else if (state === 'walk') {
        if (actor.arrived && far > NEAR && (timer -= dt) <= 0) {
          if (left-- > 0) { walker.go(STOPS[Math.floor(Math.random() * STOPS.length)]); timer = between(PAUSE); } else { walker.go(beside, seat.yaw); state = 'back'; }
        }
      } else if (state === 'back') {
        if (actor.arrived) { state = 'down'; timer = 0; actor.yaw = seat.yaw; actor.sitting = true; }
      } else if (slide(dt, beside, chair)) sit();
      walker.update(dt, time, player);
    },
  };
}
