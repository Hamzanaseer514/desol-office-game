// Runs one of the games at a time: keys and mouse, the score on screen, rematch and leave.
import { $ } from 'game/hud.js';
import { makeAvatar } from 'game/avatar.js';
import { makePingPong } from 'game/pingpong.js';
import { makeFoosball } from 'game/foosball.js';
import { makeFightGame } from 'game/fight.js';
import { makeUnoGame } from 'game/uno.js';
import { makeChaiGame } from 'game/chai.js';
import { makeMeetingGame } from 'game/meeting.js';

export const GAMES = ['pingpong', 'foosball', 'fight', 'uno', 'chai'];

export function makeArcade(ctx, onLeave) {
  const opponent = makeAvatar(ctx.scene, ctx.models, 'man3');
  opponent.root.visible = false;
  const context = { ...ctx, opponent };
  const games = { pingpong: makePingPong(context), foosball: makeFoosball(context), fight: makeFightGame(context), uno: makeUnoGame(context), chai: makeChaiGame(context), meeting: makeMeetingGame(context) };
  const keys = new Set(), pressed = new Set();
  let id = null, game = null, pointer = null, pointerY = null, played = false;

  const start = which => {
    id = which; game = games[which]; played = false; keys.clear(); pressed.clear(); pointer = pointerY = null;
    document.exitPointerLock?.(); document.activeElement?.blur();
    game.begin();
    document.body.dataset.game = which;
    $('arcade').hidden = false; $('arcade-title').textContent = game.title; $('arcade-hint').textContent = game.hint;
    $('arcade-you').textContent = game.names[0]; $('arcade-them').textContent = game.names[1];
    $('arcade-again').hidden = true;
  };
  const leave = () => {
    if (!game) return;
    const which = id, finished = played;
    const result = game.result?.();
    game.end(); game = id = null; $('arcade').hidden = true; delete document.body.dataset.game;
    onLeave(which, finished, result);
  };
  $('arcade-leave').onclick = leave; games.fight.onLeave(leave);
  $('arcade-again').onclick = () => { if (game.again) game.again(); else { game.end(); start(id); } };

  addEventListener('keydown', e => {
    if (!game) return;
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
    if (e.code === 'Escape') { if (!game.escape?.()) leave(); return; }
    keys.add(e.code); if (!e.repeat) pressed.add(e.code);
  });
  addEventListener('keyup', e => keys.delete(e.code));
  addEventListener('pointermove', e => { if (game) { pointer = (e.clientX / innerWidth) * 2 - 1; pointerY = (e.clientY / innerHeight) * 2 - 1; } });
  addEventListener('pointerdown', e => { if (game && e.target.tagName !== 'BUTTON') pressed.add(e.button === 2 ? 'RightClick' : 'Click'); });
  addEventListener('contextmenu', e => { if (game) e.preventDefault(); });
  // a held key would otherwise overrule the mouse
  addEventListener('keydown', e => { if (game && /^(Key[ADWS]|Arrow)/.test(e.code)) pointer = pointerY = null; });

  function paint() {
    const score = game.score();
    $('arcade-score').textContent = `${score.you} : ${score.them}`;
    $('arcade-message').textContent = score.message;
    $('arcade-again').hidden = !score.over;
    if (score.over || score.played) played = true;
    const boil = game.boil?.() ?? null, ask = $('arcade-ask'), bar = ask.querySelector('i'), fill = ask.querySelector('u');
    ask.hidden = !score.ask; ask.querySelector('span').textContent = score.ask || '';
    bar.hidden = boil === null;
    if (boil !== null) { fill.style.width = `${boil * 100}%`; fill.style.background = boil > 0.72 ? '#ff6b5c' : '#ffc857'; }
  }

  return {
    start, leave, games,
    get active() { return id; },
    get current() { return game; },
    // moves everything and sets the camera. Returns true if the game drew the picture itself
    update(dt, T, view) {
      game.update(dt, T, { keys, pressed, pointer, pointerY }, view);
      pressed.clear(); view.updateProjectionMatrix(); paint();
      const drawn = !!game.render?.(view);
      if (game.done) { played = true; leave(); }
      return drawn;
    },
  };
}
