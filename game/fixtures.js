// New washroom and desk shapes. Every shape starts at the wall (z = 0) and grows towards the user (+z),
// so it can never float away from the wall.
const WHITE = '#efefec', STEEL = '#b9bcc0', CERAMIC = { m: 'ceramic' }, CHROME = { m: 'chrome' };

const oval = (p, thickness, y, z, colour, stretch = 1.25) => { // a smooth oval seat
  const points = Array.from({ length: 19 }, (_, i) => {
    const a = (i / 18) * Math.PI * 2;
    return [Math.sin(a) * 0.165, y, z + Math.cos(a) * 0.165 * stretch];
  });
  p.tube(points, thickness, colour, { seg: 10, m: 'gloss' });
};

export function toilet(p) {
  p.pad(0.4, 0.34, 0.16, 0, 0.62, 0.085, WHITE, { r: 0.035, ...CERAMIC });
  p.pad(0.42, 0.035, 0.18, 0, 0.805, 0.09, WHITE, { r: 0.015, ...CERAMIC });
  p.cyl(0.022, 0.022, 0.012, 0, 0.828, 0.09, STEEL, CHROME);
  p.box(0.26, 0.42, 0.2, 0, 0.21, 0.19, WHITE, { r: 0.05, ...CERAMIC });
  p.lathe([[0, 0], [0.12, 0], [0.115, 0.1], [0.13, 0.22], [0.18, 0.36], [0.195, 0.4], [0.165, 0.405], [0.13, 0.33], [0, 0.27]], 0, 0, 0.4, WHITE, { seg: 28, ...CERAMIC });
  oval(p, 0.022, 0.415, 0.42, WHITE);
  p.pad(0.36, 0.42, 0.03, 0, 0.64, 0.2, WHITE, { r: 0.012, m: 'gloss' }); // lid, up against the tank
}

export function basin(p) {
  p.lathe([[0.05, 0.64], [0.12, 0.68], [0.22, 0.77], [0.25, 0.84], [0.255, 0.855], [0.232, 0.862], [0.21, 0.835], [0.14, 0.77], [0, 0.75]], 0, 0, 0.255, WHITE, { seg: 30, ...CERAMIC });
  p.lathe([[0.1, 0], [0.095, 0.03], [0.065, 0.12], [0.06, 0.52], [0.09, 0.68]], 0, 0, 0.19, WHITE, { seg: 22, ...CERAMIC });
  p.box(0.2, 0.1, 0.08, 0, 0.8, 0.04, WHITE, { r: 0.02, ...CERAMIC }); // joins the bowl to the wall
  p.tube([[0, 0.85, 0.07], [0, 0.97, 0.07], [0, 0.99, 0.13], [0, 0.945, 0.18]], 0.012, STEEL, CHROME);
  p.cyl(0.02, 0.02, 0.004, 0, 0.756, 0.27, STEEL, CHROME);
  // mirror in a frame
  p.box(0.5, 0.64, 0.016, 0, 1.45, 0.008, '#6b6e73');
  p.box(0.46, 0.6, 0.006, 0, 1.45, 0.018, '#dfe8ec', CHROME);
  // soap
  p.box(0.08, 0.15, 0.07, 0.36, 1.1, 0.035, '#e8e8e6', { r: 0.02, m: 'gloss' });
  p.box(0.03, 0.02, 0.03, 0.36, 1.015, 0.05, STEEL, CHROME);
}

export function washHose(p) { // hand shower with its own tap on the wall
  p.cyl(0.025, 0.025, 0.04, 0, 0.55, 0.02, STEEL, { rx: Math.PI / 2, ...CHROME });
  p.box(0.07, 0.012, 0.012, 0, 0.55, 0.05, STEEL, CHROME);
  p.box(0.05, 0.03, 0.04, 0.13, 0.72, 0.02, STEEL, CHROME);
  p.tube([[0, 0.54, 0.03], [0, 0.32, 0.07], [0.08, 0.25, 0.08], [0.14, 0.4, 0.06], [0.13, 0.7, 0.045]], 0.009, '#c9ccd0', CHROME);
  p.cyl(0.022, 0.016, 0.1, 0.13, 0.76, 0.05, WHITE, { rx: 0.35, m: 'gloss' });
}

export function paperRoll(p) {
  p.box(0.14, 0.02, 0.02, 0, 0.75, 0.01, STEEL, CHROME);
  p.cyl(0.055, 0.055, 0.105, 0, 0.69, 0.065, '#f4f4f1', { rz: Math.PI / 2, m: 'paper', seg: 20 });
  p.box(0.1, 0.11, 0.002, 0, 0.63, 0.119, '#f4f4f1', { m: 'paper' });
}

export function squatPan(p) { // tiled step against the wall with a ceramic pan and foot rests
  p.box(0.9, 0.12, 0.95, 0, 0.06, 0.475, '#a9aaa4', { m: 'ceramic' });
  p.pad(0.46, 0.035, 0.66, 0, 0.132, 0.5, WHITE, { r: 0.016, ...CERAMIC });
  p.pad(0.2, 0.012, 0.42, 0, 0.152, 0.5, '#c9cfd0', { r: 0.006, ...CERAMIC });
  p.cyl(0.055, 0.055, 0.008, 0, 0.16, 0.37, '#3a3f42', { seg: 18, m: 'plastic' });
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) p.box(0.09, 0.008, 0.018, s * 0.15, 0.152, 0.45 + i * 0.05, '#d5d5d1', CERAMIC);
  // flush tank on the wall, joined to the pan
  p.pad(0.44, 0.34, 0.15, 0, 1.2, 0.075, WHITE, { r: 0.035, ...CERAMIC });
  p.cyl(0.024, 0.024, 0.9, 0, 0.6, 0.05, WHITE, { m: 'gloss' });
  p.cyl(0.024, 0.024, 0.14, 0, 0.16, 0.11, WHITE, { rx: Math.PI / 2, m: 'gloss' });
}

export function deskSet(p) { // monitor and keyboard for the player's desk
  p.box(0.56, 0.33, 0.018, -0.05, 1.065, -0.14, '#111215', { m: 'plastic' });
  p.box(0.05, 0.22, 0.02, -0.05, 0.89, -0.18, '#2b2c30');
  p.box(0.24, 0.012, 0.17, -0.05, 0.767, -0.16, '#2b2c30');
  p.pic('screen', 0.54, 0.3, -0.05, 1.067, -0.13, { glow: true, m: 'screen' });
  p.box(0.37, 0.016, 0.125, -0.05, 0.768, 0.14, '#202124', { m: 'plastic' });
  p.pic('keys', 0.355, 0.112, -0.05, 0.7772, 0.14, { flat: true, m: 'plastic' });
}
