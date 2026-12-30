// The table in the café hall, its four chairs, the deck, the pile and the cards people hold.
import * as THREE from 'three';
import { material, mesh, box } from 'game/game-kit.js';
import { cardTexture } from 'game/uno-cards.js';

export const TABLE = { x: 11.9, z: -2.25, top: 0.75 };
// where each player sits, as a direction from the middle: you, Sana, Hina, Hamid
export const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const CHAIR_AT = 0.68, CHAIR_COLOURS = ['#c9302c', '#e2b32c', '#e9e7e0', '#2c4a7c'];

export const seatAt = i => {
  const [dx, dz] = SIDES[i];
  return { x: TABLE.x + dx * CHAIR_AT, z: TABLE.z + dz * CHAIR_AT, yaw: Math.atan2(-dx, -dz) };
};

// the sitter faces the chair's +z
function chair(colour) {
  const group = new THREE.Group(), seat = material(colour), leg = material('#8d9096', { metalness: 0.6, roughness: 0.35 });
  box(0.4, 0.045, 0.4, seat, group, 0, 0.45, 0);
  box(0.4, 0.3, 0.035, seat, group, 0, 0.76, -0.2);
  for (const x of [-0.17, 0.17]) {
    box(0.028, 0.45, 0.028, leg, group, x, 0.225, 0.17);
    box(0.028, 0.62, 0.028, leg, group, x, 0.31, -0.19);
  }
  return group;
}

const flat = (card, w = 0.09) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 1.5), new THREE.MeshBasicMaterial({ map: cardTexture(card), side: THREE.DoubleSide, toneMapped: false }));
  m.rotation.order = 'YXZ'; m.rotation.x = -Math.PI / 2;
  return m;
};

export function makeTable(scene) {
  const table = new THREE.Group(), top = material('#d9c9a8', { roughness: 0.45 }), steel = material('#6d7077', { metalness: 0.6, roughness: 0.35 });
  mesh(new THREE.CylinderGeometry(0.47, 0.47, 0.035, 40), top, table, 0, TABLE.top - 0.018, 0);
  mesh(new THREE.CylinderGeometry(0.035, 0.045, TABLE.top - 0.03, 16), steel, table, 0, TABLE.top / 2, 0);
  mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.025, 28), steel, table, 0, 0.013, 0);
  table.position.set(TABLE.x, 0, TABLE.z); scene.add(table);

  const chairs = CHAIR_COLOURS.map(colour => { const c = chair(colour); scene.add(c); return c; });
  const deck = new THREE.Group();
  box(0.09, 0.032, 0.135, material('#e8e6df'), deck, 0, 0.016, 0);
  const back = flat(null); back.position.y = 0.033; deck.add(back);
  deck.position.set(TABLE.x - 0.02, TABLE.top, TABLE.z - 0.11); scene.add(deck);
  const pile = flat(null, 0.11); pile.position.set(TABLE.x + 0.02, TABLE.top + 0.004, TABLE.z + 0.07); pile.rotation.y = Math.PI / 2; scene.add(pile);

  // a fan of card backs in each player's hand
  const fans = SIDES.map(() => {
    const fan = new THREE.Group(); scene.add(fan);
    for (let i = 0; i < 9; i++) {
      const card = flat(null, 0.062); card.rotation.set(-0.25, 0, 0);
      fan.add(card);
    }
    return fan;
  });

  const parts = [table, deck, pile, ...chairs, ...fans];
  return {
    chairs, deck, pile, fans,
    show(on) { table.visible = on; chairs.forEach(c => { c.visible = on; }); deck.visible = pile.visible = false; fans.forEach(f => { f.visible = false; }); },
    hide() { parts.forEach(p => { p.visible = false; }); },
    top(card, colour) { pile.material.map = cardTexture(card, colour); pile.visible = true; },
    // fan `i` held at `at`, facing the holder's yaw, with `count` cards
    hold(i, at, yaw, count) {
      const fan = fans[i], n = Math.min(count, fan.children.length);
      fan.visible = count > 0; fan.position.copy(at); fan.rotation.y = yaw + Math.PI;
      fan.children.forEach((card, k) => {
        card.visible = k < n;
        const spread = k - (n - 1) / 2;
        card.position.set(spread * 0.024, -Math.abs(spread) * 0.004, k * 0.001); card.rotation.z = -spread * 0.12;
      });
    },
  };
}
