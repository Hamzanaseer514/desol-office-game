// The office day. Change a time here and the whole game follows. Minutes after midnight.
const at = (h, m = 0) => h * 60 + m;

export const TIMES = {
  office: at(11),
  standup: at(11, 30),
  lunchFrom: at(13, 30), lunchTo: at(14, 30),
  meeting: at(15),
  chai: at(17),
  close: at(19),
};

// what is shown on the board and in the menu
export const DAY_PLAN = [
  [TIMES.office, TIMES.office, 'Office starts'],
  [TIMES.standup, TIMES.standup + 20, 'Standup'],
  [TIMES.lunchFrom, TIMES.lunchTo, 'Lunch'],
  [TIMES.meeting, TIMES.meeting + 40, 'Team meeting'],
  [TIMES.chai, TIMES.chai + 30, 'Chai break'],
  [TIMES.close, TIMES.close, 'Day ends'],
];

export const timeText = minutes => {
  const h = Math.floor(minutes / 60), m = Math.floor(minutes % 60);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};

export function planList(now = -1) {
  const items = DAY_PLAN.map(([from, to, label]) => {
    const li = document.createElement('li'), time = document.createElement('small');
    time.textContent = to > from ? `${timeText(from)} – ${timeText(to)}` : timeText(from);
    li.append(label, time);
    if (now >= from && now < Math.max(to, from + 1)) li.className = 'now';
    else if (now >= Math.max(to, from + 1)) li.className = 'past';
    return li;
  });
  return items;
}
