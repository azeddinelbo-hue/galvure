/* Phone check at 390 px. Run: node tests/phone.cjs [outdir] */
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const OUT = process.argv[2] || '/tmp/l3d-phone'; fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 }); const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 200)); });
  await p.addInitScript(() => localStorage.clear()); await p.goto('file://' + path.resolve(__dirname, '../logo-3d.html'));
  await p.waitForFunction(() => window.LOGO3D && LOGO3D.engine && document.getElementById('busy').hidden, null, { timeout: 90000 }); await p.evaluate(() => LOGO3D.play(false));
  let fails = 0; const log = (ok, n, x = '') => { if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + n + (x ? '  — ' + x : '')); };
  for (const t of ['look', 'shape', 'light', 'finish', 'motion']) { await p.click('.tabs button[data-tab=' + t + ']'); await p.waitForTimeout(400); await p.screenshot({ path: OUT + '/phone-' + t + '.png', fullPage: true }); const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); log(over <= 0, 'no sideways scroll at 390 px on ' + t, over + ' px'); }
  const small = await p.evaluate(() => [...document.querySelectorAll('button')].filter((x) => x.offsetParent && !x.closest('dialog') && !x.closest('.seg.scroll') && (x.getBoundingClientRect().height < 30 || x.getBoundingClientRect().width < 30)).map((x) => (x.title || x.textContent).trim().slice(0, 20) + ' ' + Math.round(x.getBoundingClientRect().width) + 'x' + Math.round(x.getBoundingClientRect().height)));
  log(small.length === 0, 'tap targets at least 30 px', small.slice(0, 8).join(', '));
  log(errs.length === 0, 'no console errors', errs.join(' | ')); await b.close(); process.exit(fails ? 1 : 0);
})();
