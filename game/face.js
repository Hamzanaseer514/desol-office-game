// The person's own face: a picture made from their photo (tools/make-faces.py) laid over the reshaped head.
import * as THREE from 'three';

// vBind is the reshaped head, in cm: x across, z up, -y forward
export const FACE = `
  {
    vec2 uv = vec2((vBind.x + 10.0) / 20.0, (vBind.z - faceMid + 12.0) / 24.0);
    if (uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0) {
      vec4 photo = texture2D(faceMap, uv);
      diffuseColor.rgb = mix(diffuseColor.rgb, photo.rgb, photo.a * (1.0 - hairHere) * (1.0 - smoothstep(-5.0, -2.0, vBind.y)));
    }
    // a full beard runs along the jaw up to the sideburns, where a front photo cannot reach
    float x = abs(vBind.x), line = 160.0 + 7.0 * smoothstep(3.0, 7.0, x);
    float band = (1.0 - smoothstep(line - 1.0, line + 0.6, vBind.z)) * smoothstep(156.6, 158.6, vBind.z) * smoothstep(-6.0, -4.0, vBind.y) * (1.0 - smoothstep(-1.5, 0.5, vBind.y));
    float grain = 0.9 + 0.1 * fract(sin(dot(floor(vBind * 6.0), vec3(12.9898, 78.233, 37.719))) * 43758.5453);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.012, 0.009, 0.007), band * grain * fullBeard);
    // and along the edge of the chin
    float edge = 158.3 + 0.11 * x * x;
    float chin = (1.0 - smoothstep(edge - 0.5, edge + 0.7, vBind.z)) * smoothstep(155.8, 156.8, vBind.z) * (1.0 - smoothstep(-6.0, -4.5, vBind.y));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.012, 0.009, 0.007), chin * grain * chinBeard);
    // strands: hair combed back and to one side catches the light in thin lines
    float onHair = max(smoothstep(171.5, 174.0, vBind.z), smoothstep(-1.0, 2.0, vBind.y) * smoothstep(166.0, 169.0, vBind.z))
      * (1.0 - smoothstep(0.03, 0.09, dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114))));
    float flow = vBind.x * 1.0 + vBind.y * 0.35 + 0.9 * sin(vBind.y * 0.45 + vBind.z * 0.3);
    float strand = 0.5 + 0.3 * sin(flow * 11.0) + 0.2 * sin(flow * 23.0 + vBind.z * 2.0);
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * (0.55 + 1.0 * strand) + vec3(0.008, 0.006, 0.005) * strand * strand, onHair);
  }`;

// the selfie face, 0..1 `posing`: eyes narrowed, one brow up, lips pushed out, cheeks drawn in
export const POSE = `
  if (posing > 0.0) {
    float px = position.x, pz = position.z, ahead = posing * (1.0 - smoothstep(-7.0, -4.5, position.y));
    float eyes = exp(-pow((abs(px) - 3.2) / 2.3, 2.0) - pow((pz - eyeHeight) / 1.7, 2.0)) * ahead;
    float brow = exp(-pow((px - 3.4) / 2.6, 2.0) - pow((pz - eyeHeight - 2.6) / 1.3, 2.0)) * ahead;
    float lips = exp(-pow(px / 3.2, 2.0) - pow((pz - eyeHeight + 7.0) / 1.7, 2.0)) * ahead;
    float cheek = exp(-pow((abs(px) - 5.4) / 1.8, 2.0) - pow((pz - eyeHeight + 6.0) / 2.6, 2.0)) * posing * (1.0 - smoothstep(-5.0, -1.0, position.y));
    transformed.z += (eyeHeight - pz) * 0.55 * eyes + 0.95 * brow;
    transformed.x -= px * 0.36 * lips + sign(px) * 0.8 * cheek;
    transformed.y -= 1.3 * lips;
  }`;

export function faceUniforms(id, look) {
  const map = new THREE.TextureLoader().load(FACE_PICTURES[id]);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  return { faceMap: { value: map }, eyeHeight: { value: FACE_DATA[id].eye[2] }, posing: { value: 0 }, faceMid: { value: FACE_DATA[id].mid }, fullBeard: { value: look.fullBeard || 0 }, chinBeard: { value: look.chinBeard || 0 }, quiff: { value: look.quiff || 0 } };
}
