// The leads sheet on Mam Saliha's monitor: rows are filled in one after the other.
import * as THREE from 'three';

const W = 1044, H = 600, HEAD = 86, ROW = 36, COLUMNS = [['#', 24], ['Lead', 90], ['Source', 330], ['Type', 560], ['Status', 780]];
const SOURCES = ['LinkedIn', 'Upwork', 'Referral', 'Website', 'Email'], STATUS = ['New', 'Contacted', 'Call booked', 'Follow up'];
const TINT = { New: '#dbeafe', Contacted: '#fef3c7', 'Call booked': '#d1fae5', 'Follow up': '#fde2e2' };
export const ROWS = 13;

// the glass of one monitor, cut out of the screens of the office: all triangles close to (x, z)
function glass(world, x, z) {
  const position = [], uv = [], a = new THREE.Vector3();
  world.root.updateWorldMatrix(true, true);
  world.root.traverse(m => {
    if (!m.isMesh || m.userData.kind !== 'screen' || !m.geometry.attributes.uv) return;
    const { position: p, uv: t } = m.geometry.attributes, index = m.geometry.index, n = index ? index.count : p.count;
    for (let i = 0; i < n; i += 3) {
      const ids = [0, 1, 2].map(k => (index ? index.getX(i + k) : i + k)), at = ids.map(id => a.fromBufferAttribute(p, id).applyMatrix4(m.matrixWorld).toArray());
      if (at.every(v => Math.hypot(v[0] - x, v[2] - z) < 0.62)) { position.push(...at.flat()); ids.forEach(id => uv.push(t.getX(id), t.getY(id))); }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

export function makeLeadsSheet({ scene, world, vis }, x, z) {
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
  const g = canvas.getContext('2d'), map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const mesh = new THREE.Mesh(glass(world, x, z), new THREE.MeshBasicMaterial({ map, toneMapped: false, color: '#d8d8d8', polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  mesh.visible = false; const group = new THREE.Group(); group.add(mesh); scene.add(group); vis.tag(group, world.roomNo(x + 0.6, z));
  let shown = -1;
  return {
    show(on) { mesh.visible = on; },
    // how many rows are in it
    fill(rows) {
      if (rows === shown) return;
      shown = rows; g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#1d6f42'; g.fillRect(0, 0, W, 46); g.fillStyle = '#fff'; g.font = '600 24px Segoe UI, sans-serif'; g.fillText('Leads & Prospects', 24, 32);
      g.fillStyle = '#e8eeea'; g.fillRect(0, 46, W, HEAD - 46); g.fillStyle = '#23352b'; g.font = '600 20px Segoe UI, sans-serif'; for (const [name, left] of COLUMNS) g.fillText(name, left, 74);
      g.font = '20px Segoe UI, sans-serif';
      for (let i = 0; i < ROWS; i++) {
        const y = HEAD + i * ROW; g.strokeStyle = '#d5dbd7'; g.strokeRect(0, y, W, ROW);
        if (i >= rows) continue;
        const status = STATUS[(i * 3 + 1) % STATUS.length], cells = [i + 1, `Lead ${String(i + 1).padStart(2, '0')}`, SOURCES[(i * 2) % SOURCES.length], i % 3 ? 'Lead' : 'Prospect', status];
        g.fillStyle = TINT[status]; g.fillRect(COLUMNS[4][1] - 10, y + 4, 170, ROW - 8);
        g.fillStyle = '#23352b'; COLUMNS.forEach(([, left], c) => g.fillText(cells[c], left, y + 25));
      }
      g.strokeStyle = '#1d6f42'; g.lineWidth = 4; if (rows < ROWS) g.strokeRect(80, HEAD + rows * ROW, 240, ROW); g.lineWidth = 1;
      map.needsUpdate = true;
    },
  };
}
