// Mam Saliha (Associate HR): asked for leads and prospects, she fills in the sheet on her monitor.
import * as THREE from 'three';
import { makeLeadsSheet, ROWS } from 'game/leads-sheet.js';
import { SALIHA_TALK as LINES } from 'game/chat-lines.js';

const TALK = 1.35, EACH_ROW = 1.7, HEARD = 6;

// person: she, as one of the staff. onDone(): the sheet is ready
export function makeSaliha(ctx, person, talk, onDone) {
  const speaker = { name: person.name, voice: 'saliha', laughing: 0, headAt: () => new THREE.Vector3(person.x, 1.42, person.z) };
  const desk = person.keys, sheet = makeLeadsSheet(ctx, desk.x + Math.sin(person.yaw) * 0.25, desk.z + Math.cos(person.yaw) * 0.25);
  let me = null, rows = 0, timer = 0, busy = false;
  const say = ([who, ...line]) => talk.say(who === 'you' ? me : speaker, line);
  return {
    get busy() { return busy; }, get rows() { return rows; },
    far: (x, z) => Math.hypot(x - person.x, z - person.z), range: TALK,
    // voice: the player, as a speaker
    target(voice) {
      return { text: busy ? 'Mam Saliha se sheet ka poochein' : 'Mam Saliha se leads ka kahein', act: () => {
        me = voice; talk.hush();
        if (busy) { say(LINES.hurry); say(LINES.wait); return; }
        say(LINES.ask); say(LINES.yes); busy = true; rows = 0; timer = 6; sheet.fill(0); sheet.show(true);
      } };
    },
    update(dt, player) {
      person.working = busy;
      if (!busy || person.busy || (timer -= dt) > 0) return;
      timer = EACH_ROW; sheet.fill(++rows);
      if (rows < ROWS) return;
      busy = false; onDone();
      if (Math.hypot(player.x - person.x, player.z - person.z) < HEARD) say(LINES.done);
    },
  };
}
