#!/usr/bin/env node
// Prints paper/index.html to paper/pixel-arcade-paper-edition-a4.pdf and -letter.pdf with headless Chromium.
// Each sheet is 182 x 255 mm, so the margins centre it on either paper size.
//   node tools/paper/pdf.js            SHOTS=/some/dir node tools/paper/pdf.js 1,5,40   (PNG proofs of those pages only)
'use strict';
const { chromium } = require('playwright');
const path = require('path'), http = require('http'), fs = require('fs');
const ROOT = path.join(__dirname, '..', '..'), PORT = +(process.env.PORT || 8149);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json' };
const web = http.createServer((q, r) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html'; const f = path.normalize(path.join(ROOT, p));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
(async () => {
  await new Promise(r => web.listen(PORT, r));
  const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 1000, height: 1400 }, deviceScaleFactor: process.env.SHOTS ? 2 : 1 });
  await page.goto(`http://127.0.0.1:${PORT}/paper/`, { waitUntil: 'load' });
  await page.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map(i => { i.loading = 'eager'; return i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; }); })); });
  // every sheet must keep its content inside the page
  const over = await page.evaluate(() => [...document.querySelectorAll('.sheet')].map((s, i) => { const b = s.querySelector('.body'); return b && b.scrollHeight > b.clientHeight + 2 ? i + 1 : 0; }).filter(Boolean));
  if (over.length) console.log('WARN content overflows on pages', over.join(', '));
  if (process.env.SHOTS) {
    const want = (process.argv[2] || '1,2,3').split(',').map(Number); fs.mkdirSync(process.env.SHOTS, { recursive: true });
    const sheets = await page.$$('.sheet');
    for (const n of want) if (sheets[n - 1]) await sheets[n - 1].screenshot({ path: path.join(process.env.SHOTS, `page-${String(n).padStart(3, '0')}.png`) });
    console.log('proofs in', process.env.SHOTS);
  } else {
    await page.emulateMedia({ media: 'print' });
    for (const [fmt, name, m] of [['A4', 'a4', { top: '21mm', bottom: '21mm', left: '14mm', right: '14mm' }], ['Letter', 'letter', { top: '12mm', bottom: '12mm', left: '17mm', right: '17mm' }]]) {
      const out = path.join(ROOT, 'paper', `pixel-arcade-paper-edition-${name}.pdf`);
      await page.pdf({ path: out, format: fmt, margin: m, printBackground: true });
      console.log(out, (fs.statSync(out).size / 1048576).toFixed(1) + ' MB');
    }
  }
  await browser.close(); web.close(); process.exit(over.length ? 2 : 0);
})().catch(e => { console.error(e); process.exit(1); });
