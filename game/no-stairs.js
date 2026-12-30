// There are no stairs off the landing in the real office: they are taken out and the opening is walled up.
// The new wall is the landing's opposite wall mirrored, so its paint, skirting and baked light match.
import * as THREE from 'three';

const OPENING = { x1: 7.25, x2: 10.3 }, FACE = 1.425, DEEP = 0.03, CLEAN = 0.7; // the wall faces the landing at z = 1.425

function mirrored(mesh) {
  const { attributes, index } = mesh.geometry, at = attributes.position, p = new THREE.Vector3(), keep = [];
  const count = index ? index.count : at.count, vertex = i => (index ? index.getX(i) : i);
  for (let i = 0; i < count; i += 3) {
    const inWall = [0, 1, 2].every(k => {
      p.fromBufferAttribute(at, vertex(i + k)).applyMatrix4(mesh.matrixWorld);
      return p.z > -FACE - 0.005 && p.z < -FACE + DEEP && p.x > OPENING.x1 - 0.12 && p.x < OPENING.x2 + 0.12;
    });
    if (inWall) keep.push(vertex(i), vertex(i + 2), vertex(i + 1)); // turned round, as a mirror does
  }
  if (!keep.length) return null;
  // the café gate throws its shadow on the last part of that wall: the clean part is stretched over it
  const place = v => new THREE.Vector3().fromBufferAttribute(at, v).applyMatrix4(mesh.matrixWorld), spots = keep.map(place);
  const left = spots.map(s => (s.x < OPENING.x2 - 0.15 ? -1 : spots.findIndex(t => t.x < OPENING.x1 + 0.15 && Math.abs(t.y - s.y) < 0.002 && Math.abs(t.z - s.z) < 0.002)));
  const geometry = new THREE.BufferGeometry();
  for (const [name, from] of Object.entries(attributes)) {
    const size = from.itemSize, data = new Float32Array(keep.length * size);
    keep.forEach((v, n) => { for (let k = 0; k < size; k++) data[n * size + k] = from.getComponent(v, k) * (k === 2 && /^(position|normal)$/.test(name) ? -1 : 1); });
    if (size === 2) left.forEach((l, n) => { if (l >= 0) for (let k = 0; k < 2; k++) data[n * 2 + k] = from.getComponent(keep[l], k) + (from.getComponent(keep[n], k) - from.getComponent(keep[l], k)) * CLEAN; });
    geometry.setAttribute(name, new THREE.BufferAttribute(data, size));
  }
  const wall = new THREE.Mesh(geometry, mesh.material);
  wall.name = 'L:no-stairs';
  return wall;
}

// after the light is loaded, before rooms, walls and physics are worked out
export function removeStairs(world, glare) {
  const stairs = world.rooms.findIndex(r => r.id === 'stairs'), landing = world.rooms.findIndex(r => r.id === 'landing');
  world.root.updateMatrixWorld(true);
  const old = [], walls = [];
  world.root.traverse(o => {
    if (!o.isMesh || o.userData.kind === 'cap') return;
    if (o.userData.room === stairs) old.push(o);
    else if (o.userData.room === landing) { const wall = mirrored(o); if (wall) walls.push(wall); }
  });
  old.forEach(o => o.removeFromParent());
  glare.children.filter(s => s.userData.room === stairs || s.userData.room === 'stairs').forEach(s => s.removeFromParent());
  walls.forEach(w => { w.userData.room = landing; world.root.add(w); });
  const solid = { x1: OPENING.x1, x2: OPENING.x2, z1: FACE, z2: FACE + 0.15 };
  world.walls.push(solid); world.colliders.push(solid);
}
