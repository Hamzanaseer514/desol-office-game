// The scene before the game. A generator: yield seconds to wait, or a function to wait for.
import { TABLE, SIDES, seatAt } from 'game/uno-table.js';
import { sitSpot, keyboardAt } from 'game/colleagues.js';
import { STORY as L } from 'game/uno-lines.js';

const CARRY_AT = 0.42;
// where chairs wait, along the side of the hall
const STACK = [[13.45, -1.6], [13.45, -3.05], [13.45, -2.15], [13.45, -2.55]];
const beside = (i, far = 1.1) => [TABLE.x + SIDES[i][0] * far, TABLE.z + SIDES[i][1] * far];

export function putChair(chair, i) { const s = seatAt(i); chair.position.set(s.x, 0, s.z); chair.rotation.y = s.yaw; }

export function sitDown(actor, i) {
  const [x, z] = sitSpot(seatAt(i));
  actor.place(x, z, seatAt(i).yaw, true);
}

function carry(actor, chair) {
  chair.position.set(actor.x + Math.sin(actor.yaw) * CARRY_AT, 0.22, actor.z + Math.cos(actor.yaw) * CARRY_AT);
  chair.rotation.y = actor.yaw;
  actor.reach = { l: actor.front(0.24, 0.19, 0.98), r: actor.front(0.24, -0.19, 0.98) };
}

// one person fetches one chair and puts it in its place
function* fetch(actor, table, chairIndex, seat, way = []) {
  const chair = table.chairs[chairIndex], [sx, sz] = STACK[chairIndex];
  actor.reach = null;
  actor.go([[sx - 0.45, sz]], Math.PI / 2);
  yield () => actor.arrived;
  yield 0.3;
  actor.go([...way, beside(seat)], Math.atan2(-SIDES[seat][0], -SIDES[seat][1]));
  yield () => { if (actor.arrived) return true; carry(actor, chair); return false; };
  actor.reach = null;
  putChair(chair, seat);
}

// two scripts side by side
function* both(a, b) {
  const step = list => list.map(g => ({ g, wait: null }));
  let jobs = step([a, b]);
  while (jobs.length) {
    const dt = yield;
    jobs = jobs.filter(job => {
      if (typeof job.wait === 'number') { job.wait -= dt; if (job.wait > 0) return true; } else if (job.wait && !job.wait()) return true;
      const next = job.g.next(dt); job.wait = next.value ?? null; return !next.done;
    });
  }
}

export function* story({ you, hr, hina, hamid, table, seat, nav, say, laugh, shot, openDoor, homes, sound }) {
  const [sx, sz] = sitSpot(seat);
  you.place(sx, sz, seat.yaw, true); you.typing = true; you.keys = keyboardAt(seat);
  for (const [actor, home] of [[hina, homes[0]], [hamid, homes[1]]]) {
    const [x, z] = sitSpot(home); actor.place(x, z, home.yaw, true); actor.typing = true; actor.keys = home.keys;
  }
  const path = (from, to) => [...(nav.path(from[0], from[1], to[0], to[1]) || []).slice(1), to];

  // HR comes in
  shot('room');
  hr.place(1.5, -5.85, -Math.PI / 2);
  yield 1.6;
  openDoor('A:west-room', true);
  const beside1 = [-0.55, -6.55];
  hr.go([[0.5, -5.85], [-0.55, -5.9], beside1], Math.atan2(sx - beside1[0], sz - beside1[1]));
  yield () => hr.arrived;
  you.typing = false; you.glance = -0.9;
  yield say(hr, L.ask, 2.6);

  // nobody has time
  const lookAt = actor => { hr.yaw = Math.atan2(actor.x - hr.x, actor.z - hr.z); };
  lookAt(hina); hina.typing = false; hina.glance = 0.8;
  yield say(hina, L.busyHina, 2.2);
  lookAt(hamid); hamid.typing = false; hamid.glance = -0.8;
  yield say(hamid, L.busyHamid, 2.4);
  yield say(you, L.busyYou, 2);

  // HR stays standing there until they give in
  hr.yaw = Math.atan2(sx - hr.x, sz - hr.z);
  hr.reach = { r: hr.front(0.3, -0.25, 1.25) };
  yield say(hr, L.insist, 2.4);
  hr.reach = null;
  yield say(hamid, L.doubt, 2);
  yield say(hr, L.threat, 2.6);
  yield laugh([hina, hamid, you]);
  yield say(hina, L.agreeHina, 2);
  yield say(hamid, L.agreeHamid, 2);
  yield say(you, L.agreeYou, 1.8);
  yield laugh([hr, hina]);

  // two of them get up and go
  hina.glance = hamid.glance = 0;
  hina.place(homes[0].x - Math.sin(homes[0].yaw) * 0.45, homes[0].z - Math.cos(homes[0].yaw) * 0.45, homes[0].yaw);
  hamid.place(homes[1].x - Math.sin(homes[1].yaw) * 0.45, homes[1].z - Math.cos(homes[1].yaw) * 0.45, homes[1].yaw);
  sound.cloth();
  yield 0.6;
  hina.go(path([hina.x, hina.z], [0.8, -5.85]));
  hamid.go(path([hamid.x, hamid.z], [0.8, -5.2]));
  yield 4.5;

  // in the café: chairs, then the cards
  shot('hall');
  table.show(true);
  table.chairs.forEach((chair, i) => { chair.position.set(STACK[i][0], 0, STACK[i][1]); chair.rotation.y = -Math.PI / 2; });
  hina.place(11.1, -0.95, Math.PI / 2); hamid.place(10.75, -3.25, Math.PI / 2);
  // the other two wait at the sides, each next to their own chair, so nobody's way crosses another's
  you.place(13.9, -2.25, -Math.PI / 2); hr.place(10.45, -2.25, Math.PI / 2);
  yield* both(
    (function* () {
      yield* fetch(hina, table, 0, 2);
      yield* fetch(hina, table, 2, 0, [[12.9, -1.5]]);
    })(),
    (function* () {
      yield* fetch(hamid, table, 1, 3);
      yield* fetch(hamid, table, 3, 1, [[12.9, -3.35], [11.0, -3.15]]);
    })(),
  );

  hamid.go([[11.1, -3.1], [12.35, -2.95]], Math.atan2(TABLE.x - 12.35, TABLE.z + 2.95));
  hina.go([[13.0, -1.6], [12.7, -1.45]], Math.atan2(TABLE.x - 12.7, TABLE.z + 1.45));
  yield () => hamid.arrived;
  hamid.reach = { r: hamid.front(0.5, -0.1, 0.86) };
  yield 0.9;
  table.deck.visible = true; sound.tick(0.8);
  yield 0.4;
  hamid.reach = null;
  yield say(hamid, L.placed, 2.2);
  yield say(hina, L.ready, 2.2);

  // everyone comes and sits
  you.go([beside(0, 1.0)]);
  hr.go([beside(1, 1.0)]);
  hina.go([beside(2, 1.0)]);
  hamid.go([beside(3, 1.0)]);
  yield () => you.arrived && hr.arrived && hina.arrived && hamid.arrived;
  [you, hr, hina, hamid].forEach(sitDown);
  sound.cloth();
  yield say(hr, L.start, 1.8);
}
