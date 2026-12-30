// Who sits where: each of the team once, at a desk (world position of its chair), and what they say.
import { TEAM } from 'game/team.js';

export const PLAYER_MODEL = 'ameer';

const DESKS = [
  // the player's room (employees, 1A): the sixth desk there is his own
  ['ahmadAli', 'Ahmad Ali', -3.97, -7.76, 'Morning! Standup is after your first ticket.'],
  ['waseem', 'Waseem', -2.77, -7.73, 'Have you pushed your branch yet?'],
  ['ali', 'Ali', -1.58, -7.74, 'Tip: a careful prompt names the file and says what should happen.'],
  ['ashfaq', 'Hamza Ashfaq', -3.93, -6.19, 'Chai after this one?'],
  ['muneeb', 'Muneeb', -2.78, -6.22, 'The tests were red on my side too.'],
  // the front hall, the desk beside the entry
  ['zahid', 'Ahmad Zahid', 4.97, -2.54, 'HR checks the scanner at 11 sharp.'],
  ['kabeer', 'Kabeer Ahmed', 6.12, -2.57, 'Assalam o alaikum! Aaj ka ticket mil gaya?'],
  ['tajammal', 'Tajammal', 6.52, -3.64, 'Assalam o alaikum! Kaam kaisa chal raha hai?'],
  // the hall of the other office, the desk beside Hussam
  ['saliha', 'Mam Saliha', 1.09, 1.74, ''], // she has her own talk: saliha.js
];

export const STAFF = DESKS.map(([key, name, x, z, line]) => ({ key, model: key, name, x, z, line, title: TEAM[key].title }));
