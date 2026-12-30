// Everything written over the fight: choosing a fighter, VS, health bars, calls, pause and result.
/* global FIGHTER_ART, TEAM_PHOTOS */
import { $ } from 'game/hud.js';
import { ROSTER, LEVELS, fighterOf } from 'game/fight-roster.js';
import { STAGES } from 'game/fight-stage.js';
import { MOVES } from 'game/fight-moves.js';
import { keyFor, keyName } from 'game/keymap.js';

export const MODES = [['ladder', 'Arcade', 'Paanch muqable, aakhir mein champion'], ['cpu', '1 vs Computer', 'Dono fighters khud chunein'], ['duo', '2 Players', 'Ek keyboard par do log']];
export const COLUMNS = 8;
const RANDOM = { id: 'random', name: 'Random', tag: 'Koi bhi' };
export const TILES = [...ROSTER, RANDOM];
const STATS = [['Power', 'power'], ['Speed', 'speed'], ['Himmat', 'tough']];
const art = id => FIGHTER_ART[id] || TEAM_PHOTOS[id] || '';
const el = (tag, cls, html = '') => { const e = document.createElement(tag); if (cls) e.className = cls; e.innerHTML = html; return e; };
const key = code => `<kbd>${keyName(keyFor(code))}</kbd>`;

function movesTable(id, duo) {
  const s = fighterOf(id)?.stats || { special1: 'thunder', special2: 'cyclone' };
  const [lp, rp, lk, rk, grab, rage] = (duo ? ['KeyF', 'KeyG', 'KeyV', 'KeyB', 'KeyT', 'Space'] : ['KeyJ', 'KeyI', 'KeyK', 'KeyL', 'KeyU', 'Space']).map(key);
  const fwd = key('KeyD'), down = key('KeyS');
  return [
    [`${key('KeyA')} pakar kar`, 'Block'], [`${down} pakar kar`, 'Jhukna (low block)'], [`${key('KeyW')} / ${down} tap`, 'Side step'], [`${fwd}${fwd} jaldi`, 'Dash'],
    [`${lp} ${lp} ${rp}`, 'Jab, jab, cross'], [`${lp} ${rp} ${rk}`, 'Jab, cross, roundhouse'], [`${fwd} + ${lp}`, 'Elbow'], [`${down} + ${rp}`, 'Uppercut (hawa mein uthata hai)'],
    [`${lk} / ${rk}`, 'Mid kick / High kick'], [`${fwd} + ${lk}`, 'Push kick'], [`${down} + ${lk} / ${rk}`, 'Low kick / Sweep'], [grab, 'Pakar ke phenkna (block tor)'],
    [`${fwd} + ${rp}`, `<b>${MOVES[s.special1].name}</b>`], [`${fwd} + ${rk}`, `<b>${MOVES[s.special2].name}</b>`], [rage, '<b>Rage rush</b> (health 30% se kam, round mein ek baar)'],
  ].map(([keys, name]) => `<p><span>${keys}</span><em>${name}</em></p>`).join('');
}

// on: { mode, level, stage, pick(index), hover(index), resume, select, rematch, next, leave, music }
export function makeFightUi(on) {
  const root = $('clash'), parts = {};
  const screen = name => { const s = el('section', `clash-${name}`); s.hidden = true; root.append(s); parts[name] = s; return s; };
  const button = (text, act, cls) => { const b = el('button', cls, text); b.onclick = () => { b.blur(); act(); }; return b; };

  // ---- choosing ----
  const select = screen('select'), head = el('header'), modes = el('div', 'tabs'), title = el('h1', '', 'Apna fighter chunein');
  modes.append(...MODES.map(([id, name, note]) => { const b = button(name, () => on.mode(id)); b.dataset.id = id; b.title = note; return b; }));
  head.append(title, modes);
  const cards = [0, 1].map(i => { const c = el('article', `who p${i + 1}`); select.append(c); return c; });
  const grid = el('div', 'grid');
  const tiles = TILES.map((r, i) => {
    const b = button(r.id === 'random' ? '<i>?</i><span>Random</span>' : `<img alt="" src="${art(r.id)}"><span>${r.short}</span>`, () => on.pick(i));
    b.onpointerenter = () => on.hover(i); b.title = r.name; b.append(el('u', 'm1', 'P1'), el('u', 'm2', 'P2')); return b;
  });
  grid.append(...tiles);
  const options = el('div', 'options'), level = el('div', 'tabs mini'), stage = el('div', 'tabs mini');
  level.append(el('small', '', 'Level'), ...LEVELS.map(([name], i) => button(name, () => on.level(i)))); stage.append(el('small', '', 'Arena'), ...STAGES.map(([id, name]) => { const b = button(name, () => on.stage(id)); b.dataset.id = id; return b; }));
  options.append(level, stage);
  const help = el('p', 'help'), leave = button('Bahar jayein (Esc)', () => on.leave(), 'leave');
  const foot = el('footer'); foot.append(grid, options, help); select.append(head, foot, leave);

  function card(i, id, state) {
    const r = TILES.find(t => t.id === id), s = r?.stats;
    cards[i].hidden = !r; if (!r) return;
    cards[i].classList.toggle('ready', !!state.ready);
    cards[i].innerHTML = `<small>${state.label}</small><h2>${r.name}</h2><em>${r.tag}</em>${s ? STATS.map(([n, k]) => `<p><span>${n}</span><i><u style="width:${Math.round((s[k] - 0.8) / 0.4 * 100)}%"></u></i></p>`).join('') + `<p class="special">${MOVES[s.special1].name} · ${MOVES[s.special2].name}</p>` : ''}${state.ready ? '<b class="ok">READY</b>' : ''}`;
  }

  // ---- versus ----
  const versus = screen('versus');
  // ---- the match ----
  const hud = screen('hud');
  hud.innerHTML = [0, 1].map(i => `<div class="side s${i}"><div class="face"><img alt=""></div><div class="info"><b class="name"></b><div class="bar"><s></s><u></u></div><div class="low"><span class="wins"></span><span class="rage">RAGE</span></div></div></div>`).join('') + '<div class="clock"><b></b><small></small></div><div class="combo c0"></div><div class="combo c1"></div><p class="call"></p>';
  const sides = [...hud.querySelectorAll('.side')].map(s => ({ root: s, img: s.querySelector('img'), name: s.querySelector('.name'), bar: s.querySelector('u'), lost: s.querySelector('s'), wins: s.querySelector('.wins'), rage: s.querySelector('.rage'), lag: 100 }));
  const clock = hud.querySelector('.clock b'), round = hud.querySelector('.clock small'), combos = [...hud.querySelectorAll('.combo')], call = hud.querySelector('.call'), keysLine = el('p', 'keys'); hud.append(keysLine);
  const timers = [0, 0]; let calling = 0;

  // ---- pause and result ----
  const pause = screen('pause'), end = screen('end');

  const show = (...names) => { root.hidden = !names.length; for (const [name, part] of Object.entries(parts)) part.hidden = !names.includes(name); };
  return {
    show,
    visible: name => !parts[name].hidden,
    // state: { mode, level, stage, cursors: [i, i | null], picked: [bool, bool], turn: 0 | 1 }
    paintSelect({ mode, level: chosen, stage: where, cursors, picked, turn }) {
      [...modes.children].forEach(b => b.setAttribute('aria-pressed', b.dataset.id === mode)); [...level.querySelectorAll('button')].forEach((b, i) => b.setAttribute('aria-pressed', i === chosen)); [...stage.querySelectorAll('button')].forEach(b => b.setAttribute('aria-pressed', b.dataset.id === where));
      level.hidden = mode === 'duo';
      tiles.forEach((t, i) => { t.classList.toggle('on1', cursors[0] === i); t.classList.toggle('on2', cursors[1] === i); t.classList.toggle('set1', cursors[0] === i && picked[0]); });
      card(0, TILES[cursors[0]].id, { label: 'Player 1', ready: picked[0] });
      card(1, cursors[1] === null ? null : TILES[cursors[1]].id, { label: mode === 'duo' ? 'Player 2' : 'Computer', ready: picked[1] });
      title.textContent = mode === 'duo' ? 'Dono apna fighter chunein' : turn ? 'Ab muqabil chunein' : 'Apna fighter chunein';
      help.innerHTML = mode === 'duo' ? `P1: WASD se ghoomein, ${key('KeyF')} se chunein &nbsp;·&nbsp; P2: arrow keys, <kbd>Enter</kbd> se chunein` : `WASD ya arrow keys se ghoomein, ${key('KeyJ')} ya <kbd>Enter</kbd> se chunein, ya mouse se click karein`;
    },
    paintVersus(ids, note, stageName) {
      versus.innerHTML = ids.map((id, i) => `<div class="v${i}"><img alt="" src="${art(id)}"><h2>${fighterOf(id).name}</h2><em>${fighterOf(id).tag}</em></div>`).join('') + `<b class="vs">VS</b><p>${note}<span>${stageName}</span></p>`;
    },
    startHud(ids, labels, duo) {
      sides.forEach((s, i) => { s.img.src = art(ids[i]); s.name.textContent = fighterOf(ids[i]).name; s.name.dataset.who = labels[i]; s.lag = 100; });
      keysLine.innerHTML = duo ? `<span>P1: WASD · ${key('KeyF')}${key('KeyG')} punch · ${key('KeyV')}${key('KeyB')} kick · ${key('KeyT')} grab · <kbd>Space</kbd> rage</span><span>P2: arrows · ${key('KeyJ')}${key('KeyI')} punch · ${key('KeyK')}${key('KeyL')} kick · ${key('KeyU')} grab · ${key('KeyO')} rage</span>`
        : `<span>${key('KeyJ')}${key('KeyI')} punch · ${key('KeyK')}${key('KeyL')} kick · ${key('KeyU')} grab · ${key('KeyA')} block · ${key('KeyS')} jhukna · ${key('KeyW')} side step · <kbd>Space</kbd> rage · <kbd>Esc</kbd> pause aur moves</span>`;
      combos.forEach(c => { c.className = c.className.replace(' on', ''); }); call.className = 'call';
    },
    paintHud(game, dt) {
      [game.you, game.them].forEach((f, i) => {
        const s = sides[i];
        s.lag = f.hp > s.lag ? f.hp : f.combo === 0 && s.lag > f.hp ? Math.max(f.hp, s.lag - dt * 45) : s.lag;
        s.bar.style.width = `${f.hp}%`; s.lost.style.width = `${s.lag}%`; s.root.classList.toggle('danger', f.hp <= 30);
        const wins = '◆'.repeat(f.wins) + '◇'.repeat(Math.max(0, 2 - f.wins)); if (s.wins.textContent !== wins) s.wins.textContent = wins;
        s.rage.hidden = !game.canRage(f);
        timers[i] -= dt; if (timers[i] <= 0) combos[i].classList.remove('on');
      });
      const time = String(Math.ceil(game.time)); if (clock.textContent !== time) { clock.textContent = time; clock.classList.toggle('last', game.time < 10); }
      round.textContent = `Round ${game.round}`;
      if ((calling -= dt) <= 0) call.classList.remove('on');
    },
    combo(i, hits, damage, counter) {
      if (hits < 2 && !counter) return;
      combos[i].innerHTML = `${counter ? '<em>COUNTER!</em>' : ''}${hits > 1 ? `<b>${hits}</b> HITS<small>${Math.round(damage)} damage</small>` : ''}`;
      combos[i].classList.remove('on'); void combos[i].offsetWidth; combos[i].classList.add('on'); timers[i] = 1.3;
    },
    call(text, seconds = 1.1, tone = '') { call.textContent = text; call.className = `call ${tone}`; void call.offsetWidth; call.classList.add('on'); calling = seconds; },
    paintPause(id, duo, musicOn) {
      pause.innerHTML = ''; const box = el('div', 'box', '<h2>Pause</h2>'), list = el('div', 'moves', movesTable(id, duo)), row = el('div', 'row');
      const music = button(`Music: ${musicOn ? 'chalu' : 'band'}`, () => { music.textContent = `Music: ${on.music() ? 'chalu' : 'band'}`; });
      row.append(button('Jari rakhein (Esc)', on.resume, 'main'), button('Fighter badlein', on.select), music, button('Bahar jayein', on.leave)); box.append(list, row); pause.append(box);
    },
    // choices: [[text, act]]
    paintEnd(heading, note, id, choices) {
      end.innerHTML = ''; const box = el('div', 'box', `<img alt="" src="${art(id)}"><h2>${heading}</h2><p>${note}</p>`), row = el('div', 'row');
      row.append(...choices.map(([text, act], i) => button(text, act, i ? '' : 'main'))); box.append(row); end.append(box);
    },
  };
}
