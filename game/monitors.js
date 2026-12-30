// The monitors are alive: code scrolls, lines get typed, a cursor blinks.
import { getTexture } from 'office/textures.js';

const EVERY = 0.18, ROWS = 14;
const INK = ['#7f8da3', '#c98b5a', '#6aa58a', '#b294c9'];

export function makeMonitors(world) {
  const textures = new Set();
  world.root.traverse(m => { if (m.isMesh && m.userData.kind === 'screen' && m.userData.tex === 'screen') textures.add(getTexture('screen', m.userData.w, m.userData.h)); });
  const make = () => ({ indent: Math.floor(Math.random() * 4), words: Array.from({ length: 1 + Math.floor(Math.random() * 3) }, () => 0.06 + Math.random() * 0.2), ink: Math.floor(Math.random() * INK.length) });
  const lines = Array.from({ length: ROWS }, make);
  let wait = 0, typed = 0, tick = 0;

  return {
    update(dt) {
      if ((wait -= dt) > 0) return;
      wait = EVERY; tick += 1;
      if ((typed += 0.2) >= 1) { typed = 0; lines.shift(); lines.push(make()); }
      for (const texture of textures) {
        const canvas = texture.image, g = canvas.getContext?.('2d');
        if (!g) continue;
        const w = canvas.width, h = canvas.height;
        g.fillStyle = '#1a1f2b'; g.fillRect(0, 0, w, h);
        g.fillStyle = '#232a39'; g.fillRect(0, 0, w * 0.14, h);
        lines.forEach((line, row) => {
          const last = row === ROWS - 1, share = last ? typed : 1;
          let x = w * (0.18 + line.indent * 0.035);
          const y = h * (0.07 + row * 0.062);
          g.fillStyle = INK[line.ink];
          for (const word of line.words) { const width = w * word * share; g.fillRect(x, y, width, h * 0.022); x += width + w * 0.02; }
          if (last && tick % 4 < 2) { g.fillStyle = '#ffffff'; g.fillRect(x, y - h * 0.01, w * 0.008, h * 0.04); }
        });
        g.fillStyle = '#1f6fd0'; g.fillRect(0, h * 0.95, w, h * 0.05);
        texture.needsUpdate = true;
      }
    },
  };
}
