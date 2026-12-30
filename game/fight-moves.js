// Every move of Courtyard Clash. Times in seconds, distances in metres, damage out of 100.
// height: 'high' passes over a crouch, 'mid' beats a crouch, 'low' must be blocked crouching.
// wind / hit: how the body stands before and at the moment it lands (see fight-pose.js).
const move = (time, at, range, dmg, height, more) => ({ time, at, until: at + 0.07, range, dmg, height, width: 0.42, stun: 0.3, push: 0.12, step: 0.1, ...more });

export const MOVES = {
  // punches
  jab: move(0.34, 0.12, 1.12, 4, 'high', { next: { lp: 'jab2', rp: 'cross' }, hit: { handL: [0.02, 1.5, 0.8], twist: -0.3 } }),
  jab2: move(0.36, 0.12, 1.12, 4, 'high', { next: { rp: 'cross', lk: 'midkick' }, hit: { handL: [0.03, 1.46, 0.82], twist: -0.35 } }),
  cross: move(0.46, 0.17, 1.2, 7, 'high', { stun: 0.36, push: 0.2, step: 0.16, next: { lk: 'midkick', rk: 'roundhouse' }, hit: { handR: [0, 1.47, 0.84], twist: 0.6, lean: 0.12 } }),
  lowjab: move(0.36, 0.15, 1.05, 4, 'mid', { low: true, stun: 0.24, hit: { drop: 0.42, handL: [0.02, 0.92, 0.78], twist: -0.25, lean: 0.25 } }),
  elbow: move(0.5, 0.2, 1.0, 9, 'mid', { stun: 0.4, push: 0.24, step: 0.35, next: { rp: 'uppercut' }, wind: { handL: [0.3, 1.3, 0.05], twist: 0.4 }, hit: { handL: [-0.12, 1.36, 0.42], twist: -0.65, lean: 0.25 } }),
  uppercut: move(0.66, 0.24, 1.08, 10, 'mid', { launch: 4.3, step: 0.18, wind: { drop: 0.34, handR: [-0.16, 0.8, 0.2], twist: -0.35, lean: 0.35 }, hit: { drop: 0, handR: [-0.02, 1.86, 0.44], twist: 0.55, lean: -0.16 } }),
  // kicks
  midkick: move(0.54, 0.21, 1.34, 9, 'mid', { stun: 0.36, push: 0.3, wind: { footL: [0.05, 0.75, 0.2], lean: -0.05 }, hit: { footL: [0, 1.02, 0.92], lean: -0.3 } }),
  roundhouse: move(0.72, 0.3, 1.36, 13, 'high', { knock: 2.6, push: 0.5, width: 0.7, wind: { footR: [-0.3, 0.8, 0], twist: -0.4, lean: -0.1 }, hit: { footR: [0.04, 1.6, 0.8], twist: 0.35, lean: -0.55, roll: 0.25 } }),
  pushkick: move(0.6, 0.25, 1.45, 10, 'mid', { stun: 0.42, push: 0.95, step: 0.2, wind: { footL: [0.02, 0.95, 0.28], lean: 0.05 }, hit: { footL: [0, 1.06, 0.98], lean: -0.36 } }),
  lowkick: move(0.46, 0.19, 1.25, 6, 'low', { stun: 0.26, hit: { footL: [0, 0.3, 0.86], lean: -0.12, drop: 0.16 } }),
  sweep: move(0.84, 0.36, 1.35, 10, 'low', { knock: 1.6, width: 0.9, low: true, spin: 1, wind: { drop: 0.5 }, hit: { drop: 0.52, footR: [0, 0.14, 0.98], lean: 0.1 } }),
  // each fighter owns two of these
  thunder: move(0.86, 0.38, 1.35, 18, 'mid', { knock: 2.8, push: 1.2, step: 0.55, name: 'Thunder Straight', wind: { handR: [-0.4, 1.25, -0.3], twist: -0.8, drop: 0.14 }, hit: { handR: [0, 1.36, 0.95], twist: 0.8, lean: 0.34, drop: 0.12 } }),
  cyclone: move(0.82, 0.36, 1.4, 15, 'high', { knock: 3, push: 0.7, width: 0.95, spin: 1, step: 0.25, name: 'Cyclone Kick', wind: { footR: [-0.1, 0.6, 0.1], drop: 0.1 }, hit: { footR: [0, 1.52, 0.9], lean: -0.4 } }),
  flyknee: move(0.78, 0.32, 1.3, 14, 'mid', { launch: 4, step: 0.8, hop: 0.42, name: 'Udta Ghutna', wind: { drop: 0.25 }, hit: { footR: [-0.02, 0.62, 0.12], kneeR: 1.2, handL: [0.2, 1.2, 0.3], handR: [-0.2, 1.2, 0.3], lean: -0.1 } }),
  hammer: move(0.8, 0.37, 1.12, 16, 'mid', { slam: true, step: 0.3, name: 'Hathora', wind: { handR: [-0.12, 2.0, -0.05], twist: -0.3, lean: -0.22 }, hit: { handR: [0, 1.02, 0.72], twist: 0.5, lean: 0.5, drop: 0.16 } }),
  axe: move(0.84, 0.4, 1.3, 16, 'mid', { slam: true, step: 0.3, name: 'Axe Kick', wind: { footR: [0, 1.95, 0.5], lean: -0.5 }, hit: { footR: [0, 0.85, 0.85], lean: -0.05 } }),
  palm: move(0.7, 0.29, 1.15, 13, 'mid', { knock: 2.2, push: 1.5, step: 0.45, name: 'Double Dhakka', wind: { handL: [0.2, 1.15, 0.05], handR: [-0.2, 1.15, 0.05], drop: 0.15 }, hit: { handL: [0.1, 1.34, 0.78], handR: [-0.1, 1.34, 0.78], lean: 0.3 } }),
  flash: move(0.92, 0.27, 1.12, 14, 'mid', { launch: 4.8, hop: 0.5, name: 'Bijli Kick', wind: { drop: 0.38, lean: 0.2 }, hit: { footL: [0, 1.95, 0.5], lean: -0.95 } }),
  ram: move(0.74, 0.3, 1.1, 14, 'mid', { knock: 2.4, push: 1.1, step: 0.95, name: 'Kandha Ram', wind: { drop: 0.2, twist: 0.5 }, hit: { handL: [-0.05, 1.2, 0.3], handR: [-0.1, 1.05, 0.25], twist: -0.9, lean: 0.55, drop: 0.2 } }),
  // caught hold of: cannot be blocked standing, misses a crouch
  grab: move(0.62, 0.2, 0.95, 18, 'grab', { until: 0.28, launch: 3, push: 0.9, step: 0.22, hit: { handL: [0.16, 1.36, 0.56], handR: [-0.16, 1.36, 0.56], lean: 0.18 } }),
  // the last resort, once a round, when nearly beaten: each blow leads to the next if it lands
  rage: move(0.62, 0.34, 1.5, 6, 'mid', { armour: true, stun: 0.6, push: 0.02, step: 0.7, auto: 'rage2', wind: { drop: 0.25, handL: [0.35, 1.1, -0.1], handR: [-0.35, 1.1, -0.1], lean: -0.1 }, hit: { handR: [0, 1.3, 0.85], twist: 0.7, lean: 0.25 } }),
  rage2: move(0.3, 0.12, 1.9, 5, 'mid', { stun: 0.6, push: 0.02, step: 0.12, auto: 'rage3', hit: { handL: [0, 1.5, 0.82], twist: -0.5 } }),
  rage3: move(0.3, 0.12, 1.9, 5, 'mid', { stun: 0.6, push: 0.02, step: 0.12, auto: 'rage4', hit: { handR: [0, 1.4, 0.82], twist: 0.6 } }),
  rage4: move(0.42, 0.18, 2, 6, 'mid', { stun: 0.7, push: 0.05, step: 0.1, auto: 'rage5', hit: { footL: [0, 1.05, 0.9], lean: -0.3 } }),
  rage5: move(1.0, 0.36, 2.1, 14, 'mid', { knock: 4, push: 1.6, spin: 1, step: 0.2, wind: { drop: 0.3 }, hit: { footR: [0, 1.5, 0.92], lean: -0.45 } }),
};

// what a button does, by where the stick is held: n still, f forward, d down
export const BUTTONS = {
  n: { lp: 'jab', rp: 'cross', lk: 'midkick', rk: 'roundhouse' },
  f: { lp: 'elbow', rp: 'special1', lk: 'pushkick', rk: 'special2' },
  d: { lp: 'lowjab', rp: 'uppercut', lk: 'lowkick', rk: 'sweep' },
};
