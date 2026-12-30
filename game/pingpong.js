// Table tennis on the real table in the game room.
import { SHORT } from 'game/names.js';
import * as THREE from 'three';
import { createPong, PADDLE_X } from 'game/pingpong-rules.js';
import { frame, material, mesh, box } from 'game/game-kit.js';

const BODY_X = 1.8, HAND_SIDE = 0.2;

function paddle(scene, color) {
  const group = new THREE.Group(), blade = mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.014, 28), material(color), group);
  blade.rotation.z = Math.PI / 2;
  box(0.022, 0.1, 0.028, material('#b98a53'), group, 0, -0.12, 0);
  group.visible = false; scene.add(group);
  return group;
}

export function makePingPong({ scene, world, character, opponent, sound }) {
  const table = world.items.find(i => i.type === 'pingpong'), { at, facing } = frame(table);
  const red = paddle(scene, '#c4202a'), black = paddle(scene, '#17171a');
  const ball = mesh(new THREE.SphereGeometry(0.022, 16, 12), new THREE.MeshBasicMaterial({ color: '#ffb02e' }), scene);
  ball.visible = false;
  const spot = new THREE.Vector3(), eye = new THREE.Vector3(), look = new THREE.Vector3();
  let game = null, want = 0;
  const people = { you: { z: -HAND_SIDE, swing: 0 }, them: { z: -HAND_SIDE, swing: 0 } };

  function player(avatar, who, dir, paddleMesh, z, dt, T) {
    // your paddle is in the left hand, the side the camera sees
    const state = people[who], goal = z - HAND_SIDE, before = state.z;
    state.z += (goal - state.z) * Math.min(1, dt * 9);
    state.swing = Math.max(0, state.swing - dt * 4);
    const height = Math.abs(game.ball.x - dir * PADDLE_X) < 0.9 ? Math.max(0.85, Math.min(1.3, game.ball.y)) : 0.98;
    at(dir * (PADDLE_X - state.swing * 0.22), height, z, paddleMesh.position);
    paddleMesh.rotation.y = table.yaw;
    at(dir * BODY_X, 0, state.z, spot);
    const hand = paddleMesh.position.clone(); hand.y -= 0.11;
    avatar.update(dt, { x: spot.x, z: spot.z, yaw: facing(-dir, 0), speed: Math.min(1.2, Math.abs(state.z - before) / Math.max(dt, 1e-3)), sitting: false, time: T, reach: who === 'you' ? { l: hand } : { r: hand } });
  }

  return {
    title: 'Table tennis', names: [SHORT, 'Usman'],
    hint: 'Move the mouse (or A / D) to move your paddle · Space or click to serve and smash · first to 11',
    begin() { game = createPong(); want = 0; red.visible = black.visible = ball.visible = true; opponent.root.visible = true; },
    end() { red.visible = black.visible = ball.visible = false; opponent.root.visible = false; },
    update(dt, T, input, camera) {
      // seen from your end, left on the screen is +z on the table
      if (input.pointer !== null) want = -input.pointer * 1.1;
      want += ((input.keys.has('KeyA') || input.keys.has('ArrowLeft') ? 1 : 0) - (input.keys.has('KeyD') || input.keys.has('ArrowRight') ? 1 : 0)) * 1.8 * dt;
      want = Math.max(-0.85, Math.min(0.85, want));
      game.move(want);
      if (input.pressed.has('Space') || input.pressed.has('Click')) { game.swing(); people.you.swing = 1; }
      for (const event of game.update(dt)) {
        if (event === 'hit' || event === 'smash') { sound.tick(1, true); if (game.ball.x < 0) people.them.swing = 1; }
        else if (event === 'bounce') sound.tick(0.7);
        else if (event === 'won') sound.good(); else if (event === 'lost') sound.bad();
      }
      at(game.ball.x, game.ball.y, game.ball.z, ball.position);
      player(character, 'you', 1, red, game.paddle, dt, T);
      player(opponent, 'them', -1, black, game.foe, dt, T);
      camera.fov = 56; camera.position.copy(at(2.72, 1.98, 0.62, eye)); camera.lookAt(at(-0.15, 0.7, 0.02, look));
    },
    score: () => ({ you: game.you, them: game.them, message: game.message, over: game.winner }),
  };
}
