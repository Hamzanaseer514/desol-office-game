// The rules of the select screen: cursors, who has chosen, what comes next. No drawing here.
import { TILES, COLUMNS } from 'game/fight-ui.js';

const MOVES = [['KeyA', -1, 0], ['KeyD', 1, 0], ['KeyW', 0, -1], ['KeyS', 0, 1]], ARROWS = [['ArrowLeft', -1, 0], ['ArrowRight', 1, 0], ['ArrowUp', 0, -1], ['ArrowDown', 0, 1]];

// done([id, id | null]) once everybody has chosen
export function makeSelect({ onMove, onPick, done }) {
  const s = { mode: 'ladder', level: 1, stage: 'roof', cursors: [0, null], picked: [false, false], turn: 0 };
  let leaving = 0;
  const real = i => (TILES[i].id === 'random' ? Math.floor(Math.random() * (TILES.length - 1)) : i);
  function reset() { s.picked = [false, false]; s.turn = 0; s.cursors[1] = s.mode === 'duo' ? s.cursors[1] ?? 12 : null; leaving = 0; }
  function pick(player, index) {
    if (s.picked[player] || leaving) return;
    s.cursors[player] = real(index); s.picked[player] = true; onPick(player);
    if (s.mode === 'cpu' && player === 0) { s.turn = 1; s.cursors[1] = 12; onMove(); return; }
    if (s.mode === 'ladder' || s.picked[0] && s.picked[1]) leaving = 1.1;
  }
  const move = (player, dx, dy) => {
    if (s.picked[player] || leaving) return;
    const rows = Math.ceil(TILES.length / COLUMNS), i = s.cursors[player], x = (i % COLUMNS + dx + COLUMNS) % COLUMNS, y = (Math.floor(i / COLUMNS) + dy + rows) % rows;
    s.cursors[player] = Math.min(TILES.length - 1, y * COLUMNS + x); onMove();
  };
  return {
    state: s, reset,
    set(name, value) { if (leaving) return; s[name] = value; if (name === 'mode') reset(); onMove(); },
    // the mouse serves whoever has not chosen yet
    hover(index) { const p = s.mode === 'duo' ? (s.picked[0] ? 1 : 0) : s.turn; if (!s.picked[p] && !leaving && s.cursors[p] !== index) { s.cursors[p] = index; onMove(); } },
    click(index) { pick(s.mode === 'duo' ? (s.picked[0] ? 1 : 0) : s.turn, index); },
    // true if Esc only takes back the last choice
    back() { if (leaving || !s.picked[0] && !s.picked[1]) return false; reset(); onMove(); return true; },
    update(dt, pressed) {
      if (leaving) { if ((leaving -= dt) <= 0) { leaving = 0; done([TILES[s.cursors[0]].id, s.cursors[1] === null ? null : TILES[s.cursors[1]].id]); } return; }
      const duo = s.mode === 'duo', a = duo ? 0 : s.turn;
      for (const [code, x, y] of MOVES) if (pressed.has(code)) move(a, x, y);
      for (const [code, x, y] of ARROWS) if (pressed.has(code)) move(duo ? 1 : a, x, y);
      if (duo) { if (pressed.has('KeyF')) pick(0, s.cursors[0]); if (pressed.has('Enter') || pressed.has('KeyJ') || pressed.has('Numpad4')) pick(1, s.cursors[1]); } else if (pressed.has('KeyJ') || pressed.has('Enter') || pressed.has('Space')) pick(a, s.cursors[a]);
    },
  };
}
