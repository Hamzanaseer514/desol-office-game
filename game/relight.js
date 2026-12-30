// Gives shapes that were added after baking the light of the shapes that were there before.

export function lightSamples(pieces) {
  const out = [];
  for (const piece of pieces) {
    for (const { b, i0, i1 } of piece.parts) {
      const { position, normal, aLight } = b.mesh.geometry.attributes, index = b.mesh.geometry.index.array;
      const seen = new Set();
      for (let i = i0; i < i1; i += 1) {
        const v = index[i];
        if (seen.has(v) || seen.size % 3 === 2) { seen.add(v); continue; }
        seen.add(v);
        out.push({
          x: position.getX(v), y: position.getY(v), z: position.getZ(v),
          nx: normal.getX(v), ny: normal.getY(v), nz: normal.getZ(v),
          light: [aLight.array[v * 4], aLight.array[v * 4 + 1], aLight.array[v * 4 + 2]],
        });
      }
    }
  }
  return out;
}

// makes every triangle of the piece empty
export function hide(piece) {
  for (const { b, i0, i1 } of piece.parts) {
    const index = b.mesh.geometry.index;
    if (i1 > i0) index.array.fill(index.array[i0], i0, i1);
    index.needsUpdate = true;
  }
  for (const d of piece.decals || []) {
    const index = d.mesh.geometry.index;
    index.array.fill(index.array[d.i0], d.i0, d.i1);
    index.needsUpdate = true;
  }
}

// average light from six directions, so curved shapes get smooth shading
function lightCube(samples) {
  const faces = Array.from({ length: 6 }, () => ({ sum: [0, 0, 0], weight: 0 }));
  const all = { sum: [0, 0, 0], weight: 0 };
  const add = (face, light, weight) => { face.weight += weight; light.forEach((v, d) => { face.sum[d] += v * weight; }); };
  for (const s of samples) {
    [s.nx, s.ny, s.nz].forEach((n, axis) => { if (n) add(faces[axis * 2 + (n < 0 ? 1 : 0)], s.light, n * n); });
    add(all, s.light, 1);
  }
  const mean = face => face.sum.map(v => v / face.weight);
  return faces.map(face => (face.weight > 1 ? mean(face) : mean(all)));
}

function paint(mesh, cube) {
  const { normal, aLight } = mesh.geometry.attributes;
  for (let v = 0; v < normal.count; v += 1) {
    const n = [normal.getX(v), normal.getY(v), normal.getZ(v)], total = n[0] ** 2 + n[1] ** 2 + n[2] ** 2 || 1;
    for (let d = 0; d < 3; d += 1) {
      let value = 0;
      n.forEach((k, axis) => { value += (k * k / total) * cube[axis * 2 + (k < 0 ? 1 : 0)][d]; });
      aLight.array[v * 4 + d] = Math.round(value);
    }
  }
  aLight.needsUpdate = true;
}

export function addLit(world, pen, name, samples) {
  const materials = new Map();
  world.root.traverse(m => { if (m.isMesh && m.material) materials.set(m.userData.tex || m.userData.kind, m.material); });
  const group = pen.build(name), cube = lightCube(samples);
  for (const mesh of group.children) {
    mesh.material = materials.get(mesh.userData.tex || mesh.userData.kind) || materials.get('solid');
    mesh.userData.bake = false;
    if (mesh.userData.kind !== 'screen') paint(mesh, cube);
  }
  world.root.add(group);
  group.updateMatrixWorld(true);
}
