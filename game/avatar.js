// One person: walks, stands, sits and types. The model's front is +z.
import * as THREE from 'three';
import { clone } from 'vendor/SkeletonUtils.js';
import { reach, aim } from 'game/ik.js';
import { makePhoneModel } from 'game/phone-model.js';
import { dress } from 'game/looks.js';
import { TEAM } from 'game/team.js';

const shadowMaterial = new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.25, depthWrite: false });
const UP = new THREE.Vector3(0, 1, 0), side = new THREE.Vector3(), target = new THREE.Vector3(), pole = new THREE.Vector3(), turn = new THREE.Quaternion(), parent = new THREE.Quaternion(), world = new THREE.Quaternion();

// id: a stock figure ('woman1') or someone in the team ('amjad')
export function makeAvatar(scene, models, id) {
  const look = TEAM[id], model = models[look?.model || id], root = new THREE.Group(), body = clone(model.scene);
  if (look) dress(body, look, id, models); // before it is shrunk and posed
  body.scale.setScalar(0.01); root.add(body); // the models are in centimetres
  const bone = name => body.getObjectByName(name);
  const head = bone('Bip01_Head'), spine = bone('Bip01_Spine1');
  const arms = [['L', 1], ['R', -1]].map(([s, x]) => ({
    x, upper: bone(`Bip01_${s}_UpperArm`), lower: bone(`Bip01_${s}_Forearm`), hand: bone(`Bip01_${s}_Hand`), middle: bone(`Bip01_${s}_Finger2`),
    fingers: [1, 2, 3, 4].map(i => bone(`Bip01_${s}_Finger${i}`)),
  }));
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.24, 24), shadowMaterial);
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.012; root.add(shadow);
  scene.add(root);

  const mixer = new THREE.AnimationMixer(body);
  const actions = Object.fromEntries(model.clips.map(clip => {
    const action = mixer.clipAction(clip);
    if (clip.name !== 'walk') action.setLoop(THREE.LoopPingPong); // no jump where the clip ends
    action.play(); action.setEffectiveWeight(clip.name === 'idle' ? 1 : 0);
    return [clip.name, action];
  }));
  mixer.update(Math.random() * 8); // people do not move in step

  const weights = { idle: 1, walk: 0, sit: 0 };
  let typing = 0, call = 0, ear = 0, phone = null;
  const headAt = new THREE.Vector3(), held = new THREE.Vector3(), atEar = new THREE.Vector3(), atHand = new THREE.Vector3();
  // bones that are adjusted after the animation are put back before the next one
  const adjusted = [head, spine, ...arms.flatMap(a => [a.upper, a.lower, a.hand, ...a.fingers])].filter(Boolean);
  const saved = adjusted.map(b => b.quaternion.clone());

  const offset = (x, y, z, out) => out.set(x, y, z).applyAxisAngle(UP, root.rotation.y).add(root.position);

  // turns a bone about an axis of the room, on top of the animation
  function twist(b, axis, angle) {
    b.updateWorldMatrix(true, false); b.getWorldQuaternion(world); b.parent.getWorldQuaternion(parent);
    b.quaternion.copy(parent.invert().multiply(turn.setFromAxisAngle(axis, angle)).multiply(world));
    b.updateWorldMatrix(false, true);
  }

  // the right hand holds the phone: in front of him while it rings, flat against the ear in a call
  function holdPhone(arm) {
    if (!phone) { phone = makePhoneModel(); root.add(phone); }
    head.getWorldPosition(headAt); root.worldToLocal(headAt);
    atEar.set(headAt.x - 0.098, headAt.y + 0.035, headAt.z + 0.025);
    atHand.set(-0.13, headAt.y - 0.36, headAt.z + 0.3);
    held.lerpVectors(atHand, atEar, ear);
    phone.position.copy(held);
    // at the ear: screen to the head, bottom towards the mouth. In the hand: screen up to the eyes
    phone.rotation.set(THREE.MathUtils.lerp(0.85, -0.55, ear), THREE.MathUtils.lerp(0, -Math.PI / 2, ear), 0, 'XYZ');
    phone.updateMatrixWorld();
    // wrist under and behind the phone, fingers running up its back
    target.set(held.x - 0.028 * ear, held.y - 0.085 - 0.01 * (1 - ear), held.z + 0.012 * ear - 0.03 * (1 - ear)); root.localToWorld(target);
    offset(-0.5, 0.85, 0.1 + 0.1 * (1 - ear), pole);
    reach(arm.upper, arm.lower, arm.hand, target, pole, call);
    target.set(held.x - 0.012 * ear, held.y + 0.02, held.z - 0.015 * ear + 0.02 * (1 - ear)); root.localToWorld(target);
    aim(arm.hand, arm.middle, target, call);
    arm.fingers.forEach((f, i) => f?.rotateZ((i ? 0.45 : 0.15) * call));
  }

  return {
    root,
    // state: { x, z, yaw, speed, sitting, typing, keys: Vector3, phone: 'ringing' | 'talking' | null, time, glance }
    update(dt, state) {
      root.position.set(state.x, 0, state.z);
      const delta = Math.atan2(Math.sin(state.yaw - root.rotation.y), Math.cos(state.yaw - root.rotation.y));
      root.rotation.y += delta * Math.min(1, dt * 12);
      const moving = !state.sitting && state.speed > 0.15;
      const goal = { idle: !state.sitting && !moving ? 1 : 0, walk: moving ? 1 : 0, sit: state.sitting ? 1 : 0 };
      const blend = Math.min(1, dt * (state.blend || 7));
      for (const name of Object.keys(weights)) { weights[name] += (goal[name] - weights[name]) * blend; actions[name].setEffectiveWeight(weights[name]); }
      actions.walk.timeScale = Math.max(0.4, state.speed / model.walkSpeed); // feet keep pace with the floor
      typing += ((state.sitting && state.typing && state.keys ? 1 : 0) - typing) * Math.min(1, dt * 5);
      if (!state.keys) typing = 0; // moved away from the keyboard at once, as between scenes
      call += ((state.phone ? 1 : 0) - call) * Math.min(1, dt * 6);
      ear += ((state.phone === 'talking' ? 1 : 0) - ear) * Math.min(1, dt * 5);

      adjusted.forEach((b, i) => b.quaternion.copy(saved[i]));
      mixer.update(dt);
      adjusted.forEach((b, i) => saved[i].copy(b.quaternion));
      root.updateWorldMatrix(false, true);
      shadow.visible = !state.sitting;

      if (state.laugh) { // shoulders shake, head back
        side.set(Math.cos(root.rotation.y), 0, -Math.sin(root.rotation.y));
        const shake = Math.sin(state.time * 15 + root.position.x * 7);
        twist(spine, side, -0.05 + shake * 0.05); twist(head, side, -0.16 + shake * 0.09);
      }
      if (state.stagger) { // knocked off balance
        side.set(Math.cos(root.rotation.y), 0, -Math.sin(root.rotation.y));
        twist(spine, side, -0.3 * state.stagger); twist(head, side, -0.2 * state.stagger);
      }
      if (state.nod) { side.set(Math.cos(root.rotation.y), 0, -Math.sin(root.rotation.y)); twist(head, side, state.nod); }
      if (state.tilt) { side.set(Math.sin(root.rotation.y), 0, Math.cos(root.rotation.y)); twist(head, side, state.tilt); } // to one shoulder
      if (state.glance) twist(head, UP, state.glance); // turn the head
      if (phone) phone.visible = call > 0.35;
      for (const arm of arms) {
        if (typing > 0.02) { // hands rest over the keyboard, fingers tap
          const tap = Math.sin(state.time * 11 + arm.x * 2 + state.x) * 0.008;
          target.copy(state.keys); target.x += Math.cos(root.rotation.y) * 0.13 * arm.x; target.z -= Math.sin(root.rotation.y) * 0.13 * arm.x;
          target.x -= Math.sin(root.rotation.y) * 0.1; target.z -= Math.cos(root.rotation.y) * 0.1; target.y += 0.035 + tap;
          offset(arm.x * 0.6, 0.6, -0.2, pole);
          reach(arm.upper, arm.lower, arm.hand, target, pole, typing);
          target.copy(state.keys); target.x += Math.cos(root.rotation.y) * 0.1 * arm.x; target.z -= Math.sin(root.rotation.y) * 0.1 * arm.x;
          aim(arm.hand, arm.middle, target, typing);
          arm.fingers.forEach((f, i) => f?.rotateZ(Math.max(0, Math.sin(state.time * 17 + i * 1.9 + arm.x)) * 0.18 * typing));
        }
        if (call > 0.02 && arm.x === -1) holdPhone(arm);
        const held = state.reach?.[arm.x === 1 ? 'l' : 'r']; // a paddle, a rod or a gamepad
        if (held) { offset(arm.x * 0.6, 0.7, -0.25, pole); reach(arm.upper, arm.lower, arm.hand, held, pole); if (state.reach.touch) aim(arm.hand, arm.middle, state.reach.touch); if (state.reach.curl) arm.fingers.forEach(f => f?.rotateZ(state.reach.curl)); }
      }
    },
  };
}
