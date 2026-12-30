// The rules of Courtyard Clash: two fighters in a round arena. No drawing here.
import { MOVES, BUTTONS } from 'game/fight-moves.js';

export const RING = 4.3;
const HP = 100, CLOSEST = 0.6, ROUND = 60, GRAVITY = 11, BUFFER = 0.28, RAGE = 0.3;
const FORWARD = 1.9, BACK = 1.35, SIDE = 2.6, DASH = 4.6;
const PLAIN = { power: 1, speed: 1, special1: 'thunder', special2: 'cyclone' };

const fighter = (who, stats, side) => ({
  who, stats: { ...PLAIN, ...stats }, x: side * 1.25, z: 0, y: 0, vx: 0, vz: 0, vy: 0, face: -side * Math.PI / 2, hp: HP,
  move: null, t: 0, landed: false, stun: 0, hurt: null, guard: false, crouch: false, walk: 0, side: 0, dash: 0,
  air: false, down: 0, rise: 0, juggle: 0, walled: false, struck: false, combo: 0, comboDmg: 0, comboAge: 9, raged: false, wins: 0,
  queued: null, queuedFor: 0, tap: 0, tapDir: 0, heldDir: 0, crouchFor: 0,
});

// chars: [stats, stats]; brains: [null | ai, null | ai]
export function createFight({ chars = [{}, {}], brains = [null, null], rounds = 2, random = Math.random } = {}) {
  const game = { you: fighter('you', chars[0], -1), them: fighter('them', chars[1], 1), time: ROUND, round: 1, state: 'intro', t: 2.4, winner: null, freeze: 0, slow: 0, last: null };
  let events = [];
  const emit = (type, more) => events.push({ type, ...more });
  const other = f => (f === game.you ? game.them : game.you);
  const able = f => !f.move && f.stun <= 0 && !f.air && f.down <= 0 && f.rise <= 0 && f.hp > 0;
  const gap = () => Math.hypot(game.you.x - game.them.x, game.you.z - game.them.z);
  game.able = able; game.gap = gap;
  game.canRage = f => !f.raged && f.hp > 0 && f.hp <= HP * RAGE;

  function start(f, name) {
    f.move = name; f.t = 0; f.landed = false; f.queued = null; f.crouch = !!MOVES[name].low; f.dash = 0;
    if (name === 'rage') { f.raged = true; emit('rage', { who: f.who }); game.slow = 0.5; } else emit('swing', { who: f.who, heavy: MOVES[name].time > 0.6 });
  }
  // the move a button gives right now
  function named(f, { button, dir }) {
    if (button === 'grab' || button === 'rage') return button === 'rage' && !game.canRage(f) ? null : button;
    const name = BUTTONS[dir][button];
    return f.stats[name] || name;
  }

  function knockBack(o, a, speed) { const d = Math.max(gap(), 1e-3); o.vx = ((o.x - a.x) / d) * speed; o.vz = ((o.z - a.z) / d) * speed; }
  function strike(a, o) {
    const m = MOVES[a.move], dx = o.x - a.x, dz = o.z - a.z, fx = Math.sin(a.face), fz = Math.cos(a.face);
    const ahead = dx * fx + dz * fz, aside = Math.abs(dx * fz - dz * fx);
    if (ahead < 0 || ahead > m.range * (a.stats.reach || 1) || aside > m.width || o.hp <= 0 || o.rise > 0) return;
    if (o.down > 0 && (m.height !== 'low' || o.struck)) return;
    if (o.air && (m.height === 'low' || m.height === 'grab')) return;
    if ((m.height === 'high' || m.height === 'grab') && o.crouch && !o.air) return;
    a.landed = true;
    const at = { x: a.x + dx * 0.72, z: a.z + dz * 0.72, y: o.air ? o.y + 0.7 : { high: 1.5, mid: 1.15, low: 0.35, grab: 1.3 }[m.height], who: a.who };
    const ready = !o.air && o.down <= 0 && !o.move && (o.stun <= 0 || o.hurt === 'guard');
    if (m.height !== 'grab' && ready && (m.height === 'low' ? o.crouch : o.guard && !o.crouch)) {
      o.stun = Math.max(0.16, m.stun * 0.6); o.hurt = 'guard'; o.hp = Math.max(1, o.hp - m.dmg * 0.08);
      knockBack(o, a, 1.2 + m.push * 2); game.freeze = 0.04; emit('block', at); return;
    }
    if (o.move && MOVES[o.move].armour && !o.landed) { o.hp = Math.max(1, o.hp - m.dmg * 0.5); game.freeze = 0.06; emit('block', at); return; }
    const counter = !!o.move && !o.landed, grounded = o.down > 0;
    a.combo = a.comboAge < 9 && a.combo ? a.combo + 1 : 1;
    const scale = (counter ? 1.25 : 1) * (a.hp <= HP * RAGE ? 1.12 : 1) * 0.86 ** (a.combo - 1) * (grounded ? 0.5 : 1);
    const dmg = m.dmg * a.stats.power * scale / (o.stats.tough || 1);
    a.comboDmg = (a.combo === 1 ? 0 : a.comboDmg) + dmg; a.comboAge = 0;
    o.hp = Math.max(0, o.hp - dmg); if (o.hp < 0.5) o.hp = 0;
    o.move = null; o.queued = null; o.dash = 0; o.guard = false; o.hurt = m.height === 'high' ? 'high' : 'mid';
    const heavy = m.dmg >= 12 || !!m.launch || o.hp <= 0;
    game.freeze = heavy ? 0.11 : 0.055; game.last = a.who;
    emit('hit', { ...at, heavy, counter, combo: a.combo, move: a.move });
    if (grounded) { o.struck = true; return; }
    const lift = o.air ? Math.max(0.9, 3.1 - o.juggle * 0.42) : m.launch || m.knock || (o.hp <= 0 ? 2.4 : counter && m.dmg >= 9 ? 2 : 0);
    if (m.slam) { o.air = true; o.vy = o.air && o.y > 0.3 ? -6 : 1.2; o.juggle += 3; knockBack(o, a, 0.6); }
    else if (lift) { if (o.air) o.juggle += 1; o.air = true; o.vy = lift; knockBack(o, a, m.launch ? 0.55 + m.push : 1 + m.push * 2.2); }
    else { o.stun = m.stun + (counter ? 0.12 : 0); o.crouch = false; knockBack(o, a, 0.6 + m.push * 4); }
  }

  function control(f, input, dt) {
    const free = able(f), dir = input.f || 0;
    f.queuedFor -= dt; if (f.queuedFor <= 0) f.queued = null;
    if (input.button) { f.queued = { button: input.button, dir: input.down ? 'd' : dir > 0 ? 'f' : 'n' }; f.queuedFor = BUFFER; }
    // two taps the same way: a dash
    f.tap = Math.max(0, f.tap - dt);
    if (dir && dir !== f.heldDir) { if (free && f.tap > 0 && f.tapDir === dir) f.dash = 0.2 * dir; f.tap = 0.24; f.tapDir = dir; }
    f.heldDir = dir;
    // guards by holding back; a guard already up stays up through the blow
    const holds = dir < 0 || !!input.guard;
    f.guard = holds && !f.move && !f.air && f.down <= 0 && (f.stun <= 0 || f.hurt === 'guard');
    if (free || f.hurt === 'guard' && f.stun > 0) f.crouch = !!input.down;
    if (f.move) { // the next blow of a string, once this one is out
      const m = MOVES[f.move], next = f.queued && m.next?.[f.queued.button];
      if (next && f.t > m.at && f.queued.dir !== 'd') start(f, next);
    } else if (free && f.queued) { const name = named(f, f.queued); if (name) start(f, name); else f.queued = null; }
    const loose = able(f);
    f.walk = loose && !f.crouch ? dir : 0;
    if (loose && input.side && f.side === 0) { f.side = 0.24 * input.side; emit('step', {}); }
  }

  function advance(f, dt) {
    const o = other(f), dx = o.x - f.x, dz = o.z - f.z, d = Math.max(Math.hypot(dx, dz), 1e-3), ux = dx / d, uz = dz / d;
    // turns to the other; once a blow is on its way it goes where it was aimed
    if ((!f.move || f.t < MOVES[f.move].at * 0.45) && !f.air && f.down <= 0) f.face = Math.atan2(dx, dz);
    if (f.move) {
      const m = MOVES[f.move], before = f.t; f.t += dt * f.stats.speed;
      if (before < m.at && d > CLOSEST + 0.12) { const go = (m.step * Math.min(dt * f.stats.speed, m.at - before)) / m.at; f.x += Math.sin(f.face) * go; f.z += Math.cos(f.face) * go; }
      f.y = m.hop && f.t < m.time * 0.85 ? Math.sin((f.t / (m.time * 0.85)) * Math.PI) * m.hop : 0;
      if (!f.landed && f.t >= m.at && f.t <= m.until + dt) strike(f, o);
      if (f.move && m.auto && f.landed && f.t >= m.until + 0.03 && o.hurt !== 'guard') start(f, m.auto);
      else if (f.move && f.t >= m.time) { f.move = null; f.y = 0; }
    }
    if (f.stun > 0) { f.stun = Math.max(0, f.stun - dt); if (!f.stun) f.hurt = null; }
    if (f.air) {
      f.vy -= GRAVITY * dt; f.y += f.vy * dt;
      if (f.y <= 0 && f.vy < 0) { f.y = 0; f.air = false; f.vy = 0; f.down = 0.85; f.struck = false; f.vx *= 0.4; f.vz *= 0.4; emit('fall', { x: f.x, y: 0.05, z: f.z }); }
    } else if (f.down > 0) {
      if (f.hp > 0 && (f.down -= dt) <= 0) { f.down = 0; f.rise = 0.55; }
    } else if (f.rise > 0) f.rise = Math.max(0, f.rise - dt);
    let vx = f.vx, vz = f.vz;
    if (f.dash) { const s = Math.sign(f.dash); vx += ux * DASH * s; vz += uz * DASH * s; f.dash = Math.abs(f.dash) <= dt ? 0 : f.dash - dt * s; if (f.move || f.stun > 0) f.dash = 0; }
    else if (f.walk) { const v = (f.walk > 0 ? FORWARD : -BACK) * f.stats.speed; vx += ux * v; vz += uz * v; }
    if (f.side) { const s = Math.sign(f.side), way = (f === game.you ? 1 : -1) * s; vx += uz * SIDE * way; vz -= ux * SIDE * way; f.side = Math.abs(f.side) <= dt || f.stun > 0 || f.air ? 0 : f.side - dt * s; }
    f.x += vx * dt; f.z += vz * dt;
    const slow = f.air ? 0.6 : 7; f.vx -= f.vx * Math.min(1, slow * dt); f.vz -= f.vz * Math.min(1, slow * dt);
    // the wall: a hard flight into it hurts, once in a combo
    const r = Math.hypot(f.x, f.z);
    if (r > RING) {
      const speed = (f.vx * f.x + f.vz * f.z) / r;
      f.x *= RING / r; f.z *= RING / r;
      if (f.air && speed > 1.3 && !f.walled) { f.walled = true; f.hp = Math.max(0, f.hp - 5); f.vx = -f.x * 0.12; f.vz = -f.z * 0.12; f.vy = Math.max(f.vy, 1.6); game.freeze = 0.1; emit('wall', { x: f.x, y: f.y + 0.9, z: f.z }); }
    }
  }

  function endRound(winner) {
    if (winner) winner.wins += 1;
    const ko = game.you.hp <= 0 || game.them.hp <= 0;
    game.state = 'ko'; game.t = ko ? 3.6 : 2.6; if (ko) game.slow = 1.1;
    game.result = { who: winner?.who || null, ko, perfect: ko && winner?.hp >= HP };
    emit('ko', game.result);
  }
  function nextRound() {
    const { you, them } = game;
    if (you.wins >= rounds || them.wins >= rounds || game.round >= rounds * 2 + 1) {
      game.winner = you.wins >= them.wins ? 'you' : 'them'; game.state = 'over'; emit('over', { who: game.winner }); return;
    }
    game.you = Object.assign(fighter('you', chars[0], -1), { wins: you.wins }); game.them = Object.assign(fighter('them', chars[1], 1), { wins: them.wins });
    game.round += 1; game.time = ROUND; game.state = 'intro'; game.t = 2; game.result = null; emit('round', { round: game.round });
  }

  // inputs = [you, them]: { f: 1 towards the other, -1 away; down; guard; side: 1 | -1; button }
  // returns what happened. game.still is true while the picture is held on a blow
  game.update = (real, inputs = [{}, {}]) => {
    events = [];
    game.still = game.freeze > 0;
    if (game.still) {
      game.freeze -= real;
      [game.you, game.them].forEach((f, i) => { const b = inputs[i]?.button; if (b && !brains[i]) { f.queued = { button: b, dir: inputs[i].down ? 'd' : inputs[i].f > 0 ? 'f' : 'n' }; f.queuedFor = BUFFER; } });
      return events;
    }
    game.slow = Math.max(0, game.slow - real);
    const dt = real * (game.slow > 0 ? 0.28 : 1); game.dt = dt;
    if (game.state === 'over') return events;
    if (game.state === 'intro') {
      const before = game.t; game.t -= dt;
      if (before > 0.6 && game.t <= 0.6) emit('fight', {});
      if (game.t <= 0) game.state = 'fight';
      return events;
    }
    const pair = [game.you, game.them], on = game.state === 'fight';
    pair.forEach((f, i) => control(f, on ? brains[i]?.(game, f, other(f), dt) || inputs[i] || {} : {}, dt));
    pair.forEach(f => { advance(f, dt); });
    for (const f of pair) { const o = other(f); if (able(o) || o.rise > 0) f.comboAge = 9; if (able(f)) { f.juggle = 0; f.walled = false; } }
    // they cannot pass through each other
    const d = gap(), [a, b] = pair, apart = CLOSEST - (a.down > 0 || b.down > 0 ? 0.2 : 0);
    if (d < apart && Math.abs(a.y - b.y) < 1) { const push = (apart - d) / 2, ux = (b.x - a.x) / Math.max(d, 1e-3) || (d < 1e-3 ? 1 : 0), uz = (b.z - a.z) / Math.max(d, 1e-3); a.x -= ux * push; a.z -= uz * push; b.x += ux * push; b.z += uz * push; }
    if (game.state === 'ko') { game.t -= dt; if (game.t <= 0) nextRound(); return events; }
    game.time = Math.max(0, game.time - dt);
    const { you, them } = game;
    if (you.hp <= 0 || them.hp <= 0) endRound(you.hp > 0 ? you : them.hp > 0 ? them : null);
    else if (game.time <= 0) endRound(you.hp > them.hp ? you : them.hp > you.hp ? them : null);
    return events;
  };
  return game;
}
