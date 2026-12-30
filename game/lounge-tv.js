// The lounge before the fight fills the screen: two on the sofa with their pads, the fight on the TV.
import * as THREE from 'three';
import { sitSpot } from 'game/colleagues.js';
import { frame, material, mesh, box } from 'game/game-kit.js';

const SIT_SHOW = 1.1, ZOOM = 1.3;
const ease = k => k * k * (3 - 2 * k);

export function makeLounge({ scene, world, nav, character, opponent }) {
  const tv = world.items.find(i => i.type === 'tvStand'), { at } = frame(tv);
  const seats = nav.seats.filter(s => s.kind === 'sofa' && s.room === 'c-lounge');
  const target = new THREE.WebGLRenderTarget(960, 540, { samples: 4 }); target.texture.colorSpace = THREE.SRGBColorSpace;
  const screen = mesh(new THREE.PlaneGeometry(1.13, 0.64), new THREE.MeshBasicMaterial({ map: target.texture, toneMapped: false }), scene);
  at(0, 1.38, 0.047, screen.position); screen.rotation.y = tv.yaw; screen.visible = false;
  const pads = seats.map(seat => {
    const pad = new THREE.Group(), dark = material('#17181c', { roughness: 0.4 });
    box(0.15, 0.035, 0.08, dark, pad, 0, 0, 0);
    for (const s of [-1, 1]) box(0.04, 0.04, 0.085, dark, pad, s * 0.075, -0.012, -0.012);
    mesh(new THREE.SphereGeometry(0.009, 8, 8), material('#4fa8ff'), pad, 0.035, 0.022, 0);
    pad.position.set(seat.x + Math.sin(seat.yaw) * 0.32, 0.8, seat.z + Math.cos(seat.yaw) * 0.32); pad.rotation.y = seat.yaw;
    pad.visible = false; scene.add(pad);
    return pad;
  });
  const eye = new THREE.Vector3(), look = new THREE.Vector3(), from = new THREE.Vector3(), fromLook = new THREE.Vector3();
  let shown = 0;
  function sitting(avatar, seat, pad, dt, T) {
    const [x, z] = sitSpot(seat), sx = Math.cos(seat.yaw) * 0.085, sz = -Math.sin(seat.yaw) * 0.085;
    const l = pad.position.clone().add(new THREE.Vector3(sx, -0.02, sz)), r = pad.position.clone().add(new THREE.Vector3(-sx, -0.02, -sz));
    avatar.update(dt, { x, z, yaw: seat.yaw, speed: 0, sitting: true, time: T, reach: { l, r } });
  }
  return {
    target,
    show(on) { shown = 0; screen.visible = opponent.root.visible = on; pads.forEach(p => { p.visible = on; }); },
    // the camera has reached the TV
    get done() { return shown > SIT_SHOW + ZOOM; },
    skip() { shown = 99; },
    update(dt, T, camera) {
      shown += dt;
      sitting(character, seats[0], pads[0], dt, T); sitting(opponent, seats[1], pads[1], dt, T);
      camera.fov = 60;
      at(0.95, 1.55, 0.6, from); fromLook.set((seats[0].x + seats[1].x) / 2, 0.8, seats[0].z);
      const k = ease(Math.max(0, Math.min(1, (shown - SIT_SHOW) / ZOOM)));
      camera.position.copy(from).lerp(at(0, 1.38, 0.62, eye), k);
      camera.lookAt(look.copy(fromLook).lerp(screen.position, k));
    },
  };
}
