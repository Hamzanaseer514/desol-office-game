// What the player can tell him to do, as buttons and number keys.
import { $ } from 'game/hud.js';

export const COMMANDS = [
  { id: 'desk', key: '1', label: 'Apni desk' },
  { id: 'chai', key: '2', label: 'Chai banayein', game: true },
  { id: 'lunch', key: '3', label: 'Lunch' },
  { id: 'help', key: '4', label: 'Help colleague' },
  { id: 'meeting', key: '5', label: 'Meeting' },
  { id: 'net', key: '6', label: 'Router' },
  { id: 'pingpong', key: '7', label: 'Table tennis', game: true },
  { id: 'foosball', key: '8', label: 'Foosball', game: true },
  { id: 'fight', key: '9', label: 'Fight game', game: true },
  { id: 'uno', key: '0', label: 'UNO break', game: true },
];

export function makeCommandBar(run) {
  const buttons = new Map(COMMANDS.map(c => {
    const b = document.createElement('button'), key = document.createElement('kbd');
    key.textContent = c.key; b.append(key, c.label); b.id = 'go-' + c.id;
    b.onclick = () => { b.blur(); run(c.id); };
    return [c.id, b];
  }));
  for (const group of ['work', 'games']) $('go-' + group).replaceChildren(...COMMANDS.filter(c => !!c.game === (group === 'games')).map(c => buttons.get(c.id)));
  return {
    // urgent: ids that need attention now
    mark(urgent) { for (const [id, b] of buttons) b.classList.toggle('urgent', urgent.includes(id)); },
    run(code) { const c = COMMANDS.find(x => code === 'Digit' + x.key || code === 'Numpad' + x.key); if (c) run(c.id); return !!c; },
  };
}
