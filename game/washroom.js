// Swaps the broken washroom fixtures for new ones, after the baked light is loaded.
// The office geometry itself is not rebuilt: the baked light would stop matching.
import { Pen } from 'office/pen.js';
import { toWorld } from 'office/scene.js';
import { toilet, basin, washHose, paperRoll, squatPan, deskSet } from 'game/fixtures.js';
import { addLit, lightSamples, hide } from 'game/relight.js';
import { findMyDesk, lightScreen } from 'game/my-desk.js';

const OLD = new Set(['wcSet', 'squatWc', 'basin']);
// wall faces in the local plan of a flat (see office/layout.js)
const NORTH = 8.725, WEST = 0.075, EAST = 2.325, BACK_WEST = -4.625, BACK_SOUTH = 3.575;
const DIR = { N: [0, 1], S: [0, -1], E: [1, 0], W: [-1, 0] };

// [shape, x, n, facing]
const westRoom = [[toilet, BACK_WEST, 4.3, 'E'], [paperRoll, -4.15, BACK_SOUTH, 'N'], [washHose, BACK_WEST, 3.85, 'E'], [basin, -2.6, BACK_SOUTH, 'N']];
const attached = [[toilet, 1.6, NORTH, 'S'], [washHose, 2.05, NORTH, 'S'], [paperRoll, EAST, 8.3, 'W'], [basin, WEST, 7.75, 'E']];
const PLAN = {
  A: [...attached, ...westRoom],
  B: [...attached, ...westRoom],
  C: [[squatPan, 1.15, NORTH, 'S'], [washHose, 1.85, NORTH, 'S'], [basin, WEST, 7.6, 'E'], ...westRoom],
};

function place(pen, world, flat, x, n, facing) {
  const [wx, wz] = toWorld(flat, x, n), [ax, az] = toWorld(flat, x + DIR[facing][0], n + DIR[facing][1]);
  const inside = [wx + (ax - wx) * 0.2, wz + (az - wz) * 0.2];
  pen.at(wx, 0, wz, Math.atan2(ax - wx, az - wz));
  pen.room = world.roomNo(...inside);
}

export function fixOffice(world, pieces) {
  const old = pieces.filter(piece => OLD.has(piece.type));
  const samples = lightSamples(old);
  old.forEach(hide);

  const pen = new Pen(world.roomNo);
  for (const [flat, list] of Object.entries(PLAN)) {
    for (const [shape, x, n, facing] of list) { place(pen, world, flat, x, n, facing); shape(pen); }
  }
  addLit(world, pen, 'washrooms', samples);

  // the hall desk without a monitor gets one
  addDeskSet(world, pieces, world.items.find(item => item.o.mine), deskSet, 'halldesk');
  addDeskSet(world, pieces, findMyDesk(world), lightScreen, 'mydesk');
}

function addDeskSet(world, pieces, desk, shape, name) {
  const pen = new Pen(world.roomNo);
  pen.at(desk.x, 0, desk.z, desk.yaw); pen.room = world.roomNo(desk.x, desk.z);
  shape(pen);
  const nearby = pieces.filter(piece => piece.type === 'workstation' && Math.hypot(piece.x - desk.x, piece.z - desk.z) < 1.3);
  addLit(world, pen, name, lightSamples(nearby));
}
