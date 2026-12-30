// Dresses a stock figure as one of the team: recoloured clothes, painted beard and hair, glasses, cap.
// Figures are measured in centimetres. In the mesh itself z is height and -y is the front.
import * as THREE from 'three';
import { FACE, POSE, faceUniforms } from 'game/face.js';
import { rounder } from 'game/smooth-head.js';
import { reshape } from 'game/face-shape.js';
import { swapHead } from 'game/head-swap.js';
import { PRINT_HELPERS } from 'game/print.js';
import { kameezSkirt } from 'game/kameez.js';
import { squareGlasses } from 'game/square-glasses.js';

const BEARDS = { goatee: [0.75, 3.8, 155], full: [0.75, 9, 157], long: [0.95, 9, 150] }; // strength, half width, lowest

function repaint(mesh, uniforms, body) {
  const material = mesh.material.clone();
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = 'varying vec3 vBind;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvBind = position;');
    if (uniforms.posing) { mesh.userData.posing = uniforms.posing; shader.vertexShader = 'uniform float posing;\nuniform float eyeHeight;\n' + shader.vertexShader.replace('vBind = position;', 'vBind = position;\n' + POSE); }
    // hair brushed up at the front: the top of the forehead hair is pushed up and forward
    if (uniforms.quiff) shader.vertexShader = 'uniform float quiff;\n' + shader.vertexShader.replace('vBind = position;', `vBind = position;
      float lifted = quiff * smoothstep(171.0, 176.0, position.z) * (1.0 - smoothstep(-7.0, 1.0, position.y));
      transformed += vec3(0.0, -0.45 * lifted, lifted);`);
    shader.fragmentShader = 'varying vec3 vBind;\n' + Object.keys(uniforms).map(k => `uniform ${uniforms[k].value.isTexture ? 'sampler2D' : uniforms[k].value.isColor || uniforms[k].value.isVector3 ? 'vec3' : 'float'} ${k};`).join('\n')
      + '\n' + (uniforms.print ? PRINT_HELPERS : '') + '\n' + shader.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n' + body);
    // faces get a little light of their own: under ceiling lamps alone they come out nearly black
    if (uniforms.faceMap) shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * 0.16;');
  };
  material.customProgramCacheKey = () => body;
  mesh.material = material;
}

// pale cloth (shirt) and dark cloth (jacket) take their own colours; trousers and shoes stay
const CLOTHES = `
  float lum = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
  // hands keep their skin: they are at the wrists or beyond, and reddish
  bool hand = abs(vBind.x) > wrist - 3.0 && diffuseColor.r > diffuseColor.b * 1.5 && diffuseColor.r > handMin;
  if (hand) diffuseColor.rgb *= skinTone;
  else if (vBind.z > hem && print > 0.5) diffuseColor.rgb = printed(vBind, lum);
  else if (vBind.z > hem) {
    float purple = smoothstep(0.01, 0.035, diffuseColor.b - diffuseColor.g); // the stock shirt of one figure
    float pale = max(max(smoothstep(0.12, 0.22, lum), purple), onlyShirt);
    // no tie: it becomes the front of the shirt, with buttons
    float up = vBind.z - 128.0, across = vBind.x + 0.7 - 0.03 * up; // the opening of the jacket is a V, its tip 128 up
    float tie = noTie * step(vBind.y, 0.0) * step(0.0, up) * step(up, 24.0) * max(1.0 - smoothstep(-0.1, 0.1, abs(across) - 0.262 * up), (1.0 - smoothstep(1.0, 1.3, abs(across) - 0.262 * up)) * smoothstep(0.055, 0.07, lum));
    float button = (1.0 - smoothstep(0.35, 0.5, length(vec2(across, mod(vBind.z, 7.0) - 3.5))));
    diffuseColor.rgb = mix(topColor * (0.55 + lum * 9.0), shirtColor * (0.35 + lum * 1.1 + 0.35 * purple), pale);
    diffuseColor.rgb = mix(diffuseColor.rgb, shirtColor * (0.95 - 0.4 * button), tie);
  }`;

// shalwar kameez: one pale cloth from neck to ankle, with a shawl (1) or a waistcoat (2) over it
const SHALWAR = `
  if (shalwar > 0.5 && !hand && vBind.z > 9.5) {
    float x = abs(vBind.x), z = vBind.z, weave = 0.97 + 0.03 * sin(z * 9.0) * sin(vBind.x * 9.0);
    float shade = z > hem ? 0.45 + 0.6 * smoothstep(0.1, 0.6, lum) : 0.92;
    shade *= 1.0 - 0.18 * (1.0 - smoothstep(0.0, 0.5, abs(z - 58.0))); // the hem of the kameez
    if (z < 58.0) shade *= 0.93;
    diffuseColor.rgb = shirtColor * shade * weave;
    if (shalwar < 1.5 && x > 5.0 && x < 12.5 && z > 84.0) {
      float fold = 0.9 + 0.1 * sin(x * 2.6 + z * 0.05);
      float edge = smoothstep(0.0, 0.4, min(x - 5.0, 12.5 - x));
      diffuseColor.rgb = mix(shirtColor * 0.55, shirtColor * fold * vec3(1.03, 1.02, 0.98), edge);
      if (x > 11.4 && x < 11.8 && vBind.x > 0.0) diffuseColor.rgb = vec3(0.75, 0.55, 0.12);
    }
    if (shalwar > 1.5 && x < 17.0 && z > 88.0 && z < 146.0 && !(vBind.y < 0.0 && x < 1.3 + max(0.0, z - 132.0) * 0.25)) {
      vec2 cell = vec2(mod(vBind.x + 3.0 * mod(floor(z / 3.0), 2.0), 6.0) - 3.0, mod(z, 3.0));
      float scallop = 1.0 - smoothstep(0.0, 0.35, abs(length(cell) - 2.8));
      diffuseColor.rgb = vec3(0.72, 0.65, 0.5) * (shade + 0.05) * (1.0 - 0.22 * scallop);
      if (vBind.y < 0.0 && length(vec2(vBind.x - 2.3, mod(z, 9.0) - 4.5)) < 0.7) diffuseColor.rgb = vec3(0.45, 0.3, 0.06);
    }
  }`;

// where the jacket (or, on the figure without one, the shirt) ends, in cm
const HEMS = { man5: 100, woman1: 84, woman2: 87.5, default: 79 };
const HAND_MIN = { woman2: 0.2, default: 0.04 }; // her own jacket is dark red: only lighter than this is skin

const SKIN = `
  float lum = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
  if (vBind.z > 140.0) {
    float hair = max(smoothstep(171.5, 173.5, vBind.z), smoothstep(-5.0, -2.0, vBind.y) * smoothstep(163.0, 166.0, vBind.z));
    // bare forehead under the fringe is skin, not hair
    hair *= 1.0 - fringe * smoothstep(0.06, 0.12, lum) * (1.0 - smoothstep(-6.0, -4.0, vBind.y));
    hair *= 1.0 - shortHair * smoothstep(0.035, 0.065, lum) * (1.0 - smoothstep(170.0, 171.0, vBind.z) * smoothstep(-6.5, -5.0, vBind.y)) * (1.0 - smoothstep(177.0, 178.0, vBind.z)); // ears and forehead, where the hair is cut short
    // a fair-haired figure with dark hair: hair is told from skin by being less red
    // at the sides, the back and above the forehead there is nothing but hair
    float low = 1.0 - smoothstep(-5.0, -3.0, vBind.z - faceMid); // the neck is under the hair, further back
    float allHair = max(smoothstep(6.0, 7.2, abs(vBind.x)), smoothstep(0.5 + 3.5 * low, 2.5 + 3.5 * low, vBind.y));
    // the lock combed across her forehead: everything above this curve, from the parting to the temple
    float lock = 8.2 - vBind.x + 0.045 * vBind.x * vBind.x;
    allHair = max(allHair, smoothstep(lock, lock + 0.5, vBind.z - faceMid) * step(-2.6, vBind.x));
    float limit = max(mix(1.64, 2.4, smoothstep(9.0, 11.5, vBind.z - faceMid)), allHair * 9.0);
    float fairHair = dyeHair * (1.0 - smoothstep(-0.06, 0.06, diffuseColor.r / max(diffuseColor.g, 0.001) - limit));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.04, 0.024, 0.017) * (0.2 + min(lum, 0.5) * 2.0), fairHair);
    hair = max(hair, fairHair);
    hairHere = fairHair * max(smoothstep(5.0, 6.0, vBind.z - faceMid), smoothstep(5.5, 6.5, abs(vBind.x))); // her locks lie over the face
    // skin takes the colour of the person's own cheeks; hair and brows do not
    diffuseColor.rgb *= mix(vec3(1.0), skinTone, smoothstep(0.015, 0.05, lum) * (1.0 - hair));
    diffuseColor.rgb *= mix(1.0, hairShade, hair);
    float x = abs(vBind.x), h = vBind.z, front = 1.0 - smoothstep(-7.0, -4.0, vBind.y);
    float jaw = (1.0 - smoothstep(beard.y - 1.0, beard.y, x)) * smoothstep(beard.z, beard.z + 1.5, h) * (1.0 - smoothstep(159.2, 160.2, h));
    float cheeks = smoothstep(4.0, 5.5, x) * (1.0 - smoothstep(beard.y - 1.0, beard.y, x)) * smoothstep(159.0, 160.0, h) * (1.0 - smoothstep(163.0, 166.5, h));
    float moustache = (1.0 - smoothstep(3.0, 4.0, x)) * smoothstep(162.4, 162.8, h) * (1.0 - smoothstep(163.6, 164.3, h));
    float grain = 0.95 + 0.05 * fract(sin(dot(floor(vBind * 7.0), vec3(12.9898, 78.233, 37.719))) * 43758.5453);
    float amount = max(max(jaw, cheeks), moustache) * front * beard.x * grain;
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.012, 0.008, 0.006), amount);
  }`;

const solid = (color, extra) => new THREE.MeshStandardMaterial({ color, roughness: 0.45, ...extra });
function add(group, geometry, material, x, y, z, rx = 0, ry = 0) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z); mesh.rotation.set(rx, ry, 0); group.add(mesh);
}

// spectacles: eyes are 168.6 up and 9.4 forward, ears about 7.5 out
function glasses(kind, [ex, ey, ez], colour) {
  if (kind === 'square') return squareGlasses([ex, ey, ez], colour);
  const group = new THREE.Group(), frame = solid(kind === 'clear' ? '#c9c3b8' : '#111114', { metalness: 0.4 });
  const rim = new THREE.TorusGeometry(kind === 'round' ? 2.65 : 2.1, kind === 'round' ? 0.15 : 0.2, 8, 32);
  for (const side of [-1, 1]) {
    add(group, rim, frame, side * 3.35, 0, 0);
    if (kind !== 'round') group.children.at(-1).scale.set(1.2, 0.82, 1);
    add(group, new THREE.BoxGeometry(0.25, 0.3, 10), frame, side * 6.9, 0.4, -5.2, 0, -side * 0.1);
  }
  add(group, new THREE.BoxGeometry(2.4, 0.25, 0.25), frame, 0, 0.6, 0);
  return [group, [ex, ez, 1.6 - ey]]; // in front of this person's eyes
}

function cap() {
  const group = new THREE.Group(), cloth = solid('#191a1e', { roughness: 0.85 });
  add(group, new THREE.SphereGeometry(9.6, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), cloth, 0, 0, 0);
  group.children[0].scale.set(1, 0.92, 1.12);
  add(group, new THREE.CylinderGeometry(6.6, 6.6, 0.6, 24, 1, false, -Math.PI / 2, Math.PI), cloth, 0, 0.4, 8.6, 0.14);
  return [group, [0, 174.2, 1.6]];
}

export function dress(body, look, id, models) {
  body.updateMatrixWorld(true);
  const [strength, width, low] = BEARDS[look.beard] || [0, 9, 155];
  // how far out the wrists are in the unposed figure
  const wrist = Math.abs(body.getObjectByName('Bip01_L_Hand').getWorldPosition(new THREE.Vector3()).x) - 1.5;
  const face = FACE_DATA[id], skinTone = { value: new THREE.Color(...face.skin) };
  body.traverse(o => {
    if (!o.isMesh) return;
    if (o.material.name === 'body') repaint(o, {
      topColor: { value: new THREE.Color(look.top || look.shirt) }, shirtColor: { value: new THREE.Color(look.shirt) }, onlyShirt: { value: look.top ? 0 : 1 }, wrist: { value: wrist }, hem: { value: HEMS[look.model] || HEMS.default }, handMin: { value: HAND_MIN[look.model] || HAND_MIN.default }, print: { value: look.print ? 1 : 0 }, noTie: { value: look.noTie ? 1 : 0 }, skinTone,
      shalwar: { value: { shawl: 1, vest: 2 }[look.shalwar] || 0 },
    }, CLOTHES + SHALWAR);
    if (o.material.name === 'head' && look.head) swapHead(o, models[look.head]);
    if (o.material.name === 'head') o.geometry = rounder(reshape(o.geometry, id, face));
    if (o.material.name === 'head') repaint(o, {
      skinTone, dyeHair: { value: look.dyeHair || 0 }, shortHair: { value: look.shortHair ? 1 : 0 }, fringe: { value: look.model === 'man2' && !look.head ? 1 : 0 },
      hairShade: { value: look.tan || look.darkHair ? 0.3 : 1 }, beard: { value: new THREE.Vector3(strength, width, low) },
      ...faceUniforms(id, look),
    }, `float hairHere = 0.0;\n{${SKIN}}${FACE}`);
  });
  if (look.shalwar) {
    let cloth; body.traverse(o => { if (o.isMesh && o.material.name === 'body') cloth = o; });
    const [skirt, at] = kameezSkirt(cloth, new THREE.Color(look.shirt).multiplyScalar(0.92));
    skirt.position.set(...at); body.add(skirt); skirt.updateWorldMatrix(true, false); body.getObjectByName('Bip01_Pelvis').attach(skirt);
  }
  const head = body.getObjectByName('Bip01_Head');
  for (const made of [look.glasses && glasses(look.glasses, face.eye, look.frame), look.cap && cap()]) {
    if (!made) continue;
    const [group, [x, y, z]] = made;
    group.position.set(x, y, z); body.add(group); group.updateWorldMatrix(true, true); head.attach(group);
  }
}
