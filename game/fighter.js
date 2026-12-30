// A fighter in the arena: one of the office people, posed from the rules of the fight.
// `mirror` swaps left and right, so both fighters show their chest to the camera.
import * as THREE from 'three';
import { clone } from 'vendor/SkeletonUtils.js';
import { reach } from 'game/ik.js';
import { dress } from 'game/looks.js';
import { TEAM } from 'game/team.js';
import { poseFor, stance, FEET } from 'game/fight-pose.js';

const UP = new THREE.Vector3(0, 1, 0), X = new THREE.Vector3(1, 0, 0);
const HIP = 0.95, STEP = 0.13, STRAY = 0.14; // hips above the floor; a step's time; how far a foot may lag
const target = new THREE.Vector3(), pole = new THREE.Vector3(), axis = new THREE.Vector3(), way = new THREE.Vector3();
const turn = new THREE.Quaternion(), parent = new THREE.Quaternion(), world = new THREE.Quaternion(), yaw = new THREE.Quaternion();

export function makeFighter(scene, models, id, mirror) {
  const look = TEAM[id], model = models[look?.model || id], root = new THREE.Group(), body = clone(model.scene), m = mirror ? -1 : 1;
  if (look) dress(body, look, id, models);
  body.scale.setScalar(0.01); body.rotation.order = 'YXZ'; root.add(body); scene.add(root);
  body.traverse(o => { if (o.isMesh) o.castShadow = true; if (o.name === 'kameez') o.visible = false; }); // the skirt cannot follow a kick
  const bone = name => body.getObjectByName(name);
  const spine = bone('Bip01_Spine1'), chest = bone('Bip01_Spine2') || spine, head = bone('Bip01_Head');
  const limbs = Object.fromEntries(['L', 'R'].map((s, i) => [s, {
    x: i ? -1 : 1, arm: ['UpperArm', 'Forearm', 'Hand'].map(n => bone(`Bip01_${s}_${n}`)), leg: ['Thigh', 'Calf', 'Foot'].map(n => bone(`Bip01_${s}_${n}`)),
    middle: bone(`Bip01_${s}_Finger2`), fingers: [1, 2, 3, 4].flatMap(n => [bone(`Bip01_${s}_Finger${n}`), bone(`Bip01_${s}_Finger${n}1`), bone(`Bip01_${s}_Finger${n}2`)]).filter(Boolean),
  }]));
  const mixer = new THREE.AnimationMixer(body), idle = mixer.clipAction(model.clips.find(c => c.name === 'idle'));
  idle.setLoop(THREE.LoopPingPong); idle.play(); mixer.update(0.01); root.updateWorldMatrix(true, true);
  const adjusted = [...new Set([spine, chest, head, ...Object.values(limbs).flatMap(l => [...l.arm, ...l.leg, ...l.fingers])])], saved = adjusted.map(b => b.quaternion.clone());
  const rest = b => b.getWorldQuaternion(new THREE.Quaternion());
  const restHead = rest(head), size = head.getWorldPosition(target).y / 1.66, ankle = limbs.L.leg[2].getWorldPosition(target).y;
  for (const l of Object.values(limbs)) { l.flat = rest(l.leg[2]); l.at = new THREE.Vector3(); l.from = new THREE.Vector3(); l.to = new THREE.Vector3(); l.t = 1; l.kick = 0; l.shown = new THREE.Vector3(); }
  let now = stance(), planted = false, ready = 0;
  now.kickL = [[0, 0.5, 0.3], 0]; now.kickR = [[0, 0.5, 0.3], 0];

  // [side, height, forward] as the fighter sees it, into the world
  const place = (side, y, forward, out) => out.set(side * m, y * size, forward).applyQuaternion(yaw).add(root.position);
  function twist(b, about, angle) {
    b.updateWorldMatrix(true, false); b.getWorldQuaternion(world); b.parent.getWorldQuaternion(parent);
    b.quaternion.copy(parent.invert().multiply(turn.setFromAxisAngle(about, angle)).multiply(world));
    b.updateWorldMatrix(false, true);
  }
  function setWorld(b, wanted, weight) {
    b.updateWorldMatrix(true, false); b.getWorldQuaternion(world); b.parent.getWorldQuaternion(parent);
    world.slerp(wanted, weight); b.quaternion.copy(parent.invert().multiply(world)); b.updateWorldMatrix(false, true);
  }

  // the feet stay where they stand on the floor, and step after the body when it has moved on
  function walkFeet(dt, free, vx, vz) {
    const speed = Math.hypot(vx, vz), quick = speed > 3 ? 0.09 : STEP;
    for (const s of ['L', 'R']) {
      const l = limbs[s], other = limbs[s === 'L' ? 'R' : 'L'];
      place(FEET[s][0] * (0.6 + 0.4 * now.wide), 0, FEET[s][2] * now.wide, target); target.y = 0;
      if (free || !planted) { l.at.copy(target); l.t = 1; continue; }
      const stray = Math.hypot(target.x - l.at.x, target.z - l.at.z);
      if (l.t >= 1 && (stray > STRAY && other.t >= 1 || stray > 0.42 || stray > 0.04 && speed < 0.1 && other.t >= 1)) { l.t = 0; l.from.copy(l.at); }
      if (l.t < 1) {
        l.t = Math.min(1, l.t + dt / quick);
        l.to.copy(target); l.to.x += vx * quick * 0.6; l.to.z += vz * quick * 0.6;
        const k = l.t * l.t * (3 - 2 * l.t);
        l.at.lerpVectors(l.from, l.to, k); l.at.y = Math.sin(l.t * Math.PI) * Math.min(0.09, 0.03 + stray * 0.2);
      }
    }
    planted = !free;
  }

  const last = { x: 0, z: 0 };
  return {
    id, root,
    chestAt: out => chest.getWorldPosition(out),
    // starts afresh, standing easy
    reset() { planted = false; ready = 0; now = { ...stance(), arms: 0, kickL: [[0, 0.5, 0.3], 0], kickR: [[0, 0.5, 0.3], 0] }; },
    // f: the fighter in the rules. about: { state, won, T, guardUp: true once he takes his stance }
    update(dt, f, about) {
      ready += ((about.guardUp ? 1 : 0) - ready) * Math.min(1, dt * 7);
      const vx = dt > 0 ? (f.x - last.x) / dt : 0, vz = dt > 0 ? (f.z - last.z) / dt : 0; last.x = f.x; last.z = f.z;
      const [goal, rate] = poseFor(f, { ...about, ready }), k = 1 - Math.exp(-rate * dt);
      for (const key of ['kneeL', 'kneeR', 'wide', 'drop', 'lean', 'roll', 'twist', 'turn', 'lie', 'nod', 'arms', 'tuck']) now[key] += (goal[key] - now[key]) * k;
      for (const key of ['handL', 'handR']) now[key] = now[key].map((v, i) => v + (goal[key][i] - v) * k);
      for (const s of ['L', 'R']) {
        const kick = now['kick' + s], g = goal['foot' + s];
        if (g) { const near = kick[1] < 0.05 ? 1 : k; kick[0] = kick[0].map((v, i) => v + (g[0][i] - v) * near); }
        kick[1] += ((g ? g[1] : 0) - kick[1]) * k;
      }

      adjusted.forEach((b, i) => b.quaternion.copy(saved[i]));
      mixer.update(dt); adjusted.forEach((b, i) => saved[i].copy(b.quaternion));
      root.position.set(f.x, f.y, f.z); root.rotation.y = f.face; yaw.setFromAxisAngle(UP, f.face);
      // the whole body about the hips: turned side on, leaning, or going over backwards
      const lie = now.lie, low = 0.13 / size, hip = (HIP * size - now.drop * size) * (1 - lie) + low * lie;
      body.rotation.set(now.lean * 0.45 * (1 - lie) - lie * Math.PI / 2, (now.turn * (1 - lie) + goal.spin) * m, now.roll * m * (1 - lie));
      way.set(0, HIP * size, 0).applyEuler(body.rotation); body.position.set(-way.x, hip - way.y, -way.z);
      root.updateWorldMatrix(false, true);

      axis.copy(X).applyQuaternion(yaw);
      twist(spine, UP, now.twist * 0.55 * m); twist(chest, UP, now.twist * 0.45 * m); twist(spine, axis, now.lean * 0.55);
      // eyes on the other one
      const up = 1 - lie;
      if (up > 0.05) { setWorld(head, world.clone().copy(yaw).multiply(turn.setFromAxisAngle(X, now.nod)).multiply(restHead), 0.75 * up); }

      walkFeet(dt, f.y > 0.02 || lie > 0.25 || !!goal.spin, vx, vz);
      for (const s of ['L', 'R']) {
        const l = limbs[mirror ? (s === 'L' ? 'R' : 'L') : s], feet = limbs[s], [kick, weight] = now['kick' + s], side = s === 'L' ? 1 : -1;
        // leg
        target.copy(feet.at); target.y += ankle;
        if (f.y > 0.02 && !f.air) { place(side * 0.1, 0.4, -0.18, way); target.lerp(way, now.tuck); }
        if (lie > 0.02) { // flat on his back: feet along the floor in front of the hips
          place(side * 0.17, 0, 0.1 + lie * (s === 'L' ? 0.72 : 0.42), way); way.y = f.y + 0.1; // one knee stays up
          target.lerp(way, Math.min(1, lie * 1.6));
        } else if (weight > 0.01) { place(...kick, way); target.lerp(way, weight); }
        place(side * 0.16, now['knee' + s] + lie * 0.6, 1.3, pole);
        reach(...l.leg, target, pole);
        const flat = (1 - weight) * Math.max(0, 1 - lie * 2) * (1 - now.tuck);
        if (flat > 0.02) setWorld(l.leg[2], world.clone().copy(yaw).multiply(turn.setFromAxisAngle(UP, (side * 0.3 + now.turn * 0.5 + (goal.spin || 0)) * m)).multiply(l.flat), flat);
        // arm
        if (now.arms > 0.02) {
          place(...now['hand' + s], target);
          if (lie > 0.02) { place(side * 0.62, 0, side * 0.12 - 0.42, way); way.y = f.y + 0.07 + (f.air ? 0.45 : 0); target.lerp(way, lie); }
          place(side * 0.6, 0.55 + Math.max(0, now['hand' + s][1] - 1.55) * 1.2, -0.1, pole);
          reach(...l.arm, target, pole, now.arms);
        }
        for (const finger of l.fingers) finger.rotateZ(1.15 * Math.min(1, ready * 1.2) * (1 - lie));
      }
    },
  };
}
