// The stock heads have few triangles, so their outline shows corners. Each triangle is split into
// four and the new points are bulged along the surface (Phong tessellation).
import * as THREE from 'three';

const BULGE = 0.75, LEVELS = 1;
const made = new Map(); // one rounded copy per head shape, shared by everyone who wears it

// smooth normals shared by all vertices at the same place, so no cracks open along texture seams
function normals(points, index) {
  const sums = new Map(), keys = points.map(p => `${p.x.toFixed(3)},${p.y.toFixed(3)},${p.z.toFixed(3)}`);
  const ab = new THREE.Vector3(), ac = new THREE.Vector3();
  for (const k of keys) if (!sums.has(k)) sums.set(k, new THREE.Vector3());
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = [index[i], index[i + 1], index[i + 2]];
    ab.subVectors(points[b], points[a]); ac.subVectors(points[c], points[a]); ab.cross(ac);
    for (const v of [a, b, c]) sums.get(keys[v]).add(ab);
  }
  return keys.map(k => sums.get(k).clone().normalize());
}

function halfway(a, b) {
  const bones = new Map();
  for (const v of [a, b]) v.bones.forEach(([bone, weight]) => bones.set(bone, (bones.get(bone) || 0) + weight / 2));
  const top = [...bones].sort((x, y) => y[1] - x[1]).slice(0, 4), total = top.reduce((s, [, w]) => s + w, 0) || 1;
  return { uv: [(a.uv[0] + b.uv[0]) / 2, (a.uv[1] + b.uv[1]) / 2], bones: top.map(([bone, w]) => [bone, w / total]) };
}

function split(vertices, index) {
  const n = normals(vertices.map(v => v.at), index), mids = new Map(), out = [];
  const flat = (p, v) => p.clone().addScaledVector(n[v], -p.clone().sub(vertices[v].at).dot(n[v]));
  const mid = (a, b) => {
    const key = a < b ? `${a},${b}` : `${b},${a}`;
    if (!mids.has(key)) {
      const straight = vertices[a].at.clone().add(vertices[b].at).multiplyScalar(0.5);
      const curved = flat(straight, a).add(flat(straight, b)).multiplyScalar(0.5);
      mids.set(key, vertices.push({ ...halfway(vertices[a], vertices[b]), at: straight.lerp(curved, BULGE) }) - 1);
    }
    return mids.get(key);
  };
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = [index[i], index[i + 1], index[i + 2]], ab = mid(a, b), bc = mid(b, c), ca = mid(c, a);
    out.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca);
  }
  return out;
}

function build(source) {
  const { position, uv, skinIndex, skinWeight } = source.attributes, parts = ['X', 'Y', 'Z', 'W'];
  const vertices = Array.from({ length: position.count }, (_, i) => ({
    at: new THREE.Vector3().fromBufferAttribute(position, i),
    uv: [uv.getX(i), uv.getY(i)],
    bones: parts.map(p => [skinIndex['get' + p](i), skinWeight['get' + p](i)]).filter(([, w]) => w > 0),
  }));
  let index = source.index ? Array.from(source.index.array) : vertices.map((_, i) => i);
  for (let level = 0; level < LEVELS; level++) index = split(vertices, index);

  const geometry = new THREE.BufferGeometry(), smooth = normals(vertices.map(v => v.at), index);
  const set = (name, size, Type, read) => {
    const data = new Type(vertices.length * size);
    vertices.forEach((v, i) => read(v, i).forEach((x, k) => { data[i * size + k] = x; }));
    geometry.setAttribute(name, new THREE.BufferAttribute(data, size));
  };
  set('position', 3, Float32Array, v => v.at.toArray());
  set('normal', 3, Float32Array, (v, i) => smooth[i].toArray());
  set('uv', 2, Float32Array, v => v.uv);
  set('skinIndex', 4, Uint16Array, v => v.bones.map(b => b[0]));
  set('skinWeight', 4, Float32Array, v => v.bones.map(b => b[1]));
  geometry.setIndex(index);
  return geometry;
}

export function rounder(source) {
  if (!made.has(source)) made.set(source, build(source));
  return made.get(source);
}
