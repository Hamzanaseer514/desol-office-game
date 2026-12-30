// The task board, the energy, reputation and money bars, and the messages.
import { $ } from 'game/hud.js';
import { clockText } from 'game/day.js';

const EVENTS = { standup: 'Standup', help: 'Help a colleague', call: 'Answer the client', net: 'Restart the router', meeting: 'Team meeting' };

function row(title, due, tone) {
  const li = document.createElement('li'), name = document.createElement('span'), when = document.createElement('small');
  name.textContent = title; when.textContent = due; li.className = tone; li.append(name, when);
  return li;
}
const left = (due, now) => due === null ? 'now' : now > due ? 'overdue' : `${clockText(due)} · ${Math.ceil(due - now)} min`;
const tone = (due, now) => due === null || now > due - 30 ? 'urgent' : '';

let drawn = '';
export function showShift(shift, now) {
  const rows = [
    ...shift.active().map(e => [EVENTS[e.id], left(e.due, now), 'event ' + tone(e.due, now)]),
    ...shift.open().sort((a, b) => a.due - b.due).map(t => [(t.kind === 'bug' ? 'Bug: ' : '') + t.project.id, left(t.due, now), tone(t.due, now)]),
  ];
  const key = JSON.stringify(rows);
  if (key !== drawn) {
    drawn = key;
    $('tasks').replaceChildren(...(rows.length ? rows.map(r => row(...r)) : [row('Nothing waiting', '', 'empty')]));
  }
  for (const [id, value] of [['energy', shift.energy], ['reputation', shift.reputation]]) {
    $(id + '-bar').style.width = value + '%'; $(id + '-value').textContent = Math.round(value);
    $(id + '-bar').classList.toggle('low', value < 30);
  }
  $('earned').textContent = `Rs ${shift.earned.toLocaleString('en-US')}`;
}

export function toast(text, kind = 'info') {
  const box = document.createElement('div'); box.className = 'toast ' + kind; box.textContent = text;
  $('toasts').append(box);
  while ($('toasts').children.length > 3) $('toasts').firstChild.remove();
  setTimeout(() => box.remove(), 5500);
}
