// Day, night and the lamps of each room. The baked light is scaled room by room in the shader.
import * as THREE from 'three';

const DAY_SKY = new THREE.Color('#9db7cf'), NIGHT_SKY = new THREE.Color('#05070d');
// what is left of a room's light with its lamps off
const OFF_DAY = 0.2, OFF_NIGHT = 0.05;

export function makeDaylight({ world, scene, glare, lamps }) {
  const rooms = world.rooms.length, on = new Array(rooms).fill(true), level = new Array(rooms).fill(1);
  const roomLit = { value: level.slice() }, night = { value: 0 };
  const mine = `uniform float roomLit[${rooms}];\nuniform float night;\n`;

  // patch each material of the office once
  const done = new Set();
  world.root.traverse(mesh => {
    const m = mesh.isMesh && mesh.material;
    if (!m?.isShaderMaterial || done.has(m)) return;
    done.add(m);
    const glow = m.fragmentShader.includes('power') && !m.fragmentShader.includes('tSurf');
    const screen = glow && m.fragmentShader.includes('sampler2D map');
    if (screen) return; // monitors and the TV make their own light
    m.uniforms.roomLit = roomLit; m.uniforms.night = night;
    if (glow) {
      m.vertexShader = 'attribute vec4 aInfo; varying float vLit;\n' + mine + m.vertexShader.replace('void main() {', 'void main() { vLit = step(0.6, roomLit[int(aInfo.y + 0.5)]);');
      m.fragmentShader = 'varying float vLit;\n' + m.fragmentShader.replace('vC * power', 'vC * power * (0.05 + 0.95 * vLit)');
    } else {
      m.vertexShader = 'flat varying float fLit;\n' + mine + m.vertexShader.replace('int s = int(aInfo.x + 0.5), r = int(aInfo.y + 0.5);', '$& fLit = roomLit[r];');
      // lamps off at night leaves a cold, faint light from outside
      m.fragmentShader = 'flat varying float fLit;\nuniform float night;\n' + m.fragmentShader
        .replace('vec3 base = vC;', 'E *= fLit * mix(vec3(1.0), vec3(0.55, 0.7, 1.15), night * (1.0 - smoothstep(0.1, 0.5, fLit)));\n  vec3 base = vC;')
        .replace('vec3 spec = ref * (F0 * AB.x + AB.y) * occ * refOn;', 'vec3 spec = ref * (F0 * AB.x + AB.y) * occ * refOn * fLit;');
    }
    m.needsUpdate = true;
  });

  const at = id => world.rooms.findIndex(r => r.id === id);
  return {
    get night() { return night.value; },
    isOn: id => on[at(id)],
    toggle(id) { const n = at(id); on[n] = !on[n]; return on[n]; },
    reset() { on.fill(true); },
    // dark: 0 by day, 1 at night. here: the room he is in
    update(dt, dark, here) {
      const k = Math.min(1, dt * 9);
      night.value = dark;
      for (let n = 0; n < rooms; n += 1) {
        const want = on[n] ? 1 - dark * 0.06 : OFF_DAY + (OFF_NIGHT - OFF_DAY) * dark;
        level[n] += (want - level[n]) * k;
        roomLit.value[n] = level[n];
      }
      scene.background.copy(DAY_SKY).lerp(NIGHT_SKY, dark);
      for (const s of glare.children) {
        const n = typeof s.userData.room === 'number' ? s.userData.room : at(s.userData.room);
        s.userData.glare ??= s.material.opacity;
        s.material.opacity = s.userData.glare * (on[n] === false ? 0 : 0.8 + dark * 0.5);
      }
      const mine = level[at(here)] ?? 1;
      lamps.hemi.intensity = 0.25 + 1.65 * mine; lamps.sun.intensity = 0.1 + 1.0 * mine * (1 - dark * 0.4);
    },
  };
}
