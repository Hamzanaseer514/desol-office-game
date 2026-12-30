// Printed cloth: cream with flowers, and a coral dupatta over the right shoulder. Runs inside the clothes shader.
export const PRINT_HELPERS = `
  float rnd(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  // one flower (or leaf spray) per cell: rgb and how much of it covers the cloth
  vec4 blossom(vec2 p, float size, vec3 a, vec3 b, vec3 c) {
    vec2 cell = floor(p / size), at = fract(p / size) - 0.5;
    float k = rnd(cell);
    at -= (vec2(rnd(cell + 3.1), rnd(cell + 7.7)) - 0.5) * 0.3;
    float d = length(at), turn = atan(at.y, at.x) + k * 6.28;
    float petals = 0.23 + 0.07 * cos(turn * 5.0), leaves = 0.36 * pow(abs(cos(turn * 1.5)), 6.0);
    vec3 flower = k < 0.45 ? a : k < 0.75 ? b : c;
    flower = mix(vec3(0.85, 0.5, 0.12), flower, smoothstep(0.05, 0.09, d)) * (0.75 + d * 1.6);
    float onFlower = 1.0 - smoothstep(petals - 0.03, petals, d), onLeaf = (1.0 - smoothstep(leaves - 0.05, leaves, d)) * 0.8;
    return vec4(mix(vec3(0.13, 0.22, 0.07), flower, onFlower), max(onFlower, onLeaf));
  }
  vec3 printed(vec3 p, float lum) {
    float shade = 0.82 + min(lum, 0.12) * 1.6;
    vec2 q = p.xz + vec2(0.0, p.y * 0.3);
    vec4 f = blossom(q, 6.0, vec3(0.62, 0.09, 0.09), vec3(0.7, 0.24, 0.26), vec3(0.12, 0.22, 0.42));
    vec3 cloth = mix(vec3(0.76, 0.66, 0.5), f.rgb, f.a);
    // the dupatta
    float edge = abs(p.x + 9.0 + (p.z - 130.0) * 0.03) - 4.6;
    if (edge < 0.0) {
      vec4 g = blossom(q + 2.0, 4.6, vec3(0.8, 0.62, 0.5), vec3(0.78, 0.5, 0.45), vec3(0.2, 0.36, 0.45));
      cloth = mix(vec3(0.6, 0.055, 0.04), g.rgb, g.a);
      if (edge > -0.7) cloth = vec3(0.72, 0.6, 0.42);
    }
    return cloth * shade;
  }`;
