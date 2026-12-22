// Teste de ponta a ponta do Corpo Livre no Chrome/Chromium (build de produção).
// Uso: npm run build && npm run test:e2e
// Requer um navegador Chromium/Chrome instalado (CHROME_PATH ou local padrão).
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const PORT = Number(process.env.E2E_PORT || 4173);
const BASE = process.env.E2E_URL || `http://127.0.0.1:${PORT}`;
const SHOTS = process.env.E2E_SHOTS === '1';
const SHOT_DIR = resolve('test-results/e2e');

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/snap/bin/chromium',
  ].filter(Boolean);
  return candidates.find((candidate) => existsSync(candidate));
}

async function waitForServer(url, timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // servidor ainda subindo
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Servidor não respondeu em ${url}`);
}

async function main() {
  let server;
  if (!process.env.E2E_URL) {
    server = spawn(
      process.platform === 'win32' ? 'npx.cmd' : 'npx',
      ['vite', 'preview', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'],
      { stdio: ['ignore', 'ignore', 'ignore'], detached: process.platform !== 'win32' },
    );
  }

  let browser;
  try {
    await waitForServer(BASE);
    const executablePath = findChrome();
    if (!executablePath) {
      throw new Error('Chrome/Chromium não encontrado. Defina CHROME_PATH para executar o teste E2E.');
    }
    browser = await chromium.launch({
      executablePath,
      args: ['--no-sandbox', '--disable-dev-shm-usage'],
    });
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      locale: 'pt-BR',
      timezoneId: 'America/Sao_Paulo',
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(`console: ${msg.text()}`);
    });

    const shot = async (name) => {
      if (!SHOTS) return;
      await mkdir(SHOT_DIR, { recursive: true });
      await page.screenshot({ path: resolve(SHOT_DIR, `${name}.png`) });
    };
    const state = () =>
      page.evaluate(() => JSON.parse(localStorage.getItem('corpo-livre-v1') || '{}').state ?? {});
    const nav = (label) => page.locator(`.bottom-nav button[aria-label="${label}"]`).click();
    const step = (label) => console.log(`• ${label}`);

    // Mock da API de releases do GitHub usada pela seção "Atualizações" do Perfil.
    let githubCalls = 0;
    let githubFails = false;
    await page.route('https://api.github.com/repos/JacksonSantin/corpo-livre/releases/latest', async (route) => {
      githubCalls += 1;
      if (githubFails) return route.abort('failed');
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        headers: { 'access-control-allow-origin': '*', 'x-ratelimit-remaining': '50' },
        body: JSON.stringify({
          tag_name: 'v1.0.0-build.12',
          name: 'Corpo Livre 1.0.0 (build 12)',
          body: 'Novidades:\n- Bonecos 3D com juntas articuladas\n- Atualização dentro do app',
          draft: false,
          published_at: '2026-12-20T10:00:00Z',
          html_url: 'https://github.com/JacksonSantin/corpo-livre/releases/tag/v1.0.0-build.12',
          assets: [
            {
              name: 'CorpoLivre-1.0.0.apk',
              size: 7000000,
              browser_download_url:
                'https://github.com/JacksonSantin/corpo-livre/releases/download/v1.0.0-build.12/CorpoLivre-1.0.0.apk',
            },
          ],
        }),
      });
    });

    // ── PWA: manifest, service worker e ícones disponíveis ──────────────────
    step('PWA: manifest, service worker e ícones');
    for (const path of ['/manifest.webmanifest', '/sw.js', '/icons/icon-192.png', '/icons/icon-512.png', '/favicon.svg']) {
      const res = await page.request.get(`${BASE}${path}`);
      assert.equal(res.status(), 200, `${path} deve responder 200`);
    }
    const manifest = await (await page.request.get(`${BASE}/manifest.webmanifest`)).json();
    assert.equal(manifest.display, 'standalone');
    assert.ok(manifest.icons.some((icon) => icon.purpose === 'maskable'));

    // ── Onboarding ──────────────────────────────────────────────────────────
    step('Onboarding completo até o plano');
    await page.goto(BASE, { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Montar meu plano/ }).click();
    await page.getByRole('button', { name: /Emagrecer/ }).click();
    await page.getByRole('button', { name: /^Continuar/ }).click();
    await page.getByPlaceholder('Seu nome ou apelido').fill('Jackson');
    await page.getByRole('button', { name: /^Continuar/ }).click();
    await page.getByRole('button', { name: /Intermediário/ }).click();
    await page.getByRole('button', { name: /^Continuar/ }).click();
    await page.getByRole('button', { name: /^Continuar/ }).click();
    await shot('onboarding-foco');
    await page.getByRole('button', { name: /Gerar meu plano/ }).click();
    await page.getByRole('button', { name: /Começar meu plano/ }).waitFor({ timeout: 15000 });
    await shot('onboarding-resultado');
    await page.getByRole('button', { name: /Começar meu plano/ }).click();
    await page.locator('.home-head h1').waitFor();

    let s = await state();
    assert.equal(s.profile.name, 'Jackson');
    assert.equal(s.profile.goal, 'emagrecer');
    assert.equal(s.profile.level, 'intermediario');
    assert.ok(s.plan.sessions.length === s.profile.daysPerWeek * s.profile.weeks);
    assert.equal(s.plan.sessions.filter((x) => x.isTest).length, 1);
    assert.equal(s.weights.length, 1);
    assert.match(await page.locator('.home-head h1').innerText(), /Jackson/);
    await shot('home');

    // ── Plano ───────────────────────────────────────────────────────────────
    step('Aba Plano: fases, semanas e detalhes da sessão');
    await nav('Plano');
    await page.locator('.plan-summary').waitFor();
    assert.equal(await page.locator('.phase-chip').count(), 4);
    assert.ok((await page.locator('.week-pill').count()) >= 12);
    const firstToggle = page.locator('.session-toggle').first();
    if (!(await page.locator('.session-detail').count())) await firstToggle.click();
    await page.locator('.session-detail').first().waitFor();
    assert.ok((await page.locator('.session-detail .session-item-list li').count()) >= 4);
    await shot('plano');

    // ── Biblioteca ──────────────────────────────────────────────────────────
    step('Aba Biblioteca: busca, filtro e detalhe do exercício');
    await nav('Biblioteca');
    await page.locator('.search-box input').waitFor();
    const totalCards = await page.locator('.exercise-card').count();
    assert.equal(totalCards, 63);
    await page.locator('.search-box input').fill('flexão');
    await page.waitForTimeout(150);
    const filtered = await page.locator('.exercise-card').count();
    assert.ok(filtered > 0 && filtered < totalCards, 'busca deve filtrar exercícios');
    await page.locator('.search-box input').fill('exercício-que-não-existe');
    await page.locator('.empty-state').waitFor();
    await page.getByRole('button', { name: 'Limpar busca' }).click();
    await page.locator('.filter-chip', { hasText: 'Pernas' }).click();
    assert.ok((await page.locator('.exercise-card').count()) >= 6);
    await page.locator('.exercise-card').first().click();
    await page.locator('.detail-sheet').waitFor();
    const detailTitle = await page.locator('.sheet-head h2').first().innerText();
    assert.ok(detailTitle.length > 2);
    assert.ok((await page.locator('.detail-sheet .steps-list li').count()) >= 3);
    await shot('detalhe-exercicio');
    await page.keyboard.press('Escape');
    await page.locator('.detail-sheet').waitFor({ state: 'detached' });

    // ── Player: exercício por tempo, pausa, auto-conclusão, pulo e séries ───
    step('Player: cronômetro com pausa, auto-conclusão, descanso, reps e finalização');
    await nav('Início');
    await page.locator('.hero-card .btn-primary').waitFor();
    await page.clock.install();
    await page.locator('.hero-card .btn-primary').click();
    await page.locator('.player-work').waitFor();
    await page.clock.runFor(600);
    const firstTitle = await page.locator('.player-exercise h1').innerText();
    assert.ok(firstTitle.length > 2);
    const firstSeconds = Number((await page.locator('.timer-value strong').innerText()).split(':')[1]);
    assert.ok(firstSeconds >= 20, 'primeiro exercício deve ser por tempo');
    await page.getByRole('button', { name: /Pausar cronômetro/ }).click();
    const beforePause = await page.locator('.timer-value strong').innerText();
    await page.clock.runFor(4000);
    assert.equal(await page.locator('.timer-value strong').innerText(), beforePause, 'cronômetro deve pausar');
    assert.equal((await page.locator('.timer-value span').innerText()).toLowerCase(), 'pausado');
    await page.getByRole('button', { name: /Retomar cronômetro/ }).click();
    await page.clock.runFor((firstSeconds + 2) * 1000);
    await page.locator('.player-rest').waitFor();
    s = await state();
    assert.equal(s.activeWorkout.setsDone.length, 1);
    assert.ok(s.activeWorkout.setsDone[0].seconds >= 20, 'auto-conclusão deve registrar o tempo do exercício');
    await shot('player-descanso');
    // Ajuste de descanso (±15s) e pulo do descanso.
    const restBefore = await page.locator('.rest-time strong').innerText();
    await page.locator('.rest-adjust button').nth(1).click();
    assert.notEqual(await page.locator('.rest-time strong').innerText(), restBefore, 'ajuste de descanso deve mudar o tempo');
    await page.getByRole('button', { name: /Pular descanso/ }).click();
    await page.locator('.player-work').waitFor();
    // Pula os exercícios de mobilidade restantes do aquecimento até chegar em reps.
    for (let i = 0; i < 4; i += 1) {
      if (await page.locator('.rep-value').count()) break;
      await page.getByRole('button', { name: /Pular exercício/ }).click();
      await page.clock.runFor(300);
      if (await page.locator('.player-rest').count()) {
        await page.getByRole('button', { name: /Pular descanso/ }).click();
      }
    }
    await page.locator('.rep-value').waitFor();
    const repsBefore = Number(await page.locator('.rep-value strong').innerText());
    await page.getByRole('button', { name: 'Aumentar repetições' }).click();
    assert.equal(Number(await page.locator('.rep-value strong').innerText()), repsBefore + 1);
    await shot('player-reps');
    await page.locator('.complete-set-btn').click();
    await page.clock.runFor(800);
    await page.locator('.player-rest').waitFor();
    await page.getByRole('button', { name: /Pular descanso/ }).click();
    await page.locator('.player-work').waitFor();
    // Finaliza manualmente.
    await page.locator('.player-finish-btn').click();
    await page.locator('.player-finish').waitFor();
    await page.getByRole('button', { name: /Foi pesado/ }).click();
    await page.locator('.note-area').fill('Treino de teste E2E');
    await shot('player-finalizar');
    await page.getByRole('button', { name: /Salvar treino/ }).click();
    await page.locator('.saved-screen').waitFor();
    await shot('player-salvo');
    s = await state();
    assert.equal(s.logs.length, 1);
    assert.equal(s.logs[0].note, 'Treino de teste E2E');
    assert.equal(s.logs[0].difficulty, 'pesado');
    assert.ok(s.logs[0].xp > 50);
    assert.equal(s.activeWorkout.saved, true);
    await page.getByRole('button', { name: /Voltar ao início/ }).click();
    await page.locator('.home-head h1').waitFor();
    s = await state();
    assert.equal(s.activeWorkout, null);
    assert.match(await page.locator('.toast').innerText(), /Treino salvo/);

    // ── Progresso ───────────────────────────────────────────────────────────
    step('Aba Progresso: histórico, XP e registro de peso');
    await nav('Progresso');
    await page.locator('.history-row').first().waitFor();
    assert.match(await page.locator('.history-row').first().innerText(), /Treino de teste E2E|Corpo inteiro/);
    await page.getByLabel('Peso em quilogramas').fill('79.5');
    await page.getByRole('button', { name: /Registrar/ }).click();
    s = await state();
    assert.ok(s.weights.some((w) => w.kg === 79.5), 'peso registrado deve ser salvo');
    await shot('progresso');

    // ── Perfil: tema, exportar/importar, reconfigurar, substituir treino ─────
    step('Aba Perfil: tema claro/escuro');
    await nav('Perfil');
    await page.locator('.profile-card').waitFor();
    await page.getByRole('switch', { name: 'Tema escuro' }).click();
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'light');
    await shot('perfil-tema-claro');
    const lightBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    await page.getByRole('switch', { name: 'Tema escuro' }).click();
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'dark');
    const darkBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    assert.notEqual(lightBg, darkBg, 'tema claro deve mudar o fundo');

    step('Perfil: seção de atualizações consulta o GitHub e mostra a release mais recente');
    const updateCard = page.locator('.update-card');
    await updateCard.scrollIntoViewIfNeeded();
    await page.locator('.update-tag', { hasText: 'v1.0.0-build.12' }).waitFor();
    const updateText = await updateCard.innerText();
    assert.ok(updateText.includes('Corpo Livre 1.0.0'), 'deve mostrar a versão instalada');
    assert.ok(updateText.includes('Bonecos 3D'), 'deve mostrar as notas da release');
    assert.ok(updateText.includes('6,7 MB'), 'deve mostrar o tamanho do APK');
    assert.ok(/No navegador o app se atualiza sozinho/.test(updateText), 'na web deve explicar a atualização automática');
    assert.ok(!updateText.includes('Baixar e instalar'), 'na web não deve oferecer download do APK');
    await shot('perfil-atualizacoes-1');
    const callsBefore = githubCalls;
    await page.getByRole('button', { name: /Verificar atualizações/ }).click();
    await page.waitForTimeout(150);
    assert.ok(githubCalls > callsBefore, 'o botão deve forçar nova consulta ao GitHub');
    githubFails = true;
    await page.getByRole('button', { name: /Verificar atualizações/ }).click();
    await page.locator('.update-card .notice-warn', { hasText: 'Sem conexão com o GitHub' }).waitFor();
    assert.ok((await updateCard.innerText()).includes('v1.0.0-build.12'), 'deve manter a última versão conhecida');
    // Falha de rede proposital do mock: não conta como erro do app.
    for (let i = errors.length - 1; i >= 0; i -= 1) {
      if (errors[i].includes('net::ERR_FAILED')) errors.splice(i, 1);
    }
    githubFails = false;
    await page.evaluate(() => localStorage.removeItem('corpo-livre-updater-v1'));

    step('Perfil: exportar e importar backup JSON');
    await page.getByRole('button', { name: /Exportar meus dados/ }).click();
    const exported = await page.locator('#export-json').inputValue();
    const backup = JSON.parse(exported);
    assert.equal(backup.app, 'Corpo Livre');
    assert.equal(backup.profile.name, 'Jackson');
    assert.equal(backup.logs.length, 1);
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: /Importar backup/ }).click();
    backup.profile.name = 'Maria';
    await page.getByLabel('Backup em JSON para importar').fill(JSON.stringify(backup));
    await page.getByRole('button', { name: /Importar e substituir dados/ }).click();
    await page.locator('.profile-copy h2', { hasText: 'Maria' }).waitFor();
    s = await state();
    assert.equal(s.profile.name, 'Maria');
    assert.equal(s.settings.theme, 'dark');

    step('Perfil: reconfigurar plano');
    await page.getByRole('button', { name: /Reconfigurar meu plano/ }).click();
    await page.getByRole('button', { name: /^Continuar/ }).click(); // objetivo (mantém)
    await page.getByRole('button', { name: /^Continuar/ }).click(); // corpo
    await page.getByRole('button', { name: /Avançado/ }).click();
    await page.getByRole('button', { name: /^Continuar/ }).click();
    // Rotina: 4 dias por semana
    await page.locator('.days-picker button', { hasText: '4' }).click();
    // Calendário: troca quinta por quarta (os dias escolhidos mandam no plano)
    await page.getByRole('button', { name: 'Quinta-feira' }).click();
    await page.getByRole('button', { name: 'Quarta-feira' }).click();
    await page.getByRole('button', { name: /^Continuar/ }).click();
    await page.getByRole('button', { name: /Gerar meu plano/ }).click();
    await page.getByRole('button', { name: /Usar este novo plano/ }).waitFor({ timeout: 15000 });
    await page.getByRole('button', { name: /Usar este novo plano/ }).click();
    await page.locator('.home-head h1').waitFor();
    s = await state();
    assert.equal(s.profile.level, 'avancado');
    assert.equal(s.profile.daysPerWeek, 4);
    assert.deepEqual(s.profile.trainingDays, [0, 1, 2, 5]);
    assert.deepEqual(s.plan.trainingDays, [0, 1, 2, 5]);
    assert.equal(s.plan.sessions.length, 4 * s.profile.weeks);

    step('Perfil: trocar os dias de treino sem perder o plano');
    await nav('Perfil');
    await page.getByRole('button', { name: /Dias de treino/ }).click();
    await page.getByRole('button', { name: 'Terça-feira' }).click(); // desmarca
    await page.getByRole('button', { name: 'Quinta-feira' }).click(); // marca
    await page.getByRole('button', { name: /Salvar dias/ }).click();
    s = await state();
    assert.deepEqual(s.plan.trainingDays, [0, 2, 3, 5]);
    assert.deepEqual(s.profile.trainingDays, [0, 2, 3, 5]);
    assert.equal(s.plan.sessions.length, 4 * s.profile.weeks);
    await nav('Início');

    step('Substituir treino em andamento');
    await page.locator('.hero-card .btn-primary').click();
    await page.locator('.player-work').waitFor();
    await page.clock.runFor(400);
    const runningSession = (await state()).activeWorkout.sessionId;
    await page.getByRole('button', { name: 'Sair do treino' }).click();
    await page.getByRole('button', { name: /Sair e continuar depois/ }).click();
    await page.locator('.player').waitFor({ state: 'detached' });
    assert.match(await page.locator('.hero-card .btn-primary').innerText(), /Continuar treino/);
    assert.equal((await state()).activeWorkout.sessionId, runningSession, 'treino em andamento deve ser retomável');
    await nav('Plano');
    const otherButton = page.locator('.session-card').nth(1).locator('.session-actions .btn');
    await otherButton.scrollIntoViewIfNeeded();
    await otherButton.click();
    await page.getByText('Substituir treino em andamento?').waitFor();
    await page.getByRole('button', { name: /Começar novo treino/ }).click();
    await page.locator('.player-work').waitFor();
    const newSession = (await state()).activeWorkout.sessionId;
    assert.notEqual(newSession, runningSession, 'novo treino deve substituir o anterior');
    await page.clock.runFor(300);
    // Sai para poder limpar tudo no perfil.
    await page.getByRole('button', { name: 'Sair do treino' }).click();
    await page.getByRole('button', { name: /Sair e continuar depois/ }).click();
    await page.locator('.player').waitFor({ state: 'detached' });

    step('Player: 2ª série por tempo recomeça com o cronômetro cheio');
    await page.evaluate(() => {
      const data = JSON.parse(localStorage.getItem('corpo-livre-v1'));
      const active = data.state.activeWorkout;
      data.state.plan.sessions.find((x) => x.id === active.sessionId).items[0].sets = 2;
      data.state.settings.reducedMotion = true;
      localStorage.setItem('corpo-livre-v1', JSON.stringify(data));
    });
    await page.reload();
    const resume = page.locator('.hero-card .btn-primary');
    await resume.or(page.locator('.player-work')).first().waitFor();
    if (!(await page.locator('.player-work').count())) await resume.click();
    await page.locator('.player-work').waitFor();
    await page.clock.runFor(600);
    const fullTime = await page.locator('.timer-value strong').innerText();
    await page.clock.runFor((Number(fullTime.split(':')[1]) + 2) * 1000);
    await page.locator('.player-rest').waitFor();
    await page.getByRole('button', { name: /Pular descanso/ }).click();
    await page.clock.runFor(600);
    assert.equal(await page.locator('.player-rest').count(), 0, '2ª série não pode pular direto para o descanso');
    assert.ok((await page.locator('.timer-value strong').innerText()) >= fullTime, '2ª série deve começar cheia');
    await page.getByRole('button', { name: 'Sair do treino' }).click();
    await page.getByRole('button', { name: /Sair e continuar depois/ }).click();
    await page.locator('.player').waitFor({ state: 'detached' });

    step('Perfil: apagar tudo e voltar ao onboarding');
    await nav('Perfil');
    await page.getByRole('button', { name: /Apagar tudo e recomeçar/ }).click();
    await page.getByPlaceholder('APAGAR').fill('apagar');
    await page.getByRole('button', { name: /Apagar tudo e recomeçar/ }).last().click();
    await page.getByRole('button', { name: /Montar meu plano/ }).waitFor();
    s = await state();
    assert.equal(s.profile, null);
    assert.equal(s.plan, null);
    assert.equal(s.logs.length, 0);
    assert.equal(s.activeWorkout, null);

    assert.deepEqual(errors, [], `Erros de página/console: ${errors.join(' | ')}`);
    console.log('\nE2E OK — todos os fluxos passaram sem erros de console.');
  } catch (error) {
    console.error('\nE2E FALHOU:', error);
    process.exitCode = 1;
  } finally {
    await browser?.close();
    if (server && server.pid) {
      try {
        if (process.platform === 'win32') server.kill('SIGTERM');
        else process.kill(-server.pid, 'SIGTERM');
      } catch {
        // processo já encerrado
      }
    }
  }
}

main();
