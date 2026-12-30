// What is drawn over the card game: your hand and the buttons.
import { $ } from 'game/hud.js';
import { cardCanvas, INK } from 'game/uno-cards.js';
import { COLOURS } from 'game/uno-rules.js';

export function makeUnoHud(onSkip) {
  let game = null, shown = '', wild = null;
  const button = (text, act, parent) => {
    const b = document.createElement('button');
    b.textContent = text; b.onclick = () => { b.blur(); act(); }; parent.append(b);
    return b;
  };
  const skip = $('uno-skip'), draw = $('uno-draw'), call = $('uno-call'), pick = $('uno-pick');
  skip.onclick = () => { skip.blur(); onSkip(); };
  draw.onclick = () => { draw.blur(); wild = null; game?.draw(); };
  call.onclick = () => { call.blur(); game?.callUno(); };
  const catching = $('uno-catch'), hide = $('uno-cheat');
  catching.onclick = () => { catching.blur(); game?.accuse(); };
  hide.onclick = () => { hide.blur(); wild = null; game?.cheat(); };
  for (const colour of COLOURS) {
    const b = button(colour, () => { if (wild !== null) game?.play(wild, colour); wild = null; }, pick);
    b.style.background = INK[colour];
  }

  function hand() {
    const key = JSON.stringify([game.hands.map(h => h.length), game.hands[0], game.turn, game.message, game.colour, game.drawn, game.called, game.cheated, game.winner, wild]);
    if (key === shown) return;
    shown = key;
    $('uno-hand').replaceChildren(...game.hands[0].map((card, i) => {
      const b = document.createElement('button');
      b.append(cardCanvas(card)); b.disabled = !game.playable(i);
      b.setAttribute('aria-label', `${card.colour || ''} ${card.value}`);
      b.onclick = () => { b.blur(); if (card.colour) game.play(i); else wild = i; };
      return b;
    }));
    $('uno-others').textContent = game.names.slice(1).map((n, i) => `${n}: ${game.hands[i + 1].length}`).join('   ');
    $('uno-turn').textContent = game.winner !== null ? 'Round over' : game.message;
    $('uno-colour').textContent = game.colour; $('uno-colour').style.background = INK[game.colour];
    draw.textContent = game.drawn && game.turn === 0 ? 'Pass' : 'Draw a card (Space)';
    draw.disabled = game.turn !== 0 || game.winner !== null;
    call.disabled = game.turn !== 0 || game.hands[0].length !== 2 || game.called;
    call.textContent = game.called ? 'UNO called!' : 'Say UNO! (U)';
    catching.disabled = game.winner !== null;
    hide.disabled = game.turn !== 0 || game.winner !== null || game.cheated || game.hands[0].length < 2;
    pick.hidden = wild === null;
  }

  return {
    story() { game = null; shown = ''; wild = null; $('uno').hidden = false; $('uno-table').hidden = true; skip.hidden = false; },
    cards(next) { game = next; shown = ''; wild = null; $('uno-table').hidden = false; skip.hidden = true; },
    hide() { $('uno').hidden = true; game = null; },
    update() { if (game) hand(); },
  };
}
