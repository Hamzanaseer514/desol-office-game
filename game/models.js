// Loads the people: realistic rigged models and their motion-captured clips (Microsoft Rocketbox, MIT).
/* global PEOPLE_ASSETS */
import * as THREE from 'three';
import { GLTFLoader } from 'vendor/GLTFLoader.js';

function bytes(text) {
  const from = atob(text), to = new Uint8Array(from.length); // a plain loop: these are millions of characters
  for (let i = 0; i < from.length; i++) to[i] = from.charCodeAt(i);
  return to.buffer;
}
const WALK_SPEED = 1.41; // metres per second of the captured walk

function clip(name, data, hip) {
  const times = Float32Array.from({ length: data.frames }, (_, i) => (i * data.duration) / (data.frames - 1));
  const values = new Int16Array(bytes(data.q));
  const tracks = data.bones.map((bone, i) => new THREE.QuaternionKeyframeTrack(`${bone}.quaternion`, times,
    Float32Array.from(values.subarray(i * data.frames * 4, (i + 1) * data.frames * 4), v => v / 32767)));
  // height of the hips, fitted to this body; the walk stays on the spot
  const scale = hip / data.hip, root = [];
  for (let i = 0; i < data.frames; i += 1) root.push(data.root[i * 3] * scale, data.root[i * 3 + 1] * scale, name === 'walk' ? 0 : data.root[i * 3 + 2] * scale);
  tracks.push(new THREE.VectorKeyframeTrack('Bip01.position', times, root));
  return new THREE.AnimationClip(name, data.duration, tracks);
}

export async function loadModels() {
  const loader = new GLTFLoader(), motions = JSON.parse(PEOPLE_ASSETS.motions), models = {};
  await Promise.all(Object.entries(PEOPLE_ASSETS.models).map(async ([id, data]) => {
    const { scene } = await loader.parseAsync(bytes(data), '');
    const gender = id.startsWith('woman') ? 'f' : 'm', hip = scene.getObjectByName('Bip01').position.y;
    scene.traverse(o => {
      if (!o.isMesh) return;
      o.frustumCulled = false; // rooms are culled as a whole
      // the see-through hair and glasses layers draw as dark shards; the head under them has its own hair
      if (/opacity|glasses/.test(o.material.name)) o.visible = false;
    });
    const standing = motions[`${gender}_idle`].root[1];
    const clips = ['idle', 'walk', 'sit'].map(name => clip(name, { ...motions[`${gender}_${name}`], hip: standing }, hip));
    models[id] = { scene, clips, walkSpeed: WALK_SPEED };
  }));
  return models;
}
