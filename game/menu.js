// The game's menus: title, main menu and its pages, and the pause screen.
// One page shows at a time. Arrows move between buttons, Enter presses, Esc goes back.
import { $ } from 'game/hud.js';
import { planList } from 'game/schedule.js';

const PARENT = { main: 'title', career: 'main', day: 'main', games: 'main', help: 'main' };
const TITLES = { title: 'Office Days', main: 'Main menu', career: 'Career', day: 'One day at work', games: 'Mini games', help: 'How to play' };

export function makeMenu() {
  let page = 'title';
  const pages = () => [...document.querySelectorAll('#setup [data-page]')];
  const buttons = () => [...document.querySelectorAll(`#setup [data-page="${page}"] button:not([hidden])`)];

  function show(next) {
    page = next;
    for (const el of pages()) el.hidden = el.dataset.page !== next;
    $('load-title').textContent = TITLES[next];
    buttons()[0]?.focus({ preventScroll: true });
  }
  for (const b of document.querySelectorAll('#setup [data-go]')) b.onclick = () => show(b.dataset.go);
  $('day-plan').replaceChildren(...planList());

  addEventListener('keydown', e => {
    if ($('load').hidden || $('setup').hidden) return;
    if (e.code === 'Escape' && PARENT[page]) { show(PARENT[page]); return; }
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.code];
    if (!step || e.target.tagName === 'INPUT') return;
    e.preventDefault();
    const list = buttons(), now = list.indexOf(document.activeElement);
    list[(now + step + list.length) % list.length]?.focus();
  });

  return { show };
}

// The in-game menu: places to go, games, tasks and the time table. The day stops while it is up.
export function makePause({ canPause, onResume }) {
  let open = false;
  const show = on => {
    open = on; $('pause').hidden = !on;
    if (on) { $('pause-plan').replaceChildren(...planList(canPause())); $('resume').focus({ preventScroll: true }); } else onResume();
  };
  $('resume').onclick = () => show(false);
  $('open-hub').onclick = () => { $('open-hub').blur(); if (canPause() !== false) { show(true); document.exitPointerLock?.(); } };
  $('to-menu').onclick = () => location.reload();
  addEventListener('keydown', e => {
    if (!['Escape', 'KeyP', 'KeyM', 'Tab'].includes(e.code)) return;
    if (e.target.tagName === 'INPUT') return;
    if (open) { e.preventDefault(); e.stopImmediatePropagation(); show(false); } else if (canPause() !== false) { e.preventDefault(); e.stopImmediatePropagation(); show(true); document.exitPointerLock?.(); }
  }, true);
  // Esc while the mouse is caught only frees the mouse: that pauses too
  document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && !open && canPause() !== false) show(true); });
  return { get open() { return open; }, close() { if (open) show(false); } };
}
