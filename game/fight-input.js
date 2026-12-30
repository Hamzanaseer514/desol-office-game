// Keys and gamepads into what the rules want: { f, down, guard, side, button }.
// Alone: WASD or arrows, with J I K L (or numpad 4 5 1 2). Two on one keyboard: WASD + F G V B T Space, and arrows + J I K L U O (or numpad).
const RIGHT = { KeyJ: 'lp', KeyI: 'rp', KeyK: 'lk', KeyL: 'rk', KeyU: 'grab', Numpad4: 'lp', Numpad5: 'rp', Numpad1: 'lk', Numpad2: 'rk', Numpad6: 'grab', Numpad0: 'rage', KeyO: 'rage' };
const LEFT = { KeyF: 'lp', KeyG: 'rp', KeyV: 'lk', KeyB: 'rk', KeyT: 'grab', Space: 'rage' };
const PAD = [[2, 'lp'], [3, 'rp'], [0, 'lk'], [1, 'rk'], [5, 'grab'], [7, 'rage']]; // X Y A B, RB, RT
const WASD = ['KeyA', 'KeyD', 'KeyW', 'KeyS'], ARROWS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];
const TAP = 0.17; // a touch of "down" shorter than this is a step aside, not a crouch

export function makeFightInput() {
  const held = [0, 0], before = [{}, {}];
  function read(player, moves, buttons, input, pad, dt, towards) {
    const any = i => moves.some(set => input.keys.has(set[i])), hit = i => moves.some(set => input.pressed.has(set[i]));
    const [ax = 0, ay = 0] = pad?.axes || [], b = i => !!pad?.buttons[i]?.pressed, old = before[player];
    const left = any(0) || ax < -0.45 || b(14), right = any(1) || ax > 0.45 || b(15), up = ay < -0.6 || b(12), down = any(3) || ay > 0.5 || b(13);
    let button = null, side = hit(2) || up && !old.up ? 1 : 0;
    for (const set of buttons) for (const [code, name] of Object.entries(set)) if (input.pressed.has(code)) button = name;
    if (pad) for (const [i, name] of PAD) if (b(i) && !old[i]) button = name;
    if (down) held[player] += dt; else { if (held[player] > 0 && held[player] < TAP && !old.used) side = -1; held[player] = 0; }
    before[player] = { up, used: down && (old.used || !!button), ...Object.fromEntries(PAD.map(([i]) => [i, b(i)])) };
    return { f: ((right ? 1 : 0) - (left ? 1 : 0)) * towards, down: down && (held[player] > 0.05 || !!button), guard: b(4), side, button };
  }
  return {
    read(input, dt, duo) {
      const pads = [...(navigator.getGamepads?.() || [])].filter(p => p?.connected);
      if (!duo) return [read(0, [WASD, ARROWS], [RIGHT, LEFT], input, pads[0], dt, 1), {}];
      return [read(0, [WASD], [LEFT], input, pads[1], dt, 1), read(1, [ARROWS], [RIGHT], input, pads[0], dt, -1)];
    },
    clear() { held.fill(0); before[0] = {}; before[1] = {}; },
  };
}
