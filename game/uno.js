// UNO break: HR asks, two colleagues set the table in the café, and the four of you play.
import { HR, SHORT } from 'game/names.js';
import * as THREE from 'three';
import { turnDoors } from 'office/crowd.js';
import { makeAvatar } from 'game/avatar.js';
import { makeActor, separate } from 'game/actor.js';
import { makeTable, seatAt, TABLE } from 'game/uno-table.js';
import { story, putChair, sitDown } from 'game/uno-story.js';
import { createUno } from 'game/uno-rules.js';
import { makeUnoHud } from 'game/uno-hud.js';
import { BANTER, CHATS, pick } from 'game/uno-lines.js';

const SHOTS = {
  room: { at: [-4.45, 2.4, -5.35], to: [-1.6, 0.7, -7.0], fov: 72 },
  hall: { at: [13.9, 2.35, -0.55], to: [11.9, 0.55, -2.45], fov: 60 },
  table: { at: [13.05, 2.3, -1.55], to: [11.78, 0.55, -2.33], fov: 56 },
};
const PLAY_REACH = 0.5; // seconds the hand stays out when a card is laid
const SNEAK_TELL = 1.6, CHAT_EVERY = 7;

export function makeUnoGame({ scene, world, nav, vis, models, character, staff, seat, sound, renderer, phys, talk }) {
  const homeOf = name => {
    const person = staff.list.find(p => p.name === name && world.roomAt(p.x, p.z)?.id === seat.room);
    const home = nav.seats.filter(s => s.kind === 'desk').sort((a, b) => Math.hypot(a.x - person.x, a.z - person.z) - Math.hypot(b.x - person.x, b.z - person.z))[0];
    return { person, x: home.x, z: home.z, yaw: person.yaw, keys: person.keys };
  };
  const homes = [homeOf('Muneeb'), homeOf('Hamza Ashfaq')];
  const sana = makeAvatar(scene, models, 'maria'); sana.root.visible = false;
  const you = makeActor(character, SHORT), hr = makeActor(sana, HR);
  const hina = makeActor(homes[0].person.avatar, 'Muneeb'), hamid = makeActor(homes[1].person.avatar, 'Hamza Ashfaq');
  const actors = [you, hr, hina, hamid];
  ['you', 'hr', 'hina', 'hamid'].forEach((voice, i) => { actors[i].voice = voice; });
  const table = makeTable(scene); table.hide();

  let game = null, script = null, wait = null, camera = null, shotName = 'room', reaching = [0, 0, 0, 0], sneaking = [0, 0, 0, 0], quiet = 0, chats = [];
  const hud = makeUnoHud(() => startCards(true));
  const { say, laugh } = talk;
  // a line from the list, often with the others laughing after it. Big moments push ahead
  const joke = (actor, list, laughing = 0.6, big = false) => {
    if (big) talk.hush(); else if (talk.waiting > 1) return;
    say(actor, pick(list)); quiet = 0;
    if (Math.random() < laughing) laugh(actors.filter(a => a !== actor).sort(() => Math.random() - 0.5).slice(0, 2));
  };
  // a short talk between a few of them, ending in laughter. Each is heard once before any repeats
  const chat = () => {
    if (!chats.length) chats = [...CHATS].sort(() => Math.random() - 0.5);
    const lines = chats.pop();
    for (const [voice, ...line] of lines) say(actors.find(a => a.voice === voice), line);
    laugh(actors.filter(a => a.voice !== lines[lines.length - 1][0]));
    quiet = 0;
  };
  const shot = name => { shotName = name; };
  const openDoor = (id, open) => { const door = world.doors.find(d => d.id === id); if (door.open !== open) { door.open = open; sound.door(); } };

  function startCards(skipped) {
    script = null; shotName = 'table'; document.body.dataset.uno = 'cards';
    table.show(true);
    table.chairs.forEach((chair, i) => putChair(chair, [2, 3, 0, 1][i]));
    table.deck.visible = true;
    if (skipped) actors.forEach(sitDown);
    talk.clear(); sneaking = [0, 0, 0, 0]; quiet = 0;
    game = createUno(actors.map(a => a.name));
    table.top(game.top(), game.colour);
    hud.cards(game);
  }

  function runScript(dt) {
    if (typeof wait === 'number') { wait -= dt; if (wait > 0) return; } else if (wait && !wait()) return;
    const next = script.next(dt);
    wait = next.value ?? null;
    if (next.done) startCards(false);
  }

  function react(event) {
    const actor = actors[event.who], other = actors[(event.who + 1 + Math.floor(Math.random() * 3)) % 4];
    if (event.type === 'play') {
      table.top(event.card, game.colour); sound.tick(0.9, true); reaching[event.who] = PLAY_REACH;
      if (game.winner === event.who) {
        if (event.who === 0) sound.good(); else sound.bad();
        joke(actor, event.who === 1 ? BANTER.winHer : BANTER.win, 1, true);
        return;
      }
      const list = { '+2': BANTER.plus2, '+4': BANTER.plus4, skip: BANTER.skip, reverse: BANTER.reverse }[event.card.value];
      if (list && (event.card.value === '+4' || Math.random() < 0.65)) joke(actor, list);
    } else if (event.type === 'draw') sound.tick(0.5);
    else if (event.type === 'uno') { joke(actor, BANTER.uno, 0.3); sound.beep(); }
    else if (event.type === 'caught') { joke(hr, BANTER.caught); sound.bad(); }
    else if (event.type === 'sneak') { sneaking[event.who] = SNEAK_TELL; sound.cloth(); }
    else if (event.type === 'cheated') { sneaking[0] = SNEAK_TELL; sound.cloth(); }
    else if (event.type === 'busted') {
      // someone else points at the cheater, who has an excuse
      joke(event.who === 0 ? hr : other === actor ? you : other, BANTER.busted, 0, true);
      say(actor, pick(BANTER.excuse)); laugh(actors.filter(a => a !== actor));
      sound.bad();
    } else if (event.type === 'innocent') { joke(pick(actors.slice(1)), BANTER.innocent); sound.bad(); }
  }

  function play(dt) {
    for (const event of game.update(dt)) react(event);
    // only when nobody is talking and the game is still on
    quiet = talk.busy ? 0 : quiet + dt;
    if (quiet > CHAT_EVERY && game.winner === null) chat();
    actors.forEach((actor, i) => {
      const hold = actor.front(0.27, 0.07, 0.96), laid = actor.front(0.4, -0.05, TABLE.top + 0.09);
      reaching[i] = Math.max(0, reaching[i] - dt); sneaking[i] = Math.max(0, sneaking[i] - dt);
      // a hidden card goes under the table: watch their right hand
      const right = sneaking[i] > 0 ? actor.front(0.22, -0.2, 0.55) : reaching[i] > 0 ? laid : actor.front(0.25, -0.2, TABLE.top + 0.05);
      actor.reach = { l: hold, r: right };
      table.hold(i, hold.clone().setY(hold.y + 0.07), actor.yaw, game.hands[i].length);
    });
  }

  function clear() {
    talk.clear(); hud.hide(); table.hide(); sana.root.visible = false; game = script = null;
    delete document.body.dataset.uno;
  }

  const self = {
    title: 'UNO break', names: ['Your cards', 'Fewest left'],
    hint: 'Match colour or sign · Space draws · U says UNO · C catches a cheat · X hides a card',
    begin() {
      reaching = [0, 0, 0, 0]; wait = null; game = null;
      homes.forEach(h => { h.person.busy = true; });
      phys?.sitOn(seat);
      document.body.dataset.uno = 'story';
      hud.story();
      script = story({ you, hr, hina, hamid, table, seat, nav, say, laugh, shot, openDoor, homes, sound });
    },
    // another round at the same table
    again() { startCards(false); },
    end() {
      clear();
      openDoor('A:west-room', false); phys?.leave(seat);
      homes.forEach(h => { h.person.busy = false; });
    },
    update(dt, T, input, view) {
      camera = view;
      if (script) { if (input.pressed.has('Space')) startCards(true); else runScript(dt); }
      else {
        if (input.pressed.has('Space')) game.draw();
        if (input.pressed.has('KeyU')) game.callUno();
        if (input.pressed.has('KeyC')) game.accuse();
        if (input.pressed.has('KeyX')) game.cheat();
        play(dt);
      }
      separate(actors);
      actors.forEach(actor => actor.update(dt, T));
      turnDoors(world.doors, dt, []);
      const s = SHOTS[shotName];
      view.fov = s.fov; view.position.set(...s.at); view.lookAt(new THREE.Vector3(...s.to));
      hud.update(); talk.update(dt, view);
    },
    // the scene moves between rooms, so every room is drawn
    render(view) { vis.showAll(); renderer.render(scene, view); return true; },
    score: () => (game
      ? { you: game.hands[0].length, them: Math.min(...game.hands.slice(1).map(h => h.length)), message: game.winner !== null ? game.message : '', over: game.winner !== null }
      : { you: '', them: '', message: '', over: false }),
  };
  return self;
}
