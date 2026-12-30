// Takes the pictures of the fighters for Courtyard Clash (assets/fighters) from the built game.
// Needs Chrome and playwright-core: npm i playwright-core in any folder, then
//   PLAYWRIGHT=<that folder>/node_modules/playwright-core/index.mjs node tools/make-fighters.mjs && node build.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), out = path.join(root, 'assets', 'fighters');
const { chromium } = await import(process.env.PLAYWRIGHT ? pathToFileURL(process.env.PLAYWRIGHT).href : 'playwright-core');
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
const page = await browser.newPage();
await page.goto(pathToFileURL(path.join(root, 'Desol office game.html')).href);
await page.waitForFunction(() => window.game, null, { timeout: 90000 });
const ids = [...fs.readFileSync(path.join(root, 'game', 'fight-roster.js'), 'utf8').matchAll(/^ {2}f\('(\w+)'/gm)].map(m => m[1]);
fs.mkdirSync(out, { recursive: true });
for (const id of ids) {
  const url = await page.evaluate(key => window.game.arcade.games.fight.art(key), id);
  fs.writeFileSync(path.join(out, `${id}.webp`), Buffer.from(url.split(',')[1], 'base64'));
}
await browser.close();
console.log(`${ids.length} pictures in assets/fighters`);
