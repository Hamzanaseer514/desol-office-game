// What flies when a blow lands: a flash, a ring and streaks of light; dust when someone falls.
import * as THREE from 'three';

const soft = draw => { const c = document.createElement('canvas'); c.width = c.height = 64; draw(c.getContext('2d')); return new THREE.CanvasTexture(c); };
const glow = () => soft(g => { const s = g.createRadialGradient(32, 32, 0, 32, 32, 32); s.addColorStop(0, '#fff'); s.addColorStop(0.3, '#ffffffaa'); s.addColorStop(1, '#ffffff00'); g.fillStyle = s; g.fillRect(0, 0, 64, 64); });
const ring = () => soft(g => { g.strokeStyle = '#fff'; g.lineWidth = 5; g.shadowColor = '#fff'; g.shadowBlur = 8; g.beginPath(); g.arc(32, 32, 24, 0, 7); g.stroke(); });
const KIND = { hit: ['#ffd27a', 12, 3.4], heavy: ['#ff9a3c', 26, 5], counter: ['#ff4f6d', 26, 5], block: ['#7ab8ff', 10, 2.6], dust: ['#c8b49a', 14, 1.4], rage: ['#ff3b30', 30, 3.2] };

export function makeSparks(scene) {
  const maps = [glow(), ring()], all = [];
  for (let i = 0; i < 90; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: maps[0], transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    s.visible = false; scene.add(s); all.push({ s, v: new THREE.Vector3(), life: 0, of: 1, from: 0, to: 0, fall: 0 });
  }
  let next = 0;
  function one(kind, at, map, size, to, life, v, fall = 0, dull = false) {
    const p = all[next = (next + 1) % all.length];
    p.s.material.map = maps[map]; p.s.material.color.set(KIND[kind][0]); p.s.material.blending = dull ? THREE.NormalBlending : THREE.AdditiveBlending; p.s.position.copy(at); p.s.visible = true;
    p.v.copy(v || at).multiplyScalar(v ? 1 : 0); p.life = p.of = life; p.from = size; p.to = to; p.fall = fall; p.dull = dull;
  }
  const at = new THREE.Vector3(), v = new THREE.Vector3(), spread = () => Math.random() * 2 - 1;
  return {
    burst(kind, x, y, z) {
      const [, count, speed] = KIND[kind], dust = kind === 'dust'; at.set(x, y, z);
      if (!dust) { one(kind, at, 0, 0.3, kind === 'hit' || kind === 'block' ? 0.75 : 1.5, 0.13); one(kind, at, 1, 0.15, kind === 'hit' || kind === 'block' ? 0.8 : 1.7, 0.22); }
      for (let i = 0; i < count; i++) { v.set(spread(), dust ? Math.random() * 0.4 : spread() * 0.8 + 0.3, spread()).normalize().multiplyScalar(speed * (0.4 + Math.random())); one(kind, at, 0, dust ? 0.25 : 0.075, dust ? 0.6 : 0.01, dust ? 0.6 : 0.22 + Math.random() * 0.22, v, dust ? 0 : 7, dust); }
    },
    update(dt) {
      for (const p of all) {
        if (p.life <= 0) continue;
        p.life -= dt; if (p.life <= 0) { p.s.visible = false; continue; }
        const k = 1 - p.life / p.of; p.s.position.addScaledVector(p.v, dt); p.v.y -= p.fall * dt; p.v.multiplyScalar(1 - Math.min(1, dt * 2));
        p.s.scale.setScalar(p.from + (p.to - p.from) * k); p.s.material.opacity = (1 - k) * (p.dull ? 0.35 : 1);
      }
    },
  };
}
