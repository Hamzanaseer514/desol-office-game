// Stand before one of the team and their card comes up: photo, name and job.
/* global TEAM_PHOTOS */
import { TEAM } from 'game/team.js';

const NEAR = 2.2, AHEAD = 0.9; // metres, and radians either side of where he looks

export function makeTeamCard(card = document.getElementById('person')) {
  const [photo, name, title] = ['img', 'b', 'small'].map(tag => card.querySelector(tag));
  let shown = null;

  function show(key) {
    if (key === shown) return;
    shown = key; card.hidden = !key;
    if (key) { photo.src = TEAM_PHOTOS[key]; name.textContent = TEAM[key].name; title.textContent = TEAM[key].title; }
  }

  return {
    hide: () => show(null),
    // people = [{ key, x, z }]; yaw = the way he looks
    update(people, x, z, yaw) {
      let best = null, nearest = NEAR;
      for (const p of people) {
        const d = Math.hypot(p.x - x, p.z - z);
        if (d >= nearest) continue;
        if (Math.acos(Math.max(-1, Math.min(1, (-Math.sin(yaw) * (p.x - x) - Math.cos(yaw) * (p.z - z)) / Math.max(d, 1e-3)))) > AHEAD) continue;
        best = p.key; nearest = d;
      }
      show(best);
    },
  };
}
