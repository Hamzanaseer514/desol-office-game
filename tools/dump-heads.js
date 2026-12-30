// Writes each stock head (flat-lit picture, triangles) for tools/make-faces.py.
// Run: NODE_PATH=<folder with playwright-core> node tools/dump-heads.js <output folder>
const path = require('path'), fs = require('fs');
const { chromium } = require('playwright-core');
const out = process.argv[2], game = path.join(__dirname, '..', 'Desol office game.html');
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage();
  await page.goto(require('url').pathToFileURL(game).href);
  await page.waitForFunction(() => window.game, null, { timeout: 120000 });
  const heads = await page.evaluate(async () => {
    const THREE = await import('three');
    const { loadModels } = await import('game/models.js'); const models = await loadModels();
    const canvas = document.createElement('canvas'), renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
    renderer.setSize(1000, 1200); renderer.setClearColor('#808080');
    const result = {};
    for (const id of ['man1', 'man2', 'man5', 'woman1', 'woman2', 'woman3']) {
      let head; models[id].scene.traverse(o => { if (o.isMesh && o.material.name === 'head') head = o; });
      const g = head.geometry, p = g.attributes.position;
      const points = Array.from({ length: p.count }, (_, i) => [p.getX(i), p.getY(i), p.getZ(i)]);
      const zs = points.map(v => v[2]), top = Math.max(...zs) + 2;
      // the picture is taken in the mesh's own centimetres: x across, z up, seen from -y
      const scene = new THREE.Scene(), flat = new THREE.BufferGeometry();
      flat.setAttribute('position', new THREE.Float32BufferAttribute(points.flatMap(([x, y, z]) => [x, z, -y]), 3));
      flat.setAttribute('uv', g.attributes.uv); flat.setIndex(g.index);
      scene.add(new THREE.Mesh(flat, new THREE.MeshBasicMaterial({ map: head.material.map, side: THREE.DoubleSide })));
      const camera = new THREE.OrthographicCamera(-12.5, 12.5, top, top - 30, 1, 500); camera.position.z = 200;
      renderer.render(scene, camera);
      result[id] = { png: canvas.toDataURL('image/png').split(',')[1], points, index: Array.from(g.index.array), top };
    }
    return result;
  });
  for (const [id, { png, ...mesh }] of Object.entries(heads)) {
    fs.writeFileSync(path.join(out, id + '.png'), Buffer.from(png, 'base64'));
    fs.writeFileSync(path.join(out, id + '.json'), JSON.stringify(mesh));
  }
  await browser.close();
})();
