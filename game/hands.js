// Picking up, carrying and throwing loose things, and opening doors.
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export function makeHands(world, walk, head, sound, phys) {
  const P = head.position;
  let charge = null;
  const drop = () => { charge = null; if (phys?.held) phys.release(); };
  return {
    drop,
    startThrow(now) { if (phys?.held) charge = now; },
    endThrow(now) {
      if (charge === null || !phys?.held) { charge = null; return; }
      const k = clamp((now - charge) / 0.8, 0.12, 1), c = Math.cos(walk.pitch);
      phys.release([-Math.sin(walk.yaw) * c, Math.sin(walk.pitch) + 0.16, -Math.cos(walk.yaw) * c], phys.held.K.speed * (0.35 + 0.65 * k));
      sound.whoosh(); charge = null;
    },
    carry(now) {
      const o = phys?.held; if (!o) return;
      if (o.lost) { drop(); return; }
      const big = o.K.r > 0.05 || o.K.box?.[1] > 0.1, back = charge === null ? 0 : Math.min(1, (now - charge) / 0.8) * 0.14;
      const r = (big ? 0.62 : 0.5) * Math.cos(Math.max(-0.9, walk.pitch)) - back, side = big ? 0 : 0.17, n = Math.sin(walk.yaw), c = Math.cos(walk.yaw);
      phys.aim(P.x - n * r + c * side, Math.max(0.2, P.y - (big ? 0.27 : 0.2) + Math.sin(walk.pitch) * 0.6), P.z - c * r - n * side, walk.yaw);
    },
    // the door or loose thing in front of the player: { act, text } or null
    target() {
      const fx = -Math.sin(walk.yaw), fz = -Math.cos(walk.yaw);
      let best = null, score = Infinity;
      const test = (x, z, range, act, text) => {
        const dx = x - P.x, dz = z - P.z, d = Math.hypot(dx, dz); if (d > range) return;
        const angle = Math.acos(clamp((dx * fx + dz * fz) / Math.max(d, 1e-3), -1, 1)); if (d > 0.6 && angle > 0.8) return;
        if (angle + d * 0.15 < score) { score = angle + d * 0.15; best = { act, text }; }
      };
      if (phys && !phys.held) for (const o of phys.loose) { const t = o.body.translation(); test(t.x, t.z, 1.4, () => { phys.grab(o); sound.cloth(); }, 'Pick up the ' + o.name); }
      for (const d of world.doors) {
        if (d.locked) test(d.center[0], d.center[1], 1.7, () => {}, d.note || 'This door stays closed');
        else if (d.thumb?.needs(P.x)) continue; // the thumb scanner opens this one
        else test(d.center[0], d.center[1], 1.7, () => { d.open = !d.open; sound.door(); }, d.open ? 'Close the door' : 'Open the door');
      }
      return best;
    },
  };
}
