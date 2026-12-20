import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await b.newPage();
p.on('pageerror', e => console.log('PAGEERROR', e.message));
await p.goto('http://127.0.0.1:4173/', { waitUntil: 'domcontentloaded' });
const res = await p.evaluate(async () => {
  const ex = await import('/src/data/exercises.ts');
  const an = await import('/src/data/animations.ts');
  return ex.EXERCISES.filter(e => !an.ANIMATIONS[e.animation]).map(e => [e.id, e.animation]);
});
console.log(res);
await b.close();
