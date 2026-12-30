// Our own card faces, used both on screen and on the table.
import * as THREE from 'three';

export const INK = { red: '#c9302c', yellow: '#d99a0b', green: '#22884a', blue: '#2463b8', wild: '#23252c' };
const SIGNS = { skip: '⊘', reverse: '⇄', wild: '✦' };
const textures = new Map();

export const sign = card => SIGNS[card.value] || card.value;

export function cardCanvas(card, colour = card.colour) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 192;
  const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.beginPath(); g.roundRect(0, 0, 128, 192, 16); g.fill();
  g.fillStyle = INK[card ? colour || 'wild' : 'wild']; g.beginPath(); g.roundRect(8, 8, 112, 176, 10); g.fill();
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `700 ${sign(card).length > 1 ? 58 : 80}px Segoe UI, sans-serif`; g.fillText(sign(card), 64, 98);
  g.font = '700 26px Segoe UI, sans-serif'; g.fillText(sign(card), 30, 30); g.fillText(sign(card), 98, 162);
  if (!card.colour) Object.values(INK).slice(0, 4).forEach((ink, i) => { g.fillStyle = ink; g.fillRect(28 + i * 19, 142, 16, 16); });
  return c;
}

function backCanvas() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 192;
  const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 192);
  g.fillStyle = '#23252c'; g.fillRect(8, 8, 112, 176);
  g.fillStyle = '#ffc857'; g.font = '700 28px Segoe UI, sans-serif'; g.textAlign = 'center'; g.fillText('DESOL', 64, 104);
  return c;
}

export function cardTexture(card, colour) {
  const key = card ? `${card.value}:${colour || card.colour}` : 'back';
  if (!textures.has(key)) {
    const texture = new THREE.CanvasTexture(card ? cardCanvas(card, colour) : backCanvas());
    texture.colorSpace = THREE.SRGBColorSpace; textures.set(key, texture);
  }
  return textures.get(key);
}
