// Records every line with Microsoft's neural Urdu voices into assets/voice/clips.json, adds the
// laughter from assets/laughs. Needs edge-tts (pip install edge-tts), ffmpeg and the internet.
// Set EDGE_TTS if edge-tts is not on the PATH.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = fs.readFileSync(path.join(root, 'game', 'uno-lines.js'), 'utf8');
const load = text => import('data:text/javascript,' + encodeURIComponent(text));
const { STORY, CHATS, BANTER, SPEAKERS } = await load(source);
const scenes = await load(fs.readFileSync(path.join(root, 'game', 'scene-lines.js'), 'utf8'));
const fight = await load(fs.readFileSync(path.join(root, 'game', 'fight-lines.js'), 'utf8'));
const boys = await load(fs.readFileSync(path.join(root, 'game', 'boys-lines.js'), 'utf8'));
const shafique = await load(fs.readFileSync(path.join(root, 'game', 'shafique-lines.js'), 'utf8'));
const chats = await load(fs.readFileSync(path.join(root, 'game', 'chat-lines.js'), 'utf8'));
// Pakistani Urdu voices, and a Yemeni one for Hussam. There is one male one, so each man has his own speed and height
const MAN = 'ur-PK-AsadNeural';
const VOICES = { hr: 'ur-PK-UzmaNeural', hina: MAN, hamid: MAN, you: MAN, amjad: MAN, hussam: 'ar-YE-SalehNeural', saliha: 'ur-PK-UzmaNeural', hassan: MAN, ahmad: MAN, shafique: MAN, announcer: 'en-US-ChristopherNeural' };
const OWN = { you: [3, 9], hina: [7, 17], hamid: [-2, -3], amjad: [-8, -14], hussam: [-2, -4], saliha: [4, 10], hassan: [2, 4], ahmad: [6, 13], shafique: [4, 2], announcer: [-6, -26] };
// the voice spells out letters that carry vowel marks, so it is given the plain word
const plain = text => text.replace(/[\u064B-\u0652\u0656-\u065F\u0670]/g, '');
// how a mood sounds: speed, height and loudness
const MOODS = {
  excited: ['+14%', '+12Hz', '+10%'], tease: ['+2%', '+6Hz', '+0%'], stern: ['-4%', '-6Hz', '+10%'],
  sad: ['-8%', '-8Hz', '-5%'], shock: ['+18%', '+22Hz', '+10%'], whisper: ['-6%', '-4Hz', '-35%'],
};
// cut the silence at both ends
const TRIM = 'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse';

const wanted = [];
for (const [name, [, urdu, mood]] of Object.entries(STORY)) wanted.push([SPEAKERS.story[name], urdu, mood]);
for (const chat of CHATS) for (const [who, , urdu, mood] of chat) wanted.push([who, urdu, mood]);
for (const [name, list] of Object.entries(BANTER)) for (const who of SPEAKERS.banter[name]) for (const [, urdu, mood] of list) wanted.push([who, urdu, mood]);

for (const list of Object.values(scenes)) for (const [who, , urdu, mood] of list) wanted.push([who, urdu, mood]);
// lines lie at any depth there: a line is a list that begins with a name
const spoken = value => (Array.isArray(value) && typeof value[0] === 'string' ? [value] : typeof value === 'object' ? Object.values(value).flatMap(spoken) : []);
for (const [who, , urdu, mood] of spoken({ ...boys, ...fight, ...shafique, ...chats })) wanted.push([who, urdu, mood]);

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'voices-'));
const raw = path.join(tmp, 'raw.mp3'), out = path.join(tmp, 'clip.mp3'), text = path.join(tmp, 'line.txt');
const target = path.join(root, 'assets', 'voice', 'clips.json');
// lines recorded before (same words, same mood) are kept, so a run that was cut off can go on
const old = fs.existsSync(target) ? JSON.parse(fs.readFileSync(target, 'utf8')) : {}, clips = {}, failed = [];
for (const [who, line, mood] of wanted) {
  const key = `${who}|${mood}|${line}`;
  if (old[key]) { clips[key] = old[key]; continue; }
  fs.writeFileSync(text, plain(line));
  const [, , volume] = MOODS[mood], [slower, deeper] = OWN[who] || [0, 0];
  const signed = (n, unit) => `${n < 0 ? '' : '+'}${n}${unit}`;
  const rate = signed(parseInt(MOODS[mood][0], 10) + slower, '%'), pitch = signed(parseInt(MOODS[mood][1], 10) + deeper, 'Hz');
  for (let attempt = 1; !clips[key] && attempt <= 4; attempt++) {
    try {
      execFileSync(process.env.EDGE_TTS || 'edge-tts', ['--voice', VOICES[who], `--rate=${rate}`, `--pitch=${pitch}`, `--volume=${volume}`, '--file', text, '--write-media', raw], { stdio: 'pipe' });
      execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', raw, '-af', TRIM, '-b:a', '48k', out]);
      clips[key] = fs.readFileSync(out).toString('base64');
    } catch {
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, attempt * 2000);
    }
  }
  if (!clips[key]) failed.push(`${who} (${VOICES[who]}): ${line}`);
  fs.writeFileSync(target, JSON.stringify({ ...old, ...clips }));
}
fs.rmSync(tmp, { recursive: true, force: true });
const laughs = path.join(root, 'assets', 'laughs');
for (const file of fs.readdirSync(laughs).filter(f => f.endsWith('.mp3'))) clips[`laugh|${file.slice(0, -4)}`] = fs.readFileSync(path.join(laughs, file)).toString('base64');
fs.writeFileSync(target, JSON.stringify(clips));
console.log(`${Object.keys(clips).length} clips, ${(JSON.stringify(clips).length / 1e6).toFixed(1)} MB`);
if (failed.length) { console.log('Not recorded:\n' + failed.join('\n')); process.exitCode = 1; }
