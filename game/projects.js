// The projects on the office computer. Each one has a ticket with a real bug to get fixed.

export const PROJECTS = [
  {
    id: 'attendance-system',
    prompts: { careful: 'In attendance.js, people who arrive at 11:00 or later should be marked late, but 11:30 is marked present. Please fix it.', quick: 'People coming after 11 should be marked late, fix it.' },
    about: 'Marks who is late',
    ticket: 'People who come at 11:30 are marked "present". Anyone who arrives at 11:00 or after must be "late".',
    target: 'attendance.js',
    files: {
      'attendance.js': `// Office starts at 11:00
export function status(hour, minute) {
  if (hour > 11) {
    return 'late';
  }
  return 'present';
}
`,
      'attendance.test.js': `import { status } from './attendance.js';

test('10:59 is present', () => expect(status(10, 59)).toBe('present'));
test('11:00 is late', () => expect(status(11, 0)).toBe('late'));
test('11:30 is late', () => expect(status(11, 30)).toBe('late'));
`,
      'README.md': `# attendance-system
Face scan at the door, then status(hour, minute) decides present or late.
`,
    },
    fixed: `// Office starts at 11:00
const OFFICE_START = 11 * 60;

export function status(hour, minute) {
  if (hour * 60 + minute >= OFFICE_START) {
    return 'late';
  }
  return 'present';
}
`,
    tests: ['10:59 is present', '11:00 is late', '11:30 is late'],
    failing: [1, 2],
    words: { problem: /late|present|11|attendance|time/i, expected: /should|must|after|>=|at or|expected|mark/i },
    reason: 'The check was `hour > 11`, so 11:00 to 11:59 counted as present. It now compares minutes since midnight.',
  },
  {
    id: 'hr-caller',
    prompts: { careful: 'In calls.js, HR calls everyone. It should only call people who have not scanned. Please fix it.', quick: 'HR should not call people who scanned, fix it.' },
    about: 'Calls people who are absent',
    ticket: 'HR calls everyone at 11:00, even people who already scanned in. Only people without a scan should get a call.',
    target: 'calls.js',
    files: {
      'calls.js': `// Who does HR need to call at 11:00?
export function peopleToCall(staff) {
  return staff.map(person => person.name);
}
`,
      'calls.test.js': `import { peopleToCall } from './calls.js';

const staff = [{ name: 'Sara', scanned: true }, { name: 'Ali', scanned: false }];

test('calls the absent person', () => expect(peopleToCall(staff)).toContain('Ali'));
test('does not call who scanned', () => expect(peopleToCall(staff)).not.toContain('Sara'));
`,
      'README.md': `# hr-caller
Runs at 11:00 and returns the names HR has to phone.
`,
    },
    fixed: `// Who does HR need to call at 11:00?
export function peopleToCall(staff) {
  return staff
    .filter(person => !person.scanned)
    .map(person => person.name);
}
`,
    tests: ['calls the absent person', 'does not call who scanned'],
    failing: [1],
    words: { problem: /call|hr|scan|absent|everyone|filter/i, expected: /should|must|only|not|skip|without|filter/i },
    reason: 'Nothing was filtered. Now only people with `scanned: false` are returned.',
  },
  {
    id: 'chai-counter',
    prompts: { careful: 'In bill.js the chai total is wrong. It should add up the cups of each order. Please fix it.', quick: 'The chai total should count cups, fix it.' },
    about: 'Splits the tea bill',
    ticket: 'The chai bill is wrong: the total ignores how many cups each person had.',
    target: 'bill.js',
    files: {
      'bill.js': `const CUP_PRICE = 60;

export function total(orders) {
  return orders.length * CUP_PRICE;
}
`,
      'bill.test.js': `import { total } from './bill.js';

test('one cup', () => expect(total([{ cups: 1 }])).toBe(60));
test('three cups for one person', () => expect(total([{ cups: 3 }])).toBe(180));
`,
      'README.md': `# chai-counter
Every order looks like { name, cups }.
`,
    },
    fixed: `const CUP_PRICE = 60;

export function total(orders) {
  const cups = orders.reduce((sum, order) => sum + order.cups, 0);
  return cups * CUP_PRICE;
}
`,
    tests: ['one cup', 'three cups for one person'],
    failing: [1],
    words: { problem: /cup|bill|total|chai|price/i, expected: /should|must|count|sum|each|multiply|add/i },
    reason: 'It counted people, not cups. It now adds up `order.cups` first.',
  },
  {
    id: 'leave-tracker',
    prompts: { careful: 'In leave.js the remaining leave goes below zero. It should never be less than 0. Please fix it.', quick: 'Days remaining should never be negative, fix it.' },
    about: 'Counts leave days',
    ticket: 'Someone who took too many days sees "-3 leaves left". The number must never go below zero.',
    target: 'leave.js',
    files: {
      'leave.js': `const YEARLY = 14;

export function left(taken) {
  return YEARLY - taken;
}
`,
      'leave.test.js': `import { left } from './leave.js';

test('some days left', () => expect(left(4)).toBe(10));
test('never below zero', () => expect(left(17)).toBe(0));
`,
      'README.md': `# leave-tracker
Everybody gets 14 days a year.
`,
    },
    fixed: `const YEARLY = 14;

export function left(taken) {
  return Math.max(0, YEARLY - taken);
}
`,
    tests: ['some days left', 'never below zero'],
    failing: [1],
    words: { problem: /leave|zero|negative|below|days/i, expected: /should|must|never|not|max|fix/i },
    reason: 'Nothing stopped the result going negative. It is now limited to 0 with `Math.max`.',
  },
  {
    id: 'meeting-room',
    prompts: { careful: 'In booking.js, a meeting that starts when another ends should be allowed, but it is rejected as a clash. Please fix it.', quick: 'Back to back meetings should not clash, fix it.' },
    about: 'Books the meeting room',
    ticket: 'A meeting from 3 to 4 cannot be booked after a meeting from 2 to 3. Back-to-back meetings must be allowed.',
    target: 'booking.js',
    files: {
      'booking.js': `export function clashes(a, b) {
  return a.start <= b.end && b.start <= a.end;
}
`,
      'booking.test.js': `import { clashes } from './booking.js';

test('overlap clashes', () => expect(clashes({ start: 2, end: 4 }, { start: 3, end: 5 })).toBe(true));
test('back to back is fine', () => expect(clashes({ start: 2, end: 3 }, { start: 3, end: 4 })).toBe(false));
`,
      'README.md': `# meeting-room
Times are hours. A meeting frees the room at its end time.
`,
    },
    fixed: `export function clashes(a, b) {
  return a.start < b.end && b.start < a.end;
}
`,
    tests: ['overlap clashes', 'back to back is fine'],
    failing: [1],
    words: { problem: /meeting|clash|book|back/i, expected: /should|must|allow|not|fix/i },
    reason: 'It used `<=`, so touching times counted as a clash. It now uses `<`.',
  },
];
