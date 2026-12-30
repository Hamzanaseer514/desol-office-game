// The code editor on the player's computer. The character operates it (see game/operator.js);
// the player gives commands in the bar below.
import { $ } from 'game/hud.js';
import { clockText } from 'game/day.js';
import { PROJECTS } from 'game/projects.js';
import { createAssistant } from 'game/assistant.js';
import { highlight } from 'game/highlight.js';
import { makeOperator, readCommand, STYLES } from 'game/operator.js';

const wait = ms => new Promise(done => setTimeout(done, ms));
function el(tag, className, text) { const e = document.createElement(tag); if (className) e.className = className; if (text !== undefined) e.textContent = text; return e; }

// desk: { refuses(style) -> reason or null, spend(style), submit(ticket, style, stars) }
export function makeIde(sound, onStandUp, desk) {
  let project = null, assistant = null, files = {}, chosen = null, tickets = [], used = 'quick', listed = '';
  const buttons = new Map();

  const showCode = code => {
    $('code').innerHTML = highlight(code);
    $('gutter').textContent = code.split('\n').map((_, i) => i + 1).join('\n');
  };
  const openFile = name => {
    showCode(files[name]);
    $('tab').textContent = name; $('welcome').hidden = true; $('editor').hidden = false;
    for (const item of $('tree').children) item.classList.toggle('active', item.dataset.file === name);
  };
  const terminal = lines => {
    for (const line of lines) $('terminal').append(el('div', line.startsWith('✗') || /failed/.test(line) ? 'bad' : line.startsWith('✓') || /passed/.test(line) ? 'good' : '', line));
    $('terminal').scrollTop = $('terminal').scrollHeight;
  };
  const message = (kind, text) => {
    const box = el('div', 'msg ' + kind, text); $('chat').append(box); $('chat').scrollTop = $('chat').scrollHeight; return box;
  };
  const choose = p => {
    chosen = p;
    for (const [id, b] of buttons) b.classList.toggle('chosen', id === p?.id);
  };

  function openProject(p) {
    project = p; assistant = createAssistant(p); files = { ...p.files };
    $('project-name').textContent = p.id.toUpperCase(); $('ide-title').textContent = `${p.id} - Visual Studio Code`;
    $('tree').replaceChildren(...Object.keys(files).map(name => { const item = el('button', '', name); item.dataset.file = name; return item; }));
    $('terminal').replaceChildren(); $('chat').replaceChildren(); $('claude').classList.remove('off');
    openFile(p.target); terminal(assistant.testRun());
    message('ticket', `Ticket: ${p.ticket}`);
    message('bot', 'Hi! I can read and edit this project. What would you like me to do?');
  }

  async function typeCode(code) {
    openFile(project.target);
    const lines = code.split('\n');
    for (let i = 1; i <= lines.length; i += 1) { showCode(lines.slice(0, i).join('\n')); sound.typing(1); await wait(70); }
    files[project.target] = code;
  }

  async function send() {
    const text = $('ask').value.trim();
    if (!text) return;
    $('ask').value = ''; message('me', text);
    const thinking = message('step', 'Thinking…'); await wait(800); thinking.remove();
    const answer = assistant.reply(text);
    for (const step of answer.steps) {
      message('step', '● ' + step);
      if (step.startsWith('Edit')) await typeCode(answer.code);
      await wait(450);
    }
    if (answer.tests) terminal(assistant.testRun());
    message('bot', answer.text);
    if (assistant.fixed && !$('finish').dataset.ready) {
      $('finish').dataset.ready = '1'; $('finish').hidden = false; sound.good();
      message('ticket', `Ticket closed ${'★'.repeat(assistant.stars)}${'☆'.repeat(3 - assistant.stars)}  (${assistant.prompts} prompt${assistant.prompts > 1 ? 's' : ''})`);
    }
  }

  const operator = makeOperator({
    get project() { return project; },
    get fixed() { return assistant?.fixed; },
    openProject, openFile, send, submit,
    runTests: () => terminal(assistant.testRun()),
    projectButton: p => buttons.get(p.id),
    fileButton: name => [...$('tree').children].find(b => b.dataset.file === name),
    async type(text) { for (const letter of text) { $('ask').value += letter; sound.typing(1); await wait(28); } },
  });

  function command(style) {
    if (style === 'stand') return onStandUp();
    if (operator.busy) return;
    if (style === 'test') { if (assistant) terminal(assistant.testRun()); return; }
    if (assistant?.fixed) { message('bot', 'This one is fixed. Submit it to the client.'); return; }
    if (!chosen) { message('bot', 'There is no open ticket right now.'); return; }
    const reason = desk.refuses(style);
    if (reason) { message('bot', reason); return; }
    used = style; desk.spend(style);
    operator.run(chosen, style);
  }

  function reset() {
    project = null; assistant = null; files = {};
    $('project-name').textContent = 'No folder open'; $('ide-title').textContent = 'Visual Studio Code';
    $('tree').replaceChildren(); $('terminal').replaceChildren(); $('chat').replaceChildren(); $('claude').classList.add('off');
    message('bot', 'Open a ticket first.');
    $('tab').textContent = 'Welcome'; $('welcome').hidden = false; $('editor').hidden = true;
    $('finish').hidden = true; delete $('finish').dataset.ready;
  }

  for (const p of PROJECTS) {
    const item = el('button', 'project'); item.append(el('b', '', p.id), el('span', '', p.about));
    item.onclick = () => { if (!operator.busy) choose(p); };
    item.hidden = true;
    buttons.set(p.id, item);
  }
  $('projects').replaceChildren(...buttons.values());
  $('commands').replaceChildren(...STYLES.map(s => { const b = el('button', '', s.label); b.id = 'cmd-' + s.id; b.title = s.note; b.onclick = () => command(s.id); return b; }));
  $('command').addEventListener('keydown', e => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const style = readCommand($('command').value), named = PROJECTS.find(p => $('command').value.toLowerCase().includes(p.id.split('-')[0]));
    if (named && tickets.some(t => t.project === named) && !operator.busy) choose(named);
    $('command').value = '';
    if (style) command(style); else message('bot', 'Tell me to fix it carefully, fix it quickly, run the tests or stand up.');
  });
  $('stand').onclick = () => onStandUp();
  function submit() {
    if (!assistant?.fixed) return;
    const ticket = tickets.find(t => t.project === project);
    if (ticket) desk.submit(ticket, used, assistant.stars);
    reset();
  }
  $('finish').onclick = submit;

  return {
    // the open tickets, most urgent first
    setTickets(list) {
      const key = list.map(t => t.key).join();
      tickets = list;
      if (key === listed || operator.busy) return;
      listed = key;
      for (const [id, b] of buttons) {
        const ticket = list.find(t => t.project.id === id);
        b.hidden = !ticket;
        if (ticket) b.querySelector('span').textContent = `${ticket.kind === 'bug' ? 'Broke again · ' : ''}due ${clockText(ticket.due)} · ${ticket.project.about}`;
      }
      if (!list.some(t => t.project === chosen)) choose(list[0]?.project || null);
      if (project && !list.some(t => t.project === project)) reset();
      $('welcome-title').textContent = list.length ? 'Open tickets' : 'No open tickets. Take a break.';
    },
    show() { $('ide').hidden = false; },
    hide() { $('ide').hidden = true; document.activeElement?.blur(); },
    get visible() { return !$('ide').hidden; },
    get typing() { return operator.busy; },
  };
}
