// The computer's fighter. level 0 (easy) .. 1 (hard): how fast it sees, how well it answers.
import { MOVES } from 'game/fight-moves.js';

const pick = (list, random) => list[Math.floor(random() * list.length)];

export function makeBrain(level, random = Math.random) {
  let wait = 0, plan = {}, seen = null, juggle = 0, hold = 0;
  const go = (next, seconds) => { plan = next; hold = seconds; };
  return (game, me, foe, dt) => {
    wait -= dt; hold -= dt;
    if (hold <= 0) plan = {};
    const gap = game.gap(), able = game.able(me);
    // an attack coming: once for each, decide whether to answer it
    if (foe.move && foe.move !== seen) {
      seen = foe.move;
      const m = MOVES[foe.move];
      if (gap < m.range + 0.35 && random() < 0.16 + level * 0.62) {
        if (m.height === 'low') go({ down: true }, 0.45);
        else if ((m.height === 'high' || m.height === 'grab') && random() < 0.3 * level) go({ down: true }, 0.35);
        else if (m.width < 0.6 && random() < 0.25 * level) { go({}, 0.2); return { side: random() < 0.5 ? 1 : -1 }; }
        else go({ f: -1 }, 0.5);
      }
    }
    if (!foe.move) seen = null;
    if (me.move) { // carry a string on
      const next = MOVES[me.move].next;
      return next && me.landed && random() < (0.02 + level * 0.12) ? { button: pick(Object.keys(next), random) } : {};
    }
    if (!able) return plan;
    // the other is in the air: keep them there
    if (foe.air && foe.y > 0.25 && juggle < 1 + level * 4) {
      if (gap > 1) return { f: 1 };
      if (random() < 0.1 + level * 0.3) { juggle += 1; return { button: juggle > 1 + level * 3 ? 'rk' : pick(['lp', 'rp'], random) }; }
      return {};
    }
    if (!foe.air) juggle = 0;
    if (wait > 0 || plan.f || plan.down) return plan;
    wait = 0.34 - level * 0.22 + random() * (0.3 - level * 0.16);
    if (foe.down > 0 || foe.rise > 0) { go({ f: gap > 1.5 ? 1 : gap < 1.1 ? -1 : 0 }, 0.25); return plan; }
    if (game.canRage(me) && gap < 1.7 && random() < 0.25 + level * 0.4) return { button: 'rage' };
    if (gap > 2.4) { go({ f: 1 }, 0.4); return plan; }
    if (gap > 1.35) {
      const r = random();
      if (r < 0.2 + level * 0.12) return { f: 1, button: pick(['rp', 'rk', 'lk'], random) };
      if (r < 0.86) go({ f: 1 }, 0.25); else if (r < 0.93) return { side: random() < 0.5 ? 1 : -1 }; else go({ f: -1 }, 0.3);
      return plan;
    }
    const r = random();
    if (r < 0.08 + level * 0.06 || foe.guard && r < 0.2 + level * 0.12) return { button: 'grab' };
    if (r < 0.42) return { button: pick(['lp', 'lp', 'rp', 'lk'], random) };
    if (r < 0.56) return { down: true, button: pick(['lk', 'rk', 'lp'], random) };
    if (r < 0.64 + level * 0.12) return { down: true, button: 'rp' };
    if (r < 0.86) return { f: 1, button: pick(['lp', 'rp', 'lk', 'rk'], random) };
    go(random() < 0.5 ? { f: -1 } : { down: true }, 0.3 + random() * 0.3);
    return plan;
  };
}
