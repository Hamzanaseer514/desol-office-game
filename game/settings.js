// The settings sheet: day or night, sound, and his own keys.
import { $ } from 'game/hud.js';
import { ACTIONS, keyFor, keyName, bind, resetKeys, capture } from 'game/keymap.js';

const STORE = 'desol-settings';
const SKIES = [['auto', 'Ghari ke hisaab se'], ['day', 'Din'], ['night', 'Raat']];
export const settings = { sky: 'auto' };
try { Object.assign(settings, JSON.parse(localStorage.getItem(STORE))); } catch { /* defaults */ }
const save = () => { try { localStorage.setItem(STORE, JSON.stringify(settings)); } catch { /* kept until reload */ } };

export function makeSettings({ sound, onClose }) {
  let muted = false;
  const sheet = $('settings');
  const button = (text, on, pressed) => {
    const b = document.createElement('button');
    b.textContent = text; b.onclick = on;
    if (pressed !== undefined) b.setAttribute('aria-pressed', pressed);
    return b;
  };
  function paint() {
    $('set-sky').replaceChildren(...SKIES.map(([id, name]) => button(name, () => { settings.sky = id; save(); paint(); }, settings.sky === id)));
    $('set-sound').replaceChildren(button(muted ? 'Band hai' : 'Chalu hai', () => { muted = sound.mute(); paint(); }));
    $('set-keys').replaceChildren(...ACTIONS.map(([action, name]) => {
      const row = document.createElement('p'), label = document.createElement('span');
      label.textContent = name;
      const key = button(keyName(keyFor(action)), () => {
        key.textContent = 'Key dabayein…';
        capture(code => { if (code) bind(action, code); paint(); });
      });
      row.append(label, key);
      return row;
    }));
  }
  const close = () => { sheet.hidden = true; onClose?.(); };
  $('set-reset').onclick = () => { resetKeys(); paint(); };
  $('set-close').onclick = close;
  addEventListener('keydown', e => {
    if (sheet.hidden) return;
    if (e.code === 'Escape') close();
    e.stopImmediatePropagation();
  }, true);
  return { get open() { return !sheet.hidden; }, show() { paint(); sheet.hidden = false; $('set-close').focus(); } };
}
