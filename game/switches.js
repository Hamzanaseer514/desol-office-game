// The switch boards on the walls: he steps up to one, reaches out and flips it.
import * as THREE from 'three';
import { makePlate } from 'game/switch-plates.js';
import { MORE } from 'game/more-switches.js';

const REACH = 1.15, AIM = 0.9; // how close, and how squarely (radians) he must face the board
const STAND = 0.42, SHOULDER = 0.14; // where he stands to press: out from the wall, hand in line
const FLIP = 0.35, DONE = 0.8, STEP_MAX = 0.7;
const FORBIDDEN = { 'a-director': 'Yeh Amjad bhai ka office hai. Yahan light band karna mana hai.' };

// these two boards are behind the open glass door, where he cannot get to them (and got stuck):
// their switches are on clear wall instead
const MOVED = { 'a-lobby': { x: 1.2, z: -6.525, yaw: 0, y: 1.15 }, 'a-staff': { x: -0.075, z: -6.62 } };

export function makeSwitches({ world, scene, vis, daylight, sound }) {
  const boards = [...world.items.filter(i => i.type === 'switches'), ...MORE].map(item => {
    const i = { ...item, y: item.o.y || 1.25, ...MOVED[item.room] };
    const nx = Math.sin(i.yaw), nz = Math.cos(i.yaw);
    // a step out of the wall, to know which room it serves
    const fx = i.x + nx * 0.35, fz = i.z + nz * 0.35;
    const room = world.rooms.find(r => r.world.some(b => fx > b.x1 && fx < b.x2 && fz > b.z1 && fz < b.z2));
    const face = Math.atan2(-nx, -nz); // turned towards the wall
    const stand = [i.x + nx * STAND + Math.cos(face) * SHOULDER, i.z + nz * STAND - Math.sin(face) * SHOULDER];
    return { x: i.x, z: i.z, yaw: i.yaw, face, stand, y: i.y, room: room?.id || i.room, roomNo: world.roomNo(fx, fz), name: room?.name || 'Room' };
  });
  const plates = boards.map(b => makePlate(scene, vis, b));
  let flip = null;

  return {
    boards,
    get busy() { return !!flip; },
    // the board in front of him, on this side of the wall. yaw = the way he looks
    near(x, z, yaw) {
      const far = b => Math.hypot(x - b.x, z - b.z);
      const side = b => world.rooms.find(r => r.id === b.room)?.world.some(r => x > r.x1 && x < r.x2 && z > r.z1 && z < r.z2);
      const ahead = b => Math.acos(THREE.MathUtils.clamp((-Math.sin(yaw) * (b.x - x) - Math.cos(yaw) * (b.z - z)) / Math.max(far(b), 1e-3), -1, 1)) < AIM;
      return boards.filter(b => far(b) < REACH && side(b) && ahead(b)).sort((a, b) => far(a) - far(b))[0] || null;
    },
    label: b => (FORBIDDEN[b.room] ? `${b.name}: light (band karna mana hai)` : `${b.name}: light ${daylight.isOn(b.room) ? 'band' : 'chalu'} karein`),
    // returns why not, when this one may not be touched
    press(board) {
      if (FORBIDDEN[board.room]) return FORBIDDEN[board.room];
      flip ||= { board, t: 0, step: 0, pressed: false };
      return null;
    },
    // where his right hand should be, while he reaches for the board
    get reach() { return flip?.there ? new THREE.Vector3(flip.board.x, flip.board.y, flip.board.z) : null; },
    get facing() { return flip ? flip.board.face : null; },
    update(dt, walk, at) {
      plates.forEach((plate, i) => plate.show(daylight.isOn(boards[i].room)));
      if (!flip) return;
      const [x, z] = flip.board.stand, gap = Math.hypot(x - at.x, z - at.z);
      // step up to it first, turning to face the wall
      if (!flip.there) {
        const k = Math.min(1, dt * 6);
        at.x += (x - at.x) * k; at.z += (z - at.z) * k;
        walk.yaw += Math.atan2(Math.sin(flip.board.yaw - walk.yaw), Math.cos(flip.board.yaw - walk.yaw)) * k;
        walk.apply();
        flip.step += dt;
        flip.there = gap < 0.08 || flip.step > STEP_MAX;
        return;
      }
      flip.t += dt;
      if (!flip.pressed && flip.t >= FLIP) {
        flip.pressed = true;
        daylight.toggle(flip.board.room);
        sound.cloth();
      }
      if (flip.t >= DONE) flip = null;
    },
  };
}
