// The fight's own music, made by the browser: drums, a bass line and a lead, bar after bar.
const BPM = 138, STEPS = 16, ROOTS = [45, 45, 48, 43], LEAD = [0, 3, 5, 7, 10, 12, 15];
const hz = note => 440 * 2 ** ((note - 69) / 12);

export function makeMusic() {
  let ac = null, out = null, noise = null, timer = 0, next = 0, step = 0, calm = false, on = true;
  const env = (at, v, d) => { const g = ac.createGain(); g.gain.setValueAtTime(v, at); g.gain.exponentialRampToValueAtTime(1e-4, at + d); g.connect(out); return g; };
  function tone(type, f, at, d, v, to = f, cut = 0) { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, at); o.frequency.exponentialRampToValueAtTime(to, at + d); let end = env(at, v, d); if (cut) { const l = ac.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = cut; l.connect(end); end = l; } o.connect(end); o.start(at); o.stop(at + d); }
  function hiss(at, d, v, f) { const s = ac.createBufferSource(), h = ac.createBiquadFilter(); s.buffer = noise; h.type = 'highpass'; h.frequency.value = f; s.connect(h).connect(env(at, v, d)); s.start(at, Math.random()); s.stop(at + d); }
  function play(i, at) {
    const bar = Math.floor(i / STEPS), s = i % STEPS, root = ROOTS[bar % ROOTS.length], len = 60 / BPM / 4;
    if (!calm && (s % 4 === 0 || s === 10)) tone('sine', 150, at, 0.16, 0.5, 42);
    if (!calm && s % 8 === 4) { hiss(at, 0.14, 0.2, 1400); tone('triangle', 210, at, 0.1, 0.16, 120); }
    if (s % 2 === 0) hiss(at, 0.03, calm ? 0.04 : 0.08, 7000);
    if ([0, 3, 6, 8, 11, 14].includes(s)) tone('sawtooth', hz(root - 12 + (s === 14 ? 12 : 0)), at, len * 1.8, 0.2, hz(root - 12 + (s === 14 ? 12 : 0)), 480);
    if (!calm && bar % 8 >= 4 && [0, 3, 6, 10, 12].includes(s)) tone('square', hz(root + 24 + LEAD[(bar * 5 + s * 3) % LEAD.length]), at, len * 1.7, 0.045, undefined, 2600);
    if (s === 0) for (const n of [0, 7, 12]) tone('sawtooth', hz(root + n), at, len * 14, 0.03, undefined, 900);
  }
  function ahead() { if (ac.state !== 'running') return; if (next < ac.currentTime) next = ac.currentTime + 0.05; while (next < ac.currentTime + 0.25) { play(step++, next); next += 60 / BPM / 4; } }
  return {
    get on() { return on; },
    start(quiet = false) {
      calm = quiet; if (timer) return;
      try { ac ??= new AudioContext(); ac.resume(); } catch { return; }
      if (!out) { out = ac.createGain(); out.gain.value = on ? 0.32 : 0; out.connect(ac.destination); noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
      step = 0; next = 0; timer = setInterval(ahead, 60);
    },
    calm(value) { calm = value; },
    stop() { clearInterval(timer); timer = 0; },
    toggle() { on = !on; if (out) out.gain.value = on ? 0.32 : 0; return on; },
  };
}
