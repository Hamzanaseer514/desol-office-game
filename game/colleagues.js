// Colleagues working at their desks, with solid bodies.
import * as THREE from 'three';
import { local } from 'office/nav.js';
import { makeAvatar } from 'game/avatar.js';
import { STAFF } from 'game/people.js';

const TALK_RANGE = 1.25, LOOK_RANGE = 2.2;

// where the keyboard of the desk in front of a seat is
export function keyboardAt(seat) {
  if (seat.desk?.type === 'workstation') { const [x, z] = local(seat.desk, -0.05, 0.14); return new THREE.Vector3(x, 0.78, z); }
  return new THREE.Vector3(seat.x + Math.sin(seat.yaw) * 0.45, 0.8, seat.z + Math.cos(seat.yaw) * 0.45);
}
export const sitSpot = seat => [seat.x - Math.sin(seat.yaw) * 0.04, seat.z - Math.cos(seat.yaw) * 0.04];

export function seatColleagues(scene, models, world, nav, phys, vis, mySeat) {
  const desks = nav.seats.filter(s => s.kind === 'desk' && s !== mySeat);
  const list = STAFF.map((person, i) => {
    const seat = [...desks].sort((a, b) => Math.hypot(a.x - person.x, a.z - person.z) - Math.hypot(b.x - person.x, b.z - person.z))[0];
    const avatar = makeAvatar(scene, models, person.model);
    const [x, z] = sitSpot(seat);
    phys?.sitOn(seat, true);
    const solid = { here: true, x, z, y: 0, mode: 'sit', name: person.name };
    phys?.person(solid);
    avatar.root.rotation.y = seat.yaw;
    vis.tag(avatar.root, world.roomNo(x, z));
    return { ...person, avatar, x, z, yaw: seat.yaw, keys: keyboardAt(seat), i };
  });
  return {
    list,
    update(dt, time, player) {
      for (const p of list) {
        if (p.busy || !p.avatar.root.visible) continue; // in a scene, or nobody can see them
        const busy = p.working || Math.sin(time * 0.31 + p.i * 2.1) > -0.2; // types for a while, then rests
        let glance = 0;
        if (Math.hypot(player.x - p.x, player.z - p.z) < LOOK_RANGE) { // look at who comes near
          const to = Math.atan2(player.x - p.x, player.z - p.z) - p.yaw, angle = Math.atan2(Math.sin(to), Math.cos(to));
          glance = Math.abs(angle) < 2 ? Math.max(-1.1, Math.min(1.1, angle)) : 0;
        }
        // somebody walked into them: they rock and turn to see who
        p.hit = Math.max(0, (p.hit || 0) - dt);
        p.glance = (p.glance || 0) + (glance - (p.glance || 0)) * Math.min(1, dt * 4);
        p.avatar.update(dt, { x: p.x, z: p.z, yaw: p.yaw, speed: 0, sitting: true, typing: busy && (p.working || !glance), keys: p.keys, time, glance: p.glance, stagger: Math.max(0, p.hit - 0.8) });
      }
    },
    // neighbours sit within reach of each other: the one he faces, or else the nearest
    near(x, z, yaw) {
      const far = p => Math.hypot(p.x - x, p.z - z);
      const facing = p => (-Math.sin(yaw) * (p.x - x) - Math.cos(yaw) * (p.z - z)) / Math.max(far(p), 1e-3);
      const reach = list.filter(p => far(p) < TALK_RANGE);
      return reach.sort((a, b) => far(a) - facing(a) - (far(b) - facing(b)))[0] || null;
    },
  };
}
