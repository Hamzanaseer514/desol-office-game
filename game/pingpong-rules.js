// Table tennis: the ball, the returns and the score. Table-local metres, no drawing.
// x runs along the table: the player is at +x, the opponent at -x. z runs across it.
export const HALF_LENGTH = 1.37, HALF_WIDTH = 0.76, TOP = 0.765, BALL = 0.02, PADDLE_X = 1.48;
const NET = 0.925, G = 9.8, REACH = 0.19, AI_SPEED = 1.6, WIN = 11;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// velocity that carries the ball from p to (tx, tz) on the table, high enough to clear the net
export function shot(p, tx, tz, time) {
  for (let t = time; ; t += 0.04) {
    const v = { x: (tx - p.x) / t, y: (TOP + BALL - p.y + 0.5 * G * t * t) / t, z: (tz - p.z) / t };
    const atNet = -p.x / v.x;
    if (p.y + v.y * atNet - 0.5 * G * atNet * atNet > NET + 0.035 || t > 1.4) return v;
  }
}

export function createPong(random = Math.random) {
  const game = {
    ball: { x: 0, y: 1, z: 0 }, v: { x: 0, y: 0, z: 0 }, you: 0, them: 0, paddle: 0, foe: 0,
    state: 'serve', server: 'you', winner: null, message: 'Press Space to serve',
    move(z) { this.paddle = clamp(z, -0.85, 0.85); },
    swing() { if (this.state === 'serve' && this.server === 'you') serve(); else swung = 0.28; },
    update(dt) {
      if (this.winner) return [];
      events = [];
      for (let left = dt; left > 0; left -= 1 / 240) tick(Math.min(left, 1 / 240));
      return events;
    },
  };
  let events = [], swung = 0, wait = 0, to = 'them', bounced = false, aim = 0;
  const side = who => (who === 'you' ? 1 : -1);
  const other = who => (who === 'you' ? 'them' : 'you');

  function hit(who, smash) {
    const b = game.ball, paddle = who === 'you' ? game.paddle : game.foe;
    // meeting the ball off centre sends it that way
    let tz = clamp((b.z - paddle) * 3.2 + (random() - 0.5) * (who === 'you' ? 0.35 : 1.1), -0.66, 0.66);
    if (who === 'you' && smash) tz = clamp(tz * 1.35, -0.7, 0.7);
    let tx = -side(who) * (smash ? 1.15 : 0.55 + random() * 0.55);
    if (random() < (who === 'them' ? 0.06 : smash ? 0.09 : 0.02)) { if (random() < 0.5) tx = -side(who) * 1.75; else tz = (tz < 0 ? -1 : 1) * 1.05; }
    game.v = shot(b, tx, tz, smash ? 0.36 : 0.62);
    to = other(who); bounced = false; aim = (random() - 0.5) * 0.2;
    events.push(smash ? 'smash' : 'hit');
  }
  function serve() {
    const who = game.server, paddle = who === 'you' ? game.paddle : game.foe;
    Object.assign(game.ball, { x: side(who) * PADDLE_X, y: 1.05, z: paddle });
    game.state = 'rally'; game.message = '';
    events = events || []; hit(who, false);
  }
  function point(who) {
    game[who] += 1;
    events.push(who === 'you' ? 'won' : 'lost');
    const lead = Math.abs(game.you - game.them);
    if (game[who] >= WIN && lead >= 2) { game.winner = who; game.state = 'over'; game.message = who === 'you' ? 'You win the match!' : 'You lose this one.'; return; }
    const played = game.you + game.them;
    if (played % 2 === 0 || (game.you >= WIN - 1 && game.them >= WIN - 1)) game.server = other(game.server);
    game.state = 'serve'; wait = 1.1;
    game.message = game.server === 'you' ? 'Press Space to serve' : 'Opponent serves';
  }
  function tick(dt) {
    swung = Math.max(0, swung - dt);
    const b = game.ball;
    // the opponent follows the ball, only so fast
    const want = game.state === 'rally' && to === 'them' ? b.z + aim + game.v.z * 0.08 : 0;
    game.foe += clamp(want - game.foe, -AI_SPEED * dt, AI_SPEED * dt);
    if (game.state === 'serve') {
      const who = game.server;
      Object.assign(b, { x: side(who) * PADDLE_X, y: 1.05, z: who === 'you' ? game.paddle : game.foe });
      if (who === 'them') { wait -= dt; if (wait <= 0) serve(); }
      return;
    }
    if (game.state !== 'rally') return;
    const v = game.v, before = b.x;
    v.y -= G * dt; b.x += v.x * dt; b.y += v.y * dt; b.z += v.z * dt;
    const hitter = other(to);
    if (b.y < TOP + BALL && v.y < 0 && Math.abs(b.x) <= HALF_LENGTH && Math.abs(b.z) <= HALF_WIDTH && b.y > TOP - 0.1) {
      if (b.x * side(to) < 0 || bounced) return point(bounced ? hitter : to);
      bounced = true; b.y = TOP + BALL; v.y = -v.y * 0.92; events.push('bounce');
    }
    const plane = side(to) * PADDLE_X;
    if ((before - plane) * (b.x - plane) <= 0) {
      const paddle = to === 'you' ? game.paddle : game.foe;
      if (bounced && Math.abs(paddle - b.z) < REACH && b.y > 0.55 && b.y < 1.45) return hit(to, to === 'you' ? swung > 0 : random() < 0.12);
    }
    if (b.y < 0.1 || Math.abs(b.x) > 2.6) point(bounced ? hitter : to);
  }
  return game;
}
