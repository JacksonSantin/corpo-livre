import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await b.newPage({ viewport: { width: 1400, height: 900 } });
p.on('pageerror', e => console.log('PAGEERROR', e.message, e.stack?.split('\n').slice(0,4).join(' | ')));
await p.goto('http://127.0.0.1:4173/anim-sheet.html', { waitUntil: 'networkidle' });
await p.waitForTimeout(600);
console.log('cells', await p.locator('.cell').count());
await b.close();
