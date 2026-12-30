// Chai at the kitchen counter: stove, pan, flame, steam, and his hand doing each step.
import * as THREE from 'three';
import { createChai, RESULT } from 'game/chai-rules.js';
import { material, mesh, box } from 'game/game-kit.js';

export const COUNTER = 0.9;
const Z = -0.52;
const SPOTS = { pan: -3.38, cup: -3.57 };
export const STOVE = { x: SPOTS.pan, z: Z };
// the jars stand in a row behind the stove, along the wall
const BACK = -0.3, JARS = { water: -3.55, patti: -3.42, sugar: -3.31, milk: -3.2 };
const LIQUID = { empty: '#8f9aa0', water: '#9fc7dd', patti: '#6b2f16', milk: '#c98a52' };
const STAND = { x: -3.3, z: -1.08, yaw: 0 };

export function cookware(scene) {
  const group = new THREE.Group(); group.visible = false; scene.add(group);
  const steel = material('#b9bec4', { metalness: 0.8, roughness: 0.3 }), black = material('#1c1d20', { roughness: 0.4 });
  const cyl = (r, r2, h, mat, x, y, z, open = false) => mesh(new THREE.CylinderGeometry(r, r2, h, 24, 1, open), mat, group, x, y, z);
  box(0.26, 0.035, 0.26, black, group, SPOTS.pan, COUNTER + 0.018, Z);
  const panSteel = material('#c7ccd2', { metalness: 0.8, roughness: 0.3, side: THREE.DoubleSide });
  cyl(0.095, 0.085, 0.11, panSteel, SPOTS.pan, COUNTER + 0.09, Z, true);
  box(0.13, 0.016, 0.028, black, group, SPOTS.pan - 0.155, COUNTER + 0.13, Z);
  const liquid = cyl(0.088, 0.088, 0.008, material(LIQUID.empty, { roughness: 0.25 }), SPOTS.pan, COUNTER + 0.05, Z);
  const spill = cyl(0.15, 0.16, 0.006, material(LIQUID.milk), SPOTS.pan, COUNTER + 0.04, Z); spill.visible = false;
  const flames = new THREE.Group(); group.add(flames);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    mesh(new THREE.ConeGeometry(0.012, 0.035, 8), new THREE.MeshBasicMaterial({ color: i % 2 ? '#4aa8ff' : '#ffa53a', toneMapped: false }), flames, SPOTS.pan + Math.cos(a) * 0.07, COUNTER + 0.048, Z + Math.sin(a) * 0.07);
  }
  const jar = (x, fill, h) => {
    const j = new THREE.Group(); group.add(j); j.position.set(x, COUNTER, BACK);
    mesh(new THREE.CylinderGeometry(0.038, 0.038, h, 20), material(fill, { roughness: 0.5 }), j, 0, h / 2, 0);
    mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.018, 20), steel, j, 0, h + 0.009, 0);
    return j;
  };
  const items = { water: jar(JARS.water, '#8fc3e0', 0.17), patti: jar(JARS.patti, '#4a2413', 0.11), sugar: jar(JARS.sugar, '#f1efe8', 0.11), milk: jar(JARS.milk, '#f7f4ea', 0.18) };
  const cup = new THREE.Group(); group.add(cup);
  mesh(new THREE.CylinderGeometry(0.043, 0.035, 0.08, 24, 1, true), material('#e9e6df', { side: THREE.DoubleSide, roughness: 0.3 }), cup, 0, 0.04, 0);
  mesh(new THREE.TorusGeometry(0.024, 0.007, 8, 18), material('#e9e6df'), cup, -0.05, 0.042, 0);
  const tea = mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.006, 24), material(LIQUID.milk, { roughness: 0.2 }), cup, 0, 0.066, 0);
  const stream = cyl(0.007, 0.007, 1, material(LIQUID.milk), 0, 0, 0);
  const steam = Array.from({ length: 9 }, () => mesh(new THREE.SphereGeometry(0.018, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.2, depthWrite: false }), group));
  return { group, liquid, spill, flames, items, cup, tea, stream, steam };
}

export function makeChaiGame({ scene, character, sound }) {
  const P = cookware(scene), home = new THREE.Vector3(), hand = new THREE.Vector3(), from = new THREE.Vector3(), to = new THREE.Vector3(), mouth = new THREE.Vector3();
  let chai = null, step = null, clock = 0, flame = false, contents = 'empty';

  const rest = name => home.set(JARS[name], COUNTER, BACK);
  // a jar leaves its place, tips over the pan and comes back
  function tip(name, k) {
    const item = P.items[name], lift = Math.sin(Math.min(1, k) * Math.PI);
    item.position.copy(rest(name)).lerp(to.set(SPOTS.pan + 0.07, COUNTER + 0.2, Z), Math.min(1, lift * 1.6));
    item.rotation.z = lift > 0.6 ? (lift - 0.6) * 3 : 0;
    hand.copy(item.position).add(from.set(0, 0.09, -0.04));
    P.stream.visible = lift > 0.85 && name !== 'patti' && name !== 'sugar';
    if (P.stream.visible) { P.stream.material.color.set(name === 'milk' ? '#f7f4ea' : LIQUID.water); P.stream.position.set(SPOTS.pan, COUNTER + 0.13, Z); P.stream.scale.y = 0.14; }
  }

  function events(name) {
    if (!name) return;
    if (name === 'water' || name === 'milk' || name === 'pour') sound.pour();
    if (name === 'patti' || name === 'sugar') sound.rustle();
    if (name === 'stove') sound.tick(1, true);
    if (name === 'stove:done') { flame = true; sound.kettle(6); }
    if (name === 'water:done') contents = 'water';
    if (name === 'patti:done') contents = 'patti';
    if (name === 'milk:done') contents = 'milk';
    if (name === 'boiled') { flame = false; sound.tick(1); if (chai.quality === 'karak') sound.good(); }
    if (name === 'spilled') { flame = false; P.spill.visible = true; sound.bad(); }
    if (name === 'sip') sound.sip();
    if (name === 'sip:done') sound.good();
  }

  return {
    title: 'Chai', names: ['', ''],
    hint: 'E, Space or click: do the next step',
    result: () => (chai?.done ? RESULT[chai.quality] : null),
    begin() {
      chai = createChai(); step = null; clock = 0; flame = false; contents = 'empty';
      P.group.visible = true; P.spill.visible = false;
      for (const [name, item] of Object.entries(P.items)) { item.position.copy(rest(name)); item.rotation.z = 0; }
    },
    end() { P.group.visible = false; },
    again() { this.begin(); },
    update(dt, T, input, camera) {
      clock += dt;
      if (['KeyE', 'Space', 'Click', 'Enter'].some(k => input.pressed.has(k))) events(chai.press());
      events(chai.update(dt));
      step = chai.step;
      const k = chai.progress;
      hand.set(STAND.x - 0.16, 0.98, STAND.z + 0.3); P.stream.visible = false;
      if (P.items[step] && chai.busy) tip(step, k);
      else if ((step === 'stove' && chai.busy) || step === 'boil') hand.set(SPOTS.pan + 0.11, COUNTER + 0.05, Z - 0.15);
      // the cup waits on the counter, then comes to his mouth
      P.cup.position.set(SPOTS.cup, COUNTER, Z); P.cup.rotation.set(0, 0, 0);
      P.tea.visible = step === 'sip' || chai.done;
      if (step === 'pour' && chai.busy) {
        hand.set(SPOTS.pan - 0.2, COUNTER + 0.24, Z - 0.02);
        P.stream.visible = true; P.stream.material.color.set(LIQUID.milk);
        P.stream.position.set(SPOTS.cup, COUNTER + 0.14, Z); P.stream.scale.y = 0.13;
        P.tea.visible = k > 0.4;
      }
      if (step === 'sip' && chai.busy) {
        mouth.set(STAND.x - 0.03, 1.48, STAND.z + 0.17);
        const up = Math.min(1, Math.sin(k * Math.PI) * 1.7);
        P.cup.position.lerp(mouth, up); P.cup.rotation.x = -up * 0.5;
        hand.copy(P.cup.position).add(from.set(-0.05, 0.02, -0.02));
      }
      P.liquid.material.color.set(LIQUID[contents]);
      P.liquid.visible = contents !== 'empty';
      P.liquid.position.y = COUNTER + 0.05 + (step === 'boil' ? chai.level * 0.095 : 0.03);
      P.flames.visible = flame;
      P.flames.children.forEach((f, i) => { f.scale.y = 0.8 + Math.sin(clock * 30 + i * 2) * 0.3; });
      const hot = flame || (chai.done && chai.quality);
      P.steam.forEach((s, i) => {
        const t = (clock * 0.45 + i / P.steam.length) % 1, at = step === 'sip' || chai.done ? P.cup.position : P.liquid.position;
        s.visible = !!hot && contents !== 'empty';
        s.position.set(at.x + Math.sin(i * 7 + clock) * 0.03 * t, at.y + 0.08 + t * 0.3, at.z + Math.cos(i * 5) * 0.03);
        s.material.opacity = 0.22 * (1 - t); s.scale.setScalar(0.6 + t * 1.6);
      });
      character.update(dt, { x: STAND.x, z: STAND.z, yaw: STAND.yaw, speed: 0, sitting: false, time: T, reach: { r: hand.clone() } });
      character.root.visible = true;
      camera.fov = 58; camera.position.set(-4.16, 1.76, -0.9); camera.lookAt(-3.2, 1.06, -0.62);
    },
    boil: () => (chai && chai.step === 'boil' ? chai.level : null),
    score: () => ({ you: '', them: '', message: chai.done ? RESULT[chai.quality].text : '', over: chai.done, ask: chai.done ? '' : chai.ask }),
  };
}
