# Corpo Livre — Calistenia

**Seu treino de calistenia personalizado, com bonecos animados e só o peso do corpo.**

[![Build & APK](https://github.com/JacksonSantin/corpo-livre/actions/workflows/android.yml/badge.svg)](https://github.com/JacksonSantin/corpo-livre/actions/workflows/android.yml)
[![Último release](https://img.shields.io/github/v/release/JacksonSantin/corpo-livre?label=APK&display_name=tag&sort=semver)](https://github.com/JacksonSantin/corpo-livre/releases/latest)

📲 **[Baixar o APK mais recente](https://github.com/JacksonSantin/corpo-livre/releases/latest)** · Android 7.0+ (API 24+) · 100% offline

---

## Sobre o app

O **Corpo Livre** monta um plano de calistenia sob medida para o seu objetivo, corpo, nível e rotina — e ensina cada exercício com um **boneco humanoide animado** em SVG, sem halteres, barras ou academia. É um app híbrido (PWA + Android via Capacitor) feito com React, TypeScript e Vite.

| Início | Plano | Exercício | Player |
| --- | --- | --- | --- |
| ![](docs/screenshots/home.png) | ![](docs/screenshots/plano.png) | ![](docs/screenshots/detalhe-exercicio.png) | ![](docs/screenshots/player-reps.png) |

| Onboarding | Descanso | Progresso | Tema claro |
| --- | --- | --- | --- |
| ![](docs/screenshots/onboarding-resultado.png) | ![](docs/screenshots/player-descanso.png) | ![](docs/screenshots/progresso.png) | ![](docs/screenshots/perfil-tema-claro.png) |

## Funcionalidades

- **Onboarding em 5 etapas** — objetivo (emagrecer, ganhar músculo, força, resistência, saúde, habilidades como barra/mão no chão), dados corporais, nível, autoavaliação (flexões, agachamentos, prancha), rotina (dias/semana, minutos por sessão, semanas), foco muscular e limitações (joelhos, ombros, lombar, punhos).
- **Plano personalizado e determinístico** — 4 fases com periodização (Adaptação → Construção → Intensificação → Reta final/teste), deload a cada 4 semanas, volume e descanso ajustados ao objetivo, nível e avaliação, sempre com IDs únicos por sessão e progressões adequadas às limitações.
- **46 exercícios sem equipamento** — só chão, parede e, em poucos casos, um apoio doméstico firme (sofá, cama, cadeira). Cada exercício traz descrição, execução passo a passo, erros comuns, dicas, músculos trabalhados, variações mais fácil/mais difícil e contraindicações.
- **Bonecos humanoides animados** — motor próprio em SVG com rigs de lado e de frente, animações em loop, pose estática (`scrub`) para capas/descrições, respeito a `prefers-reduced-motion` e pausa automática fora da tela.
- **Player de treino em tela cheia** — cronômetro geral com pausa/retomada, séries por exercício, stepper de repetições, contagem automática e regressiva para exercícios por tempo (com pausa e conclusão antecipada registrando o tempo real), descanso com ±15 s e pular, pular exercício, bipes de áudio (Web Audio) e vibração/hápticos no Android.
- **Registro e celebração** — resumo do treino com dificuldade, anotação, XP, calorias estimadas, confete e salvamento no histórico. Treino pode ser minimizado ("Sair e continuar depois") e retomado de onde parou.
- **Progresso** — XP e níveis, ofensiva (streak), gráfico de atividade semanal, recordes pessoais, conquistas, evolução do peso com IMC e faixa de referência, histórico completo e estatísticas por grupo muscular.
- **Perfil e configurações** — tema escuro/claro, lembrete diário de treino no Android (notificação local), exportar/importar backup em JSON, reconfigurar o plano mantendo o histórico e apagar tudo com confirmação.
- **PWA + Android** — instalável no navegador (manifest + service worker offline) e como APK assinado gerado automaticamente pelo GitHub Actions.

## Como o plano é montado

O gerador (`src/lib/plan.ts`) é puro e determinístico (mesmas respostas → mesmo plano):

| Fator | Como influencia |
| --- | --- |
| Objetivo | Escolhe blocos, ênfases, repetições, descanso e progressão de volume (emagrecer/resistência → circuitos e menos descanso; força/habilidades → mais descanso e progressões de força; saúde → movimentos mais seguros). |
| Nível + autoavaliação | Define o ponto de partida das progressões de flexão, agachamento e core. |
| Dias/semana e minutos | Monta sessões de corpo inteiro ou divisões (push/pull/pernas/core etc.) com aquecimento, bloco principal e volta à calma dentro do tempo escolhido. |
| Semanas | Distribui as 4 fases, semanas de deload e o teste final. |
| Foco | Direciona exercícios extras para o grupo escolhido. |
| Limitações | Remove ou troca exercícios de impacto/risco (ex.: joelhos → sem saltos e pistol; ombros → sem flexões verticais; lombar/punhos → versões adaptadas), inclusive aquecimento e volta à calma. |

## Stack e arquitetura

- **App:** React 19 + TypeScript 5.9 + Vite 8, estado com Zustand (persistência em `localStorage` sob a chave `corpo-livre-v1`), ícones Lucide, fontes Outfit e Manrope variáveis (empacotadas via `@fontsource-variable`), confete com `canvas-confetti`.
- **Android:** Capacitor 8 (`@capacitor/app`, `haptics`, `local-notifications`, `splash-screen`, `status-bar`), `compileSdk`/`targetSdk` 36, `minSdk` 24, AGP 8.13, Gradle 8.14.3, JDK 21.
- **Testes:** Vitest (unitários) + Playwright-core no Chrome do sistema (E2E).
- **Assets:** script próprio com Sharp gera ícones PWA, ícone adaptativo, splash e ícone monocromático de notificação.

```
src/
  data/          exercises.ts (46 exercícios), animations.ts (keyframes dos rigs)
  components/    Humanoid.tsx (motor SVG), WorkoutPlayer.tsx, ui.tsx, BottomNav.tsx
  screens/       Onboarding, Home, Plan, Library, Progress, Profile
  lib/           plan.ts (gerador), stats.ts (XP/níveis/recordes), store.ts (Zustand), native.ts, labels.ts
  styles/        base.css, onboarding.css, screens.css, player.css
  test/          data, plan, stats e store (Vitest)
scripts/
  e2e.mjs               smoke E2E completo no Chrome
  generate-assets.mjs   ícones/splash PWA + Android
android/          projeto Android gerado pelo Capacitor
public/           manifest.webmanifest, sw.js, ícones
.github/workflows/android.yml
```

## Rodando localmente

Requisitos: Node 24+ e npm.

```bash
npm install
npm run dev          # app web em http://localhost:5173
npm test             # 38 testes unitários (Vitest)
npm run build        # tsc --noEmit + build de produção em dist/
npm run preview      # serve o build em http://localhost:4173
```

**E2E (opcional):** precisa de um Chrome/Chromium instalado (ou `CHROME_PATH` apontando para ele).

```bash
npm run build && npm run test:e2e
# E2E_SHOTS=1 npm run test:e2e  → salva screenshots em test-results/e2e/
```

**Assets e Android:**

```bash
npm run assets        # regenera ícones/splash e ícone de notificação
npx cap add android   # apenas na primeira vez (o projeto android/ já está versionado)
npm run android:sync  # build web + cap sync android
npm run android:apk   # assembleRelease local (precisa do Android SDK + JDK 21)
```

## CI/CD — APK automático a cada push

O workflow [`.github/workflows/android.yml`](.github/workflows/android.yml) roda em **push na `main`**, **pull requests** e manualmente (`workflow_dispatch`):

1. **web** — `npm ci`, testes unitários e build de produção (artifact `web-dist`).
2. **e2e** — instala o Chrome, roda o smoke E2E completo (onboarding → abas → biblioteca/detalhe → player com relógio controlado → salvar → progresso → perfil → backup → reconfiguração → substituição de treino → apagar tudo).
3. **android** — JDK 21 + Android SDK 36, `npx cap sync android`, `./gradlew assembleRelease` com assinatura de release, verificação com `apksigner`, publicação do APK como artifact e, em pushes na `main`, criação de uma **GitHub Release** com o APK anexado.

Cada build usa `versionCode = número da execução` e gera o release `v1.0.0-build.N` com o arquivo `CorpoLivre-1.0.0-build.N.apk` (e uma cópia estável `CorpoLivre-1.0.0.apk`).

**Secrets necessários para assinar o release** (Settings → Secrets and variables → Actions):

| Secret | Conteúdo |
| --- | --- |
| `ANDROID_KEYSTORE_BASE64` | keystore de release (.jks/.keystore) em base64: `base64 -w0 release.keystore` |
| `ANDROID_KEYSTORE_PASSWORD` | senha do keystore |
| `ANDROID_KEY_ALIAS` | alias da chave (ex.: `corpolivre`) |
| `ANDROID_KEY_PASSWORD` | senha da chave |

Sem os secrets o build continua funcionando, mas assina o APK com a chave de debug (adequado só para testes). Para atualizar um APK já instalado, use sempre a mesma keystore.

## Privacidade

O app não tem servidor nem analytics: perfil, plano, histórico, peso e configurações ficam apenas no aparelho (`localStorage` do WebView no Android). A exportação/importação de backup é feita por arquivo JSON local. A permissão de internet existe apenas porque o WebView do Capacitor a declara; o app funciona offline. Notificações são opcionais e locais (lembrete diário no horário escolhido).

## Referências e inspiração

Pesquisa de produto e progressões baseada em apps e referências públicas de calistenia: Calisteniapp, Hybrid Calisthenics, Freeletics, Nike Training Club, Thenx, Madbarz, Seven, Busy Dad Training, Cali Move, Calistree e Spotter (referência de design e animações). Nenhuma marca, conteúdo ou ativo de terceiros foi copiado — nome, identidade visual, textos, ilustrações e código são originais.

## Aviso de saúde

Este app tem fins educativos e de bem-estar geral e **não substitui avaliação médica ou acompanhamento profissional**. Interrompa o exercício em caso de dor, tontura ou desconforto e procure orientação de um profissional de educação física ou médico, especialmente se você tem alguma condição de saúde, lesão ou limitação.
