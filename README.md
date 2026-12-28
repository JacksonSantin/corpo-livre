# Corpo Livre — Calistenia

**Seu treino de calistenia personalizado, com bonecos animados e só o peso do corpo.**

[![Build & APK](https://github.com/JacksonSantin/corpo-livre/actions/workflows/android.yml/badge.svg)](https://github.com/JacksonSantin/corpo-livre/actions/workflows/android.yml)
[![Último release](https://img.shields.io/github/v/release/JacksonSantin/corpo-livre?label=APK&display_name=tag&sort=semver)](https://github.com/JacksonSantin/corpo-livre/releases/latest)

📲 **[Baixar o APK mais recente](https://github.com/JacksonSantin/corpo-livre/releases/latest)** · Android 7.0+ (API 24+) · 100% offline

---

## Sobre o app

O **Corpo Livre** monta um plano de calistenia sob medida para o seu objetivo, corpo, nível e rotina — e ensina cada exercício com uma **pessoa em 3D animada**, de calção de treino — com juntas de verdade (cotovelo, joelho, ombro e quadril resolvidos por IK) —, sem halteres, barras ou academia. É um app híbrido (PWA + Android via Capacitor) feito com React, TypeScript e Vite.

| Início | Plano | Exercício | Player |
| --- | --- | --- | --- |
| ![](docs/screenshots/home.png) | ![](docs/screenshots/plano.png) | ![](docs/screenshots/detalhe-exercicio.png) | ![](docs/screenshots/player-reps.png) |

| Onboarding | Descanso | Progresso | Tema claro |
| --- | --- | --- | --- |
| ![](docs/screenshots/onboarding-resultado.png) | ![](docs/screenshots/player-descanso.png) | ![](docs/screenshots/progresso.png) | ![](docs/screenshots/perfil-tema-claro.png) |

| Atualizações no Perfil |
| --- |
| ![](docs/screenshots/perfil-atualizacoes.png) |

## Funcionalidades

- **Identidade visual "Ember & Indigo"** — glassmorphism sobre uma aurora estática: obsidiana, brasa (energia) e índigo (disciplina), vidro em três níveis (cards, superfícies elevadas, navegação/sheets), barra de navegação flutuante, microinterações (toque, progresso, conclusão de série, celebração) e temas escuro/claro com contraste AA. Movimento respeita `prefers-reduced-motion` e a opção "Animações reduzidas". Detalhes em [`docs/design-system.md`](docs/design-system.md).
- **Onboarding em 5 etapas** — objetivo (emagrecer, ganhar músculo, força, resistência, saúde, habilidades como barra/mão no chão), dados corporais, nível, autoavaliação (flexões, agachamentos, prancha), rotina (**calendário semanal para escolher os dias em que treinar**, minutos por sessão, semanas), foco muscular e limitações (joelhos, ombros, lombar, punhos).
- **Dias de treino escolhidos por você** — marque no calendário (2 a 6 dias) em quais dias da semana quer treinar, no onboarding ou depois em Perfil → *Dias de treino*. Com a mesma quantidade de dias o plano e o progresso são mantidos e só os treinos pendentes mudam de dia; mudando a quantidade, gera-se um novo plano (histórico preservado). A Home destaca os dias de treino da semana.
- **Plano personalizado e determinístico** — 4 fases com periodização (Adaptação → Construção → Intensificação → Reta final/teste), deload a cada 4 semanas, volume e descanso ajustados ao objetivo, nível e avaliação, sempre com IDs únicos por sessão e progressões adequadas às limitações.
- **63 exercícios** — 51 sem equipamento, 6 com mini band e 6 com mochila carregada de livros (só entram nos treinos com "Tenho elástico" ou "Mochila com peso" ligados no Perfil); os demais usam só chão, parede e, em poucos casos, um apoio doméstico firme (sofá, cama, cadeira). Cada exercício traz descrição, execução passo a passo, erros comuns, dicas, músculos trabalhados, variações mais fácil/mais difícil e contraindicações.
- **Bonecos humanoides 3D animados** — uma figura própria para cada um dos 63 exercícios (lados esquerdo e direito nos unilaterais), descrita por ângulos (`BodySpec`): corpo humano com pele e ossos (`human.glb`, gerado no Blender a partir dos Human Base Meshes da Blender Foundation, CC0), mãos e pés que se apoiam no chão e nos objetos, esqueleto de 16 juntas com comprimentos fixos, IK analítico de dois ossos, pés/mãos plantados, interpolação por slerp de cada osso e legenda que acompanha cada passo do movimento. Visual de ilustração anatômica, com os músculos trabalhados em vermelho, objetos de apoio (parede, sofá, cadeira), sombras e câmera enquadrada automaticamente; arraste para girar. Um único `WebGLRenderer` é compartilhado por todos os bonecos da página, o three.js é carregado sob demanda, a animação pausa fora da tela, `prefers-reduced-motion`/animações reduzidas mostram o passo principal parado e, sem WebGL, aparecem só os passos em texto.
- **Atualização dentro do app (Android)** — na seção **Atualizações** do Perfil o app consulta a última release do GitHub, compara o build com o instalado e, com um toque, baixa o APK com progresso, confere a assinatura e abre o instalador do Android. A permissão de "instalar apps desconhecidos" é solicitada na hora e o download é retomado do cache. Na web (PWA) a atualização é automática pelo navegador.
- **Player de treino em tela cheia** — cronômetro geral com pausa/retomada, progresso por exercício, navegação para o exercício anterior e para o próximo, séries por exercício, stepper de repetições, contagem automática e regressiva para exercícios por tempo (com pausa e conclusão antecipada registrando o tempo real), descanso com ±15 s e pular, pular exercício, bipes de áudio (Web Audio) e vibração/hápticos no Android.
- **Registro e celebração** — resumo do treino com dificuldade, anotação, XP, calorias estimadas, confete e salvamento no histórico. Treino pode ser minimizado ("Sair e continuar depois") e retomado de onde parou.
- **Progresso** — XP e níveis, ofensiva (streak), gráficos em SVG de frequência (treinos, minutos e séries por semana), volume por grupo muscular comparado ao período anterior, evolução do peso com IMC e faixa de referência, totais (séries, repetições, tempo em isometria), recordes pessoais, conquistas e histórico completo.
- **Perfil e configurações** — tema escuro/claro, animações reduzidas, sons e vibração, lembrete diário de treino no Android (notificação local), atualizações in-app, exportar/importar backup em JSON, reconfigurar o plano mantendo o histórico e apagar tudo com confirmação.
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

- **App:** React 19 + TypeScript 5.9 + Vite 8, estado com Zustand (persistência em `localStorage` sob a chave `corpo-livre-v1`), ícones Lucide, fontes Outfit e Manrope variáveis (empacotadas via `@fontsource-variable`), confete com `canvas-confetti`, bonecos 3D com Three.js 0.180.
- **Android:** Capacitor 8 (`@capacitor/app`, `haptics`, `local-notifications`, `splash-screen`, `status-bar`) + plugin nativo próprio `AppUpdater` (download, verificação de assinatura e instalação via FileProvider), `compileSdk`/`targetSdk` 36, `minSdk` 24, AGP 8.13, Gradle 8.14.3, JDK 21.
- **Testes:** Vitest (unitários) + Playwright-core no Chrome do sistema (E2E).
- **Assets:** script próprio com Sharp gera ícones PWA, ícone adaptativo, splash e ícone monocromático de notificação.

```
src/
  data/          exercises.ts (63 exercícios)
    figures/     kit.ts (poses base, mirrorStep) e uma figura por exercício em
                 push.ts, legs.ts, core.ts, cardio.ts, mobility.ts; index.ts (figureFor)
  components/    ExerciseFigure.tsx (boneco 3D + legendas), UpdatePanel.tsx,
                 WorkoutPlayer.tsx, ui.tsx, BottomNav.tsx
  screens/       Onboarding, Home, Plan, Library, Progress, Profile
  lib/           plan.ts (gerador), stats.ts (XP/níveis/recordes), store.ts (Zustand),
                 native.ts, updater.ts (releases do GitHub + plugin), body.ts (esqueleto,
                 BodySpec, IK, blend/poseAt — sem three), human-rig.ts (ossos do corpo humano a
                 partir das juntas), figure-renderer.ts (three.js), muscles.ts
                 (músculos em destaque), labels.ts
  assets/        human.glb (corpo dos bonecos), human-shade.webp e human-muscles.png (desenho e
                 mapa dos músculos)
  styles/        base.css (design system), home.css, plan.css, library.css,
                 progress.css, profile.css, player.css, onboarding.css
  test/          body e human-rig (cinemática + todas as figuras), data, plan, stats, store e updater (Vitest)
scripts/
  e2e.mjs               smoke E2E completo no Chrome
  generate-assets.mjs   ícones/splash PWA + Android
  blender/build-human.py  gera src/assets/human.glb e as texturas no Blender (músculos em muscles.py)
android/          projeto Android gerado pelo Capacitor
  app/src/main/java/com/corpolivre/app/
    AppUpdaterPlugin.java   download + assinatura + instalação do APK
    MainActivity.java       registra o plugin
public/           manifest.webmanifest, sw.js, ícones
.github/workflows/android.yml
```

## Rodando localmente

Requisitos: Node 24+ e npm.

```bash
npm install
npm run dev          # app web em http://localhost:5173
npm test             # 70 testes unitários (Vitest)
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
2. **e2e** — instala o Chrome, roda o smoke E2E completo (onboarding → abas → biblioteca/detalhe → player com relógio controlado → salvar → progresso → perfil → atualizações com a API do GitHub simulada → backup → reconfiguração → substituição de treino → apagar tudo).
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

## Atualização dentro do app

A cada push na `main` o CI gera um novo release `v1.0.0-build.N` (o `N` é o `versionCode` do APK). No app instalado:

1. **Perfil → Atualizações** consulta `https://api.github.com/repos/JacksonSantin/corpo-livre/releases/latest` (com cache local de 5 minutos e fallback para a última versão conhecida quando não há internet).
2. Se o build do release for maior que o `versionCode` instalado, aparecem as notas, o tamanho do APK e o botão **Baixar e instalar**.
3. O plugin nativo `AppUpdaterPlugin` baixa o APK em HTTPS para o cache do app com progresso, confere se o pacote é `com.corpolivre.app`, se o `versionCode` é maior e se a **assinatura SHA-256 é a mesma do app instalado** — e só então abre o instalador do Android via `FileProvider`.
4. Se faltar a permissão `REQUEST_INSTALL_PACKAGES` ("instalar apps desconhecidos"), o app explica e abre a tela de permissões do Android; ao voltar, o download já verificado é reaproveitado.

Nada é baixado sem o usuário tocar no botão. Na versão web (PWA), a seção apenas informa a última release e explica que a atualização é automática pelo navegador.

## Privacidade

O app não tem servidor nem analytics: perfil, plano, histórico, peso e configurações ficam apenas no aparelho (`localStorage` do WebView no Android). A exportação/importação de backup é feita por arquivo JSON local. A internet só é usada quando o usuário toca em **Verificar atualizações** ou **Baixar e instalar** (API de releases e download do APK no GitHub); todo o treino funciona offline. Notificações são opcionais e locais (lembrete diário no horário escolhido).

## Referências e inspiração

Pesquisa de produto e progressões baseada em apps e referências públicas de calistenia: Calisteniapp, Hybrid Calisthenics, Freeletics, Nike Training Club, Thenx, Madbarz, Seven, Busy Dad Training, Cali Move, Calistree e Spotter (referência de design e animações). Nenhuma marca, conteúdo ou ativo de terceiros foi copiado — nome, identidade visual, textos, ilustrações e código são originais.

## Aviso de saúde

Este app tem fins educativos e de bem-estar geral e **não substitui avaliação médica ou acompanhamento profissional**. Interrompa o exercício em caso de dor, tontura ou desconforto e procure orientação de um profissional de educação física ou médico, especialmente se você tem alguma condição de saúde, lesão ou limitação.
