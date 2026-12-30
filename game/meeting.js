// Standup and team meeting: everyone round the table with Amjad, talking in writing.
import { SHORT } from 'game/names.js';
import { makeActor } from 'game/actor.js';
import { sitSpot } from 'game/colleagues.js';
import { STANDUP, MEETING } from 'game/scene-lines.js';

const SHOT = { at: [2.75, 2.35, 5.15], to: [5.5, 0.8, 7.35], fov: 64 };
// who takes which chair: nearest to the camera is left to him
const ORDER = ['amjad', 'you', 'hina', 'hamid', 'hr'];

export function makeMeetingGame({ scene, nav, vis, character, staff, sound, renderer, talk, around, phys }) {
  const chairs = nav.seats.filter(s => s.kind === 'meeting').sort((a, b) => b.x - a.x);
  const mates = ['muneeb', 'zahid'].map(key => staff.list.find(p => p.key === key));
  const you = makeActor(character, SHORT);
  you.voice = 'you';
  const others = mates.map((p, i) => { const actor = makeActor(p.avatar, p.name); actor.voice = i ? 'hamid' : 'hina'; return actor; });
  let cast = null, last = null, finished = false, kind = 'meeting';

  return {
    set kind(next) { kind = next; },
    get title() { return kind === 'standup' ? 'Standup' : 'Team meeting'; },
    names: ['', ''],
    hint: 'Sunte rahein · Space: agli baat · Esc: uth jayein',
    get done() { return finished; },
    begin() {
      finished = false;
      mates.forEach(p => { p.busy = true; });
      around.show(true);
      const hr = around.hr.actor;
      around.hr.busy = true;
      cast = { amjad: around.amjad, you, hina: others[0], hamid: others[1], hr };
      ORDER.forEach((who, i) => {
        const chair = chairs[i], [x, z] = sitSpot(chair);
        phys?.sitOn(chair, true);
        cast[who].place(x, z, chair.yaw, true);
      });
      for (const [who, ...line] of kind === 'standup' ? STANDUP : MEETING) last = talk.write(cast[who], line);
      last = talk.laugh(Object.values(cast), true);
    },
    end() {
      talk.clear();
      mates.forEach(p => { p.busy = false; });
      around.seatAmjad(); around.hr.busy = false;
      const [x, z] = nav.nearest(3.2, -2);
      around.hr.actor.place(x, z, 0);
    },
    update(dt, T, input, view) {
      if (input.pressed.has('Space')) talk.skip();
      // everyone looks at whoever is talking
      const speaker = talk.speaker;
      for (const actor of Object.values(cast)) {
        let turn = 0;
        if (speaker && speaker !== actor) {
          const to = Math.atan2(speaker.x - actor.x, speaker.z - actor.z) - actor.yaw;
          turn = Math.max(-1, Math.min(1, Math.atan2(Math.sin(to), Math.cos(to))));
        }
        actor.glance += (turn - actor.glance) * Math.min(1, dt * 4);
        if (actor !== around.amjad) actor.update(dt, T); // the CTO is moved along with the office
      }
      view.fov = SHOT.fov; view.position.set(...SHOT.at); view.lookAt(...SHOT.to);
      talk.update(dt, view);
      if (!finished && last()) { finished = true; sound.good(); }
    },
    render(view) { vis.showAll(); renderer.render(scene, view); return true; },
    score: () => ({ you: '', them: '', message: '', over: false }),
  };
}
