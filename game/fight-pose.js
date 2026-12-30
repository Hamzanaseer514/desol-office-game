// How a fighter stands at every moment. Places are [side, height, forward] in metres for someone
// 1.8 m tall: side + is the left hand's side. twist + brings the right shoulder forward, lean + is forward.
import { MOVES } from 'game/fight-moves.js';

const ARMS = { L: [0.12, 1.4, 0.36], R: [-0.13, 1.33, 0.24] };
export const FEET = { L: [0.11, 0, 0.25], R: [-0.14, 0, -0.25] };
const smooth = k => k * k * (3 - 2 * k), clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// arms and legs: 1 = held by the pose, 0 = hanging as in the plain idle motion
export const stance = () => ({
  handL: [...ARMS.L], handR: [...ARMS.R], footL: null, footR: null, kneeL: 1.0, kneeR: 1.0, wide: 1,
  drop: 0.075, lean: 0.1, roll: 0, twist: 0, turn: -0.42, spin: 0, lie: 0, nod: 0, arms: 1, tuck: 0,
});
// fists in front follow the body down and forward
function carried(p) {
  for (const hand of [p.handL, p.handR]) { hand[1] -= p.drop - 0.075; hand[2] += (p.lean - 0.1) * 0.5; }
  return p;
}
const mixed = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);

function attack(f) {
  const m = MOVES[f.move], base = stance();
  if (m.low) base.drop = 0.4;
  carried(base);
  const full = part => {
    const p = { ...base, ...part };
    if (part?.drop !== undefined || part?.lean !== undefined) {
      const free = carried({ ...p, handL: [...ARMS.L], handR: [...ARMS.R] });
      p.handL = part.handL || free.handL; p.handR = part.handR || free.handR;
    }
    return p;
  };
  const wind = full(m.wind || { twist: -(m.hit.twist || 0) * 0.35, lean: 0.06 }), hit = full(m.hit);
  const load = m.at * (m.wind ? 0.55 : 0.4), hold = Math.min(m.time, m.until + 0.05);
  let from = base, to = wind, k = f.t / load;
  if (f.t >= load) { from = wind; to = hit; k = (f.t - load) / (m.at - load); }
  if (f.t >= m.at) { from = hit; to = hit; k = 1; }
  if (f.t >= hold) { from = hit; to = base; k = (f.t - hold) / (m.time - hold); }
  k = smooth(clamp(k, 0, 1));
  const p = {};
  for (const key of Object.keys(base)) {
    const a = from[key], b = to[key];
    if (key === 'footL' || key === 'footR') p[key] = a || b ? [a || b, b || a, a ? (b ? 1 : 1 - k) : k, k] : null;
    else p[key] = Array.isArray(a) ? mixed(a, b, k) : a + (b - a) * k;
  }
  // [place, weight]
  for (const key of ['footL', 'footR']) if (p[key]) { const [a, b, weight, at] = p[key]; p[key] = [mixed(a, b, at), weight]; }
  if (m.spin) p.spin = smooth(clamp(f.t / m.at, 0, 1)) * Math.PI * 2 * m.spin;
  if (m.hop) p.tuck = Math.min(1, f.y * 3);
  return p;
}

// the goal for this moment, and how fast the body goes there (per second)
export function poseFor(f, { state, won, T, ready }) {
  if (f.move) return [attack(f), 60];
  const p = stance(), breath = Math.sin(T * 2.6 + (f.who === 'you' ? 0 : 1.7));
  if (f.air) {
    // thrown back, turning over as he falls
    p.lie = clamp(0.35 + (f.vy < 0 ? 0.65 : 0.35 * (1 - f.vy / 4)), 0, 1); p.lean = -0.25; p.drop = 0; p.nod = -0.3;
    p.handL = [0.5, 1.55, 0.35]; p.handR = [-0.5, 1.6, 0.3]; p.arms = 0.75; p.footL = [[0.14, 0.35, 0.5], 1]; p.footR = [[-0.16, 0.2, 0.35], 1];
    return [p, 11];
  }
  if (f.down > 0 || f.hp <= 0 && state !== 'fight') { p.lie = 1; p.lean = 0; p.drop = 0; p.arms = 0.85; return [p, 14]; }
  if (f.rise > 0) { const k = 1 - f.rise / 0.55; p.lie = (1 - smooth(clamp(k * 1.25, 0, 1))) * 0.8; p.drop = 0.45 * (1 - k); p.lean = 0.5 * (1 - k); return [carried(p), 16]; }
  if (f.stun > 0) {
    if (f.hurt === 'guard') { p.handL = [0.09, 1.52, 0.3]; p.handR = [-0.09, 1.5, 0.3]; p.lean = -0.04; p.drop = f.crouch ? 0.4 : 0.12; return [carried(p), 26]; }
    if (f.hurt === 'high') { p.lean = -0.38; p.twist = 0.35; p.nod = -0.45; p.handL = [0.3, 1.2, 0.3]; p.handR = [-0.32, 1.15, 0.2]; } else { p.lean = 0.5; p.drop = 0.16; p.nod = 0.35; p.handL = [0.1, 1.02, 0.3]; p.handR = [-0.1, 1.0, 0.28]; }
    return [p, 30];
  }
  if (won) { p.turn = -0.95; p.drop = 0; p.lean = -0.04; p.handR = [-0.24, 2.0 + breath * 0.03, 0.12]; p.handL = [0.2, 1.05, 0.12]; p.wide = 0.7; return [p, 6]; }
  if (f.crouch) { p.drop = 0.44; p.lean = 0.34; p.wide = 1.25; carried(p); if (f.guard) { p.handL[1] += 0.12; p.handR[1] += 0.16; } return [p, 18]; }
  if (f.guard) { p.handL = [0.1, 1.5, 0.32]; p.handR = [-0.09, 1.47, 0.29]; p.lean = 0.05; p.drop = 0.1; return [p, 18]; }
  // light on his feet
  p.drop += breath * 0.012; p.handL[1] += breath * 0.012; p.handR[1] += Math.sin(T * 2.6 + 0.8) * 0.012;
  p.handL[2] += Math.sin(T * 1.7) * 0.015; p.lean += f.dash ? 0.22 * Math.sign(f.dash) : f.walk * 0.05;
  if (ready < 1) { p.arms = ready; p.drop *= ready; p.lean *= ready; p.wide = 0.45 + 0.55 * ready; p.turn = -0.75 + 0.33 * ready; }
  return [p, 14];
}
