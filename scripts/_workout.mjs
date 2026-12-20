import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, storageState: '/tmp/opencode/state.json' });
const p = await ctx.newPage();
const errs = [];
p.on('pageerror', e => errs.push('PAGEERROR ' + e.message));
p.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text()); });
const shot = async (name) => { await p.waitForTimeout(250); await p.screenshot({ path: `/tmp/opencode/${name}.png` }); };
await p.goto('http://127.0.0.1:4173/', { waitUntil: 'networkidle' });
await p.waitForTimeout(700);
// must be in player with active workout persisted
console.log('player visible', await p.locator('.player').count());
let restShot = false, workShot = false, sets = 0;
for (let i = 0; i < 12; i++) {
  if (await p.locator('.player-finish').count()) break;
  if (await p.locator('.player-rest').count()) {
    if (!restShot) { await shot('w01-rest'); restShot = true; }
    await p.getByRole('button', { name: /Pular descanso/ }).click();
    await p.waitForTimeout(300);
    continue;
  }
  const btn = p.locator('.complete-set-btn');
  if (await btn.count()) {
    if (!workShot && sets === 3) { await shot('w02-reps'); workShot = true; }
    await btn.click();
    sets++;
    await p.waitForTimeout(500);
  } else {
    await p.waitForTimeout(300);
  }
}
await shot('w03-rest2');
if (await p.locator('.player-rest').count()) await p.getByRole('button', { name: /Pular descanso/ }).click();
await p.waitForTimeout(400);
console.log('after loop', { sets, finish: await p.locator('.player-finish').count(), rest: await p.locator('.player-rest').count(), work: await p.locator('.player-work').count() });
// skip remaining exercises
for (let i = 0; i < 20; i++) {
  if (await p.locator('.player-finish').count()) break;
  const skip = p.getByRole('button', { name: /Pular exercício/ });
  if (await skip.count()) { await skip.click(); await p.waitForTimeout(400); }
  else if (await p.locator('.player-rest').count()) { await p.getByRole('button', { name: /Pular descanso/ }).click(); await p.waitForTimeout(300); }
  else break;
}
console.log('finish visible', await p.locator('.player-finish').count());
await shot('w04-finish');
if (await p.locator('.player-finish').count()) {
  await p.getByRole('button', { name: /Foi pesado/ }).click();
  await p.locator('.note-area').fill('Treino teste automatizado');
  await p.locator('.finish-scroll').evaluate(el => el.scrollTo({ top: 99999 }));
  await shot('w05-finish-bottom');
  await p.getByRole('button', { name: /Salvar treino/ }).click();
  await p.waitForTimeout(700);
  await shot('w06-saved');
  await p.getByRole('button', { name: /Voltar ao início/ }).click();
  await p.waitForTimeout(600);
  await shot('w07-home-after');
  const logs = await p.evaluate(() => JSON.parse(localStorage.getItem('corpo-livre-v1') || '{}').state?.logs);
  console.log('logs', JSON.stringify(logs));
}
console.log('errors', errs);
await b.close();
