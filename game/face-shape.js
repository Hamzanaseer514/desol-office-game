// Moves a stock head into a person's own face shape (measured by tools/make-faces.py).
import * as THREE from 'three';

const made = new Map();

// the head's triangles share one long list of points with the whole body: only its own are kept
function ownPoints(source) {
  const place = new Map(), used = [];
  const index = Array.from(source.index.array, i => {
    if (!place.has(i)) { place.set(i, used.length); used.push(i); }
    return place.get(i);
  });
  const geometry = new THREE.BufferGeometry();
  for (const [name, from] of Object.entries(source.attributes)) {
    const size = from.itemSize, data = new (name === 'skinIndex' ? Uint16Array : Float32Array)(used.length * size);
    used.forEach((i, n) => { for (let k = 0; k < size; k++) data[n * size + k] = from.getComponent(i, k); });
    geometry.setAttribute(name, new THREE.BufferAttribute(data, size));
  }
  geometry.setIndex(index);
  return geometry;
}

function build(source, face) {
  const geometry = ownPoints(source), at = geometry.attributes.position.array, [c, ax, ay, az] = face.affine;
  const centres = new Float64Array(face.centres.flat()), weights = new Float64Array(face.weights.flat());
  for (let i = 0; i < at.length; i += 3) {
    const x = at[i], y = at[i + 1], z = at[i + 2];
    let dx = c[0] + ax[0] * x + ay[0] * y + az[0] * z, dy = c[1] + ax[1] * x + ay[1] * y + az[1] * z, dz = c[2] + ax[2] * x + ay[2] * y + az[2] * z;
    for (let n = 0; n < centres.length; n += 3) {
      const px = x - centres[n], py = y - centres[n + 1], pz = z - centres[n + 2], r = Math.sqrt(px * px + py * py + pz * pz);
      dx += weights[n] * r; dy += weights[n + 1] * r; dz += weights[n + 2] * r;
    }
    at[i] = x + dx; at[i + 1] = y + dy; at[i + 2] = z + dz;
  }
  return geometry;
}

export function reshape(source, id, face) {
  if (!made.has(id)) made.set(id, build(source, face));
  return made.get(id);
}
