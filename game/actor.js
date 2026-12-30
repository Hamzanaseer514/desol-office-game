// Drives one person through a scene: walking a route, sitting, carrying, holding.
import * as THREE from 'three';

const SPEED = 1.25, NEAR = 0.06;

// two people never walk through each other: the ones on the move step aside
export function separate(actors, room = 0.46) {
  for (let i = 0; i < actors.length; i++) for (let j = i + 1; j < actors.length; j++) {
    const a = actors[i], b = actors[j], dx = a.x - b.x, dz = a.z - b.z, d = Math.hypot(dx, dz);
    // someone held up for long gives up being polite, so a scene can never jam
    const movers = [a, b].filter(p => p.route.length && p.leg < 4);
    if (!movers.length || d >= room || d < 1e-3) continue;
    for (const p of movers) {
      const push = ((room - d) / d / movers.length) * (p === a ? 1 : -1);
      // away, and a little to the side, so two people meeting head on go round each other
      p.x += (dx - dz * 0.8) * push; p.z += (dz + dx * 0.8) * push;
    }
  }
}

export function makeActor(avatar, name) {
  const at = new THREE.Vector3(), head = new THREE.Vector3();
  return {
    avatar, name,
    x: 0, z: 0, yaw: 0, sitting: false, typing: false, keys: null, glance: 0, reach: null, route: [], speed: 0, laughing: 0, nod: 0, tilt: 0, leg: 0, pace: SPEED,
    place(x, z, yaw = this.yaw, sitting = false) {
      Object.assign(this, { x, z, yaw, sitting, route: [], reach: null, typing: false, keys: null, glance: 0, laughing: 0, nod: 0, tilt: 0 });
      avatar.root.rotation.y = yaw; avatar.root.visible = true;
    },
    // points = [[x, z], ...]; face = yaw to turn to on arrival
    go(points, face = null) { this.sitting = this.typing = false; this.route = points.map(p => [...p]); this.face = face; this.leg = 0; },
    get arrived() { return !this.route.length; },
    // a point in front of them, `side` to their left, at height y
    front(distance, side, y, out = new THREE.Vector3()) {
      return out.set(this.x + Math.sin(this.yaw) * distance + Math.cos(this.yaw) * side, y, this.z + Math.cos(this.yaw) * distance - Math.sin(this.yaw) * side);
    },
    headAt() { return head.set(this.x, this.sitting ? 1.42 : 1.95, this.z); },
    update(dt, time) {
      this.speed = 0; this.laughing = Math.max(0, this.laughing - dt);
      if (this.route.length) {
        this.leg += dt;
        const [tx, tz] = this.route[0], distance = Math.hypot(tx - this.x, tz - this.z);
        if (distance < NEAR) { this.leg = 0; this.route.shift(); if (!this.route.length && this.face !== null) this.yaw = this.face; }
        else {
          const step = Math.min(distance, this.pace * dt);
          this.yaw = Math.atan2(tx - this.x, tz - this.z);
          this.x += ((tx - this.x) / distance) * step; this.z += ((tz - this.z) / distance) * step; this.speed = this.pace;
        }
      }
      at.set(this.x, 0, this.z);
      avatar.update(dt, { x: this.x, z: this.z, yaw: this.yaw, speed: this.speed, sitting: this.sitting, typing: this.typing, keys: this.keys, glance: this.glance, reach: this.reach, nod: this.nod, tilt: this.tilt, laugh: this.laughing > 0, time });
    },
  };
}
