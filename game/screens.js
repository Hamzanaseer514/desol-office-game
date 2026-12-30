// The start screen and the end-of-day screen.
import { PLAYER } from 'game/names.js';
import { $, showHistory } from 'game/hud.js';
import { STARTS, clockText } from 'game/day.js';
import { PROJECTS } from 'game/projects.js';
import { DAYS, newCareer, loadCareer, saveCareer, rankFor, arrivalTime, ticketsFor, finishDay } from 'game/career.js';

const money = n => `Rs ${n.toLocaleString('en-US')}`;
const playerName = () => $('name').value.trim().slice(0, 20) || PLAYER;

function button(id, title, note, onclick) {
  const b = document.createElement('button'), strong = document.createElement('b'), small = document.createElement('span');
  b.id = id; strong.textContent = title; small.textContent = note; b.append(strong, small); b.onclick = onclick;
  return b;
}

// begin(mode): mode = { time, career, projects }
export function showStart(begin) {
  const career = loadCareer();
  if (career) $('name').value = career.name;
  const play = () => {
    const current = career || newCareer(playerName());
    saveCareer(current);
    begin({ time: arrivalTime(), career: current, projects: ticketsFor(current, PROJECTS) });
  };
  $('career').replaceChildren(button('start-career', career ? `Continue: ${DAYS[career.day]}, week ${career.week}` : 'Start career',
    career ? `${rankFor(career.score)} · ${career.score} points` : 'Five days a week · get promoted', play));
  $('starts').replaceChildren(...STARTS.map(o => button('start-' + o.id, o.label, `${clockText(o.time)} · ${o.note}`,
    () => begin({ time: o.time, career: null, projects: ticketsFor(null, PROJECTS) }))));
  $('restart').hidden = !career;
  $('restart').onclick = () => { saveCareer(null); location.reload(); };
  showHistory();
  $('load-title').dataset.ready = '1'; $('setup').hidden = false;
}

export function showEnd(mode, attendance, report) {
  const came = !attendance ? 'Never came in' : attendance.late ? `Late by ${attendance.minutesLate} min (${clockText(attendance.time)})` : `On time (${clockText(attendance.time)})`;
  $('end-grade').textContent = report.grade; $('end-grade').dataset.grade = report.grade;
  $('end-attendance').textContent = came;
  $('end-ticket').textContent = `${report.done} of ${report.total} delivered · ${report.stars} ★`;
  $('end-reputation').textContent = `${Math.round(report.reputation)} / 100`;
  $('end-salary').textContent = `${money(report.salary)}  (day ${money(report.base)} + tickets ${money(report.bonus)}${report.fine ? ` − late fine ${money(report.fine)}` : ''})`;
  $('end-log').replaceChildren(...report.log.map(entry => {
    const li = document.createElement('li'), points = document.createElement('b');
    points.textContent = `${entry.points > 0 ? '+' : ''}${entry.points}`; points.className = entry.points < 0 ? 'late' : 'ok';
    li.append(points, entry.text); return li;
  }));
  if (mode.career) {
    const day = finishDay(mode.career, attendance || { late: true, minutesLate: 20 }, report);
    saveCareer(day.next);
    $('end-career').hidden = false;
    $('end-points').textContent = day.next ? `${day.points > 0 ? '+' : ''}${day.points} points · ${day.next.score} total · ${rankFor(day.next.score)} · ${money(day.next.money)} earned` : 'Contract ended';
    $('end-review').textContent = [day.promoted && `Promoted to ${day.promoted}!`, day.review].filter(Boolean).join(' ');
    $('again').textContent = day.next ? 'Next working day' : 'Start again';
  }
  $('end-title').textContent = report.fired ? 'You were let go' : 'End of the day';
  $('again').onclick = () => location.reload();
  $('end').hidden = false;
}
