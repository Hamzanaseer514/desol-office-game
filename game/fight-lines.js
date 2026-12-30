// What the announcer calls out (recorded by tools/make-voices.mjs). [who, text, spoken, mood]
const call = text => ['announcer', text, text, 'excited'];
export const CALLS = {
  choose: call('Choose your fighter!'), round1: call('Round one!'), round2: call('Round two!'), final: call('Final round!'),
  fight: call('Fight!'), ko: call('K.O.!'), perfect: call('Perfect!'), time: call('Time up!'), win: call('You win!'), lose: call('You lose!'),
  one: call('Player one wins!'), two: call('Player two wins!'), champion: call('Congratulations! You are the champion!'),
};
