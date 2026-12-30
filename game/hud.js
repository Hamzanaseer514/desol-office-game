// Everything drawn on top of the 3D view, except the code editor.
import { clockText, OFFICE_START } from 'game/day.js';

export const $ = id => document.getElementById(id);
const HISTORY = 'desolGame.attendance';

let shown = '';
export function showPrompt(html) {
  if (html === shown) return;
  shown = html; $('prompt').innerHTML = html; $('prompt').hidden = !html;
}

export function showClock(day) {
  $('clock-time').textContent = clockText(day.time);
  const a = day.attendance;
  $('clock-note').textContent = a ? (a.late ? `Marked LATE at ${clockText(a.time)}` : `Present since ${clockText(a.time)}`)
    : day.time < OFFICE_START ? `${Math.ceil(OFFICE_START - day.time)} min until office time` : 'You are late!';
  $('clock').dataset.state = a ? (a.late ? 'late' : 'ok') : day.time < OFFICE_START ? '' : 'late';
}

export function showGoal(text) { if ($('goal-text').textContent !== text) $('goal-text').textContent = text; }

let noteTimer = 0;
export function say(text) {
  $('note').textContent = text; $('note').hidden = false;
  clearTimeout(noteTimer); noteTimer = setTimeout(() => { $('note').hidden = true; }, 3200);
}

export function saveAttendance(name, a) {
  const list = history(); list.unshift({ name, time: clockText(a.time), late: a.late, date: new Date().toLocaleDateString() });
  try { localStorage.setItem(HISTORY, JSON.stringify(list.slice(0, 5))); } catch { /* private window */ }
}
export function history() {
  try { return JSON.parse(localStorage.getItem(HISTORY)) || []; } catch { return []; }
}
export function showHistory() {
  const list = history(); if (!list.length) return;
  const box = $('history'); box.hidden = false; box.textContent = 'Last days: ';
  for (const r of list) { const chip = document.createElement('span'); chip.className = r.late ? 'late' : 'ok'; chip.textContent = `${r.name} ${r.time}`; box.append(chip); }
}
