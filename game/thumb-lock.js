// The thumb scanners over the handles of the front doors. From the landing a thumb opens them;
// from inside the handle does. The doors shut themselves (self-closing.js).
import * as THREE from 'three';

export const THUMB_DOORS = { 'A:entry': { name: 'Office', out: 1 }, 'C:entry': { name: 'Gaming section', out: -1 } }; // out: which way (x) the landing lies
const HEIGHT = 1.24, HANDLE = 0.35, LEAF = 0.03; // from the middle of the door to the handle; half a leaf
const REACH = 1.45, AIM = 0.8, STAND = 0.56, SHOULDER = 0.2;
const STEP = 0.55, TOUCH = 0.35, SCAN = 0.95, DONE = 0.55;
const IDLE = new THREE.Color('#3aa0ff'), WAIT = new THREE.Color('#ffffff'), OK = new THREE.Color('#2ee67a');
const ease = k => k * k * (3 - 2 * k), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const flat = (color, more) => new THREE.MeshBasicMaterial({ color, toneMapped: false, ...more });

// the lines of a fingertip, drawn once
function print() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'); g.strokeStyle = '#fff'; g.lineWidth = 5; g.lineCap = 'round';
  for (let i = 0; i < 5; i++) { const r = 9 + i * 10.5; g.beginPath(); g.ellipse(64, 66, r * 0.82, r, 0, Math.PI * (i % 2 ? 0.86 : 0.72), Math.PI * (i % 2 ? 2.22 : 2.1)); g.stroke(); }
  return new THREE.CanvasTexture(c);
}

function device(map) {
  const group = new THREE.Group(), add = (geometry, mat, z, y = 0) => { const m = new THREE.Mesh(geometry, mat); m.position.set(0, y, z); group.add(m); return m; };
  const shape = (w, h, r) => { const s = new THREE.Shape(); s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.absarc(w - r, -h + r, r, -Math.PI / 2, 0); s.lineTo(w, h - r); s.absarc(w - r, h - r, r, 0, Math.PI / 2); s.lineTo(-w + r, h); s.absarc(-w + r, h - r, r, Math.PI / 2, Math.PI); s.lineTo(-w, -h + r); s.absarc(-w + r, -h + r, r, Math.PI, Math.PI * 1.5); return s; };
  add(new THREE.ExtrudeGeometry(shape(0.041, 0.083, 0.014), { depth: 0.014, bevelEnabled: true, bevelSize: 0.002, bevelThickness: 0.002, bevelSegments: 2 }), flat('#6d727c'), 0);
  add(new THREE.ExtrudeGeometry(shape(0.037, 0.079, 0.012), { depth: 0.004, bevelEnabled: false }), flat('#0c0e13'), 0.0165);
  const ring = add(new THREE.RingGeometry(0.0255, 0.0295, 40), flat(IDLE), 0.0215, -0.018), pad = add(new THREE.CircleGeometry(0.0245, 32), flat('#1a1f2b'), 0.0212, -0.018);
  const lines = add(new THREE.PlaneGeometry(0.04, 0.04), flat(IDLE, { map, transparent: true }), 0.0217, -0.018), beam = add(new THREE.PlaneGeometry(0.044, 0.003), flat(OK), 0.022, -0.018), lamp = add(new THREE.PlaneGeometry(0.026, 0.005), flat(IDLE), 0.0215, 0.056);
  beam.visible = false;
  return { group, pad, beam, show(color, glow) { for (const m of [ring, lines, lamp]) m.material.color.copy(color).multiplyScalar(glow); } };
}

export function makeThumbLocks({ world, vis, sound, onOpen }) {
  const map = print();
  const locks = Object.entries(THUMB_DOORS).map(([id, { name, out }]) => {
    const door = world.doors.find(d => d.id === id), unit = device(map), now = door.now;
    door.set(0); // measured on the shut door, then it turns with the leaf
    unit.group.position.set(door.center[0] + out * LEAF, HEIGHT, door.center[1] - HANDLE); unit.group.rotation.y = out * Math.PI / 2;
    door.group.updateWorldMatrix(true, true); door.group.parent.add(unit.group); door.group.attach(unit.group); door.set(now);
    vis.tag(unit.group, world.roomNo(door.center[0] + out * 0.5, door.center[1]));
    const lock = { id, name, out, door, unit, wasOpen: door.open, green: 0, at: new THREE.Vector3(door.center[0] + out * (LEAF + 0.02), HEIGHT - 0.018, door.center[1] - HANDLE) };
    door.thumb = lock;
    lock.outside = x => (x - door.center[0]) * out > 0;
    // shut, and he stands on the landing: only a thumb opens it
    lock.needs = x => !door.open && lock.outside(x);
    lock.start = () => { if (!scan) scan = { lock, t: 0, stage: 'step' }; };
    return lock;
  });
  let scan = null, view = 0;
  const seen = new THREE.Vector3(), look = new THREE.Vector3(), turn = new THREE.Quaternion(), matrix = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0);

  return {
    locks,
    get busy() { return !!scan; },
    // the scanner in front of him: { lock, angle } or null. yaw = the way he looks
    near(x, z, yaw) {
      let best = null;
      for (const lock of locks) {
        if (!lock.needs(x)) continue;
        const dx = lock.at.x - x, dz = lock.at.z - z, d = Math.hypot(dx, dz); if (d > REACH) continue;
        const angle = Math.acos(clamp((-Math.sin(yaw) * dx - Math.cos(yaw) * dz) / Math.max(d, 1e-3), -1, 1));
        if (angle < AIM && (!best || angle < best.angle)) best = { lock, angle };
      }
      return best;
    },
    // his wrist, a hand's length short of the glass, and the point the fingers go to
    get reach() { return scan && scan.stage !== 'step' ? { r: new THREE.Vector3(scan.lock.at.x + scan.lock.out * 0.135, scan.lock.at.y - 0.045, scan.lock.at.z + 0.045), touch: scan.lock.at } : null; },
    get facing() { return scan ? (scan.lock.out * Math.PI) / 2 + Math.PI : null; },
    update(dt, walk, at) {
      for (const l of locks) {
        if (l.door.open && !l.wasOpen) l.green = 1.4; // whoever opened it
        l.wasOpen = l.door.open; l.green = Math.max(0, l.green - dt);
        const mine = scan?.lock === l && scan.stage === 'scan';
        l.unit.show(mine ? WAIT : l.green ? OK : IDLE, mine || l.green ? 1 : 0.7); l.unit.beam.visible = mine;
        if (mine) l.unit.beam.position.y = -0.018 + Math.cos((scan.t / SCAN) * Math.PI * 4) * 0.021;
      }
      if (!scan) return;
      scan.t += dt;
      const { lock } = scan;
      if (scan.stage === 'step') {
        const k = Math.min(1, dt * 7), x = lock.door.center[0] + lock.out * STAND, z = lock.at.z + SHOULDER; // the wall is close on the other side
        at.x += (x - at.x) * k; at.z += (z - at.z) * k;
        const yaw = (lock.out * Math.PI) / 2; walk.yaw += Math.atan2(Math.sin(yaw - walk.yaw), Math.cos(yaw - walk.yaw)) * k; walk.pitch += (-0.1 - walk.pitch) * k; walk.apply();
        if (scan.t > STEP) { scan.stage = 'touch'; scan.t = 0; }
      } else if (scan.stage === 'touch') { if (scan.t > TOUCH) { scan.stage = 'scan'; scan.t = 0; sound.tick(1, true); } } else if (scan.stage === 'scan') {
        if (scan.t > SCAN) { scan.stage = 'done'; scan.t = 0; lock.green = 1.6; sound.beep(); lock.door.open = lock.wasOpen = true; sound.door(); onOpen(lock); }
      } else if (scan.t > DONE) scan = null;
    },
    // from beside him, onto the scanner
    camera(dt, camera) {
      const on = scan && scan.stage !== 'done' ? 1 : 0;
      view = clamp(view + (on ? dt / 0.5 : -dt / 0.45), 0, 1); if (!view) return;
      const lock = scan?.lock || this.last; this.last = lock; if (!lock) return;
      seen.copy(lock.at); seen.x += lock.out * 0.36; seen.y += 0.2; seen.z += 0.58; look.copy(lock.at);
      matrix.lookAt(seen, look, UP); turn.setFromRotationMatrix(matrix);
      const k = ease(view); camera.position.lerp(seen, k); camera.quaternion.slerp(turn, k);
    },
  };
}
