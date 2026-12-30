// Rules of the work shift: tickets with deadlines, energy, interruptions and what they cost.
// No drawing and no DOM. All times are office minutes after midnight.
import { clockText } from 'game/day.js';
import { TIMES } from 'game/schedule.js';

export const SHIFT_END = TIMES.close;
export const WORK = {
  careful: { minutes: 75, energy: 26, comeback: 0 },
  quick: { minutes: 30, energy: 14, comeback: 0.15 },
  lazy: { minutes: 45, energy: 20, comeback: 0.35 },
};
export const REST = {
  chai: { minutes: 10, energy: 25, uses: 3 },
  lunch: { minutes: 30, energy: 45, uses: 1, from: TIMES.lunchFrom, to: TIMES.lunchTo },
};
const PAY = { onTime: 1500, late: 500 };
const REFUND = 1000, RETURNED = -12; // a fix that breaks again costs money and trust
const BASE_SALARY = 4000, LATE_FINE = 500;

const clamp = v => Math.max(0, Math.min(100, v));

export function createShift({ projects, rng = Math.random, reputation = 60, start, late }) {
  const notes = [], log = [];
  let energy = late ? 70 : 85, earned = 0, last = start, serial = 0;
  const used = { chai: 0, lunch: 0 };

  const note = (text, tone = 'info') => notes.push({ text, tone });
  const rate = (points, why) => {
    reputation = clamp(reputation + points);
    log.push({ text: why, points });
    note(`${why}  ${points > 0 ? '+' : ''}${points} reputation`, points < 0 ? 'bad' : 'good');
  };
  const task = (project, arrives, due, kind = 'ticket') => ({ key: ++serial, project, arrives, due, kind, state: 'waiting' });

  const at = (from, spread) => Math.round(from + rng() * spread);
  const tasks = [
    task(projects[0], start, start + 150),
    task(projects[1], start + 20, Math.max(start + 200, 14 * 60)),
    task(projects[2], Math.max(start + 40, 12 * 60), 16 * 60 + 30),
    task(projects[3], Math.max(start + 60, 15 * 60 + 45), TIMES.close - 20),
  ];
  // things that pull him away from the desk
  const events = [
    { id: 'standup', at: TIMES.standup, length: 30 },
    { id: 'help', at: at(12 * 60, 30), length: 40 },
    { id: 'call', at: at(12 * 60 + 25, 30), length: 30 },
    { id: 'net', at: at(16 * 60, 20), length: null },
    { id: 'meeting', at: TIMES.meeting, length: 60 },
    // the standup does not move for somebody who comes late: it is simply missed
  ].map(e => (e.id === 'standup' ? { ...e, state: start > e.at + e.length ? 'gone' : 'waiting' } : { ...e, at: Math.max(e.at, start + 30), state: 'waiting' }));

  const EVENT_TEXT = {
    standup: 'Standup in the meeting room, now',
    help: 'A colleague is stuck and asks for your help',
    call: 'A client is calling',
    net: 'The internet is down. Restart the router in the inverter room',
    meeting: `Team meeting at ${clockText(TIMES.meeting)} in the meeting room`,
  };
  const MISSED = { standup: [-4, 'You missed the standup'], help: [-6, 'Your colleague gave up waiting'], call: [-6, 'You missed the client call'], meeting: [-10, 'You skipped the team meeting'] };

  const api = {
    get energy() { return energy; },
    get reputation() { return reputation; },
    get earned() { return earned; },
    get tired() { return energy < WORK.careful.energy; },
    open: () => tasks.filter(t => t.state === 'open'),
    active: () => events.filter(e => e.state === 'active'),
    isActive: id => events.some(e => e.id === id && e.state === 'active'),
    takeNotes: () => notes.splice(0),

    update(now) {
      const passed = Math.max(0, now - last); last = now;
      energy = clamp(energy - passed * 0.05);
      const started = [];
      for (const t of tasks) {
        if (t.state === 'waiting' && now >= t.arrives) {
          t.state = 'open';
          if (t.kind === 'bug') { earned -= REFUND; rate(RETURNED, `The client found the bug again in ${t.project.id}`); }
          note(t.kind === 'bug' ? `Fix ${t.project.id} again by ${clockText(t.due)}` : `New ticket: ${t.project.id}, due ${clockText(t.due)}`, t.kind === 'bug' ? 'bad' : 'info');
        }
        if (t.state === 'open' && !t.overdue && now > t.due) { t.overdue = true; rate(-12, `Deadline missed: ${t.project.id}`); }
      }
      for (const e of events) {
        if (e.state === 'waiting' && now >= e.at && now < SHIFT_END) { // nothing new starts after closing time
          e.state = 'active'; e.due = e.length === null ? null : now + e.length;
          note(EVENT_TEXT[e.id], e.id === 'net' ? 'bad' : 'info'); started.push(e.id);
        } else if (e.state === 'active' && e.due !== null && now > e.due) {
          e.state = 'missed'; rate(...MISSED[e.id]);
        }
      }
      return started;
    },

    // null when he can do it, else the reason why not
    // the next gathering that has not begun: work never jumps the clock past it
    upcoming: () => events.filter(e => (e.id === 'standup' || e.id === 'meeting') && e.state === 'waiting').sort((a, b) => a.at - b.at)[0] || null,
    refuses(style) {
      if (api.isActive('standup') || api.isActive('meeting')) return 'Meeting shuru ho chuki hai. Pehle meeting room chalein (5).';
      if (api.isActive('net')) return 'The internet is down. Restart the router first.';
      if (style === 'careful' && energy < WORK.careful.energy) return 'I am too tired to read all of this. Get me some chai first.';
      if (energy < WORK[style].energy) return 'I cannot focus any more. I need a break.';
      return null;
    },
    spend(style) { energy = clamp(energy - WORK[style].energy); return WORK[style].minutes; },

    submit(key, style, stars, now) {
      const t = tasks.find(x => x.key === key);
      if (!t || t.state !== 'open') return null;
      t.state = 'done'; t.stars = stars;
      const onTime = now <= t.due, pay = t.kind === 'bug' ? 0 : onTime ? PAY.onTime : PAY.late; // nobody pays twice
      earned += pay;
      if (t.kind === 'bug') rate(2, `Fixed again: ${t.project.id}`);
      else if (onTime) rate(style === 'careful' ? 10 : 5, `Delivered on time: ${t.project.id}`);
      else rate(2, `Delivered late: ${t.project.id}`);
      const risk = WORK[style].comeback + (api.tired && style !== 'careful' ? 0.2 : 0);
      const back = now + 50;
      if (t.kind === 'ticket' && back < SHIFT_END - 30 && rng() < risk) {
        t.returns = true;
        tasks.push(task(t.project, back, Math.min(back + 100, SHIFT_END), 'bug'));
      }
      return { pay, onTime };
    },

    canRest(kind, now) {
      const r = REST[kind];
      if (used[kind] >= r.uses) return kind === 'lunch' ? 'You already had lunch.' : 'No more chai today. That was three cups.';
      if (r.from && (now < r.from || now > r.to)) return `Lunch is served from ${clockText(r.from)} to ${clockText(r.to)}.`;
      return null;
    },
    // well made chai gives more, spilt chai less
    rest(kind, strength = 1) { used[kind] += 1; energy = clamp(energy + REST[kind].energy * strength); return REST[kind].minutes; },

    // returns the minutes it takes, or null if there is nothing to do
    resolve(id) {
      const e = events.find(x => x.id === id && x.state === 'active');
      if (!e) return null;
      e.state = 'done';
      if (id === 'help') { rate(6, 'You helped a colleague'); return 20; }
      if (id === 'call') { rate(5, 'You handled the client call'); return 10; }
      if (id === 'standup') { rate(4, 'You joined the standup'); return 15; }
      if (id === 'meeting') { rate(5, 'You joined the team meeting'); return 30; }
      note('Internet is back', 'good'); return 10;
    },

    // nothing left to do today
    over: now => now >= SHIFT_END || (tasks.every(t => t.state === 'done') && events.every(e => ['done', 'missed', 'gone'].includes(e.state))),

    report(minutesLate) {
      const done = tasks.filter(t => t.state === 'done'), total = tasks.filter(t => t.state !== 'waiting');
      if (minutesLate !== null && minutesLate > 0) rate(-8, `Came ${minutesLate} min late`);
      const missed = total.length - done.length;
      if (missed) rate(-3 * missed, `${missed} ticket${missed > 1 ? 's' : ''} left open`);
      const fine = minutesLate > 0 ? LATE_FINE : 0;
      const share = total.length ? done.length / total.length : 0;
      const mark = share * 60 + reputation * 0.4;
      return {
        done: done.length, total: total.length, reputation, fine, base: BASE_SALARY, bonus: earned,
        salary: BASE_SALARY + earned - fine,
        stars: done.reduce((sum, t) => sum + t.stars, 0),
        grade: mark >= 85 ? 'A' : mark >= 70 ? 'B' : mark >= 50 ? 'C' : 'D',
        fired: reputation <= 0,
        log: [...log],
      };
    },
  };
  return api;
}
