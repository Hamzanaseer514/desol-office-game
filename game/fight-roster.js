// Who can be chosen in Courtyard Clash. To add someone from team.js, add one line here (the key is
// theirs in team.js), then make their picture: node tools/make-fighters.mjs
// power, speed, tough and reach are around 1. special1: forward + right punch, special2: forward + right kick.
import { TEAM } from 'game/team.js';

const f = (id, short, tag, power, speed, tough, special1, special2, more) => ({ id, short, name: TEAM[id]?.name || more.name, tag, stats: { power, speed, tough, reach: 1, special1, special2, ...more?.stats }, ...(more?.name ? { name: more.name } : {}) });

export const ROSTER = [
  f('ameer', 'Hamza', 'All-rounder', 1.04, 1.04, 1, 'thunder', 'cyclone'),
  f('muneeb', 'Muneeb', 'Kick master', 1, 1.06, 0.96, 'palm', 'axe', { stats: { reach: 1.05 } }),
  f('ashfaq', 'Ashfaq', 'Boxer', 1.06, 1.06, 0.92, 'thunder', 'flyknee'),
  f('ahmadAli', 'Ahmad Ali', 'Defender', 0.96, 0.98, 1.14, 'palm', 'cyclone'),
  f('ali', 'Syed Ali', 'Striker', 1.08, 1, 0.98, 'hammer', 'cyclone'),
  f('zahid', 'Zahid', 'Powerhouse', 1.16, 0.9, 1.08, 'hammer', 'axe'),
  f('kabeer', 'Kabeer', 'Counter fighter', 1.02, 1.02, 1.02, 'ram', 'flash'),
  f('tajammal', 'Tajammal', 'High flyer', 0.98, 1.1, 0.94, 'thunder', 'flash'),
  f('waseem', 'Waseem', 'Technician', 1, 1.05, 1, 'palm', 'flyknee'),
  f('shafique', 'Shafique', 'Speedster', 0.92, 1.15, 0.94, 'ram', 'cyclone'),
  f('hassan', 'Hassan bhai', 'Street fighter', 1.1, 0.98, 1.04, 'ram', 'flyknee'),
  f('ahmad', 'Ahmad bhai', 'Heavy hitter', 1.14, 0.92, 1.06, 'hammer', 'flash'),
  f('man3', 'Usman', 'Lounge champion', 1.08, 1.06, 1.04, 'thunder', 'flyknee', { name: 'Usman' }),
  f('man4', 'Rustam', 'Wrestler', 1.15, 0.9, 1.12, 'ram', 'axe', { name: 'Rustam' }),
  f('man1', 'Sikandar', 'Kickboxer', 0.96, 1.14, 0.94, 'palm', 'flash', { name: 'Sikandar' }),
];
export const fighterOf = id => ROSTER.find(r => r.id === id);

export const LEVELS = [['Asaan', 0.12], ['Normal', 0.45], ['Mushkil', 0.85]];
export const LADDER = 5;
// the ladder: five others, the lounge champion last
export function ladderFor(id, random = Math.random) {
  const boss = id === 'man3' ? 'zahid' : 'man3', rest = ROSTER.map(r => r.id).filter(x => x !== id && x !== boss);
  for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
  return [...rest.slice(0, LADDER - 1), boss];
}
export const levelAt = (base, step) => Math.min(1, base + step * 0.09);
