// Making chai the proper way: water, patti, milk, boil it well, strain, sip. No drawing here.
const STEPS = [
  { id: 'water', ask: 'Pateeli mein paani daalein', takes: 1.6 },
  { id: 'stove', ask: 'Choolha jalayein', takes: 0.8 },
  { id: 'patti', ask: 'Patti daalein', takes: 1.2 },
  { id: 'sugar', ask: 'Cheeni daalein', takes: 1.2 },
  { id: 'milk', ask: 'Doodh daalein', takes: 1.6 },
  { id: 'boil', ask: 'Ubaal aane dein. Ubal ke girne se pehle choolha band karein!', takes: null },
  { id: 'pour', ask: 'Cup mein chaan lein', takes: 2 },
  { id: 'sip', ask: 'Chai peeyein', takes: 2.4 },
];
const HEAT = 0.125; // of the pan's height per second

export function createChai() {
  let index = 0, running = 0, level = 0, quality = null;
  const state = {
    get step() { return STEPS[index]?.id || 'done'; },
    get ask() { return STEPS[index]?.ask || 'Mazay ki chai!'; },
    get busy() { return running > 0; },
    // 0..1 how far the current action is
    get progress() { const s = STEPS[index]; return s?.takes && running > 0 ? 1 - running / s.takes : 0; },
    get level() { return level; },
    get quality() { return quality; },
    get done() { return index >= STEPS.length; },
    // the one button. Returns the step that was started or finished
    press() {
      const s = STEPS[index];
      if (!s || running > 0) return null;
      if (s.id === 'boil') {
        // best just before it spills over
        quality = level > 0.99 ? 'spilt' : level > 0.72 ? 'karak' : level > 0.45 ? 'ok' : 'kachi';
        index += 1; return 'boiled';
      }
      running = s.takes; return s.id;
    },
    update(dt) {
      const s = STEPS[index];
      if (!s) return null;
      if (s.id === 'boil') {
        // slow at first, then it climbs quickly, like real milk
        level = Math.min(1, level + dt * HEAT * (level > 0.55 ? 1.9 : 0.8));
        if (level >= 1) { quality = 'spilt'; index += 1; return 'spilled'; }
        return null;
      }
      if (running > 0 && (running -= dt) <= 0) { running = 0; index += 1; return s.id + ':done'; }
      return null;
    },
  };
  return state;
}

export const RESULT = {
  karak: { text: 'Karak chai! Zabardast.', energy: 1.2 },
  ok: { text: 'Theek thaak chai.', energy: 1 },
  kachi: { text: 'Kachi chai… thora aur pakana tha.', energy: 0.6 },
  spilt: { text: 'Chai gir gayi! Choolha saaf karna parega.', energy: 0.4 },
};
