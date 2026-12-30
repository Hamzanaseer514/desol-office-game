// "A day at work": loads the office and runs the game.
import { PLAYER, SHORT } from 'game/names.js';
import * as THREE from 'three';
import { keyFor, keyName } from 'game/keymap.js';
import { makeSettings, settings } from 'game/settings.js';
import { makeDaylight } from 'game/daylight.js';
import { makeSwitches } from 'game/switches.js';
import { makeThumbLocks } from 'game/thumb-lock.js';
import { removeStairs } from 'game/no-stairs.js';
import { lockLadies } from 'game/ladies.js';
import { lockLeftDoor } from 'game/left-door.js';
import { makeMonitors } from 'game/monitors.js';
import { FLATS } from 'office/layout.js';
import { buildOffice, toWorld } from 'office/scene.js';
import { makeMaterials, loadLight, captureReflections, makeGlare } from 'office/materials.js';
import { makeVisibility } from 'office/visible.js';
import { artReady } from 'office/textures.js';
import { turnDoors } from 'office/crowd.js';
import { makePhysics } from 'office/physics.js';
import { placeThings } from 'office/loose.js';
import { makeNav } from 'office/nav.js';
import { makeSound } from 'office/sound.js';
import { useScene } from 'office/proplight.js';
import { WalkControls } from 'office/controls.js';
import { fixOffice } from 'game/washroom.js';
import { makeAvatar } from 'game/avatar.js';
import { PLAYER_MODEL } from 'game/people.js';
import { loadModels } from 'game/models.js';
import { takePortrait } from 'game/portrait.js';
import { addLights } from 'game/lights.js';
import { seatColleagues, keyboardAt, sitSpot } from 'game/colleagues.js';
import { makeAutowalk } from 'game/autowalk.js';
import { showStart, showEnd } from 'game/screens.js';
import { followCamera, seatCamera } from 'game/camera.js';
import { createDay, clockText } from 'game/day.js';
import { createShift, REST } from 'game/shift.js';
import { PLACES, near, inRoom } from 'game/places.js';
import { makeCommandBar } from 'game/commands.js';
import { showShift, toast } from 'game/hud-shift.js';
import { $, showPrompt, showClock, showGoal, say, saveAttendance } from 'game/hud.js';
import { makePhone, hrCall, clientCall } from 'game/phone.js';
import { makeScanner } from 'game/scanner.js';
import { makeIde } from 'game/ide.js';
import { makeHands } from 'game/hands.js';
import { findMyDesk } from 'game/my-desk.js';
import { liftShadows } from 'game/shadows.js';
import { makeArcade, GAMES } from 'game/arcade.js';
import { makeTour } from 'game/tour.js';
import { makeMenu, makePause } from 'game/menu.js';
import { makeMenuCamera } from 'game/menu-camera.js';
import { makeBumps } from 'game/bumps.js';
import { makeGlide } from 'game/glide.js';
import { makeTalk } from 'game/talk.js';
import { makeAround } from 'game/around.js';
import { makeAskPanel } from 'game/ask-panel.js';
import { makeSaliha } from 'game/saliha.js';
import { makeSelfie } from 'game/selfie.js';
import { makeDoorScene } from 'game/door-scene.js';
import { makeTeamCard } from 'game/team-card.js';
import { DAY_PLAN, timeText } from 'game/schedule.js';

const canvas = $('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
const scene = new THREE.Scene(); scene.background = new THREE.Color('#20242b');
const view = new THREE.PerspectiveCamera(67, 1, 0.05, 60); // what is drawn
const head = new THREE.PerspectiveCamera(67, 1, 0.05, 60); // where the character's eyes are
const P = head.position;

// ---- the office ----
const pieces = [];
const world = buildOffice(scene, pieces), mats = makeMaterials(world, FLATS), glare = makeGlare(world), sound = makeSound();
scene.add(glare); useScene(mats);
await Promise.all([loadLight(world, mats), artReady()]);
fixOffice(world, pieces);
liftShadows(world, mats);
removeStairs(world, glare);
const vis = makeVisibility(world); glare.children.forEach(s => vis.tag(s, s.userData.room));
lockLadies(world, scene, vis);
lockLeftDoor(world);
const walk = new WalkControls(head, canvas, world), nav = makeNav(world);
const phys = walk.phys = await makePhysics(world, scene, vis);
if (phys) placeThings(world, phys)(nav.seats);
captureReflections(renderer, scene, world, mats, [world.capMesh, glare]); mats.U.refOn.value = 1;
const muted = sound.mute; sound.mute = () => (sound.off = !!muted()); // others ask sound.off
const lamps = addLights(scene);
const models = await loadModels(), face = takePortrait(renderer, models, PLAYER_MODEL);
const character = makeAvatar(scene, models, PLAYER_MODEL), follow = followCamera(view, head, walk, world), hands = makeHands(world, walk, head, sound, phys);

const daylight = makeDaylight({ world, scene, glare, lamps }), monitors = makeMonitors(world);

// ---- places that matter ----
const myDesk = findMyDesk(world), seat = nav.seats.find(s => s.desk === myDesk);
const scannerAt = world.items.find(i => i.type === 'faceScanner');
const entry = world.doors.find(d => d.id === 'A:entry');
for (const d of [entry, world.doors.find(o => o.id === 'C:entry')]) { d.open = false; d.set(0); }
const keys = keyboardAt(seat);
const staff = seatColleagues(scene, models, world, nav, phys, vis, seat);
const autowalk = makeAutowalk(walk, head, world, nav, sound);
const bumps = makeBumps({ walk, staff, sound, say }), glide = makeGlide(), menuCamera = makeMenuCamera();
if (phys) phys.on = { hitPerson: p => !p.calm && say(`${p.name}: Hey! Careful!`), bump: (p, v) => bumps.person(p, v), chair: (o, v) => bumps.chair(v, o) };
const marker = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.2, 16), new THREE.MeshBasicMaterial({ color: '#ffd23f' }));
marker.rotation.x = Math.PI; scene.add(marker);

// ---- game state ----
let mode = null, day = null, shift = null, name = PLAYER, T = 0, firstPerson = false, sitting = null, finished = false, stepped = false, target = null;
const phone = makePhone(sound);
const scanner = makeScanner(sound, face, () => say('Attendance saved. Your tickets are waiting at your desk.'));
const ide = makeIde(sound, standUp, {
  refuses: style => shift.refuses(style),
  spend(style) {
    const minutes = shift.spend(style), next = shift.upcoming();
    // the work takes its time, but stops at the meeting so it is not slept through
    const passed = next && next.at > day.time ? Math.min(minutes, next.at - day.time) : minutes;
    day.time += passed; toast(`${Math.round(passed)} minutes of work`);
  },
  submit(ticket, style, stars) {
    const result = shift.submit(ticket.key, style, stars, day.time);
    if (result) { toast(`Delivered ${ticket.project.id}: Rs ${result.pay.toLocaleString('en-US')}`, 'good'); sound.good(); }
  },
});
const bar = makeCommandBar(id => command(id));
const URGENT = { standup: 'Standup! Meeting room chalein (5)', meeting: 'Meeting! Meeting room chalein (5)', help: 'Colleague ko madad chahiye (4)', net: 'Internet band! Router restart karein (6)' };
$('urgent').onclick = () => { $('urgent').blur(); command($('urgent').dataset.go); };
const talk = makeTalk(), around = makeAround({ scene, world, nav, models, phys, sound, talk, hassanHooks: {
  onReady: () => { ide.hide(); askPanel.show(); walk.keys.clear(); autowalk.stop(); document.exitPointerLock?.(); },
  enough: () => !!shift?.canRest('chai', day.time),
  kitchenBusy: () => arcade?.active === 'chai',
  onDrink: kind => { if (kind === 'chai' && shift && !shift.canRest('chai', day.time)) pass(shift.rest('chai'), `Hassan bhai ki chai: energy +${REST.chai.energy}`); else toast(kind === 'chai' ? 'Garam chai mil gayi' : 'Paani mil gaya', 'good'); },
} });
const hassan = around.hassan, askPanel = makeAskPanel((id, typed) => hassan.ask(id, typed), () => { hassan.dismiss(); if (!sitting) walk.lock(); });
// the player as Hassan bhai sees him
const deskCup = new THREE.Vector3(keys.x - Math.cos(seat.yaw) * 0.4, keys.y - 0.02, keys.z + Math.sin(seat.yaw) * 0.4);
const him = () => ({ x: P.x, z: P.z, yaw: sitting ? seat.yaw + Math.PI : walk.yaw, sitting: !!sitting, desk: deskCup });
function callHassan() {
  if (!day || finished || arcade.active || tour.active || pause.open || scanner.busy || askPanel.open || selfie.busy) return;
  const note = hassan.call(him(), me); if (note) { say(note); toast(note); }
}
for (const id of ['call-boy', 'ide-boy']) $(id).onclick = () => { $(id).blur(); callHassan(); }
const doorScene = makeDoorScene({ world, around, talk, sound }), teamCard = makeTeamCard();
// him, as someone who can be heard in a scene outside the games
const me = { name: SHORT, voice: 'you', x: 0, z: 0, laughing: 0, headAt: () => new THREE.Vector3(P.x, sitting ? 1.45 : 1.9, P.z) };
const saliha = makeSaliha({ scene, world, vis }, staff.list.find(p => p.key === 'saliha'), talk, () => { toast('Leads aur prospects ki sheet update ho gayi', 'good'); sound.good(); });
const selfie = makeSelfie({ nav, sound, shafique: around.shafique, hooks: {
  say: ([who, ...line]) => talk.say(who === 'you' ? me : around.shafique.actor, line),
  talking: () => talk.busy,
  onStart: () => { hands.drop(); walk.keys.clear(); autowalk.stop(); }, onEnd: () => { if (day && !finished && !arcade.active) walk.lock(); },
} });
around.shafique.hooks.selfie = () => selfie.start(him());
const arcade = makeArcade({ scene, world, pieces, nav, vis, models, character, sound, renderer, staff, seat, phys, talk, around }, leftGame);
const switches = makeSwitches({ world, scene, vis, daylight, sound });
const thumb = makeThumbLocks({ world, vis, sound, onOpen: lock => say(`Thumb OK. ${lock.name} ka darwaza khul gaya.`) });
const sheet = makeSettings({ sound });
$('menu-settings').onclick = () => sheet.show();
$('hub-settings').onclick = () => sheet.show();
const tour = makeTour({ world, mats, renderer, scene, glare, vis, view, canvas }, () => { view.fov = 67; view.updateProjectionMatrix(); });
const menu = makeMenu();
const pause = makePause({
  canPause: () => (day && !finished && $('load').hidden && !ide.visible && !scanner.busy && !arcade.active && !tour.active && !askPanel.open && !selfie.busy ? day.time : false),
  onResume: () => walk.lock(),
});
const menuOpen = () => ide.visible || scanner.busy || finished || !!arcade.active || tour.active || pause.open || askPanel.open || selfie.busy;

function play(id) {
  standUp(); glide.stop(); hands.drop(); walk.keys.clear(); autowalk.stop(); phys?.held && hands.drop();
  marker.visible = false; showPrompt(''); $('hud').hidden = true;
  selfie.stop(); askPanel.close(); hassan.release(); if (id === 'chai') hassan.leaveKitchen();
  doorScene.stop(); talk.clear(); teamCard.hide(); around.show(id !== 'uno' && id !== 'meeting');
  arcade.start(id);
}
function leftGame(id, finishedMatch, result) {
  $('hud').hidden = false; view.fov = 67; view.updateProjectionMatrix();
  around.show(true);
  stand(id);
  if (id === 'meeting') {
    const minutes = finishedMatch && shift?.resolve(gathering);
    if (minutes) pass(minutes, gathering === 'standup' ? 'Standup done' : 'Meeting done');
    return;
  }
  if (id === 'chai') { if (shift && finishedMatch) pass(shift.rest('chai', result.energy), `${result.text} Energy +${Math.round(REST.chai.energy * result.energy)}`); return; }
  if (shift && finishedMatch) pass(15, id === 'uno' ? 'UNO with the team' : 'A game with Usman');
}
// put him beside the game, looking at it
function stand(id) {
  const place = PLACES[id];
  walk.place(place.spot[0], place.spot[1], place.face[0], place.face[1], walk.eye, 1.0);
  character.root.rotation.y = walk.yaw + Math.PI;
}

function sit() {
  hands.drop();
  glide.start(view, [P.x, P.z], 1.2);
  sitting = { x: P.x, z: P.z, at: T };
  phys?.sitOn(seat); walk.seated = true; walk.enabled = true; walk.vel = [0, 0];
  walk.place(seat.x - Math.sin(seat.yaw) * 0.08, seat.z - Math.cos(seat.yaw) * 0.08, seat.x + Math.sin(seat.yaw), seat.z + Math.cos(seat.yaw), 1.22, 0.99);
  sound.cloth();
}
function standUp() {
  if (!sitting) return;
  glide.start(view, sitSpot(seat), 0.9);
  ide.hide(); phys?.leave(seat); walk.seated = false; walk.enabled = true;
  P.set(sitting.x, walk.eye, sitting.z); walk.pitch = 0; walk.apply(); sitting = null; sound.cloth();
}
walk.onRise = standUp;

// time passes while he does something away from the desk
function pass(minutes, text) { day.time += minutes; toast(`${text} (${minutes} min)`, 'good'); sound.cloth(); }

// sit down to the standup or the meeting. A little early: the others are waited for
let gathering = 'meeting';
function gather(id) {
  if (!shift.isActive(id)) {
    const next = shift.upcoming();
    if (!next || next.id !== id || next.at - day.time > 30) { say(next ? `Agli meeting ${timeText(next.at)} par hai.` : 'Aaj aur koi meeting nahi.'); return; }
    day.time = next.at; runShift();
  }
  gathering = id; arcade.games.meeting.kind = id; play('meeting');
}
const gatheringNow = () => (shift.isActive('standup') ? 'standup' : shift.isActive('meeting') ? 'meeting' : shift.upcoming()?.id || 'meeting');

const chaiReason = () => (hassan.cooking ? 'Hassan bhai abhi chai bana rahe hain.' : shift?.canRest('chai', day.time));
// the things that can be done at a place right now: { id, text, act }
function activity(id) {
  const place = PLACES[id];
  if (id === 'chai') return { text: place.label, act: () => {
    const reason = chaiReason();
    if (reason) say(reason); else play('chai');
  } };
  if (GAMES.includes(id)) return { text: place.label, act: () => play(id) };
  if (id === 'meeting' || id === 'standup') {
    if (!shift || gatheringNow() !== id) return null;
    return { text: place.label, act: () => gather(id) };
  }
  if (id === 'lunch') return { text: place.label, act: () => {
    const reason = shift.canRest(id, day.time);
    if (reason) say(reason); else pass(shift.rest(id), `Lunch: energy +${REST.lunch.energy}`);
  } };
  if (!shift?.isActive(id)) return null;
  return { text: place.label, act: () => { const minutes = shift.resolve(id); if (minutes) pass(minutes, { net: 'Router restarted', standup: 'Standup done' }[id] || 'Meeting done'); } };
}
const stuck = () => staff.list[1];
function helpColleague() {
  const minutes = shift.resolve('help'); if (!minutes) return;
  say(`${stuck().name}: Thank you! That one had me stuck all morning.`); pass(minutes, 'Helped with a bug');
}

const angleTo = to => { const yaw = Math.atan2(-(to.x - P.x), -(to.z - P.z)) - walk.yaw; return Math.abs(Math.atan2(Math.sin(yaw), Math.cos(yaw))); };
function findTarget() {
  if (hassan.state === 'offer' && !sitting) return { text: hassan.order === 'chai' ? 'Chai lein' : 'Paani lein', act: () => hassan.take() };
  if (sitting) return { key: 'sit', text: 'Use the computer', act: () => {
    if (shift?.isActive('net')) { say('The internet is down. Restart the router first (key 6).'); return; }
    document.exitPointerLock?.(); walk.keys.clear(); ide.show();
  } };
  if (!day.attendance && P.x < scannerAt.x && Math.hypot(P.x - scannerAt.x, P.z - scannerAt.z) < 1.15) {
    return { text: day.canScan() ? 'Scan your face' : 'Answer your phone first (Enter)', act: () => {
      const record = day.scan(); if (!record) return;
      saveAttendance(name, record); scanner.start(T, record, name); startShift(record);
    } };
  }
  const board = switches.near(P.x, P.z, walk.yaw), print = thumb.near(P.x, P.z, walk.yaw);
  if (print && !(board && angleTo(board) < print.angle)) return { text: `Thumb lagayein (${print.lock.name})`, act: () => print.lock.start() };
  if (board) return { text: switches.label(board), act: () => { const no = switches.press(board); if (no) say(no); } };
  if (Math.hypot(P.x - seat.x, P.z - seat.z) < 1.35) {
    return day.attendance ? { text: 'Sit on your chair', act: sit } : { text: 'Scan your face at the door first', act: () => say('The face scanner is next to the entrance.') };
  }
  // Hussam bhai and Mam Saliha sit side by side: whoever he looks at
  const pair = [
    { at: around.hussam.actor, who: around.hussam, target: () => ({ text: 'Hussam bhai (COO) se baat karein', act: () => { talk.hush(); for (const [who, ...line] of around.hussam.talk()) talk.say(who === 'you' ? me : around.hussam.actor, line); } }) },
    { at: staff.list.find(p => p.key === 'saliha'), who: saliha, target: () => saliha.target(me) },
  ].filter(p => p.who.far(P.x, P.z) < p.who.range && p.at.avatar.root.visible).sort((a, b) => angleTo(a.at) - angleTo(b.at));
  if (pair.length) return pair[0].target();
  const shafique = around.shafique.target(him(), me); if (shafique) return shafique;
  for (const id of Object.keys(PLACES)) if (!PLACES[id].hidden && (shift || GAMES.includes(id)) && near(PLACES[id], P.x, P.z)) { const found = activity(id); if (found) return found; }
  if (shift) {
    if (shift.isActive('help') && Math.hypot(P.x - stuck().x, P.z - stuck().z) < 1.4) return { text: `Help ${stuck().name}`, act: helpColleague };
  }
  if (around.nearAmjad(P.x, P.z)) return { text: 'Amjad bhai (CTO) se baat karein', act: () => { const [, ...line] = around.greeting(); talk.hush(); talk.say(around.amjad, line); } };
  if (hassan.near(P)) return { text: 'Hassan bhai se baat karein', act: () => { talk.hush(); hassan.greet(him(), me); } };
  if (around.ahmad.near(P)) return { text: 'Ahmad bhai se baat karein', act: () => { const [, ...line] = around.ahmad.line(); talk.hush(); talk.say(around.ahmad.walker.actor, line); } };
  const mate = staff.near(P.x, P.z, walk.yaw);
  if (mate) return { text: `Talk to ${mate.name}`, act: () => say(`${mate.name}: ${mate.line}`) };
  return hands.target();
}
walk.useDoor = () => { if (day && !menuOpen()) target?.act(); };

function goal() {
  if (mode.free) return 'Aaram se ghoomein. Games aur jagahon ke liye M dabayein.';
  if (phone.state === 'ringing') return 'Your phone is ringing. Press Enter to answer.';
  if (!day.attendance) return entry.open || P.x < entry.center[0] ? 'Scan your face at the scanner beside the door.' : 'Go to the Desol Int. door (FF#2) and put your thumb on the scanner above the handle.';
  if (shift.isActive('net')) return 'No internet. Restart the router (key 6).';
  if (shift.isActive('standup')) return 'Standup time: go to the meeting room (key 5).';
  if (shift.isActive('meeting')) return 'Team meeting: go to the meeting room (key 5).';
  if (shift.isActive('help')) return `${stuck().name} needs help (key 4).`;
  if (!shift.open().length) return 'Nothing open. Take a break until the next ticket.';
  return sitting ? 'Pick a ticket and tell him how to do it.' : 'Go to your desk (key 1) and work on your tickets.';
}

function startShift(record) {
  shift = createShift({ projects: mode.projects, start: Math.floor(record.time), late: record.late, reputation: mode.career?.reputation ?? 60 });
}

function ringClient() {
  const ticket = shift.open()[0]?.project.id || 'your project';
  phone.ring({
    ...clientCall(name, ticket),
    onDone: () => { const minutes = shift.resolve('call'); if (minutes) day.time += minutes; },
    onMissed: () => toast('Call missed.', 'bad'),
  });
}

function finish() {
  finished = true; ide.hide(); $('phone').hidden = $('hud').hidden = $('toasts').hidden = true; document.exitPointerLock?.();
  showEnd(mode, day.attendance, shift.report(day.attendance.minutesLate));
}

let joined = null;
// run the rules of the day and show what changed
function runShift() {
  for (const id of shift.update(day.time)) {
    sound.beep();
    if (id === 'call') ringClient();
  }
  for (const n of shift.takeNotes()) toast(n.text, n.tone);
  ide.setTickets(shift.open().sort((a, b) => a.due - b.due));
  // walking in while it is on starts it, once
  for (const id of ['standup', 'meeting']) if (shift.isActive(id) && joined !== id && !arcade.active && inRoom(world, 'b-meeting', P.x, P.z) && !sitting && !autowalk.active) { joined = id; gather(id); }
  showShift(shift, day.time);
  bar.mark([...shift.active().map(e => (e.id === 'standup' ? 'meeting' : e.id)), ...(shift.energy < 30 ? ['chai'] : [])]);
  if (shift.over(day.time) && !ide.typing && phone.state === 'idle') finish();
}

// walk somewhere and do the thing there
function command(id) {
  if (!day || finished || scanner.busy || selfie.busy) return;
  pause.close();
  if (autowalk.active) { autowalk.stop(); if (!id) { say('Stopped.'); return; } }
  if (ide.typing) { say('Let me finish this first.'); return; }
  if (arcade.active || tour.active) return;
  if (mode.free && id && !GAMES.includes(id)) { say('That is for a working day.'); return; }
  if (mode.free && !id) return;
  if (id === 'chai') { const reason = chaiReason(); if (reason) { say(reason); return; } }
  if (id === 'meeting' && shift) id = gatheringNow();
  if (!day.attendance) {
    if (id && id !== 'desk') { say('Scan in first.'); return; }
    say('On my way to the scanner.');
    autowalk.go([scannerAt.x - 0.68, scannerAt.z + 0.16], () => {
      walk.yaw = -Math.PI / 2; walk.pitch = -0.1;
      if (!day.canScan()) { say('Answer your phone first (Enter).'); return; }
      findTarget()?.act();
    });
    return;
  }
  id ||= 'desk';
  // HR comes to the desk: the scene seats him there itself
  if (id === 'uno') { ide.hide(); play(id); return; }
  if (id === 'desk') {
    if (sitting) { findTarget().act(); return; }
    say('Going to my desk.');
    autowalk.go([seat.x + 0.45, seat.z + 1.1], sit);
    return;
  }
  if (id === 'help' && !shift.isActive('help')) { say('Nobody has asked for help right now.'); return; }
  if ((id === 'meeting' || id === 'standup') && !shift.isActive(id)) {
    const next = shift.upcoming();
    if (!next || next.at - day.time > 30) { say(next ? `Agli meeting ${timeText(next.at)} par hai.` : 'Aaj aur koi meeting nahi.'); return; }
  }
  if (id === 'net' && !shift.isActive('net')) { say('The internet is working fine.'); return; }
  standUp(); ide.hide();
  if (id === 'help') {
    const p = stuck();
    say(`Coming, ${p.name}.`);
    autowalk.go([p.x - Math.sin(p.yaw) * 0.9, p.z - Math.cos(p.yaw) * 0.9], helpColleague);
    return;
  }
  const place = PLACES[id];
  say(place.say);
  autowalk.go(place.spot, () => {
    walk.yaw = Math.atan2(-(place.face[0] - P.x), -(place.face[1] - P.z)); walk.pitch = -0.1;
    if (GAMES.includes(id)) { play(id); return; }
    if (id === 'meeting' || id === 'standup') { joined = id; gather(id); return; }
    activity(id)?.act();
  });
}

// ---- keys ----
addEventListener('keydown', e => {
  if (arcade.active || tour.active) return;
  // in the menu a button has the focus, and the number keys still work
  if (!day || e.repeat || /INPUT|TEXTAREA|BUTTON|SELECT/.test(e.target.tagName) && e.code !== 'Escape' && !pause.open) return;
  if (/^(Key[WASD]|Arrow)/.test(e.code)) autowalk.stop();
  if (e.code === 'Enter') phone.press();
  else if (e.code === 'Backspace') phone.decline();
  else if (e.code === 'KeyH') callHassan();
  else if (e.code === 'Escape' && ide.visible) ide.hide();
  else if (pause.open) bar.run(e.code);
  else if (menuOpen()) return;
  else if (e.code === 'KeyO') tour.open();
  else if (bar.run(e.code)) return;
  else if (e.code === 'KeyV') firstPerson = !firstPerson;
  else if (e.code === 'KeyT') command();
  else if (e.code === 'KeyF') hands.startThrow(T);
  else if (e.code === 'KeyG') hands.drop();
  else if (e.code === 'KeyN') say(sound.mute() ? 'Sound off' : 'Sound on');
});
addEventListener('keyup', e => { if (e.code === 'KeyF') hands.endThrow(T); });
walk.stepSound = () => sound.foot();

// ---- loop ----
function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
  renderer.setPixelRatio(Math.max(0.5, Math.min(devicePixelRatio, 1.5, Math.sqrt(1.6e6 / (w * h)))));
  renderer.setSize(w, h, false); view.aspect = w / h; view.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(canvas); resize();

let planAt = -1;
// 0 by day, 1 at night: chosen in settings, or by the office clock
const darkness = () => (settings.sky === 'day' ? 0 : settings.sky === 'night' ? 1 : THREE.MathUtils.smoothstep(day?.time ?? 600, 16.5 * 60, 18.5 * 60));
function ambience(dt) {
  const here = world.rooms.find(r => r.world.some(b => P.x > b.x1 && P.x < b.x2 && P.z > b.z1 && P.z < b.z2));
  daylight.update(dt, darkness(), here?.id);
  monitors.update(dt); switches.update(dt, walk, P); thumb.update(dt, walk, P);
}
// a walking head bobs, a standing one breathes: never a tripod
let stride = 0, visitor = 0;
function handheld(dt, speed) {
  stride += dt * speed * 4.6;
  const walking = Math.min(1, speed / 2.5);
  view.position.y += Math.abs(Math.sin(stride)) * 0.028 * walking + Math.sin(T * 1.7) * 0.0035;
  view.rotation.z += Math.sin(stride) * 0.004 * walking + Math.sin(T * 0.9) * 0.0012;
}

function step(dt) {
  if (pause.open) { if (sheet.open) { ambience(dt); vis.update(view, walk.yaw, walk.pitch); renderer.render(scene, view); } return; }
  T += dt;
  ambience(dt);
  if (!day) { menuCamera(dt, view); vis.showAll(); renderer.render(scene, view); return; }
  if (Math.floor(day.time) !== planAt) {
    planAt = Math.floor(day.time);
    const next = DAY_PLAN.find(([from]) => from > day.time);
    $('clock-next').textContent = next ? `Aglay: ${next[2]} ${timeText(next[0])}` : '';
  }
  if (tour.active) { tour.update(dt); return; }
  if (day && !finished && !mode.free) {
    if (day.update(dt)) phone.ring({ ...hrCall(name, day.time), onAnswer: () => day.answer(), onDone: () => day.hangUp() });
    phone.update(T, day.time); scanner.update(T);
    if (shift && !scanner.busy) runShift();
    // nobody came in at all: the day still ends
    if (!shift && day.time >= 17 * 60) { startShift({ time: day.time, late: true }); day.attendance = { time: day.time, late: true, minutesLate: 360 }; finish(); }
  }
  walk.enabled = !!day && !menuOpen() && !switches.busy && !thumb.busy;
  if (walk.enabled) autowalk.update(dt); else if (!thumb.busy) autowalk.stop(); // it goes on once the door is open
  staff.update(dt, T, P); saliha.update(dt, P);
  around.update(dt, T, him(), !arcade.active && !finished && !scanner.busy && !ide.typing && !switches.busy);
  if (arcade.active) {
    if (phys) phys.update(dt);
    if (shift && !scanner.busy) runShift();
    if (arcade.update(dt, T, view)) return;
    talk.update(dt, view);
    const look = new THREE.Euler().setFromQuaternion(view.quaternion, 'YXZ');
    vis.update(view, look.y, look.x);
    renderer.render(scene, view);
    return;
  }
  selfie.update(dt); bumps.update(dt); glide.update(dt);
  walk.update(dt);
  if (phys) { hands.carry(T); phys.update(dt); walk.settle(dt); }
  turnDoors(world.doors, dt, [{ x: P.x, z: P.z, push: (x, z) => phys?.nudge(x, z) }]);

  const to = sitting ? sitSpot(seat) : [P.x, P.z], [x, z] = glide.active ? glide.body(to) : to;
  const speed = sitting || !walk.enabled ? 0 : Math.min(Math.hypot(...walk.vel), walk.real ?? 9);
  // the first walked step turns the character round to where they look
  stepped ||= speed > 0.2;
  character.update(dt, {
    x, z, speed, keys, sitting: !!sitting, typing: ide.typing && !glide.active, blend: glide.active ? 3.5 : 7, stagger: bumps.stagger, phone: phone.state === 'idle' ? null : phone.state, time: T,
    yaw: sitting ? seat.yaw : switches.facing ?? thumb.facing ?? selfie.facing ?? walk.yaw + Math.PI,
    reach: thumb.reach || selfie.reach || (switches.reach || hassan.sip ? { r: switches.reach || hassan.sip } : undefined),
  });
  const distance = follow.update(dt, firstPerson || !!sitting);
  character.root.visible = !!sitting || distance > 0.45;
  if (sitting) seatCamera(view, seat);
  // at the desk the view widens and lifts so the face of who stands there is in it
  visitor += ((sitting && hassan.attends ? 1 : 0) - visitor) * Math.min(1, dt * 3);
  const wide = 67 + 17 * visitor;
  if (Math.abs(view.fov - wide) > 0.05) { view.fov = wide; view.updateProjectionMatrix(); }
  if (visitor > 0.01) view.rotateX(0.2 * visitor);
  glide.camera(view); thumb.camera(dt, view); selfie.camera(dt, view);
  if (!sitting && !glide.active && !selfie.watching) handheld(dt, speed);
  if (bumps.stagger) { view.position.y -= bumps.stagger * 0.05; view.rotation.z += Math.sin(T * 30) * bumps.stagger * 0.025; }

  if (day && !finished) {
    target = menuOpen() || thumb.busy ? null : findTarget();
    showPrompt(target ? `<b>${keyName(keyFor('KeyE'))}</b> ${target.text}` : '');
    showClock(day); showGoal(goal());
    $('board').hidden = $('stats').hidden = !shift;
    $('hub-work').hidden = $('hub-plan').hidden = !!mode.free; $('clock').hidden = !!mode.free;
    // one button for what cannot wait
    const now = shift?.active().find(e => URGENT[e.id]);
    $('urgent').hidden = !now; if (now) { $('urgent').textContent = URGENT[now.id]; $('urgent').dataset.go = now.id === 'standup' ? 'meeting' : now.id; }
    if (sitting?.at && T - sitting.at > 1.2 && target) { sitting.at = 0; target.act(); }
  } else showPrompt('');
  if (day && !finished && !menuOpen() && !sitting) teamCard.update([...staff.list, ...around.people], P.x, P.z, walk.yaw); else teamCard.hide();

  const urgent = shift?.active().find(e => PLACES[e.id] || e.id === 'help')?.id;
  const goalAt = !day?.attendance ? scannerAt : !urgent ? seat : urgent === 'help' ? stuck() : { x: PLACES[urgent].spot[0], z: PLACES[urgent].spot[1] };
  marker.visible = !!day && !mode.free && !sitting && !finished; marker.position.set(goalAt.x, (goalAt === seat ? 1.75 : 1.9) + Math.sin(T * 3) * 0.05, goalAt.z); marker.rotation.y = T * 2;

  if (selfie.watching) { const look = new THREE.Euler().setFromQuaternion(view.quaternion, 'YXZ'); vis.update(view, look.y, look.x); } else vis.update(view, walk.yaw, walk.pitch);
  if (!arcade.active) {
    doorScene.update(dt, me, !!sitting || inRoom(world, seat.room, P.x, P.z), P);
    talk.update(dt, view);
  }
  renderer.render(scene, view); selfie.drawn(canvas);
}

let last = performance.now(), manual = false;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now;
  if (!manual) step(dt);
}

// ---- start ----
const [sx, sz] = toWorld('L', 8.4, -0.3), [tx, tz] = toWorld('L', 4.2, 0.6);
function begin(chosen) {
  mode = chosen;
  name = mode.career?.name || $('name').value.trim().slice(0, 20) || PLAYER;
  day = createDay(mode.time);
  if (mode.free) day.attendance = { time: mode.time, late: false, minutesLate: 0 };
  document.body.dataset.free = mode.free ? '1' : '';
  walk.place(sx, sz, tx, tz, walk.eye, 1.35);
  character.root.rotation.y = walk.yaw + Math.PI;
  $('load').hidden = true; $('hud').hidden = false;
  document.activeElement?.blur(); sound.start(); walk.lock();
}
walk.place(sx, sz, tx, tz, walk.eye, 1.35);
showStart(begin); menu.show('title');
const explore = () => begin({ time: 10 * 60, career: null, projects: [], free: true });
$('play-free').onclick = explore;
for (const id of GAMES) $('play-' + id).onclick = () => { explore(); stand(id); play(id); };
$('play-tour').onclick = () => { explore(); tour.open(); };
requestAnimationFrame(frame);

// for automatic tests
window.game = {
  staff, autowalk, walk, world, phys, nav, seat, scannerAt, entry, view, renderer, scene, vis, character,
  arcade, tour, play, phone, menu, pause, sheet, daylight, switches, thumb, selfie, saliha, settings, bumps, around, doorScene, talk, get shift() { return shift; }, command: id => command(id), get day() { return day; }, get sitting() { return !!sitting; }, get target() { return target?.text; },
  use: () => walk.useDoor(),
  run(seconds) { manual = true; for (let t = 0; t < seconds; t += 1 / 30) step(1 / 30); },
};
