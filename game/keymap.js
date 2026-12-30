// His own controls. Every module listens for the usual key codes, so a key he chose is
// renamed to the usual one before anyone else sees the event.
export const ACTIONS = [
  ['KeyW', 'Aagay chalein'], ['KeyS', 'Peechay'], ['KeyA', 'Left'], ['KeyD', 'Right'], ['ShiftLeft', 'Daurna'],
  ['KeyE', 'Use / darwaza / switch'], ['KeyV', 'Camera view'], ['KeyF', 'Phenkna'], ['KeyG', 'Cheez rakhna'],
  ['KeyM', 'Menu'], ['KeyO', 'Overview'], ['KeyT', 'Agla kaam'], ['KeyN', 'Awaaz band/chalu'], ['KeyH', 'Hassan bhai ko bulana'],
  ['KeyJ', 'Fight: left punch'], ['KeyI', 'Fight: right punch'], ['KeyK', 'Fight: left kick'], ['KeyL', 'Fight: right kick'], ['KeyU', 'Fight: pakarna'],
];
const STORE = 'desol-keys';
let own = {}; // usual code -> the key he chose
try { own = JSON.parse(localStorage.getItem(STORE)) || {}; } catch { /* a fresh set */ }
let waiting = null;

export const keyFor = action => own[action] || action;
export const keyName = code => code.replace(/^Key|^Digit/, '').replace(/^Arrow/, '↔ ').replace(/(Left|Right)$/, '').replace('Control', 'Ctrl');

const save = () => { try { localStorage.setItem(STORE, JSON.stringify(own)); } catch { /* kept until reload */ } };

export function bind(action, code) {
  // the action that had this key gets the old one, so no key does two things
  const old = keyFor(action), other = ACTIONS.find(([a]) => a !== action && keyFor(a) === code)?.[0];
  if (other) own[other] = old;
  own[action] = code;
  for (const key of Object.keys(own)) if (own[key] === key) delete own[key];
  save();
}
export function resetKeys() { own = {}; save(); }
// the next key pressed goes to done(code); Esc gives up
export const capture = done => { waiting = done; };

function usual(code) {
  const taken = ACTIONS.find(([a]) => keyFor(a) === code)?.[0];
  if (taken) return taken;
  return own[code] ? 'Unused' : code; // its action moved to another key
}
for (const type of ['keydown', 'keyup']) {
  addEventListener(type, e => {
    if (waiting) {
      e.preventDefault(); e.stopImmediatePropagation();
      if (type === 'keydown') { const done = waiting; waiting = null; done(e.code === 'Escape' ? null : e.code); }
      return;
    }
    if (/INPUT|TEXTAREA/.test(e.target.tagName)) return;
    const code = usual(e.code);
    if (code !== e.code) Object.defineProperty(e, 'code', { value: code });
  }, true);
}
