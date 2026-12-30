// What to ask Hassan bhai: buttons, number keys, or his own words.
import { $ } from 'game/hud.js';
import { understand } from 'game/boys-lines.js';

const CHOICES = [['chai', 'Chai bana dein'], ['food', 'Khane mein kya hai?'], ['water', 'Paani la dein'], ['ahmad', 'Ahmad bhai kahan hain?'], ['mood', 'Kya haal hai?'], ['bye', 'Bas, shukriya']];

// onAsk(id, typed) returns true if the talk goes on; onClose() runs when it is over
export function makeAskPanel(onAsk, onClose) {
  const panel = $('ask-boy'), field = $('ask-text');
  const close = () => { if (panel.hidden) return; panel.hidden = true; field.value = ''; document.activeElement?.blur(); onClose(); };
  const ask = (id, typed) => { if (!onAsk(id, typed)) close(); };
  $('ask-choices').replaceChildren(...CHOICES.map(([id, label], i) => {
    const b = document.createElement('button'), key = document.createElement('kbd');
    key.textContent = i + 1; b.append(key, label); b.onclick = () => { b.blur(); ask(id); };
    return b;
  }));
  $('ask-form').onsubmit = e => {
    e.preventDefault();
    const typed = field.value.trim(); field.value = '';
    if (typed) ask(understand(typed), typed);
  };
  addEventListener('keydown', e => {
    if (panel.hidden) return;
    if (e.code === 'Escape') { e.stopImmediatePropagation(); ask('bye'); return; }
    if (e.target === field) return;
    const choice = CHOICES[(/^(?:Digit|Numpad)(\d)$/.exec(e.code)?.[1] || 0) - 1];
    if (choice) { e.stopImmediatePropagation(); if (!e.repeat) ask(choice[0]); }
  }, true);
  return { get open() { return !panel.hidden; }, show() { panel.hidden = false; }, close };
}
