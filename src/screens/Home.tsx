import { useMemo } from 'react';
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Check,
  ChevronRight,
  Clock,
  Dumbbell,
  Flame,
  History,
  Info,
  Layers,
  Minus,
  Play,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import { ExerciseFigure } from '../components/ExerciseFigure';
import { figureFor } from '../data/figures';
import { ProgressBar, Ring, SectionHeader } from '../components/ui';
import { EXERCISE_MAP } from '../data/exercises';
import { getNextSession, getPhaseForWeek } from '../lib/plan';
import {
  DIFFICULTY_LABELS,
  TIPS,
  WEEKDAYS_SHORT,
  addDays,
  dateKey,
  formatDateLong,
  formatDateShort,
  formatDuration,
  startOfWeek,
} from '../lib/labels';
import { levelInfo, streakInfo, totalSetsInLog, weekActivity } from '../lib/stats';
import { useAppStore } from '../lib/store';
import type { WorkoutLog } from '../types';
import type { Tab } from '../types-ui';

interface WeekTotals {
  workouts: number;
  sets: number;
  minutes: number;
  xp: number;
}

/** "2h25", "48 min": cabe nos indicadores compactos. */
function compactDuration(totalSeconds: number): string {
  const m = Math.round(totalSeconds / 60);
  if (m < 60) return `${m} min`;
  return `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}`;
}

function totalsBetween(logs: WorkoutLog[], from: Date, to: Date): WeekTotals {
  const inRange = logs.filter((l) => {
    const t = new Date(l.completedAt).getTime();
    return t >= from.getTime() && t < to.getTime();
  });
  return {
    workouts: inRange.length,
    sets: inRange.reduce((sum, l) => sum + totalSetsInLog(l), 0),
    minutes: Math.round(inRange.reduce((sum, l) => sum + l.durationSeconds, 0) / 60),
    xp: inRange.reduce((sum, l) => sum + l.xp, 0),
  };
}

/** Diferença real em relação à semana passada (sem inventar quando não há base de comparação). */
function Delta({ now, before }: { now: number; before: number }) {
  if (now === 0 && before === 0) return <span className="delta is-flat">sem dados</span>;
  const diff = now - before;
  if (diff === 0)
    return (
      <span className="delta is-flat">
        <Minus size={11} /> igual
      </span>
    );
  return (
    <span className={`delta ${diff > 0 ? 'is-up' : 'is-down'}`}>
      {diff > 0 ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
      {diff > 0 ? `+${diff}` : `−${Math.abs(diff)}`}
    </span>
  );
}

export function HomeScreen({
  onNavigate,
  onStart,
  onOpenExercise,
}: {
  onNavigate: (tab: Tab) => void;
  onStart: (sessionId: string) => void;
  onOpenExercise: (id: string) => void;
}) {
  const profile = useAppStore((s) => s.profile)!;
  const plan = useAppStore((s) => s.plan)!;
  const logs = useAppStore((s) => s.logs);
  const active = useAppStore((s) => s.activeWorkout);

  const now = new Date();
  const next = useMemo(() => getNextSession(plan, logs), [plan, logs]);
  const activeSession = active ? plan.sessions.find((s) => s.id === active.sessionId) : null;
  const totalXp = logs.reduce((sum, l) => sum + l.xp, 0);
  const level = levelInfo(totalXp);
  const streak = streakInfo(logs, now);
  const week = weekActivity(logs, now);
  const tip = TIPS[(logs.length + now.getDate()) % TIPS.length];
  const doneCount = plan.sessions.filter((s) => logs.some((l) => l.sessionId === s.id)).length;
  const planProgress = doneCount / Math.max(1, plan.sessions.length);
  const monday = startOfWeek(now);
  const todayKey = dateKey(now);
  const trainedToday = logs.some((l) => dateKey(new Date(l.completedAt)) === todayKey);
  const totalSeconds = logs.reduce((sum, l) => sum + l.durationSeconds, 0);
  const firstName = profile.name.split(' ')[0];

  const thisWeek = useMemo(() => totalsBetween(logs, monday, addDays(monday, 7)), [logs, monday.getTime()]); // eslint-disable-line react-hooks/exhaustive-deps
  const lastWeek = useMemo(() => totalsBetween(logs, addDays(monday, -7), monday), [logs, monday.getTime()]); // eslint-disable-line react-hooks/exhaustive-deps
  const recent = useMemo(
    () => [...logs].sort((a, b) => b.completedAt.localeCompare(a.completedAt)).slice(0, 3),
    [logs],
  );

  const heroSession = activeSession ?? next;
  const phase = heroSession ? getPhaseForWeek(plan, heroSession.week) : null;
  const heroMainCount = heroSession ? heroSession.items.filter((i) => i.block === 'principal').length : 0;

  const previewExercises = next
    ? next.items
        .filter((i) => i.block === 'principal')
        .slice(0, 3)
        .map((i) => ({ item: i, ex: EXERCISE_MAP[i.exerciseId] }))
        .filter((p) => p.ex)
    : [];

  const upcoming = next
    ? plan.sessions.filter((s) => s.id !== next.id && !logs.some((l) => l.sessionId === s.id)).slice(0, 3)
    : [];

  const weekMinutes = week.reduce((sum, d) => sum + d.minutes, 0);
  const weekTrainedDays = week.filter((d) => d.trained).length;

  const greeting = (() => {
    const h = now.getHours();
    if (h < 12) return 'Bom dia';
    if (h < 18) return 'Boa tarde';
    return 'Boa noite';
  })();
  const motto = activeSession
    ? 'Seu treino está esperando por você.'
    : streak.current > 1
      ? `${streak.current} dias seguidos. Não quebre a corrente.`
      : streak.trainedToday
        ? 'Treino de hoje feito. Bom trabalho!'
        : logs.length === 0
          ? 'Seu primeiro treino começa agora.'
          : 'Bora manter a constância hoje.';

  const heroId = activeSession ? 'agachamento' : next ? 'flexao' : 'pike-isometrico';

  return (
    <div className="screen home-screen">
      <header className="home-head">
        <div className="home-greeting">
          <div className="eyebrow">{formatDateLong(now)}</div>
          <h1>
            {greeting}, <span className="text-gradient">{firstName}</span>
          </h1>
          <p className="home-motto">{motto}</p>
        </div>
        <button type="button" className="avatar-chip" onClick={() => onNavigate('profile')} aria-label="Abrir perfil">
          <Ring progress={level.progress} size={52} stroke={4}>
            <span className="avatar-level">
              <small>Nv</small>
              {level.level}
            </span>
          </Ring>
        </button>
      </header>

      <section className={`hero-card dark-card ${activeSession ? 'is-live' : ''}`}>
        <div className="hero-top">
          <div className="hero-copy">
            {activeSession ? (
              <>
                <div className="hero-label">
                  <span className="live-dot" /> Treino em andamento
                </div>
                <h2>{activeSession.title}</h2>
                <p>{activeSession.emphasis}</p>
              </>
            ) : next ? (
              <>
                <div className="hero-label">
                  <span className="live-dot" /> {trainedToday ? 'Próximo treino' : 'Treino de hoje'}
                </div>
                <h2>{next.title}</h2>
                <p>{next.emphasis}</p>
              </>
            ) : (
              <>
                <div className="hero-label">
                  <Sparkles size={14} /> Plano concluído
                </div>
                <h2>Você completou o plano!</h2>
                <p>
                  Foram {doneCount} treinos em {plan.profile.weeks} semanas. Reconfigure o plano para continuar
                  evoluindo ou repita qualquer treino na aba Plano.
                </p>
              </>
            )}
          </div>
          <div className="hero-art">
            <div className="stage-glow" />
            <ExerciseFigure figure={figureFor(heroId)} name={EXERCISE_MAP[heroId].name} captions={false} />
          </div>
        </div>

        {heroSession && (
          <div className="hero-meta">
            {activeSession ? (
              <>
                <span>
                  <Clock size={14} /> {formatDuration(active?.elapsedSeconds ?? 0)}
                </span>
                <span>
                  <Check size={14} /> {active?.setsDone.length ?? 0} séries feitas
                </span>
              </>
            ) : (
              <>
                <span>
                  <Clock size={14} /> {heroSession.estimatedMinutes} min
                </span>
                <span>
                  <Layers size={14} /> {heroMainCount} exercícios
                </span>
                <span>
                  <Flame size={14} /> Semana {heroSession.week} de {plan.profile.weeks}
                </span>
              </>
            )}
          </div>
        )}

        {activeSession ? (
          <button type="button" className="btn btn-primary btn-lg btn-block hero-cta" onClick={() => onStart(activeSession.id)}>
            <Play size={19} fill="currentColor" /> Continuar treino
          </button>
        ) : next ? (
          <button type="button" className="btn btn-primary btn-lg btn-block hero-cta" onClick={() => onStart(next.id)}>
            <Play size={19} fill="currentColor" /> {trainedToday ? 'Treinar novamente' : 'Começar treino'}
          </button>
        ) : (
          <button type="button" className="btn btn-primary btn-lg btn-block hero-cta" onClick={() => onNavigate('plan')}>
            Ver meu plano <ArrowRight size={18} />
          </button>
        )}
      </section>

      <section className="card summary-card" aria-label="Resumo do progresso">
        <div className="summary-top">
          <div className="summary-ring">
            <Ring progress={planProgress} size={84} stroke={8}>
              <span className="summary-ring-value">
                <strong>{Math.round(planProgress * 100)}%</strong>
                <small>do plano</small>
              </span>
            </Ring>
          </div>
          <div className="summary-copy">
            <div className="eyebrow">{phase ? `Fase · ${phase.name}` : 'Seu plano'}</div>
            <h3>
              {doneCount} de {plan.sessions.length} treinos
            </h3>
            <p>
              {plan.profile.daysPerWeek}× por semana · {plan.profile.weeks} semanas
            </p>
          </div>
        </div>
        <div className="summary-metrics">
          <div>
            <Dumbbell size={15} />
            <strong>{logs.length}</strong>
            <span>{logs.length === 1 ? 'treino feito' : 'treinos feitos'}</span>
          </div>
          <div>
            <Flame size={15} />
            <strong>{streak.current}</strong>
            <span>{streak.current === 1 ? 'dia seguido' : 'dias seguidos'}</span>
          </div>
          <div>
            <Clock size={15} />
            <strong>{compactDuration(totalSeconds)}</strong>
            <span>de treino</span>
          </div>
        </div>
      </section>

      <section className="card week-card">
        <div className="card-head">
          <div>
            <div className="eyebrow">Sua semana</div>
            <h3>{weekMinutes > 0 ? `${weekMinutes} min de treino` : 'Comece a sua sequência'}</h3>
          </div>
          <button type="button" className="link-btn" onClick={() => onNavigate('progress')}>
            Progresso <ChevronRight size={16} />
          </button>
        </div>
        <div className="week-strip">
          {week.map((day, i) => {
            const isToday = dateKey(addDays(monday, i)) === todayKey;
            const isPlanned = plan.trainingDays.includes(i);
            return (
              <div
                key={day.label}
                className={`week-day ${day.trained ? 'is-trained' : ''} ${isToday ? 'is-today' : ''} ${isPlanned ? 'is-planned' : ''}`}
                title={isPlanned ? 'Dia de treino planejado' : 'Dia de descanso'}
              >
                <span>{day.label}</span>
                <em>{day.trained ? <Check size={15} strokeWidth={3} /> : isToday ? <span className="today-dot" /> : null}</em>
              </div>
            );
          })}
        </div>
        <div className="week-progress-copy">
          <span>
            {weekTrainedDays} {weekTrainedDays === 1 ? 'dia treinado' : 'dias treinados'} nesta semana
          </span>
          <strong>{plan.summary.weeklyVolumeLabel.split('•')[0].trim()} por semana</strong>
        </div>
      </section>

      <section className="card evolution-card">
        <div className="card-head">
          <div>
            <div className="eyebrow">Evolução</div>
            <h3>Esta semana × anterior</h3>
          </div>
          <span className="pill pill-accent-soft">
            <Zap size={12} /> {thisWeek.xp} XP
          </span>
        </div>
        <div className="evolution-grid">
          <div className="evo-cell">
            <span className="evo-label">Treinos</span>
            <strong>{thisWeek.workouts}</strong>
            <Delta now={thisWeek.workouts} before={lastWeek.workouts} />
          </div>
          <div className="evo-cell">
            <span className="evo-label">Séries</span>
            <strong>{thisWeek.sets}</strong>
            <Delta now={thisWeek.sets} before={lastWeek.sets} />
          </div>
          <div className="evo-cell">
            <span className="evo-label">Minutos</span>
            <strong>{thisWeek.minutes}</strong>
            <Delta now={thisWeek.minutes} before={lastWeek.minutes} />
          </div>
        </div>
        <div className="level-row">
          <div className="level-row-top">
            <span>
              <Trophy size={14} /> Nível {level.level} · {level.title}
            </span>
            <span className="muted">{Math.max(0, level.nextLevelXp - level.xp)} XP para o nível {level.level + 1}</span>
          </div>
          <ProgressBar value={level.progress} height={7} />
        </div>
      </section>

      {next && previewExercises.length > 0 && (
        <section className="home-section">
          <SectionHeader
            eyebrow="Prévia do treino"
            title="O que tem no treino"
            action={
              <button type="button" className="link-btn" onClick={() => onNavigate('plan')}>
                Ver plano <ChevronRight size={16} />
              </button>
            }
          />
          <div className="card compact-list">
            {previewExercises.map(({ item, ex }) => (
              <button type="button" key={ex.id} className="compact-row" onClick={() => onOpenExercise(ex.id)}>
                <span className="compact-thumb">
                  <ExerciseFigure figure={figureFor(ex.id)} name={ex.name} captions={false} interactive={false} />
                </span>
                <span className="compact-row-copy">
                  <strong>{ex.name}</strong>
                  <span className="compact-row-meta">
                    <span className="set-chip">
                      {item.sets} × {ex.unit === 'seconds' ? `${item.seconds ?? 30}s` : `${item.reps ?? 8}`}
                      {item.perSide ? ' /lado' : ''}
                    </span>
                    <span>{ex.muscles.slice(0, 2).join(' · ')}</span>
                  </span>
                </span>
                <ChevronRight size={18} className="muted" />
              </button>
            ))}
            <div className="compact-more">
              <Info size={15} /> O treino completo inclui aquecimento e alongamentos de finalização.
            </div>
          </div>
        </section>
      )}

      <section className="home-section">
        <SectionHeader
          eyebrow="Histórico"
          title="Últimos treinos"
          action={
            recent.length > 0 ? (
              <button type="button" className="link-btn" onClick={() => onNavigate('progress')}>
                Ver tudo <ChevronRight size={16} />
              </button>
            ) : undefined
          }
        />
        {recent.length > 0 ? (
          <div className="card recent-list">
            {recent.map((log) => (
              <div className="recent-row" key={log.id}>
                <span className="recent-icon">
                  <Check size={16} strokeWidth={3} />
                </span>
                <span className="recent-copy">
                  <strong>{log.title}</strong>
                  <span>
                    {formatDateShort(log.completedAt)} · {formatDuration(log.durationSeconds)} · {totalSetsInLog(log)} séries
                  </span>
                </span>
                <span className={`pill pill-diff-${log.difficulty}`}>{DIFFICULTY_LABELS[log.difficulty]}</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="card recent-empty">
            <History size={20} />
            <p>Seu histórico aparece aqui depois do primeiro treino concluído.</p>
          </div>
        )}
      </section>

      {upcoming.length > 0 && (
        <section className="home-section">
          <SectionHeader eyebrow="Continue a jornada" title="Depois deste" />
          <div className="upcoming-list">
            {upcoming.map((s) => (
              <button type="button" key={s.id} className="upcoming-card" onClick={() => onStart(s.id)}>
                <span className="upcoming-icon">
                  <CalendarDays size={19} />
                </span>
                <span className="upcoming-copy">
                  <strong>{s.title}</strong>
                  <span>
                    Semana {s.week} · {WEEKDAYS_SHORT[s.dayIndex]} · {s.estimatedMinutes} min
                  </span>
                </span>
                <ChevronRight size={18} className="muted" />
              </button>
            ))}
          </div>
        </section>
      )}

      <section className="tip-card">
        <span className="tip-icon">
          <Sparkles size={18} />
        </span>
        <div>
          <div className="eyebrow">Dica do dia</div>
          <p>{tip}</p>
        </div>
      </section>

      <p className="micro-note center">
        Nível {level.level} · {level.title} — {level.xp} XP acumulados
      </p>
    </div>
  );
}
