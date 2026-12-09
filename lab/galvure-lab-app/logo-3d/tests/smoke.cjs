/* Logo 3D smoke: load, no console errors, screenshot every tab. Run: node tests/smoke.cjs [outdir] */
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const URL = 'file://' + path.resolve(__dirname, '../logo-3d.html'); const OUT = process.argv[2] || '/tmp/l3d'; fs.mkdirSync(OUT, { recursive: true });
const ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
(async () => {
  const b = await chromium.launch({ args: ARGS }); const p = await b.newPage({ viewport: { width: 1360, height: 860 } }); const errs = [];
  p.on('pageerror', (e) => errs.push('pageerror: ' + e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(URL); await p.waitForFunction(() => window.LOGO3D && window.LOGO3D.engine && document.getElementById('busy').hidden, null, { timeout: 60000 });
  await p.waitForTimeout(1500); await p.screenshot({ path: OUT + '/1-look.png' });
  for (const t of ['shape', 'light', 'motion']) { await p.click('.tabs button[data-tab=' + t + ']'); await p.waitForTimeout(400); await p.screenshot({ path: OUT + '/tab-' + t + '.png' }); }
  console.log('errors:', errs.length ? errs.join('\n') : 'none'); await b.close();
})();
