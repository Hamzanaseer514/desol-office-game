// The three arenas of Courtyard Clash: a round floor, what stands about it, and the view all round.
import * as THREE from 'three';
import { material, mesh, box } from 'game/game-kit.js';
import { RING } from 'game/fight-rules.js';

export const STAGES = [['roof', 'Chhat, raat'], ['mahal', 'Purana qila, shaam'], ['dojo', 'Akhara']];
const EDGE = RING + 0.55, TAU = Math.PI * 2;
const canvas = (w, h, paint) => { const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const seeded = seed => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const fade = (g, h, stops) => { const s = g.createLinearGradient(0, 0, 0, h); stops.forEach(([at, c]) => s.addColorStop(at, c)); return s; };

const SKY = {
  roof(g, w, h) {
    const r = seeded(7);
    g.fillStyle = fade(g, h, [[0, '#060a1c'], [0.45, '#1b2050'], [0.66, '#7a3f78'], [0.75, '#e08a5a']]); g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff'; for (let i = 0; i < 260; i++) { g.globalAlpha = 0.25 + r() * 0.7; g.fillRect(r() * w, r() * h * 0.5, 2, 2); } g.globalAlpha = 1;
    const glow = g.createRadialGradient(w * 0.3, h * 0.24, 10, w * 0.3, h * 0.24, 130); glow.addColorStop(0, '#fff6d8'); glow.addColorStop(0.22, '#fff1c4'); glow.addColorStop(0.25, '#fff1c433'); glow.addColorStop(1, '#fff1c400'); g.fillStyle = glow; g.fillRect(0, 0, w, h);
    for (const [shade, low, high, lit] of [['#2a2350', 0.18, 0.3, 0.2], ['#100d22', 0.06, 0.25, 0.42]]) for (let x = 0; x < w;) {
      const bw = 50 + r() * 90, bh = h * (low + r() * high), y = h * 0.8 - bh; g.fillStyle = shade; g.fillRect(x, y, bw, h);
      for (let wy = y + 12; wy < h * 0.8; wy += 17) for (let wx = x + 8; wx < x + bw - 10; wx += 14) if (r() < lit) { g.fillStyle = r() < 0.75 ? '#ffd58a' : '#9fd4ff'; g.globalAlpha = 0.45 + r() * 0.55; g.fillRect(wx, wy, 6, 9); } g.globalAlpha = 1; x += bw + r() * 14;
    }
    g.fillStyle = '#0a0817'; g.fillRect(0, h * 0.8, w, h);
  },
  mahal(g, w, h) {
    const r = seeded(21);
    g.fillStyle = fade(g, h, [[0, '#2b3f78'], [0.35, '#c46a5c'], [0.6, '#ffb35c'], [0.72, '#ffe2a0']]); g.fillRect(0, 0, w, h);
    const sun = g.createRadialGradient(w * 0.62, h * 0.56, 20, w * 0.62, h * 0.56, 260); sun.addColorStop(0, '#fffbe0'); sun.addColorStop(0.2, '#fff0b0'); sun.addColorStop(1, '#ffcf7000'); g.fillStyle = sun; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffffff33'; for (let i = 0; i < 26; i++) { g.beginPath(); g.ellipse(r() * w, h * (0.12 + r() * 0.3), 60 + r() * 130, 5 + r() * 9, 0, 0, TAU); g.fill(); }
    // domes far away, then the arcade of the courtyard
    g.fillStyle = '#8a4a4f'; for (const x of [0.1, 0.36, 0.86]) for (const [dx, s] of [[-150, 0.55], [0, 1], [150, 0.55]]) { const cx = w * x + dx, y = h * 0.6; g.beginPath(); g.moveTo(cx - 70 * s, y); g.bezierCurveTo(cx - 95 * s, y - 90 * s, cx - 20 * s, y - 100 * s, cx, y - 150 * s); g.bezierCurveTo(cx + 20 * s, y - 100 * s, cx + 95 * s, y - 90 * s, cx + 70 * s, y); g.fill(); g.fillRect(cx - 75 * s, y - 2, 150 * s, h); }
    const top = h * 0.56, bay = w / 24; g.fillStyle = fade(g, h, [[0.5, '#a5533f'], [0.85, '#5b2a26']]); g.fillRect(0, top, w, h);
    for (let i = 0; i < 24; i++) { const x = i * bay, m = x + bay / 2, a = bay * 0.34; g.fillStyle = '#c9785a'; g.fillRect(x + 6, top + 14, bay - 12, 5); g.fillStyle = '#3a1a20'; g.beginPath(); g.moveTo(m - a, h); g.lineTo(m - a, top + 82); g.quadraticCurveTo(m - a, top + 46, m, top + 28); g.quadraticCurveTo(m + a, top + 46, m + a, top + 82); g.lineTo(m + a, h); g.fill(); const l = g.createRadialGradient(m, top + 96, 2, m, top + 96, 46); l.addColorStop(0, '#ffcf7acc'); l.addColorStop(1, '#ffb04a00'); g.fillStyle = l; g.fillRect(x, top + 40, bay, 110); g.fillStyle = '#a5533f'; for (let k = 0; k < 5; k++) g.fillRect(x + k * bay / 5 + 3, top - 14, bay / 5 - 8, 16); }
  },
  dojo(g, w, h) {
    g.fillStyle = fade(g, h, [[0, '#1a100b'], [0.3, '#4b2d1b'], [0.8, '#6d4527']]); g.fillRect(0, 0, w, h);
    const bay = w / 16;
    for (let i = 0; i < 16; i++) {
      const x = i * bay; g.fillStyle = fade(g, h, [[0.3, '#fff3d4'], [0.75, '#e8c890']]); g.fillRect(x + 22, h * 0.34, bay - 44, h * 0.44);
      g.strokeStyle = '#3b2213'; g.lineWidth = 5; for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(x + 22 + (bay - 44) * k / 4, h * 0.34); g.lineTo(x + 22 + (bay - 44) * k / 4, h * 0.78); g.stroke(); } for (let k = 0; k <= 4; k++) { g.beginPath(); g.moveTo(x + 22, h * (0.34 + 0.11 * k)); g.lineTo(x + bay - 22, h * (0.34 + 0.11 * k)); g.stroke(); }
      g.fillStyle = '#2a170d'; g.fillRect(x - 9, 0, 18, h);
      if (i % 4 === 1) { g.fillStyle = '#a81c22'; g.fillRect(x + bay * 0.3, h * 0.3, bay * 0.4, h * 0.36); g.fillStyle = '#ffd98a'; g.font = '700 40px "Segoe UI",sans-serif'; g.textAlign = 'center'; 'DESOL'.split('').forEach((c, k) => g.fillText(c, x + bay / 2, h * 0.36 + k * 44)); }
    }
    g.fillStyle = '#2a170d'; g.fillRect(0, h * 0.3, w, 14); g.fillRect(0, h * 0.78, w, h);
  },
};
const FLOOR = {
  roof(g, w) { g.fillStyle = '#3b3e4c'; g.fillRect(0, 0, w, w); const s = w / 14; for (let i = 0; i < 14; i++) for (let j = 0; j < 14; j++) { g.fillStyle = `hsl(228 12% ${23 + ((i * 7 + j * 5) % 5) * 1.6}%)`; g.fillRect(i * s + 2, j * s + 2, s - 4, s - 4); } },
  mahal(g, w) { g.fillStyle = '#8d5740'; g.fillRect(0, 0, w, w); const s = w / 16; for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { g.fillStyle = (i + j) % 2 ? '#c99a72' : '#a9694c'; g.fillRect(i * s + 1.5, j * s + 1.5, s - 3, s - 3); } },
  dojo(g, w) { const r = seeded(3); g.fillStyle = '#7a4d2b'; g.fillRect(0, 0, w, w); for (let y = 0; y < w; y += w / 26) { g.fillStyle = `hsl(27 ${44 + r() * 10}% ${32 + r() * 9}%)`; g.fillRect(0, y + 1, w, w / 26 - 2); g.fillStyle = '#4d2d18'; g.fillRect(r() * w, y, 3, w / 26); } },
};
const RINGS = { roof: ['#ffc857', '#ff4f6d'], mahal: ['#fff0c8', '#7b1f2a'], dojo: ['#f4e6c4', '#a81c22'] };
const LIGHT = { roof: ['#cfd8ff', '#3a3048', 1.7, '#fff0dc', 2.2, '#5f7dff', '#ff5c9a'], mahal: ['#ffe6c4', '#6b4032', 1.8, '#ffdca8', 2.5, '#ff9a4a', '#8fa8ff'], dojo: ['#fff0d8', '#5a3a24', 1.9, '#fff4e0', 2.2, '#ffb060', '#ffd8a0'] };

function around(count, radius, make) { for (let i = 0; i < count; i++) { const a = (i / count) * TAU + 0.2; make(Math.sin(a) * radius, Math.cos(a) * radius, a, i); } }
const PROPS = {
  roof(group) {
    const post = material('#20232e', { metalness: 0.4 }), bulb = new THREE.MeshBasicMaterial({ color: '#ffe2a0' });
    around(16, EDGE + 1.3, (x, z, a) => { const w = box(2.3, 0.75, 0.22, material('#4b4458'), group, x, 0.37, z); w.rotation.y = a; const cap = box(2.34, 0.07, 0.32, material('#6d6480'), group, x, 0.78, z); cap.rotation.y = a; });
    around(8, EDGE + 1.0, (x, z) => { box(0.06, 3.1, 0.06, post, group, x, 1.55, z); });
    around(56, EDGE + 1.0, (x, z, a, i) => { mesh(new THREE.SphereGeometry(0.045, 8, 6), bulb, group, x * 0.985, 3.0 - Math.sin(((i % 7) / 7) * Math.PI) * 0.42, z * 0.985); });
  },
  mahal(group) {
    const stone = material('#b06a4c'), pale = material('#e3bd90'), flame = new THREE.MeshBasicMaterial({ color: '#ffcf6a' });
    around(10, EDGE + 1.2, (x, z) => { mesh(new THREE.CylinderGeometry(0.17, 0.21, 2.7, 14), stone, group, x, 1.35, z); box(0.55, 0.2, 0.55, pale, group, x, 0.1, z); box(0.5, 0.16, 0.5, pale, group, x, 2.75, z); mesh(new THREE.CylinderGeometry(0.13, 0.07, 0.12, 12), material('#4a2a1c'), group, x * 0.93, 1.75, z * 0.93); mesh(new THREE.ConeGeometry(0.07, 0.22, 10), flame, group, x * 0.93, 1.92, z * 0.93); });
  },
  dojo(group) {
    const wood = material('#4a2c18'), rope = material('#e2d2ad'), paper = new THREE.MeshBasicMaterial({ color: '#ffd9a0' });
    around(12, EDGE + 1, (x, z) => { mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.05, 12), wood, group, x, 0.52, z); mesh(new THREE.SphereGeometry(0.1, 12, 10), material('#a81c22'), group, x, 1.1, z); });
    for (const y of [0.45, 0.85]) { const r = mesh(new THREE.TorusGeometry(EDGE + 1, 0.025, 8, 96), rope, group, 0, y, 0); r.rotation.x = Math.PI / 2; }
    around(8, EDGE + 1.6, (x, z) => { mesh(new THREE.SphereGeometry(0.24, 14, 12), paper, group, x, 2.7, z).scale.y = 1.25; box(0.015, 1.4, 0.015, wood, group, x, 3.6, z); });
  },
};

export function makeStage() {
  const scene = new THREE.Scene(), made = {};
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(17, 17, 13, 64, 1, true), new THREE.MeshBasicMaterial({ side: THREE.BackSide, toneMapped: false })); wall.position.y = 2.9; wall.scale.x = -1; scene.add(wall);
  const ground = mesh(new THREE.CircleGeometry(17, 64), material('#222', { roughness: 0.95 }), scene, 0, -0.012, 0); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
  const floor = mesh(new THREE.CircleGeometry(EDGE, 96), material('#fff', { roughness: 0.62 }), scene, 0, 0, 0); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
  const rings = [mesh(new THREE.RingGeometry(EDGE - 0.12, EDGE, 96), new THREE.MeshBasicMaterial(), scene, 0, 0.004, 0), mesh(new THREE.RingGeometry(1.0, 1.05, 72), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.7 }), scene, 0, 0.004, 0)];
  rings.forEach(r => { r.rotation.x = -Math.PI / 2; });
  const hemi = new THREE.HemisphereLight(), key = new THREE.DirectionalLight(), rimA = new THREE.DirectionalLight(), rimB = new THREE.DirectionalLight();
  key.castShadow = true; key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -3.2, right: 3.2, top: 3.2, bottom: -3.2, near: 1, far: 16 }); key.shadow.bias = -0.0008; key.shadow.normalBias = 0.02; key.shadow.radius = 4;
  scene.add(hemi, key, key.target, rimA, rimA.target, rimB, rimB.target);
  let id = null;
  return {
    scene,
    get id() { return id; },
    set(which) {
      if (id === which) return;
      id = which;
      const it = made[id] ||= { sky: canvas(4096, 1024, SKY[id]), floor: canvas(1024, 1024, FLOOR[id]), props: (() => { const g = new THREE.Group(); PROPS[id](g); g.traverse(o => { if (o.isMesh) o.castShadow = false; }); scene.add(g); return g; })() };
      for (const [name, stage] of Object.entries(made)) stage.props.visible = name === id;
      wall.material.map = it.sky; wall.material.needsUpdate = true; floor.material.map = it.floor; floor.material.needsUpdate = true;
      ground.material.color.set({ roof: '#23222e', mahal: '#7d4a36', dojo: '#3b2415' }[id]);
      rings[0].material.color.set(RINGS[id][0]); rings[1].material.color.set(RINGS[id][1]);
      const [sky, earth, amount, sun, power, a, b] = LIGHT[id];
      hemi.color.set(sky); hemi.groundColor.set(earth); hemi.intensity = amount * 1.2; key.color.set(sun); key.intensity = power; rimA.color.set(a); rimB.color.set(b); rimA.intensity = rimB.intensity = 1.6;
    },
    // the lamps go round with the camera, so faces are never dark. right: the camera's right hand
    light(mid, right, back) {
      key.target.position.copy(mid); key.position.copy(mid).addScaledVector(back, 4.5).addScaledVector(right, -1.6); key.position.y = 6;
      for (const [l, s] of [[rimA, -1], [rimB, 1]]) { l.target.position.copy(mid); l.position.copy(mid).addScaledVector(back, -3).addScaledVector(right, 4 * s); l.position.y = 2.6; }
    },
  };
}
