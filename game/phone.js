// The smartphone on screen: who is calling, what is said, answer or decline.
// HR calls a late person; clients call during the day.
import { $ } from 'game/hud.js';
import { clockText } from 'game/day.js';

export const hrCall = (name, time) => ({
  from: 'Maria · HR', initials: 'MS', canDecline: false,
  lines: [
    ['HR', `Assalam o Alaikum${greet(name)}. It is ${clockText(time)} and your attendance is not marked.`],
    [name, 'Sorry! I am on my way. I am almost at the office.'],
    ['HR', 'Office starts at 11. Please scan your face at the entrance. Today will be marked late.'],
    [name, 'Okay, scanning now.'],
  ],
});

export const clientCall = (name, project) => ({
  from: 'Mr. Kareem · Client', initials: 'MK', canDecline: true,
  lines: [
    ['Mr. Kareem', `Hello${greet(name)}, I am calling about ${project}. Where are we with it?`],
    [name, 'I am working through it now. You will have it today, and I will run the tests before I send it.'],
    ['Mr. Kareem', 'Good. Please do not send it half finished.'],
    [name, 'Understood. Talk soon.'],
  ],
});

const greet = name => ' ' + name;
const RING_LIMIT = 25; // seconds before an unanswered client gives up

export function makePhone(sound) {
  let call = null, state = 'idle', ringAt = 0, started = 0, step = 0, now = 0;
  const end = outcome => {
    const done = call; call = null; state = 'idle'; sound.beep(); $('phone').hidden = true;
    done[outcome]?.();
  };
  const render = () => {
    const [who, text] = call.lines[step];
    $('phone-said').textContent = who; $('phone-text').textContent = text;
    $('phone-answer').textContent = step < call.lines.length - 1 ? 'Next  ⏎' : 'Hang up  ⏎';
    $('phone-answer').className = step < call.lines.length - 1 ? 'answer' : 'hangup';
  };
  const press = () => {
    if (state === 'ringing') {
      state = 'talking'; step = 0; started = now; sound.beep(); $('phone-decline').hidden = true; call.onAnswer?.(); render();
      return true;
    }
    if (state !== 'talking') return false;
    step += 1;
    if (step < call.lines.length) render(); else end('onDone');
    return true;
  };
  const decline = () => { if (state === 'ringing' && call.canDecline) end('onMissed'); };
  $('phone-answer').onclick = press;
  $('phone-decline').onclick = decline;

  return {
    press, decline,
    get state() { return state; },
    // next: { from, initials, lines, canDecline, onAnswer, onDone, onMissed }
    ring(next) {
      if (call) return false;
      call = next; state = 'ringing'; ringAt = 0; started = now;
      $('phone-who').textContent = next.from; $('phone-avatar').textContent = next.initials;
      $('phone-said').textContent = ''; $('phone-text').textContent = '';
      $('phone-answer').textContent = 'Answer  ⏎'; $('phone-answer').className = 'answer'; $('phone-decline').hidden = !next.canDecline;
      return true;
    },
    update(time, clock) {
      now = time;
      $('phone').hidden = !call;
      if (!call) return;
      $('phone').dataset.state = state; $('phone-clock').textContent = clockText(clock);
      const seconds = Math.floor(now - started);
      $('phone-state').textContent = state === 'ringing' ? 'Incoming call…' : `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
      if (state !== 'ringing') return;
      if (now >= ringAt) { sound.ring(); ringAt = now + 2.2; }
      if (call.canDecline && now - started > RING_LIMIT) end('onMissed');
    },
  };
}
