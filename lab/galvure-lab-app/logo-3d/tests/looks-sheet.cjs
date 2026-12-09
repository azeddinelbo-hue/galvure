/* Renders every look on the current logo into one contact sheet. Run: node tests/looks-sheet.cjs out.png [angled|front] [logo.svg|png] */
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const URL = 'file://' + path.resolve(__dirname, '../logo-3d.html'); const OUT = process.argv[2] || '/tmp/looks.png'; const VIEW = process.argv[3] || 'angled'; const LOGO = process.argv[4];
const ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
(async () => {
  const b = await chromium.launch({ args: ARGS }); const p = await b.newPage({ viewport: { width: 1360, height: 860 } }); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 300)); });
  await p.addInitScript(() => localStorage.clear());
  await p.goto(URL); await p.waitForFunction(() => window.LOGO3D && LOGO3D.engine && document.getElementById('busy').hidden, null, { timeout: 60000 });
  if (LOGO) { await p.setInputFiles('#file', LOGO); await p.waitForFunction(() => /Logo loaded/.test(document.getElementById('toast').textContent), null, { timeout: 60000 }); }
  const url = await p.evaluate(async (view) => {
    const L = LOGO3D; const ids = Object.keys(L.LOOKS); const T = 240, cols = 6, rows = Math.ceil(ids.length / cols);
    const sheet = document.createElement('canvas'); sheet.width = cols * T; sheet.height = rows * (T + 18); const x = sheet.getContext('2d'); x.fillStyle = '#222'; x.fillRect(0, 0, sheet.width, sheet.height); x.font = '12px sans-serif';
    for (let i = 0; i < ids.length; i++) {
      L.pickLook(ids[i]); L.S.motion = 'still'; L.S.view = view; L.apply({ quiet: true }); L.fitCamera(); L.engine.setTime(0);
      const r = L.engine.renderFrame({ width: T, height: T, time: 0 }); x.drawImage(r.canvas, (i % cols) * T, Math.floor(i / cols) * (T + 18)); x.fillStyle = '#fff'; x.fillText(ids[i], (i % cols) * T + 4, Math.floor(i / cols) * (T + 18) + T + 13);
      await new Promise((res) => setTimeout(res, 10));
    }
    return sheet.toDataURL('image/png');
  }, VIEW);
  fs.writeFileSync(OUT, Buffer.from(url.split(',')[1], 'base64')); console.log('sheet', OUT, 'errors:', errs.length ? errs.join(' | ') : 'none'); await b.close();
})();
