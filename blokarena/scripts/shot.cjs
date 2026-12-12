// Kullanım: node scripts/shot.cjs <yol> <çıktı.png> [bekleme_ms]
const { chromium } = require('playwright');
const { createServer } = require('./serve.cjs');
(async () => {
  const [, , route = '/', out = '/tmp/shot.png', wait = '1500'] = process.argv;
  const server = createServer().listen(0);
  const port = server.address().port;
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  const logs = [];
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) logs.push(`[${m.type()}] ${m.text()}`); });
  page.on('pageerror', (e) => logs.push(`[pageerror] ${e.stack || e.message}`));
  await page.goto(`http://localhost:${port}${route}`);
  await page.waitForTimeout(Number(wait));
  await page.screenshot({ path: out });
  console.log(logs.length ? logs.join('\n') : 'KONSOL TEMİZ');
  await browser.close();
  server.close();
})();
