// Courtyard Clash, the fighting game on the lounge TV: sofa, choose a fighter, VS, match, result.
import * as THREE from 'three';
import { SHORT } from 'game/names.js';
import { createFight } from 'game/fight-rules.js';
import { MOVES } from 'game/fight-moves.js';
import { makeBrain } from 'game/fight-ai.js';
import { makeFighter } from 'game/fighter.js';
import { makeStage, STAGES } from 'game/fight-stage.js';
import { makeSparks } from 'game/fight-sparks.js';
import { makeFightCamera } from 'game/fight-camera.js';
import { makeFightInput } from 'game/fight-input.js';
import { makeFightUi, TILES } from 'game/fight-ui.js';
import { makeSelect } from 'game/fight-select.js';
import { makeMusic } from 'game/fight-music.js';
import { fighterArt } from 'game/fighter-art.js';
import { makeLounge } from 'game/lounge-tv.js';
import { makeVoice } from 'game/voice.js';
import { CALLS } from 'game/fight-lines.js';
import { ROSTER, LEVELS, LADDER, fighterOf, ladderFor, levelAt } from 'game/fight-roster.js';

const VERSUS = 2.6, LOAD_AFTER = 0.12; // seconds on the VS screen; before a fighter under the cursor is made
// someone who only stands there, for the select screen
const doll = (who, x, face) => ({ who, x, z: 0, y: 0, vy: 0, face, hp: 100, move: null, t: 0, stun: 0, hurt: null, guard: false, crouch: false, walk: 0, dash: 0, air: false, down: 0, rise: 0 });

export function makeFightGame(ctx) {
  const { models, sound, renderer } = ctx;
  const stage = makeStage(), sparks = makeSparks(stage.scene), shots = makeFightCamera(stage), input = makeFightInput(), music = makeMusic(), voice = makeVoice(), lounge = makeLounge(ctx);
  const cache = new Map(), shown = [null, null], dolls = [doll('you', -1.45, 0.3), doll('them', 1.45, -0.3)];
  let phase = 'sofa', game = null, demo = null, ids = [ROSTER[0].id, 'man3'], ladder = [], step = 0, played = false, waiting = 0, wanted = [null, null], since = 0, paused = false, T = 0, endIn = 0;
  const duo = () => select.state.mode === 'duo';
  const say = name => { if (!sound.off) voice.speak('announcer', CALLS[name]); };

  // fighters are made when they are first needed, and kept. The right one is mirrored
  function put(side, id) {
    if (shown[side]?.id === id) return shown[side];
    if (shown[side]) shown[side].root.visible = false;
    const key = side + id;
    if (!cache.has(key)) cache.set(key, makeFighter(stage.scene, models, id, side === 1));
    shown[side] = cache.get(key); shown[side].root.visible = true; shown[side].reset();
    return shown[side];
  }

  // ---- choosing ----
  const ui = makeFightUi({
    mode: id => select.set('mode', id), level: i => select.set('level', i), stage: id => { select.set('stage', id); stage.set(id); },
    hover: i => select.hover(i), pick: i => select.click(i), leave: () => leave(), select: () => toSelect(), resume: () => pause(false), music: () => music.toggle(),
  });
  const paint = () => { ui.paintSelect(select.state); since = 0; wanted = select.state.cursors.map(i => (i === null ? null : TILES[i].id)); };
  const select = makeSelect({
    onMove: () => { sound.tick(0.7); paint(); },
    onPick: player => {
      const id = TILES[select.state.cursors[player]].id; paint(); wanted[player] = id; put(player, id);
      dolls[player].move = fighterOf(id).stats.special1; dolls[player].t = 0; sound.whoosh(); sound.bell();
    },
    done: chosen => {
      if (select.state.mode === 'ladder') { ladder = ladderFor(chosen[0]); step = 0; chosen[1] = ladder[0]; }
      toVersus(chosen);
    },
  });
  let leave = () => {};
  function toSelect() {
    phase = 'select'; game = null; paused = false; select.reset(); paint(); stage.set(select.state.stage); dolls.forEach(d => { d.move = null; });
    ui.show('select'); shots.cut(); if (!sound.off) music.start(true); music.calm(true); say('choose');
  }
  function toVersus(chosen) {
    ids = chosen; phase = 'versus'; waiting = VERSUS; paused = false;
    const mode = select.state.mode, place = mode === 'ladder' ? STAGES[(STAGES.findIndex(s => s[0] === select.state.stage) + step) % STAGES.length] : STAGES.find(s => s[0] === select.state.stage);
    stage.set(place[0]); put(0, ids[0]); put(1, ids[1]);
    ui.paintVersus(ids, mode === 'ladder' ? `Muqabla ${step + 1} / ${LADDER}` : mode === 'cpu' ? `Computer: ${LEVELS[select.state.level][0]}` : 'Player 1 aur Player 2', place[1]);
    ui.show('versus'); sound.whoosh(); sound.knock(1, true);
  }
  function toMatch() {
    const mode = select.state.mode, level = LEVELS[select.state.level][1];
    phase = 'match'; endIn = 0; input.clear(); shots.cut(); shown.forEach(f => f.reset());
    game = createFight({ chars: ids.map(id => fighterOf(id).stats), brains: [null, duo() ? null : makeBrain(mode === 'ladder' ? levelAt(level, step) : level)] });
    ui.startHud(ids, duo() ? ['P1', 'P2'] : ['P1', 'CPU'], duo()); ui.show('hud'); if (!sound.off) music.start(); music.calm(false);
    announceRound();
  }
  function announceRound() { const last = game.round === 3; ui.call(last ? 'FINAL ROUND' : `ROUND ${game.round}`, 1.2); say(last ? 'final' : `round${Math.min(2, game.round)}`); }
  function pause(on) { if (phase !== 'match' || endIn) return; paused = on; if (on) ui.paintPause(ids[0], duo(), music.on); ui.show(...(on ? ['hud', 'pause'] : ['hud'])); music.calm(on); }
  function toEnd() {
    phase = 'end'; played = true; music.calm(true);
    const you = game.winner === 'you', mode = select.state.mode, winner = ids[you ? 0 : 1], name = fighterOf(winner).name, last = you && mode === 'ladder' && step === LADDER - 1;
    say(last ? 'champion' : mode === 'duo' ? (you ? 'one' : 'two') : you ? 'win' : 'lose'); (you || mode === 'duo') ? sound.good() : sound.bad();
    const score = `${game.you.wins} : ${game.them.wins}`, again = () => toVersus(ids), change = ['Fighter badlein', toSelect], go = ['Bahar jayein', () => leave()];
    if (last) ui.paintEnd('CHAMPION!', `${name}: paanchon muqable fatah!`, winner, [['Naya khel', toSelect], go]);
    else if (mode === 'ladder' && you) ui.paintEnd(`${name} ki jeet!`, `${score}. Agla: ${fighterOf(ladder[step + 1]).name} (${step + 2} / ${LADDER})`, winner, [['Agla muqabla', () => { step += 1; toVersus([ids[0], ladder[step]]); }], change, go]);
    else ui.paintEnd(mode === 'duo' ? `${name} (Player ${you ? 1 : 2}) ki jeet!` : you ? `${name} ki jeet!` : 'Aap haar gaye', `${score}. ${you || mode === 'duo' ? 'Zabardast fight!' : `${name} ki jeet. Phir koshish karein.`}`, winner, [[you || mode !== 'ladder' ? 'Rematch' : 'Dobara larein', again], change, go]);
    ui.show('hud', 'end');
  }

  // ---- what the rules report ----
  function react(events) {
    for (const e of events) {
      const i = e.who === 'you' ? 0 : 1;
      if (e.type === 'hit') {
        sparks.burst(e.counter ? 'counter' : e.heavy ? 'heavy' : 'hit', e.x, e.y, e.z); sound.punch(e.heavy ? 1.5 : 1); if (e.heavy) sound.knock(0.8, true);
        shots.shake(e.heavy ? 0.12 : 0.035); const f = i ? game.them : game.you; ui.combo(i, e.combo, f.comboDmg, e.counter);
      } else if (e.type === 'block') { sparks.burst('block', e.x, e.y, e.z); sound.block(); } else if (e.type === 'swing') sound.whoosh();
      else if (e.type === 'step') sound.foot(); else if (e.type === 'fall') { sparks.burst('dust', e.x, e.y, e.z); sound.knock(1, true); shots.shake(0.06); }
      else if (e.type === 'wall') { sparks.burst('heavy', e.x, e.y, e.z); sound.knock(1.4, true); shots.shake(0.16); ui.call('WALL HIT!', 0.7, 'small'); }
      else if (e.type === 'rage') { const f = i ? game.them : game.you; sparks.burst('rage', f.x, 1.2, f.z); sound.bell(); ui.call('RAGE!', 0.8, `small red`); }
      else if (e.type === 'fight') { ui.call('FIGHT!', 0.8, 'gold'); say('fight'); sound.bell(); }
      else if (e.type === 'ko') { const what = e.perfect ? 'perfect' : e.ko ? 'ko' : 'time'; ui.call({ perfect: 'PERFECT!', ko: 'K.O.', time: 'TIME UP' }[what], 1.7, 'red'); say(what); sound.bell(); }
      else if (e.type === 'round') { shown.forEach(f => f.reset()); shots.cut(); announceRound(); }
      else if (e.type === 'over') endIn = 0.4;
    }
  }
  function drawFight(g, dt) {
    const pose = g.still ? dt * 0.25 : g.dt ?? dt, two = [g.you, g.them], ko = g.state === 'ko' || g.state === 'over';
    const winner = ko && g.result?.who, cheer = winner && (g.state === 'over' || g.t < 1.9);
    two.forEach((f, i) => shown[i].update(pose, f, { state: g.state, T, guardUp: g.state !== 'intro' || g.t < 1.1, won: cheer && f.who === winner }));
    shots.update(dt, ...two, { ko: ko && !cheer && g.result?.ko ? 1 : 0, orbit: g.state === 'intro' ? Math.max(0, g.t - 0.7) * 0.5 : cheer ? (winner === 'you' ? 0.5 : -0.5) : 0, focus: cheer ? two.find(f => f.who === winner) : null });
    sparks.update(g.still ? 0 : g.dt ?? dt);
  }
  function drawSelect(dt) {
    since += dt;
    if (since > LOAD_AFTER) wanted.forEach((id, i) => { if (id && id !== 'random' && shown[i]?.id !== id) put(i, id); });
    dolls.forEach((d, i) => {
      if (!shown[i]) return;
      const here = phase === 'versus' || wanted[i] && wanted[i] !== 'random'; shown[i].root.visible = !!here; if (!here) return;
      if (d.move) { const m = MOVES[d.move]; d.t += dt; d.y = m.hop ? Math.max(0, Math.sin((d.t / (m.time * 0.85)) * Math.PI) * m.hop) : 0; if (d.t >= m.time) { d.move = null; d.y = 0; } }
      shown[i].update(dt, d, { state: 'select', T, guardUp: true });
    });
    sparks.update(dt);
    const c = shots.camera, wide = Math.max(1, 1.7 / c.aspect); c.position.set(0, 1.2, 5.1 * wide); c.lookAt(0, 0.72, 0);
    stage.light(new THREE.Vector3(), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, 1));
  }

  const self = {
    title: 'Courtyard Clash', names: [SHORT, 'Usman'], hint: 'Game shuru ho rahi hai… Space se seedha andar',
    begin() {
      phase = 'sofa'; played = false; lounge.show(true); ui.show(); stage.set('roof'); put(0, ids[0]); put(1, ids[1]); shots.cut();
      demo = createFight({ chars: ids.map(id => fighterOf(id).stats), brains: [makeBrain(0.7), makeBrain(0.7)] });
      renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    },
    end() { lounge.show(false); ui.show(); music.stop(); voice.stop(); renderer.shadowMap.enabled = false; phase = 'sofa'; game = null; },
    onLeave(fn) { leave = fn; },
    // Esc: back a step, or a pause. false: leave the game
    escape() {
      if (phase === 'match') { pause(!paused); return true; }
      if (phase === 'versus') return true;
      return phase === 'select' && select.back();
    },
    art: id => fighterArt(renderer, models, id),
    get phase() { return phase; }, get match() { return game; }, select, shown,
    get full() { return phase !== 'sofa'; },
    update(dt, time, keys, camera) {
      T = time;
      if (phase === 'sofa') {
        if (keys.pressed.has('Space') || keys.pressed.has('Enter')) lounge.skip();
        demo.update(dt); drawFight(demo, dt); lounge.update(dt, T, camera);
        if (lounge.done) toSelect();
        return;
      }
      if (phase === 'select') { select.update(dt, keys.pressed); if (phase === 'select') { drawSelect(dt); return; } }
      if (phase === 'versus') { waiting -= dt; if (waiting < VERSUS - 0.5 && (keys.pressed.has('Enter') || keys.pressed.has('Space'))) waiting = 0; drawSelect(dt); if (waiting <= 0) toMatch(); return; }
      if (paused) return;
      if (phase === 'match') { react(game.update(dt, input.read(keys, dt, duo()))); if (endIn && (endIn -= dt) <= 0) toEnd(); ui.paintHud(game, dt); } else if (keys.pressed.has('Enter')) { document.querySelector('.clash-end .main')?.click(); if (phase !== 'end') return; }
      drawFight(game, dt);
    },
    render(view) {
      const c = shots.camera; c.aspect = this.full ? view.aspect : 16 / 9; c.updateProjectionMatrix();
      if (this.full) { renderer.render(stage.scene, c); return true; }
      renderer.setRenderTarget(lounge.target); renderer.render(stage.scene, c); renderer.setRenderTarget(null);
      return false;
    },
    score: () => ({ you: '', them: '', message: '', over: null, played }),
  };
  return self;
}
