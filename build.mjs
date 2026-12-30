// Builds "Desol office game.html" from the original walk-through (read only) and the modules in game/.
// Run: node build.mjs
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const SOURCE = path.join(root, 'Walk through the office.html');
const TARGET = path.join(root, 'Desol office game.html');

// Run the page's data script with fake browser objects. This works however the file is formatted.
function readOffice(html) {
  const script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).join('\n;\n');
  const blobs = [], made = [];
  const element = () => ({ append() {} });
  const context = {
    Blob: class { constructor(parts) { this.text = parts.join(''); } },
    URL: { createObjectURL: b => String(blobs.push(b.text) - 1) },
    document: { createElement: () => { const e = element(); made.push(e); return e; }, head: element(), body: element(), getElementById: () => null },
    addEventListener() {},
  };
  vm.createContext(context);
  vm.runInContext(script + '\n;globalThis.__data = { art: OFFICE_ART, bin: OFFICE_BIN };', context);
  const imports = JSON.parse(made.find(e => e.type === 'importmap').textContent).imports;
  const modules = Object.fromEntries(Object.entries(imports).map(([name, id]) => [name, blobs[+id]]));
  return { ...context.__data, modules };
}

const { art, bin, modules } = readOffice(fs.readFileSync(SOURCE, 'utf8'));
delete modules['office/viewer.js']; // the game has its own main loop
for (const file of fs.readdirSync(path.join(root, 'game'))) {
  if (file.endsWith('.js')) modules['game/' + file] = fs.readFileSync(path.join(root, 'game', file), 'utf8');
}

// three.js add-ons used to load the people (vendor/, from three 0.180)
for (const file of fs.readdirSync(path.join(root, 'vendor'))) {
  modules['vendor/' + file] = fs.readFileSync(path.join(root, 'vendor', file), 'utf8').replace(/from '\.\.\/utils\//g, "from 'vendor/");
}
const assets = path.join(root, 'assets', 'people');
const people = {
  motions: fs.readFileSync(path.join(assets, 'motions.json'), 'utf8'),
  models: Object.fromEntries(fs.readdirSync(assets).filter(f => f.endsWith('.glb')).map(f => [f.slice(0, -4), fs.readFileSync(path.join(assets, f)).toString('base64')])),
};

// the recorded Urdu lines (node tools/make-voices.mjs)
const voices = fs.readFileSync(path.join(root, 'assets', 'voice', 'clips.json'), 'utf8');

// the team's photos, for their cards
const team = path.join(root, 'assets', 'team');
const photos = Object.fromEntries(fs.readdirSync(team).map(f => [path.parse(f).name, 'data:image/webp;base64,' + fs.readFileSync(path.join(team, f)).toString('base64')]));

// each person's face shape and picture (python tools/make-faces.py)
const faces = path.join(root, 'assets', 'faces');
const faceData = fs.readFileSync(path.join(faces, 'faces.json'), 'utf8');
const facePictures = Object.fromEntries(fs.readdirSync(path.join(faces, 'made')).map(f => [path.parse(f).name, 'data:image/webp;base64,' + fs.readFileSync(path.join(faces, 'made', f)).toString('base64')]));

// the fighters' pictures (node tools/make-fighters.mjs)
const fighters = path.join(root, 'assets', 'fighters');
const fighterArt = Object.fromEntries((fs.existsSync(fighters) ? fs.readdirSync(fighters) : []).map(f => [path.parse(f).name, 'data:image/webp;base64,' + fs.readFileSync(path.join(fighters, f)).toString('base64')]));

const json = value => JSON.stringify(value).replace(/</g, '\\u003c');
const read = name => fs.readFileSync(path.join(root, 'game', name), 'utf8');

const page = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Desol office: A day at work</title><link rel="icon" href="data:,">
<style>
${read('style.css')}
</style>
</head>
<body>
${read('page.html')}
<script>
const OFFICE_ART = ${json(art)};
const OFFICE_BIN = ${json(bin)};
const PEOPLE_ASSETS = ${json(people)};
const VOICE_CLIPS = ${voices};
const TEAM_PHOTOS = ${json(photos)};
const FIGHTER_ART = ${json(fighterArt)};
const FACE_DATA = ${faceData};
const FACE_PICTURES = ${json(facePictures)};
function OFFICE_FILE(n) { const s = atob(OFFICE_BIN[n]), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return new Response(a); }
function OFFICE_FAIL(m) { const t = document.getElementById('load-title'); if (!t || t.dataset.ready) return; t.textContent = 'The game could not start'; document.getElementById('fail').textContent = 'Open this file in a new version of Chrome or Edge on a computer. (' + m + ')'; }
addEventListener('error', e => OFFICE_FAIL(e.message)); addEventListener('unhandledrejection', e => OFFICE_FAIL(e.reason && e.reason.message || e.reason));
{
  const M = ${json(modules)}, imports = {};
  for (const k in M) imports[k] = URL.createObjectURL(new Blob([M[k]], { type: 'text/javascript' }));
  const m = document.createElement('script'); m.type = 'importmap'; m.textContent = JSON.stringify({ imports }); document.head.append(m);
  const s = document.createElement('script'); s.type = 'module'; s.textContent = "import 'game/main.js';"; document.body.append(s);
}
</script>
</body>
</html>
`;
fs.writeFileSync(TARGET, page);
console.log(`Built "${path.basename(TARGET)}" (${(page.length / 1e6).toFixed(1)} MB)`);
