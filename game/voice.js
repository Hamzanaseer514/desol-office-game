// Plays the recorded Urdu voices and laughter (VOICE_CLIPS is put into the page by build.mjs).
/* global VOICE_CLIPS */
import { pick } from 'game/uno-lines.js';

const FEMALE = ['hr', 'saliha'];

export function makeVoice() {
  let on = true, current = null;
  const laughing = new Set();
  const make = (key, volume = 1) => {
    const data = VOICE_CLIPS[key];
    if (!on || !data) return null;
    const audio = new Audio('data:audio/mpeg;base64,' + data);
    audio.volume = volume;
    audio.play().catch(() => { audio.failed = true; });
    return audio;
  };
  const running = audio => !!audio && !audio.ended && !audio.error && !audio.failed;
  const stop = () => { current?.pause(); current = null; laughing.forEach(a => a.pause()); laughing.clear(); };

  return {
    get on() { return on; },
    toggle() { on = !on; if (!on) stop(); return on; },
    // someone is talking, or the laugh is not over yet
    get busy() { return running(current) || [...laughing].some(a => running(a) && a.currentTime < 1.8); },
    // line = [roman, urdu, mood]
    speak(who, line) { current = make(`${who}|${line[2]}|${line[1]}`); },
    // each in their own laugh, a moment apart; a crowd gets the giggling underneath
    laugh(people) {
      laughing.clear();
      const names = people.map(who => pick(FEMALE.includes(who) ? ['f1', 'f2', 'f3'] : ['m1', 'm2', 'm3']));
      if (people.length > 2) names.push('group');
      names.forEach((name, i) => setTimeout(() => { const a = make(`laugh|${name}`, name === 'group' ? 0.45 : 0.75); if (a) laughing.add(a); }, i * 130));
    },
    stop,
  };
}
