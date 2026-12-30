// Overview: the camera shows the whole office by itself, then all of it from above.
import * as THREE from 'three';
import { FLATS, VIEWS } from 'office/layout.js';
import { toWorld, CUT_Y } from 'office/scene.js';
import { $ } from 'game/hud.js';

const SHOT = 3.6, FADE = 0.35;
const FLAT_NAMES = { A: 'Portion 1A · Work', B: 'Portion 1B · Work and meetings', C: 'Portion 2 · Play and eat', L: 'Desol Int.' };

export function makeTour({ world, mats, renderer, scene, glare, vis, view, canvas }, onClose) {
  const shots = [...VIEWS].sort((a, b) => 'LABC'.indexOf(a.flat) - 'LABC'.indexOf(b.flat)).map(v => {
    const [x, z] = toWorld(v.flat, v.at[0], v.at[1]), [tx, tz] = toWorld(v.flat, v.to[0], v.to[1]);
    return { from: new THREE.Vector3(x, v.at[2], z), to: new THREE.Vector3(tx, v.to[2], tz), fov: v.fov, flat: v.flat, title: v.name.replace(/^\w+: /, '') };
  });
  const all = world.rooms.flatMap(r => r.world);
  const bounds = { x1: Math.min(...all.map(r => r.x1)), x2: Math.max(...all.map(r => r.x2)), z1: Math.min(...all.map(r => r.z1)), z2: Math.max(...all.map(r => r.z2)) };
  const above = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100); above.up.set(0, 0, -1);
  const cut = [new THREE.Plane(new THREE.Vector3(0, -1, 0), CUT_Y)], point = new THREE.Vector3(), look = new THREE.Vector3();
  const labels = world.rooms.map(r => {
    const k = r.world[0], el = document.createElement('span');
    el.textContent = r.name; $('tour-labels').append(el);
    return { el, x: (k.x1 + k.x2) / 2, z: (k.z1 + k.z2) / 2 };
  });
  let active = false, top = false, index = 0, t = 0, saved = null;

  function plan(on) {
    if (on === top) return;
    top = on;
    if (on) saved = { expo: mats.U.expo.value, ref: mats.U.refOn.value, background: scene.background };
    renderer.clippingPlanes = on ? cut : [];
    world.capMesh.visible = on; glare.visible = !on; mats.setPlan(on);
    mats.U.expo.value = on ? 1.7 : saved.expo; mats.U.refOn.value = on ? 0 : saved.ref;
    scene.background = on ? new THREE.Color('#10141c') : saved.background;
    $('tour-labels').hidden = !on; $('tour').classList.toggle('above', on);
    $('tour-top').textContent = on ? 'Fly through again' : 'View from above';
  }
  function title() {
    const shot = shots[index];
    $('tour-name').textContent = top ? 'The whole office' : shot.title;
    $('tour-part').textContent = top ? 'All three portions, seen from above' : FLAT_NAMES[shot.flat];
    $('tour-next').hidden = top;
  }
  function open() { active = true; index = 0; t = 0; plan(false); $('tour').hidden = false; document.body.dataset.tour = '1'; document.exitPointerLock?.(); document.activeElement?.blur(); title(); }
  function close() { if (!active) return; plan(false); active = false; $('tour').hidden = true; delete document.body.dataset.tour; onClose(); }
  function next() { index += 1; t = 0; if (index >= shots.length) { index = 0; plan(true); } title(); }

  $('tour-next').onclick = () => { $('tour-next').blur(); next(); };
  $('tour-top').onclick = () => { $('tour-top').blur(); index = 0; t = 0; plan(!top); title(); };
  $('tour-close').onclick = close;
  addEventListener('keydown', e => {
    if (!active) return;
    if (e.code === 'Escape' || e.code === 'KeyO') close();
    else if (e.code === 'Space' && !top) { e.preventDefault(); next(); }
  });

  function drawAbove() {
    const w = canvas.clientWidth, h = Math.max(1, canvas.clientHeight), a = w / h;
    const half = Math.max((bounds.z2 - bounds.z1) / 2 + 2, ((bounds.x2 - bounds.x1) / 2 + 1) / a);
    Object.assign(above, { left: -half * a, right: half * a, top: half, bottom: -half });
    above.position.set((bounds.x1 + bounds.x2) / 2, 30, (bounds.z1 + bounds.z2) / 2); above.lookAt(above.position.x, 0, above.position.z);
    above.updateProjectionMatrix(); above.updateMatrixWorld();
    for (const l of labels) {
      point.set(l.x, 0, l.z).project(above);
      l.el.style.transform = `translate(${((point.x + 1) / 2) * w}px, ${((1 - point.y) / 2) * h}px) translate(-50%, -50%)`;
    }
    vis.showAll(); $('tour-fade').style.opacity = 0; renderer.render(scene, above);
  }

  return {
    open, close,
    get active() { return active; },
    update(dt) {
      if (top) { drawAbove(); return; }
      t += dt;
      if (t > SHOT) { next(); if (top) { drawAbove(); return; } }
      const shot = shots[index], k = t / SHOT;
      view.position.copy(shot.from).lerp(shot.to, k * 0.16);
      look.copy(shot.to).sub(view.position).applyAxisAngle(view.up, (0.5 - k) * 0.4).add(view.position);
      view.lookAt(look);
      view.fov = shot.fov; view.updateProjectionMatrix();
      const e = new THREE.Euler().setFromQuaternion(view.quaternion, 'YXZ');
      vis.update(view, e.y, e.x);
      $('tour-fade').style.opacity = Math.max(0, 1 - Math.min(t, SHOT - t) / FADE);
      renderer.render(scene, view);
    },
  };
}
