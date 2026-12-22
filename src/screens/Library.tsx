import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Check,
  ChevronRight,
  Dumbbell,
  HeartPulse,
  Hand,
  Info,
  Lightbulb,
  Move3d,
  Repeat,
  Search,
  Shield,
  SlidersHorizontal,
  Target,
  Timer,
  X,
} from 'lucide-react';
import { ExerciseFigure } from '../components/ExerciseFigure';
import { figureFor } from '../data/figures';
import { LevelPill, Sheet } from '../components/ui';
import {
  CATEGORY_LABELS,
  EXERCISES,
  EXERCISE_MAP,
  type Exercise,
} from '../data/exercises';
import type { ExerciseCategory } from '../types';

const CATEGORY_ORDER: ExerciseCategory[] = ['empurrar', 'pernas', 'core', 'cardio', 'mobilidade'];

const VARIATIONS: Record<string, { easier?: string; harder?: string }> = {
  'flexao-parede': { harder: 'flexao-inclinada' },
  'flexao-inclinada': { easier: 'flexao-parede', harder: 'flexao-joelhos' },
  'flexao-joelhos': { easier: 'flexao-inclinada', harder: 'flexao' },
  flexao: { easier: 'flexao-joelhos', harder: 'flexao-diamante' },
  'flexao-diamante': { easier: 'flexao', harder: 'flexao-archer' },
  'flexao-archer': { easier: 'flexao-diamante', harder: 'flexao-explosiva' },
  'flexao-explosiva': { easier: 'flexao-archer' },
  'flexao-pike': { easier: 'pike-isometrico', harder: 'pike-pes-elevados' },
  'pike-pes-elevados': { easier: 'flexao-pike' },
  'pike-isometrico': { easier: 'flexao-inclinada', harder: 'flexao-pike' },
  agachamento: { easier: 'agachamento-parede', harder: 'agachamento-sumo' },
  'agachamento-sumo': { easier: 'agachamento', harder: 'agachamento-com-salto' },
  'agachamento-com-salto': { easier: 'agachamento-sumo', harder: 'agachamento-bulgaro' },
  'afundo-reverso': { harder: 'afundo-alternado' },
  'afundo-alternado': { easier: 'afundo-reverso', harder: 'agachamento-bulgaro' },
  'agachamento-bulgaro': { easier: 'afundo-alternado', harder: 'agachamento-pistol' },
  'agachamento-parede': { harder: 'agachamento' },
  'elevacao-panturrilha': { harder: 'agachamento-com-salto' },
  'ponte-gluteo': { harder: 'ponte-gluteo-unilateral' },
  'ponte-gluteo-unilateral': { easier: 'ponte-gluteo', harder: 'bom-dia' },
  'bom-dia': { easier: 'ponte-gluteo-unilateral' },
  'agachamento-pistol': { easier: 'agachamento-bulgaro' },
  'prancha-frontal': { harder: 'prancha-toque-ombro' },
  'prancha-lateral': { harder: 'hollow-hold' },
  'hollow-hold': { easier: 'dead-bug', harder: 'prancha-toque-ombro' },
  superman: { harder: 'ponte-gluteo' },
  'bird-dog': { harder: 'prancha-toque-ombro' },
  'dead-bug': { harder: 'hollow-hold' },
  'prancha-toque-ombro': { easier: 'prancha-frontal' },
  'crunch-abdominal': { harder: 'crunch-reverso' },
  'crunch-reverso': { easier: 'crunch-abdominal', harder: 'elevacao-pernas' },
  'elevacao-pernas': { easier: 'crunch-reverso', harder: 'hollow-hold' },
  bicicleta: { easier: 'crunch-abdominal', harder: 'prancha-toque-ombro' },
  'marcha-parada': { harder: 'polichinelo' },
  polichinelo: { easier: 'marcha-parada', harder: 'burpee-sem-salto' },
  'corrida-lugar': { easier: 'marcha-parada', harder: 'escalador' },
  escalador: { easier: 'corrida-lugar', harder: 'burpee' },
  burpee: { easier: 'burpee-sem-salto' },
  'burpee-sem-salto': { easier: 'polichinelo', harder: 'burpee' },
  minhoca: { easier: 'marcha-parada', harder: 'burpee-sem-salto' },
  'urso-caminhada': { easier: 'minhoca', harder: 'burpee' },
  'mobilidade-ombros': { harder: 'rotacao-quadril' },
  'gato-camelo': { harder: 'postura-crianca' },
  'rotacao-quadril': { harder: 'mobilidade-tornozelo' },
  'mobilidade-tornozelo': { harder: 'rotacao-quadril' },
  'postura-crianca': { harder: 'alongamento-cobra' },
  'alongamento-cobra': { harder: 'postura-crianca' },
};

function formatLabel(ex: Exercise) {
  if (ex.unit === 'seconds') return 'Por tempo';
  return 'Repetições';
}

function ExerciseCard({ exercise, onOpen }: { exercise: Exercise; onOpen: () => void }) {
  const support = exercise.support && exercise.support !== 'Chão' && exercise.support !== 'Apenas o chão' ? exercise.support : null;
  return (
    <button type="button" className="exercise-card" data-cat={exercise.category} onClick={onOpen}>
      <span className="exercise-art">
        <ExerciseFigure figure={figureFor(exercise.id)} name={exercise.name} captions={false} interactive={false} />
        <span className="exercise-art-cat">{CATEGORY_LABELS[exercise.category]}</span>
      </span>
      <span className="exercise-card-body">
        <strong className="exercise-card-name">{exercise.name}</strong>
        <span className="exercise-card-meta">{exercise.muscles.slice(0, 2).join(' · ')}</span>
        <span className="exercise-card-tags">
          <LevelPill level={exercise.level} small />
        </span>
        <span className="exercise-card-foot">
          <span className="exercise-card-format">
            {exercise.unit === 'seconds' ? <Timer size={12} /> : <Repeat size={12} />}
            {formatLabel(exercise)}
            {exercise.perSide && <em>· por lado</em>}
          </span>
          <span className="exercise-card-go" aria-hidden="true">
            <ChevronRight size={14} />
          </span>
        </span>
        {support && (
          <span className="exercise-card-support">
            <Hand size={11} /> {support}
          </span>
        )}
      </span>
    </button>
  );
}

export function LibraryScreen({ onOpen }: { onOpen: (id: string) => void }) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<ExerciseCategory | 'todos'>('todos');
  const [level, setLevel] = useState<1 | 2 | 3 | 0>(0);

  const filtered = useMemo(() => {
    const q = query
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
    return EXERCISES.filter((ex) => {
      if (category !== 'todos' && ex.category !== category) return false;
      if (level !== 0 && ex.level !== level) return false;
      if (!q) return true;
      const hay = `${ex.name} ${ex.muscles.join(' ')} ${ex.secondary.join(' ')} ${ex.description}`
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
      return hay.includes(q);
    });
  }, [query, category, level]);

  const counts = useMemo(() => {
    const map: Record<string, number> = { todos: EXERCISES.length };
    for (const ex of EXERCISES) map[ex.category] = (map[ex.category] ?? 0) + 1;
    return map;
  }, []);

  return (
    <div className="screen library-screen">
      <header className="page-head library-head">
        <div>
          <div className="eyebrow">{EXERCISES.length} movimentos para treinar em casa</div>
          <h1>Biblioteca</h1>
        </div>
        <span className="page-mark" aria-hidden="true">
          <Dumbbell size={19} />
        </span>
      </header>

      <div className="search-box">
        <Search size={18} />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Busque por exercício ou músculo…"
          aria-label="Buscar exercícios"
        />
        {query && (
          <button type="button" onClick={() => setQuery('')} aria-label="Limpar busca">
            <X size={16} />
          </button>
        )}
      </div>

      <div className="filter-scroll" role="tablist" aria-label="Categorias">
        {(['todos', ...CATEGORY_ORDER] as const).map((c) => (
          <button
            key={c}
            type="button"
            role="tab"
            aria-selected={category === c}
            className={`filter-chip ${category === c ? 'is-active' : ''}`}
            onClick={() => setCategory(c)}
          >
            {c === 'todos' ? 'Todos' : CATEGORY_LABELS[c]}
            <span>{counts[c]}</span>
          </button>
        ))}
      </div>

      <div className="level-filter">
        <span>
          <SlidersHorizontal size={12} /> Nível
        </span>
        {([0, 1, 2, 3] as const).map((l) => (
          <button
            key={l}
            type="button"
            className={`mini-chip ${l ? `mini-chip-l${l}` : ''} ${level === l ? 'is-active' : ''}`}
            onClick={() => setLevel(l)}
            aria-pressed={level === l}
          >
            {l === 0 ? 'Todos' : l === 1 ? 'Iniciante' : l === 2 ? 'Intermediário' : 'Avançado'}
          </button>
        ))}
      </div>

      {filtered.length > 0 && (
        <div className="library-count" aria-live="polite">
          <strong>{filtered.length}</strong> {filtered.length === 1 ? 'exercício' : 'exercícios'}
          {(query || category !== 'todos' || level !== 0) && (
            <button
              type="button"
              className="link-btn"
              onClick={() => {
                setQuery('');
                setCategory('todos');
                setLevel(0);
              }}
            >
              Limpar filtros
            </button>
          )}
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="empty-state card">
          <div className="empty-icon">
            <Search size={26} />
          </div>
          <h3>Nenhum exercício encontrado</h3>
          <p>Tente buscar por outro nome ou limpar os filtros.</p>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setQuery('');
              setCategory('todos');
              setLevel(0);
            }}
          >
            Limpar filtros
          </button>
        </div>
      ) : (
        <div className="exercise-grid">
          {filtered.map((ex) => (
            <ExerciseCard key={ex.id} exercise={ex} onOpen={() => onOpen(ex.id)} />
          ))}
        </div>
      )}

      <div className="notice notice-soft">
        <Info size={18} />
        <p>
          Os exercícios usam o peso do corpo um elástico (mini band) ou uma mochila com livros. Alguns pedem uma parede ou um apoio doméstico firme, como um
          sofá ou uma cadeira — nunca aparelhos de academia.
        </p>
      </div>
    </div>
  );
}

export function ExerciseDetailSheet({
  exerciseId,
  onClose,
  onOpenExercise,
}: {
  exerciseId: string | null;
  onClose: () => void;
  onOpenExercise: (id: string) => void;
}) {
  const exercise = exerciseId ? EXERCISE_MAP[exerciseId] : null;
  if (!exercise) return null;
  const variations = VARIATIONS[exercise.id] ?? {};
  const easier = variations.easier ? EXERCISE_MAP[variations.easier] : null;
  const harder = variations.harder ? EXERCISE_MAP[variations.harder] : null;
  return (
    <Sheet open={!!exerciseId} onClose={onClose} title={exercise.name} full>
      <div className="detail-sheet">
        <div className="detail-hero dark-card" data-cat={exercise.category}>
          <ExerciseFigure figure={figureFor(exercise.id)} name={exercise.name} className="detail-humanoid" />
          <div className="detail-hero-tags">
            <span className="pill pill-accent">{CATEGORY_LABELS[exercise.category]}</span>
            <LevelPill level={exercise.level} />
            {exercise.perSide && <span className="pill pill-blue">Por lado</span>}
          </div>
          <span className="detail-hero-hint pill pill-dark" aria-hidden="true">
            <Move3d size={12} /> Arraste para girar
          </span>
        </div>

        <p className="detail-description">{exercise.description}</p>

        <section className="detail-muscles" aria-label="Músculos trabalhados">
          <div className="muscle-group">
            <span className="muscle-label">
              <Target size={13} /> Músculos principais
            </span>
            <div className="muscle-chips">
              {exercise.muscles.map((m) => (
                <span key={m} className="muscle-chip is-primary">
                  {m}
                </span>
              ))}
            </div>
          </div>
          <div className="muscle-group">
            <span className="muscle-label">Também trabalha</span>
            <div className="muscle-chips">
              {(exercise.secondary.length ? exercise.secondary : ['Estabilidade geral']).map((m) => (
                <span key={m} className="muscle-chip">
                  {m}
                </span>
              ))}
            </div>
          </div>
        </section>

        <div className="detail-facts">
          <div className="fact fact-format">
            <span className="fact-icon">
              <HeartPulse size={17} />
            </span>
            <div>
              <span>Formato</span>
              <strong>
                {exercise.unit === 'seconds' ? 'Isometria / por tempo' : exercise.perSide ? 'Repetições por lado' : 'Repetições'}
              </strong>
            </div>
          </div>
          <div className="fact fact-support">
            <span className="fact-icon">
              <Shield size={17} />
            </span>
            <div>
              <span>Apoio necessário</span>
              <strong>{exercise.support ?? 'Apenas o chão'}</strong>
            </div>
          </div>
        </div>

        {exercise.contraindications && exercise.contraindications.length > 0 && (
          <div className="notice notice-warn">
            <AlertTriangle size={18} />
            <p>
              Exige cuidado extra com: {exercise.contraindications.join(', ')}. Se você sente dor nessas regiões, escolha
              uma variação mais leve ou fale com um profissional.
            </p>
          </div>
        )}

        <section className="detail-section">
          <h3>
            <span className="section-num">1</span> Como executar
          </h3>
          <ol className="steps-list">
            {exercise.steps.map((step, i) => (
              <li key={i}>
                <span>{i + 1}</span>
                <p>{step}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="detail-section">
          <h3>
            <span className="section-num">2</span> Dicas para ir melhor
          </h3>
          <ul className="tips-list">
            {exercise.tips.map((tip, i) => (
              <li key={i}>
                <span className="list-icon">
                  <Lightbulb size={15} />
                </span>
                <p>{tip}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="detail-section">
          <h3>
            <span className="section-num">3</span> Erros comuns
          </h3>
          <ul className="mistakes-list">
            {exercise.mistakes.map((mistake, i) => (
              <li key={i}>
                <span className="list-icon">
                  <X size={14} />
                </span>
                <p>{mistake}</p>
              </li>
            ))}
          </ul>
        </section>

        {(easier || harder) && (
          <section className="detail-section">
            <h3>
              <span className="section-num">4</span> Progressão
            </h3>
            <div className="variation-grid">
              {easier && (
                <button type="button" className="variation-card" onClick={() => onOpenExercise(easier.id)}>
                  <span className="variation-tag">
                    <ArrowDownRight size={13} /> Mais fácil
                  </span>
                  <span className="variation-body">
                    <span className="variation-thumb">
                      <ExerciseFigure figure={figureFor(easier.id)} name={easier.name} still captions={false} interactive={false} />
                    </span>
                    <strong>{easier.name}</strong>
                  </span>
                </button>
              )}
              {harder && (
                <button type="button" className="variation-card is-harder" onClick={() => onOpenExercise(harder.id)}>
                  <span className="variation-tag">
                    <ArrowUpRight size={13} /> Mais difícil
                  </span>
                  <span className="variation-body">
                    <span className="variation-thumb">
                      <ExerciseFigure figure={figureFor(harder.id)} name={harder.name} still captions={false} interactive={false} />
                    </span>
                    <strong>{harder.name}</strong>
                  </span>
                </button>
              )}
            </div>
            <p className="micro-note">
              <Check size={13} /> Só avance quando conseguir fazer todas as séries com técnica limpa e sem dor.
            </p>
          </section>
        )}
      </div>
    </Sheet>
  );
}
