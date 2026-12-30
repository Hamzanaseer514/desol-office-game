// The conversation: one person at a time, each line in turn, with a bubble over the speaker's head.
import * as THREE from 'three';
import { $ } from 'game/hud.js';
import { makeVoice } from 'game/voice.js';

const GAP = 0.25; // a breath between two lines

export function makeTalk() {
  const voice = makeVoice(), bubbles = new Map(), point = new THREE.Vector3();
  let urdu = true, clock = 0, queue = [], now = null, restUntil = 0;
  const language = $('uno-lang'), mute = $('uno-voice');

  const write = (actor, b) => {
    const who = document.createElement('small'), text = document.createElement('p');
    who.textContent = actor.name; text.textContent = b.line[urdu ? 1 : 0];
    text.dir = urdu ? 'rtl' : 'ltr'; text.className = urdu ? (b.line[3] === 'ar' ? 'arabic' : 'urdu') : '';
    b.el.replaceChildren(who, text);
    if (b.line[4]) { const meaning = document.createElement('em'); meaning.textContent = b.line[4]; b.el.append(meaning); } // said in another language
  };
  language.onclick = () => { language.blur(); urdu = !urdu; language.textContent = urdu ? 'Roman Urdu' : 'اردو'; bubbles.forEach((b, actor) => write(actor, b)); };
  mute.onclick = () => { mute.blur(); mute.textContent = voice.toggle() ? 'Voice: on' : 'Voice: off'; };
  language.textContent = 'Roman Urdu'; mute.textContent = 'Voice: on';

  function start(item) {
    item.from = clock;
    if (item.laughers) {
      if (!item.silent) voice.laugh(item.laughers.map(a => a.voice));
      item.laughers.forEach(a => { a.laughing = 1.8; });
      return;
    }
    const { actor, line } = item;
    let b = bubbles.get(actor);
    if (!b) { b = { el: document.createElement('div') }; b.el.className = 'uno-bubble'; $('talk').append(b.el); bubbles.set(actor, b); }
    b.line = line; b.item = item; b.left = 0.8; write(actor, b);
    if (!item.silent) voice.speak(actor.voice, line);
  }
  // returns a test that is true once the item has been heard
  function add(item) {
    queue.push(item);
    return () => !!item.done;
  }

  return {
    // seconds: the least time the words stay up, long enough to read
    say: (actor, line, seconds = Math.max(1.5, line[0].length / 17)) => add({ actor, line, seconds }),
    // written only: no voice, and longer on screen to be read
    write: (actor, line) => add({ actor, line, seconds: Math.max(2.5, line[0].length / 13), silent: true }),
    laugh: (laughers, silent = false) => add({ laughers, silent, seconds: 1.5 }),
    get busy() { return !!now || queue.length > 0; },
    get waiting() { return queue.length; },
    get speaker() { return now?.actor || null; },
    // on to the next thing that is waiting
    skip() { if (now) { voice.stop(); now.seconds = 0; } },
    // forget what has not been said yet
    hush() { queue.forEach(item => { item.done = true; }); queue = []; },
    clear() { this.hush(); now = null; voice.stop(); bubbles.forEach(b => b.el.remove()); bubbles.clear(); },
    update(dt, camera) {
      clock += dt; camera.updateMatrixWorld();
      if (now && clock - now.from >= now.seconds && (!voice.busy || clock - now.from >= now.seconds + 7)) { now.done = true; now = null; restUntil = clock + GAP; }
      if (!now && queue.length && clock >= restUntil) start(now = queue.shift());
      for (const [actor, b] of bubbles) {
        if (b.item.done && (b.left -= dt) <= 0) { b.el.remove(); bubbles.delete(actor); continue; }
        // over the head; kept on screen when the speaker is not in view
        point.copy(actor.headAt()).project(camera);
        const behind = point.z > 1, x = behind ? -point.x : point.x, y = behind ? -0.6 : point.y;
        b.el.style.left = `${Math.max(16, Math.min(84, (x + 1) * 50))}%`;
        b.el.style.top = `${Math.max(16, Math.min(60, (1 - y) * 50))}%`;
      }
    },
  };
}
