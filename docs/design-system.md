# Design system — "Ember & Indigo"

Identidade visual do Corpo Livre: **glassmorphism sobre uma aurora estática**. Obsidiana profunda como base, **brasa** (energia, esforço) como cor de ação e **índigo** (disciplina, constância) como cor de apoio. **Menta** sinaliza conclusão e **âmbar**, recordes e avisos.

Tudo está em `src/styles/base.css`. Cada tela tem o próprio CSS (`home.css`, `plan.css`, `library.css`, `progress.css`, `profile.css`, `player.css`, `onboarding.css`), que só usa tokens e primitivos da base.

## Princípios

1. **Vidro com propósito.** O blur só aparece em superfícies que flutuam sobre a aurora: cards, navegação, sheets, toasts e o painel de destaque. Itens dentro de um card usam preenchimento translúcido (`--glass-2`) sem novo `backdrop-filter`, porque blur aninhado custa GPU e não acrescenta nada.
2. **Uma ação principal por tela.** O gradiente brasa (`--grad-primary`) fica reservado para a ação mais importante: Começar treino, Concluir série, Salvar. O resto usa `btn-secondary` ou `btn-ghost`.
3. **Hierarquia por luz, não por cor.** Profundidade vem de camadas: aurora → vidro → vidro elevado → destaque. Texto em três níveis: `--text`, `--muted` e `--faint`.
4. **Legível durante o treino.** No player, números grandes (Outfit 700), alvos de toque de pelo menos 44 px e contraste AA.
5. **Movimento curto e com intenção.** A tela entra com fade e os blocos sobem escalonados; barras e anéis crescem; botões comprimem ao toque. Tudo respeita `prefers-reduced-motion` e a opção "Animações reduzidas" (`[data-reduced-motion='true']`).

## Tokens

| Token | Escuro | Claro | Uso |
| --- | --- | --- | --- |
| `--bg` / `--bg-deep` | `#09090f` / `#050508` | `#f2f0f8` / `#e6e3f0` | fundo do app |
| `--aurora-1/2/3` | brasa / índigo / teal | versões pastel | aurora atrás do vidro (`.app-frame::before`) |
| `--glass` | branco 5,5% | branco 60% | cards |
| `--glass-2` / `--glass-3` | 8,5% / 13% | 72% / 88% | itens internos, hover, pressionado |
| `--glass-solid` | `rgba(18,17,30,.74)` | `rgba(250,249,255,.8)` | navegação, sheet, toast |
| `--glass-border` / `-strong` | branco 10% / 18% | branco 85% / 95% | borda do vidro |
| `--glass-highlight` | brilho interno no topo | brilho interno + linha | sempre junto da borda |
| `--shadow-1` / `--shadow-2` | sombra difusa | sombra violeta suave | cards / elementos flutuantes |
| `--accent` | `#ff6b3d` | `#d9461b` (AA sobre claro) | texto e ícone de destaque |
| `--grad-primary` | `#ff9a52 → #ff6b3d → #ff4566` | igual | ação principal, item ativo |
| `--accent-ink` | `#1c0a05` | igual | texto sobre o gradiente (contraste ≥ 5:1) |
| `--accent-soft` / `--accent-line` / `--accent-glow` | | | fundo, borda e brilho do destaque |
| `--indigo` `--mint` `--amber` `--rose` | | versões escuras para AA | apoio, conclusão, recorde, dificuldade alta |
| `--*-soft` | | | fundo translúcido de cada cor de apoio |
| `--grad-cool` `--grad-mint` `--grad-amber` | | | barras e gráficos secundários |

Os nomes antigos (`--card`, `--blue`, `--orange`, `--pink`…) continuam funcionando como aliases.

## Superfícies

| Classe | O que é |
| --- | --- |
| `.card` / `.glass` | vidro padrão: `--glass` + blur 22 px + borda + highlight + `--shadow-1`, raio 24 |
| `.glass-raised` | item interno sem blur (`--glass-2`) |
| `.dark-card` | painel de destaque: vidro escuro com brilho brasa e índigo. Continua escuro no tema claro e redefine os tokens de texto internamente; usado no hero do treino, no palco do boneco e nos resumos |
| `.stat-tile` | indicador: ícone em `.stat-icon.tone-*` (accent, blue, orange, pink, mint), valor em Outfit 26 px |
| `.bottom-nav` | barra flutuante de vidro sólido, destacada das bordas; o item ativo ganha a pílula em gradiente |
| `.sheet-panel`, `.toast` | vidro sólido com blur forte |

## Componentes

- **Botões:** `.btn` com `-primary`, `-secondary` (vidro), `-ghost`, `-danger`, `-danger-soft`; tamanhos `-sm` (36 px), padrão (44 px) e `-lg` (54 px); `-block`. Ao toque, o primário comprime e ganha um brilho que atravessa o botão.
- **Pills:** `.pill-accent`, `-accent-soft`, `-blue`, `-orange`, `-done` (menta), `-dark`, `-diff-*`; nível em `.level-pill.level-1/2/3` (menta, brasa, rosa) com um ponto na frente.
- **Progresso:** `.progress-fill.tone-accent|blue|orange|mint` cresce ao montar; o anel (`.ring`) anima o traço.
- **Campos:** `.text-input` e afins em vidro, com anel de foco brasa; `.segmented` com o item ativo em gradiente; `.stepper`; `.toggle` (gradiente quando ligado).
- **Carregamento:** `.skeleton` (brilho deslizante) e `.ex-figure.is-loading` (pulso enquanto o three.js carrega).
- **Animações disponíveis:** `riseIn`, `popIn`, `glowPulse`, `shimmer`, `pulse`, `layerIn`, `sheetUp`, `toastIn`, com as curvas `--ease-out` e `--ease-spring`.

## Boneco 3D

O corpo é um modelo humano (`src/assets/human.glb`), no estilo de ilustração anatômica: corpo cinza com os músculos desenhados (`human-shade.webp`), cabelo e calção escuros, iguais nos dois temas. As cores do cenário e do destaque vêm das variáveis `--figure-*`, que o renderer relê quando o tema muda. Os músculos trabalhados (`Exercise.muscles`) são tingidos com `--figure-active`: o primeiro da lista com força total, os outros mais claros. `human-muscles.png` diz a que grupo cada ponto da pele pertence.

Para mudar o corpo ou as cores dele, edite `scripts/blender/build-human.py` (e `muscles.py` para o desenho dos músculos) e gere os arquivos de novo (o comando está no topo do script).

## Regras de implementação

- Use só tokens: nada de hex ou rgba solto no CSS das telas, exceto sombras pretas.
- Raios: 24 nos cards, 16 a 20 nos itens internos, 999 nas pills.
- Espaçamento: 18 px de margem lateral e 20 px entre blocos da tela.
- Toque: alvo mínimo de 44 × 44 px; feedback com `transform: scale(.96)` e `--ease-out`.
- Tudo funciona em 320–480 px de largura; acima de 640 px o app aparece num quadro centralizado.
