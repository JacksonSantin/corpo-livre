import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, storageState: '/tmp/opencode/state.json' });
const p = await ctx.newPage();
p.on('pageerror', e => console.log('PAGEERROR', e.stack));
p.on('console', m => { if (m.type() === 'error') console.log('CONSOLE', m.text()); });
await p.goto('http://127.0.0.1:4173/', { waitUntil: 'networkidle' });
await p.waitForTimeout(700);
console.log('start', await p.locator('.player-work, .player-rest, .player-finish').evaluateAll(els => els.map(e => e.className)));
for (let step = 0; step < 8; step++) {
  const st = await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('corpo-livre-v1')).state; return { idx: s.activeWorkout?.itemIndex, sets: s.activeWorkout?.setsDone?.length, passed: s.activeWorkout?.passed }; });
  console.log('state before', step, st, await p.locator('.player-work, .player-rest, .player-finish').evaluateAll(els => els.map(e => e.className)));
  if (await p.locator('.player-finish').count()) break;
  if (await p.locator('.player-rest').count()) { await p.getByRole('button', { name: /Pular descanso/ }).click(); }
  else {
    const skip = p.getByRole('button', { name: /Pular exercício/ });
    if (await skip.count()) await skip.click(); else { const c = p.locator('.complete-set-btn'); if (await c.count()) await c.click(); }
  }
  await p.waitForTimeout(600);
}
await p.screenshot({ path: '/tmp/opencode/debug-end.png' });
await b.close();
