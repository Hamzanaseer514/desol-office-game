// Table football: rods, ball and score. Table-local metres. You are team 0, shooting towards +x.
export const RODS = [[0, 1], [0, 2], [1, 3], [0, 5], [1, 5], [0, 3], [1, 2], [1, 1]].map(([team, men], i) => ({ team, men, x: -0.52 + i * 0.149 }));
export const FIELD_X = 0.61, FIELD_Z = 0.33, GOAL = 0.13, SPACING = 0.12, RADIUS = 0.018;
const WIN = 3, AI_SPEED = 0.24;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// how far a rod can slide either way
export const travel = rod => (rod.men === 1 ? 0.14 : FIELD_Z - ((rod.men - 1) * SPACING) / 2 - 0.02);

export function createFoosball(random = Math.random) {
  const rods = RODS.map(r => ({ ...r, offset: 0, kick: 0 }));
  const ball = { x: 0, z: 0, vx: 0, vz: 0 };
  let slide = 0, wait = 1, stuck = 0, events = [];
  const serve = toward => { Object.assign(ball, { x: 0, z: (random() - 0.5) * 0.2, vx: toward * 0.25, vz: (random() - 0.5) * 0.5 }); };
  const game = {
    rods, ball, you: 0, them: 0, winner: null, message: 'Slide your blue rods. Space kicks.',
    move(value) { slide = clamp(value, -1, 1); },
    kick() { for (const r of rods) if (r.team === 0 && r.kick <= 0) r.kick = 0.32; },
    update(dt) {
      events = [];
      if (this.winner) return events;
      if (wait > 0) { wait -= dt; if (wait <= 0) { serve(random() < 0.5 ? -1 : 1); game.message = ''; } return events; }
      for (let left = dt; left > 0; left -= 1 / 240) if (wait <= 0) tick(Math.min(left, 1 / 240));
      return events;
    },
  };
  function goal(who) {
    game[who] += 1; events.push(who === 'you' ? 'won' : 'lost');
    Object.assign(ball, { x: 0, z: 0, vx: 0, vz: 0 }); wait = 1.4; game.message = who === 'you' ? 'GOAL!' : 'They scored';
    if (game[who] >= WIN) { game.winner = who; game.message = who === 'you' ? 'You win the match!' : 'You lose this one.'; }
  }
  function tick(dt) {
    for (const r of rods) {
      r.kick -= dt;
      if (r.team === 0) r.offset += clamp(slide * travel(r) - r.offset, -1.6 * dt, 1.6 * dt);
      else {
        // put the nearest man in the ball's way
        const men = Array.from({ length: r.men }, (_, k) => (k - (r.men - 1) / 2) * SPACING);
        const nearest = men.reduce((a, b) => (Math.abs(ball.z - b) < Math.abs(ball.z - a) ? b : a));
        r.offset += clamp(clamp(ball.z - nearest, -travel(r), travel(r)) - r.offset, -AI_SPEED * dt, AI_SPEED * dt);
        if (r.kick <= -0.25 && ball.x < r.x && r.x - ball.x < 0.05 && random() < dt * 14) r.kick = 0.32;
      }
    }
    ball.x += ball.vx * dt; ball.z += ball.vz * dt;
    const slow = Math.pow(0.9, dt); ball.vx *= slow; ball.vz *= slow;
    for (const r of rods) {
      if (Math.abs(ball.x - r.x) > 0.036) continue;
      for (let k = 0; k < r.men; k++) {
        const z = (k - (r.men - 1) / 2) * SPACING + r.offset, dz = ball.z - z;
        if (Math.abs(dz) > 0.036) continue;
        const forward = r.team === 0 ? 1 : -1, dx = ball.x - r.x;
        if (r.kick <= 0 && ball.vx * forward > 0.8) continue; // team mates lift their men for a shot
        if (r.kick > 0.14 && dx * forward > -0.025) { ball.vx = forward * (1.8 + random() * 0.8); ball.vz = dz * 16 - ball.z * (0.9 + random() * 1.8) + (random() - 0.5) * 0.7; events.push('kick'); r.kick = 0.14; }
        else if (ball.vx * dx < 0) { ball.vx = -ball.vx * 0.55; ball.vz += dz * 6 + (random() - 0.5) * 0.25; events.push('knock'); }
      }
    }
    if (Math.abs(ball.z) > FIELD_Z - RADIUS) { ball.z = Math.sign(ball.z) * (FIELD_Z - RADIUS); ball.vz = -ball.vz * 0.8; events.push('wall'); }
    if (Math.abs(ball.x) > FIELD_X - RADIUS) {
      if (Math.abs(ball.z) < GOAL) return goal(ball.x > 0 ? 'you' : 'them');
      ball.x = Math.sign(ball.x) * (FIELD_X - RADIUS); ball.vx = -ball.vx * 0.8; events.push('wall');
    }
    stuck = Math.hypot(ball.vx, ball.vz) < 0.12 ? stuck + dt : 0;
    if (stuck > 0.9) { stuck = 0; serve(random() < 0.5 ? -1 : 1); }
  }
  return game;
}
