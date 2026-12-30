// The face scan at the entrance. It is acted out: no real camera is used.
import { $ } from 'game/hud.js';
import { clockText } from 'game/day.js';

const SCAN_SECONDS = 2.6, RESULT_SECONDS = 2.8;

function drawFace(g, w, h, t, face) {
  g.drawImage(face, 0, 0, w, h);
  g.strokeStyle = '#46e0a0'; g.lineWidth = 3;
  for (const [x, y, dx, dy] of [[0.2, 0.14, 1, 1], [0.8, 0.14, -1, 1], [0.2, 0.84, 1, -1], [0.8, 0.84, -1, -1]]) {
    g.beginPath(); g.moveTo(w * x, h * y + dy * 30); g.lineTo(w * x, h * y); g.lineTo(w * x + dx * 30, h * y); g.stroke();
  }
  if (t < 1) { const y = h * (0.14 + 0.7 * Math.abs(Math.sin(t * Math.PI * 2))); g.fillStyle = '#46e0a0aa'; g.fillRect(w * 0.2, y, w * 0.6, 3); }
}

export function makeScanner(sound, face, onDone) {
  let started = null, record = null, name = '';
  return {
    get busy() { return started !== null; },
    start(now, result, who) { started = now; record = result; name = who; $('scan').hidden = false; $('scan-result').textContent = 'Scanning your face…'; $('scan-result').className = ''; sound.beep(); },
    update(now) {
      if (started === null) return;
      const t = (now - started) / SCAN_SECONDS, canvas = $('scan-canvas');
      drawFace(canvas.getContext('2d'), canvas.width, canvas.height, t, face);
      if (t >= 1 && $('scan-result').className === '') {
        $('scan-result').className = record.late ? 'late' : 'ok';
        $('scan-result').textContent = record.late
          ? `${name}: LATE by ${record.minutesLate} min (${clockText(record.time)})`
          : `${name}: ON TIME (${clockText(record.time)})`;
        record.late ? sound.bad() : sound.good();
      }
      if (now - started > SCAN_SECONDS + RESULT_SECONDS) { started = null; $('scan').hidden = true; onDone(); }
    },
  };
}
