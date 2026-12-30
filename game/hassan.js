// Hassan bhai (office support): about in both halls, the game room and the kitchen. Called, he comes,
// answers, and makes and brings chai or water.
import * as THREE from 'three';
import { makeWalker } from 'game/office-walker.js';
import { makeDrink } from 'game/drinks.js';
import { cookware, COUNTER, STOVE } from 'game/chai.js';
import { CALL, HERE, ASK, FOOD, TYPED, SERVE } from 'game/boys-lines.js';

// where he is to be found
const PLACES = { 'pehle hall': [3.4, -2.6], 'doosre hall': [3.2, 2.6], 'gaming room': [10.9, -6.3], kitchen: [-2.6, -1.75] };
const KITCHEN = [-3.3, -1.55], AT_STOVE = [-3.3, -1.08];
const STAY = [15, 35], HURRY = 1.9, CARRY = 1.45, REACH = 2, HEARD = 6, WAITS = 15, MAKING = { chai: 10, water: 3 };
const between = ([a, b]) => a + Math.random() * (b - a);

// hooks: onReady() his turn to be asked; enough() true when there is no more chai today; onDrink(kind)
export function makeHassan(ctx, talk, hooks) {
  const walker = makeWalker(ctx, 'hassan', 'Hassan bhai'), { actor } = walker, { nav, scene, sound } = ctx;
  const drinks = { chai: makeDrink(scene, 'chai'), water: makeDrink(scene, 'water') }, pans = cookware(scene);
  const hold = new THREE.Vector3(), cupAt = new THREE.Vector3(), aim = [0, 0];
  let state = 'roam', timer = between(STAY), order = null, me = null, tries = 0, left = null, sipping = null;
  let place = Object.keys(PLACES)[Math.floor(Math.random() * 4)];
  actor.place(...nav.nearest(...PLACES[place]), 0);
  pans.group.visible = false;

  const say = ([who, ...line]) => talk.say(who === 'you' ? me : actor, line);
  // a free spot by the player, in front of him and to the side, where the camera sees both
  function spotBy(player) {
    const ahead = player.yaw + Math.PI;
    for (const far of [0.95, 1.2]) for (const turn of [0.75, -0.75, 0.4, -0.4, 0, 1.2, -1.2, 1.8, -1.8, 2.5, -2.5, Math.PI]) {
      const x = player.x + Math.sin(ahead + turn) * far, z = player.z + Math.cos(ahead + turn) * far;
      if (nav.free(x, z) && !nav.wallBetween(player.x, player.z, x, z)) return [x, z];
    }
    return nav.nearest(player.x, player.z);
  }
  function goTo(player, pace) { aim[0] = player.x; aim[1] = player.z; walker.go(spotBy(player), null, pace); }
  // true once he stands by the player, wherever the player has gone meanwhile
  function reached(player, pace) {
    if (Math.hypot(aim[0] - player.x, aim[1] - player.z) > 1.2) { tries = 0; goTo(player, pace); return false; }
    if (!actor.arrived) return false;
    if (walker.from(player) > REACH && tries++ < 3) { goTo(player, pace); return false; }
    return true;
  }
  function wander() {
    const others = Object.keys(PLACES).filter(p => p !== place && !(p === 'kitchen' && hooks.kitchenBusy()));
    place = others[Math.floor(Math.random() * others.length)]; walker.go(PLACES[place]); timer = between(STAY);
  }
  function roam(rest = 2) { state = 'roam'; timer = rest; order = null; actor.reach = null; pans.group.visible = false; }
  function drink() { sipping = { kind: order, t: 0 }; drinks[order].show(false); hooks.onDrink(order); roam(3); }

  function cook(dt, near) {
    const before = timer; timer -= dt;
    const total = MAKING[order], t = total - timer, passed = at => before > total - at && timer <= total - at;
    hold.set(AT_STOVE[0] - 0.12, COUNTER + 0.12, AT_STOVE[1] + 0.42);
    if (order === 'chai') {
      pans.group.visible = true; pans.cup.position.set(STOVE.x - 0.19, COUNTER, STOVE.z); pans.spill.visible = pans.stream.visible = false;
      pans.flames.visible = t > 1.5 && t < 8; pans.liquid.visible = t > 0.8; pans.tea.visible = t > 9;
      pans.liquid.position.y = COUNTER + 0.06 + 0.04 * Math.min(1, t / 8);
      pans.liquid.material.color.set(t < 3 ? '#9fc7dd' : t < 5 ? '#6b2f16' : '#c98a52');
      pans.steam.forEach((s, i) => { const k = (t * 0.45 + i / pans.steam.length) % 1; s.visible = t > 4; s.position.set(STOVE.x, COUNTER + 0.15 + k * 0.3, STOVE.z); s.material.opacity = 0.22 * (1 - k); s.scale.setScalar(0.6 + k * 1.6); });
      hold.x += Math.sin(t * 3) * 0.05;
      if (near) { if (passed(0.6) || passed(8.4)) sound.pour(); if (passed(1.5)) sound.kettle(6); if (passed(3)) sound.rustle(); }
    } else if (near && passed(0.8)) sound.pour();
    actor.reach = { r: hold };
  }

  return {
    walker, drinks,
    get state() { return state; }, get order() { return order; },
    get cooking() { return state === 'make' || (state === 'fetch' && order === 'chai'); },
    get where() { return { 'a-hall': 'pehle hall', 'b-hall': 'doosre hall', 'c-game': 'gaming room', 'c-hall': 'lunch room', 'a-kitchen': 'kitchen' }[walker.room] || 'office'; },
    near: player => ['roam', 'offer'].includes(state) && walker.from(player) < 1.6,
    // him calling out. Returns what to put on screen
    call(player, voice) {
      me = voice;
      if (state === 'ask') return '';
      if (state === 'come') return 'Hassan bhai aa rahe hain.';
      if (state !== 'roam') { talk.hush(); say(SERVE.busy); return ''; }
      talk.hush(); say(CALL[0]); say(CALL[1]);
      const from = this.where;
      state = 'come'; tries = 0; goTo(player, HURRY);
      return `Hassan bhai ${from} se aa rahe hain.`;
    },
    // spoken to where he stands
    greet(player, voice) { me = voice; actor.route = []; actor.yaw = Math.atan2(player.x - actor.x, player.z - actor.z); state = 'come'; aim[0] = player.x; aim[1] = player.z; tries = 9; },
    // id: a button, or what was typed. True if the talk goes on
    ask(id, typed) {
      talk.hush(); talk.skip(); // answered at once
      if (typed) talk.write(me, [typed, typed]); else say(ASK[id][0]);
      if (id === 'food') { say(FOOD[new Date().getDay()]); return true; }
      if (id === 'chai' && hooks.enough()) { say(SERVE.enough); return true; }
      say(ASK[id]?.[1] || TYPED[id]);
      if (id === 'joke') talk.laugh([actor, me]);
      if (id === 'chai' || id === 'water') { order = id; state = 'wait'; timer = 1.5; return false; }
      if (id === 'bye') { roam(4); return false; }
      return true;
    },
    dismiss() { if (state === 'ask') roam(3); },
    // a game or a scene begins: he drops what he was doing with the player
    release() { if (state !== 'roam') { Object.values(drinks).forEach(d => d.show(false)); roam(1); } left = sipping = null; },
    leaveKitchen() { if (state === 'roam' && walker.room === 'a-kitchen') wander(); },
    take() { if (state === 'offer') drink(); },
    // standing by the player with something to say or give
    get attends() { return state === 'ask' || state === 'offer' || !!left && actor.arrived; },
    // where the player's hand is while he drinks, or null
    get sip() { return sipping?.hand || null; },
    show(on) { walker.show(on); if (!on) { Object.values(drinks).forEach(d => d.show(false)); pans.group.visible = false; } },

    // player: { x, z, yaw, sitting, desk: Vector3 }; ready: he can be spoken to now
    update(dt, time, player, ready) {
      if (!actor.avatar.root.visible) return;
      const near = walker.from(player) < HEARD;
      actor.glance = actor.arrived && walker.from(player) < 2.4 && state !== 'make' ? walker.look(player) : 0;
      if (state === 'roam') { if (actor.arrived && (timer -= dt) <= 0) wander(); }
      else if (state === 'come') {
        if (reached(player, HURRY) && ready) { state = 'ask'; actor.yaw = Math.atan2(player.x - actor.x, player.z - actor.z); if (!talk.busy) say(HERE[0]); hooks.onReady(); }
      } else if (state === 'wait') { if ((timer -= dt) <= 0) { state = 'fetch'; walker.go(KITCHEN, 0, HURRY); } }
      else if (state === 'fetch') { if (actor.arrived) { actor.go([AT_STOVE], 0); state = 'step'; } }
      else if (state === 'step') { if (actor.arrived) { state = 'make'; timer = MAKING[order]; } }
      else if (state === 'make') {
        cook(dt, near);
        if (timer <= 0) { pans.group.visible = false; state = 'bring'; tries = 0; goTo(player, CARRY); }
      } else if (state === 'bring') {
        if (reached(player, CARRY) && ready) {
          actor.yaw = Math.atan2(player.x - actor.x, player.z - actor.z);
          talk.hush(); say(SERVE[order]); state = 'offer'; timer = WAITS;
          if (player.sitting) { // on the desk, by the keyboard
            left = { drink: drinks[order], until: time + 40 }; left.drink.at(player.desk); sound.tick(1);
            hooks.onDrink(order); roam(3);
          }
        }
      } else if (state === 'offer' && (timer -= dt) <= 0) { if (walker.from(player) < REACH) drink(); else { state = 'bring'; tries = 0; goTo(player, CARRY); } }

      if (state === 'bring' || state === 'offer') { // carried in front of him, level
        actor.front(0.34, -0.12, 1.1, hold); actor.front(0.4, -0.12, 1.1, cupAt);
        actor.reach = { r: hold }; drinks[order].at(cupAt);
      } else if (state !== 'make') actor.reach = null;
      if (left && time > left.until) { left.drink.show(false); left = null; }
      if (sipping) {
        const s = sipping, yaw = player.yaw + Math.PI, up = Math.min(1, Math.sin(Math.min(1, s.t / 3.2) * Math.PI) * 1.7);
        if (!s.t) s.hand = new THREE.Vector3();
        if (s.t < 1 && s.t + dt >= 1) sound.sip();
        s.t += dt;
        const out = 0.36 - 0.17 * up, side = 0.14 - 0.11 * up;
        cupAt.set(player.x + Math.sin(yaw) * out - Math.cos(yaw) * side, 1.1 + 0.38 * up, player.z + Math.cos(yaw) * out + Math.sin(yaw) * side);
        drinks[s.kind].at(cupAt); s.hand.copy(cupAt).setY(cupAt.y + 0.02);
        if (s.t > 3.2) { drinks[s.kind].show(false); sipping = null; }
      }
      Object.values(drinks).forEach(d => d.update(time));
      walker.update(dt, time, player);
    },
  };
}
