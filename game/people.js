// Who sits where: each of the team once, at a desk (world position of its chair), and what they say.
import { TEAM } from 'game/team.js';

export const PLAYER_MODEL = 'ameer';

const DESKS = [
  // the player's room (employees, 1A), from his own desk to the left; Ali's is round the end of the row
  ['muneeb', 'Muneeb', -1.58, -7.74, 'The tests were red on my side too.'],
  ['ahmadAli', 'Ahmad Ali', -2.77, -7.73, 'Morning! Standup is after your first ticket.'],
  ['ashfaq', 'Hamza Ashfaq', -3.97, -7.76, 'Chai after this one?'],
  ['ali', 'Ali', -3.93, -6.19, 'Tip: a careful prompt names the file and says what should happen.'],
  // the front hall, on the right after the entry: two side by side, and one behind each
  ['waseem', 'Waseem', 4.97, -2.54, 'Have you pushed your branch yet?'],
  ['kabeer', 'Kabeer Ahmed', 6.12, -2.57, 'Assalam o alaikum! Aaj ka ticket mil gaya?'],
  ['zahid', 'Ahmad Zahid', 5.39, -3.64, 'HR checks the scanner at 11 sharp.'],
  ['tajammal', 'Tajammal', 6.52, -3.64, 'Assalam o alaikum! Kaam kaisa chal raha hai?'],
  // the hall of the other office, the desk beside Hussam
  ['saliha', 'Mam Saliha', 1.09, 1.74, ''], // she has her own talk: saliha.js
];

export const STAFF = DESKS.map(([key, name, x, z, line]) => ({ key, model: key, name, x, z, line, title: TEAM[key].title }));
