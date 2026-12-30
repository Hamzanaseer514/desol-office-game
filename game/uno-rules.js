// The card game: match the colour or the sign, empty your hand first. Seat 0 is you. No drawing here.
export const COLOURS = ['red', 'yellow', 'green', 'blue'];
const THINK = 1.4, HAND = 7;
// cheating: how often someone hides a card, how long you have to notice, how often you are seen
const SNEAK = 0.16, NOTICE = 5, SEEN = 0.35;

function deck(random) {
  const cards = [];
  for (const colour of COLOURS) {
    for (const value of ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', 'skip', 'reverse', '+2']) {
      cards.push({ colour, value });
      if (value !== '0') cards.push({ colour, value });
    }
  }
  for (let i = 0; i < 4; i++) cards.push({ colour: null, value: 'wild' }, { colour: null, value: '+4' });
  return shuffle(cards, random);
}
function shuffle(cards, random) {
  for (let i = cards.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [cards[i], cards[j]] = [cards[j], cards[i]]; }
  return cards;
}

export function createUno(names, random = Math.random) {
  let stock = deck(random), wait = THINK, events = [];
  const hands = names.map(() => stock.splice(0, HAND));
  // the first card on the pile is a plain number
  const pile = stock.splice(stock.findIndex(c => c.colour && c.value.length === 1), 1);
  const state = { names, hands, turn: 0, way: 1, colour: pile[0].colour, winner: null, drawn: false, called: false, sneak: null, cheated: false, message: 'Your turn' };
  const top = () => pile[pile.length - 1];
  const fits = card => !card.colour || card.colour === state.colour || card.value === top().value;
  const seat = steps => ((state.turn + steps * state.way) % names.length + names.length) % names.length;

  function take(who, count) {
    for (let i = 0; i < count; i++) {
      if (!stock.length) stock = shuffle(pile.splice(0, pile.length - 1), random);
      if (stock.length) hands[who].push(stock.pop());
    }
  }
  function next(steps) {
    state.turn = seat(steps); state.drawn = false; wait = THINK;
    if (state.turn === 0) state.called = state.cheated = false;
    state.message = state.turn === 0 ? 'Your turn' : `${names[state.turn]}'s turn`;
  }
  function put(who, index, colour) {
    const [card] = hands[who].splice(index, 1);
    pile.push(card); state.colour = card.colour || colour;
    events.push({ type: 'play', who, card });
    if (hands[who].length === 1) {
      if (who === 0 && !state.called) { take(0, 2); events.push({ type: 'caught', who }); } else events.push({ type: 'uno', who });
    }
    if (!hands[who].length) { state.winner = who; state.message = who === 0 ? 'You win!' : `${names[who]} wins`; return; }
    let steps = 1;
    if (card.value === 'skip') steps = 2;
    if (card.value === 'reverse') { state.way = -state.way; if (names.length === 2) steps = 2; }
    if (card.value === '+2' || card.value === '+4') {
      const victim = seat(1);
      take(victim, card.value === '+2' ? 2 : 4); events.push({ type: 'draw', who: victim }); steps = 2;
    }
    next(steps);
  }
  const favourite = hand => COLOURS.map(c => [hand.filter(k => k.colour === c).length, c]).sort((a, b) => b[0] - a[0])[0][1];

  function think() {
    const who = state.turn, hand = hands[who];
    // hurt the next player when they are nearly out, keep wild cards for when nothing else fits
    if (!state.drawn && !state.sneak && hand.length > 2 && random() < SNEAK) {
      state.sneak = { who, card: hand.splice(Math.floor(random() * hand.length), 1)[0], left: NOTICE };
      events.push({ type: 'sneak', who });
    }
    const danger = hands[seat(1)].length < 3;
    const rank = card => (!card.colour ? 0 : 1) * 10 + (card.value.length > 1 ? (danger ? 5 : -1) : Number(card.value) / 10);
    const choice = hand.map((card, i) => ({ card, i })).filter(o => fits(o.card)).sort((a, b) => rank(b.card) - rank(a.card))[0];
    if (choice) { put(who, choice.i, favourite(hand.filter((_, i) => i !== choice.i))); return; }
    if (!state.drawn) { take(who, 1); state.drawn = true; wait = 0.8; events.push({ type: 'draw', who }); return; }
    next(1);
  }

  const mine = () => state.winner === null && state.turn === 0;
  return Object.assign(state, {
    top,
    playable: index => mine() && fits(hands[0][index]),
    // colour is only needed for wild cards
    play(index, colour) {
      if (!mine() || !fits(hands[0][index]) || (!hands[0][index].colour && !colour)) return false;
      put(0, index, colour); return true;
    },
    // draws one card; a second press passes the turn
    draw() {
      if (!mine()) return;
      if (state.drawn) { next(1); return; }
      take(0, 1); state.drawn = true; events.push({ type: 'draw', who: 0 });
      if (!fits(hands[0][hands[0].length - 1])) next(1); else state.message = 'Play it, or pass';
    },
    callUno() { if (mine() && hands[0].length === 2) state.called = true; },
    // you saw someone hide a card. A wrong accusation costs you one card
    accuse() {
      if (state.winner !== null) return;
      if (!state.sneak) { take(0, 1); events.push({ type: 'innocent', who: 0 }); return; }
      const { who, card } = state.sneak;
      state.sneak = null; hands[who].push(card); take(who, 2); events.push({ type: 'busted', who });
    },
    // you hide a card yourself, once a turn. Seen: it comes back with two more
    cheat() {
      if (!mine() || state.cheated || hands[0].length < 2) return;
      state.cheated = true;
      if (random() < SEEN) { take(0, 2); events.push({ type: 'busted', who: 0 }); return; }
      const useless = hands[0].findIndex(card => !fits(card));
      stock.unshift(...hands[0].splice(useless < 0 ? 0 : useless, 1));
      events.push({ type: 'cheated', who: 0 });
    },
    update(dt) {
      if (state.sneak && (state.sneak.left -= dt) <= 0) { stock.unshift(state.sneak.card); state.sneak = null; }
      if (state.winner === null && state.turn !== 0) { wait -= dt; if (wait <= 0) think(); }
      const out = events; events = []; return out;
    },
  });
}
