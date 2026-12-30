// The character uses the computer. The player only says what to do; he moves the mouse and types.
import { $ } from 'game/hud.js';

export const STYLES = [
  { id: 'careful', label: 'Do it carefully', note: 'reads first, writes a full prompt' },
  { id: 'quick', label: 'Do it quickly', note: 'short prompt' },
  { id: 'lazy', label: 'Just fix it', note: 'vague prompt' },
];
const wait = ms => new Promise(done => setTimeout(done, ms));

export function makeOperator(ide) {
  let busy = false;
  const pointer = $('cursor');
  async function click(element, act) {
    const box = element.getBoundingClientRect(), screen = $('ide').getBoundingClientRect();
    pointer.style.transform = `translate(${box.left - screen.left + box.width / 2}px, ${box.top - screen.top + box.height / 2}px)`;
    await wait(550);
    element.classList.add('pressed'); await wait(160); element.classList.remove('pressed');
    await act?.();
  }
  async function prompt(text) {
    await click($('ask'));
    await ide.type(text);
    await click($('send'), () => ide.send());
  }
  async function work(project, style) {
    if (ide.project !== project) await click(ide.projectButton(project), () => ide.openProject(project));
    if (style === 'careful') {
      for (const name of Object.keys(project.files).reverse()) { await click(ide.fileButton(name), () => ide.openFile(name)); await wait(500); }
      await click($('run'), () => ide.runTests());
    }
    if (style === 'lazy') await prompt('just fix it');
    if (!ide.fixed) await prompt(style === 'careful' ? project.prompts.careful : project.prompts.quick);
    // fixed: he sends it to the client himself
    if (ide.fixed) { await wait(900); await click($('finish'), () => ide.submit()); }
  }
  return {
    get busy() { return busy; },
    async run(project, style) {
      if (busy) return false;
      busy = true;
      try { await work(project, style); } finally { busy = false; }
      return true;
    },
  };
}

// words typed by the player -> what he should do
export function readCommand(text) {
  const t = text.toLowerCase();
  if (/stand|leave|get up/.test(t)) return 'stand';
  if (/care|proper|well/.test(t)) return 'careful';
  if (/just|lazy/.test(t)) return 'lazy';
  if (/fix|work|ticket|do |start|open|quick|fast/.test(t)) return 'quick';
  if (/test|run/.test(t)) return 'test';
  return null;
}
