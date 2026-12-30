// Table football: a working table takes the place of the painted one, so the rods can move.
import * as THREE from 'three';
import { createFoosball, RODS, SPACING, FIELD_X, FIELD_Z, GOAL } from 'game/foosball-rules.js';
import { frame, material, mesh, box } from 'game/game-kit.js';
import { hide } from 'game/relight.js';

const ROD_Y = 0.875, HANDLE = 0.54, STAND = 0.68;

function buildTable(scene, item) {
  const table = new THREE.Group(); table.position.set(item.x, 0, item.z); table.rotation.y = item.yaw; scene.add(table);
  const dark = material('#19191b', { roughness: 0.35 }), green = material('#2f8f3a'), white = material('#e8ece8'),
    steel = material('#c9ced4', { metalness: 0.7, roughness: 0.3 }), wood = material('#8a5a33');
  box(1.42, 0.3, 0.76, dark, table, 0, 0.62, 0);
  for (const x of [-0.62, 0.62]) for (const z of [-0.3, 0.3]) box(0.09, 0.48, 0.09, dark, table, x, 0.24, z);
  box(2 * FIELD_X, 0.01, 2 * FIELD_Z, green, table, 0, 0.782, 0);
  box(0.006, 0.002, 2 * FIELD_Z, white, table, 0, 0.789, 0);
  const circle = mesh(new THREE.RingGeometry(0.075, 0.081, 40), white, table, 0, 0.789, 0); circle.rotation.x = -Math.PI / 2;
  for (const s of [-1, 1]) {
    box(1.42, 0.13, 0.045, wood, table, 0, 0.835, s * (FIELD_Z + 0.028));
    for (const z of [-1, 1]) box(0.09, 0.13, FIELD_Z - GOAL, wood, table, s * (FIELD_X + 0.05), 0.835, z * (GOAL + FIELD_Z) / 2);
    box(0.012, 0.09, 2 * GOAL, material('#050505'), table, s * (FIELD_X + 0.085), 0.82, 0);
  }
  const shirts = [material('#2f6fd6'), material('#d0342c')], skin = material('#e3b48c');
  const rods = RODS.map(rod => {
    const group = new THREE.Group(), near = rod.team === 0 ? 1 : -1; group.position.set(rod.x, ROD_Y, 0); table.add(group);
    const bar = mesh(new THREE.CylinderGeometry(0.008, 0.008, 1.08, 10), steel, group); bar.rotation.x = Math.PI / 2;
    const grip = mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.11, 12), dark, group, 0, 0, near * HANDLE); grip.rotation.x = Math.PI / 2;
    for (let k = 0; k < rod.men; k++) {
      const z = (k - (rod.men - 1) / 2) * SPACING;
      box(0.026, 0.055, 0.032, shirts[rod.team], group, 0, -0.012, z);
      mesh(new THREE.SphereGeometry(0.015, 12, 10), skin, group, 0, 0.03, z);
      box(0.018, 0.034, 0.028, shirts[rod.team], group, 0, -0.056, z);
    }
    return group;
  });
  const ball = mesh(new THREE.SphereGeometry(0.018, 16, 12), white, table, 0, 0.806, 0);
  return { table, rods, ball };
}

export function makeFoosball({ scene, world, pieces, vis, character, opponent, sound }) {
  const item = world.items.find(i => i.type === 'foosball'), { at, facing } = frame(item);
  pieces.filter(p => p.type === 'foosball').forEach(hide);
  const parts = buildTable(scene, item);
  vis.tag(parts.table, world.roomNo(item.x, item.z));
  const eye = new THREE.Vector3(), look = new THREE.Vector3(), spot = new THREE.Vector3(), left = new THREE.Vector3(), right = new THREE.Vector3();
  let game = null, want = 0;

  // hands on two of their own rods
  function player(avatar, side, x, leftRod, rightRod, dt, T) {
    const hold = (i, out) => at(RODS[i].x, ROD_Y - 0.02, side * (HANDLE + 0.02) + game.rods[i].offset, out);
    at(x, 0, side * STAND, spot);
    avatar.update(dt, { x: spot.x, z: spot.z, yaw: facing(0, -side), speed: 0, sitting: false, time: T, reach: { l: hold(leftRod, left), r: hold(rightRod, right) } });
  }

  function show() {
    game.rods.forEach((rod, i) => {
      parts.rods[i].position.z = rod.offset;
      const swing = rod.kick > 0 ? Math.sin((1 - rod.kick / 0.32) * Math.PI * 2) : 0;
      parts.rods[i].rotation.z = swing * (rod.team === 0 ? 1 : -1) * 1.1;
    });
    parts.ball.position.set(game.ball.x, 0.806, game.ball.z);
  }

  return {
    title: 'Foosball', names: ['You (blue)', 'Usman (red)'],
    hint: 'Move the mouse (or A / D) to slide your rods · Space or click to kick · you shoot to the right · first to 3',
    begin() { game = createFoosball(); want = 0; opponent.root.visible = true; show(); },
    end() { opponent.root.visible = false; game = createFoosball(); show(); },
    update(dt, T, input, camera) {
      // the rods run towards you and away: moving the mouse up pushes them away
      if (input.pointerY !== null) want = input.pointerY * 1.3;
      want += ((input.keys.has('KeyD') || input.keys.has('KeyS') ? 1 : 0) - (input.keys.has('KeyA') || input.keys.has('KeyW') ? 1 : 0)) * 2.6 * dt;
      want = Math.max(-1, Math.min(1, want));
      game.move(want);
      if (input.pressed.has('Space') || input.pressed.has('Click')) game.kick();
      for (const event of game.update(dt)) {
        if (event === 'kick') sound.knock(0.8); else if (event === 'knock' || event === 'wall') sound.tick(0.45);
        else if (event === 'won') sound.good(); else if (event === 'lost') sound.bad();
      }
      show();
      player(character, 1, -0.22, 1, 3, dt, T);
      player(opponent, -1, 0.22, 6, 4, dt, T);
      camera.fov = 56; camera.position.copy(at(0, 1.9, 0.5, eye)); camera.lookAt(at(0, 0.78, -0.02, look));
    },
    score: () => ({ you: game.you, them: game.them, message: game.message, over: game.winner }),
  };
}
