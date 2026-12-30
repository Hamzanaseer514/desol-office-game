// A selfie with Hamza Shafique: he stands beside the player, the picture is what the phone sees,
// three, two, one, and the photo comes up to keep or to put away.
import * as THREE from 'three';
import { $ } from 'game/hud.js';
import { SELFIE } from 'game/shafique-lines.js';

const JOIN = 4, LISTEN = 9, FACE_FROM = 0.9, COUNT = 0.95, LEAD = 1.5, APART = 0.44; // seconds, and metres between the two
const ARM = 0.62, LENS = 1.66;
const ease = k => { const t = Math.min(1, Math.max(0, k)); return t * t * (3 - 2 * t); };

// hooks: say(line), talking(), onStart(), onEnd()
export function makeSelfie({ nav, shafique, sound, hooks }) {
  const { actor, walker } = shafique, box = $('selfie'), count = $('selfie-count'), photo = $('selfie-photo'), print = $('selfie-print');
  const eye = new THREE.Vector3(), look = new THREE.Vector3(), wrist = new THREE.Vector3(), phone = new THREE.Vector3(), matrix = new THREE.Matrix4(), turn = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
  let stage = null, t = 0, yaw = 0, at = null, view = 0, snap = false;

  const from = (forward, left, y, out) => out.set(at.x + Math.sin(yaw) * forward + Math.cos(yaw) * left, y, at.z + Math.cos(yaw) * forward - Math.sin(yaw) * left);
  // the way to face: open in front for the arm, and free beside him for the other
  function choose(player) {
    at = { x: player.x, z: player.z };
    const start = player.yaw + Math.PI;
    for (const clear of [1.5, 1.0, 0.75]) for (let i = 0; i < 16; i++) {
      yaw = start + Math.ceil(i / 2) * (i % 2 ? 1 : -1) * (Math.PI / 8);
      const front = from(clear, 0, 0, eye), beside = from(0, APART, 0, look);
      if (!nav.wallBetween(at.x, at.z, front.x, front.z) && nav.free(beside.x, beside.z) && !nav.wallBetween(at.x, at.z, beside.x, beside.z)) return;
    }
    yaw = start;
  }
  function stop() {
    if (!stage) return;
    stage = null; box.hidden = photo.hidden = true; view = 0; snap = false;
    actor.glance = actor.nod = actor.tilt = 0; shafique.pose(0); shafique.posed(); hooks.onEnd();
  }
  $('selfie-close').onclick = stop;
  $('selfie-save').onclick = () => { const a = document.createElement('a'); a.href = print.toDataURL('image/jpeg', 0.92); a.download = 'Selfie.jpg'; a.click(); };
  addEventListener('keydown', e => {
    if (!stage) return;
    if (e.code === 'Escape' || (stage === 'photo' && t > 0.6 && ['KeyE', 'Enter', 'Space'].includes(e.code))) { e.preventDefault(); e.stopImmediatePropagation(); stop(); }
  }, true);

  return {
    get busy() { return !!stage; }, get stage() { return stage; },
    get facing() { return stage ? yaw : null; },
    // the arm that holds the phone out
    get reach() { return stage && stage !== 'join' ? { r: from(ARM - 0.1, -0.2, LENS - 0.16, wrist), touch: from(ARM, -0.14, LENS - 0.05, phone), curl: 0.4 } : null; },
    start(player) {
      choose(player); stage = 'join'; t = 0;
      const p = from(0, APART, 0, new THREE.Vector3());
      walker.go([p.x, p.z], yaw, 1.6); hooks.onStart();
    },
    stop,
    update(dt) {
      if (!stage) return;
      t += dt;
      if (stage === 'join') {
        if ((!actor.arrived && t < JOIN) || (hooks.talking() && t < LISTEN)) return; // he is there, and has said his piece
        const p = from(0, APART, 0, look); actor.route = []; actor.x = p.x; actor.z = p.z; actor.yaw = yaw - 0.38; // towards the lens
        stage = 'count'; t = 0; hooks.say(SELFIE.pose); return;
      }
      if (stage === 'count') {
        // shy at first, looking away; then he makes his selfie face
        const k = ease((t - FACE_FROM) / 1.1); shafique.pose(k);
        actor.glance = 0.75 * (1 - k) - 0.12 * k; actor.nod = 0.16 * (1 - k) - 0.04 * k; actor.tilt = 0.17 * k;
        const n = Math.ceil((LEAD + COUNT * 3 - t) / COUNT), text = t > LEAD && n > 0 ? String(n) : '';
        if (text !== count.textContent) { count.textContent = text; if (text) sound.tick(1, true); }
        box.hidden = t < 0.5;
        if (n <= 0) { stage = 'flash'; t = 0; snap = true; sound.beep(); }
      } else if (stage === 'flash' && !snap && t > 0.35) { stage = 'photo'; t = 0; photo.hidden = false; document.exitPointerLock?.(); hooks.say(SELFIE.after); }
      box.dataset.stage = stage;
    },
    camera(dt, camera) {
      if (!stage || stage === 'join') return;
      view = Math.min(1, view + dt / 0.7);
      from(ARM + 0.12, 0.1, LENS, eye); from(0, APART / 2, 1.6, look);
      matrix.lookAt(eye, look, UP); turn.setFromRotationMatrix(matrix);
      const k = ease(view); camera.position.lerp(eye, k); camera.quaternion.slerp(turn, k);
    },
    get watching() { return !!stage && stage !== 'join'; },
    // right after the picture is drawn, while it can still be read
    drawn(canvas) {
      if (!snap) return;
      snap = false;
      const h = canvas.height * 0.8, w = Math.min(canvas.width, h * 1.0), g = print.getContext('2d');
      g.drawImage(canvas, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h, 0, 0, print.width, print.height);
    },
  };
}
