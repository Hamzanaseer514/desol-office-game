// What happens when he walks or runs into someone or something: he stumbles, and they notice.
const HIT_SPEED = 0.9, RUN_SPEED = 3.2, COOLDOWN = 1.6;
const COMPLAINTS = ['Arre! Dekh ke chalo!', 'Oye hoye! Aaram se bhai!', 'Meri chai gir jati abhi!', 'Itni jaldi kahan? Salary aaj nahi aani!', 'Takkar maar di! HR ko bataun?'];

export function makeBumps({ walk, staff, sound, say }) {
  let stagger = 0, quiet = 0, said = 0;

  function stumble(strength) {
    stagger = Math.max(stagger, strength); quiet = COOLDOWN;
    walk.vel = [-walk.vel[0] * 0.6 * strength, -walk.vel[1] * 0.6 * strength];
  }
  const speed = () => Math.hypot(...walk.vel);

  return {
    // 0..1, how much he is off balance right now
    get stagger() { return stagger; },
    person(solid, v) {
      if (quiet > 0 || v < HIT_SPEED) return;
      stumble(Math.min(1, v / RUN_SPEED)); sound.punch(0.35);
      const hit = staff.list.filter(p => p.name === solid.name).sort((a, b) => Math.hypot(a.x - solid.x, a.z - solid.z) - Math.hypot(b.x - solid.x, b.z - solid.z))[0];
      if (hit) hit.hit = 1.6;
      say(`${solid.name}: ${COMPLAINTS[said++ % COMPLAINTS.length]}`);
    },
    chair(v, at) {
      if (quiet > 0 || v < HIT_SPEED) return;
      // a chair somebody is sitting on: that is bumping into them
      const sitter = staff.list.find(p => Math.hypot(p.x - at.x, p.z - at.z) < 0.25);
      if (sitter) { this.person(sitter, v); return; }
      stumble(Math.min(0.6, v / 6)); sound.knock(0.8, true);
    },
    update(dt) {
      stagger = Math.max(0, stagger - dt * 1.8); quiet = Math.max(0, quiet - dt);
      // running, but not getting anywhere: something solid is in the way
      if (quiet === 0 && speed() > RUN_SPEED && walk.real !== undefined && walk.real < speed() * 0.3) {
        stumble(0.8); sound.knock(1, true); say('Oof! Aahista!');
      }
      walk.slow = 1 - stagger * 0.7;
    },
  };
}
