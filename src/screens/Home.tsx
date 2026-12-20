import { useMemo } from 'react';
import {
  ArrowRight,
  CalendarDays,
  Check,
  ChevronRight,
  Clock,
  Flame,
  Info,
  Play,
  Sparkles,
  Target,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { Humanoid } from '../components/Humanoid';
import { ProgressBar, Ring, SectionHeader, StatTile } from '../components/ui';
import { EXERCISE_MAP } from '../data/exercises';
import { getNextSession } from '../lib/plan';
import {
  TIPS,
  WEEKDAYS_SHORT,
  formatDateLong,
  formatDuration,
  startOfWeek,
  addDays,
  dateKey,
} from '../lib/labels';
import { levelInfo, streakInfo, weekActivity, weeklyXp } from '../lib/stats';
import { useAppStore } from '../lib/store';
import type { Tab } from '../types-ui';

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
  const level = levelInfo(logs.reduce((sum, l) => sum + l.xp, 0));
  const streak = streakInfo(logs, now);
  const week = weekActivity(logs, now);
  const xpWeek = weeklyXp(logs);
  const totalSets = logs.reduce((sum, l) => sum + l.exercises.reduce((a, e) => a + e.sets.length, 0), 0);
  const tip = TIPS[(logs.length + now.getDate()) % TIPS.length];
  const doneCount = plan.sessions.filter((s) => logs.some((l) => l.sessionId === s.id)).length;
  const monday = startOfWeek(now);
  const todayKey = dateKey(now);
  const trainedToday = logs.some((l) => dateKey(new Date(l.completedAt)) === todayKey);

  const previewExercises = next
    ? next.items
        .filter((i) => i.block === 'principal')
        .slice(0, 3)
        .map((i) => ({ item: i, ex: EXERCISE_MAP[i.exerciseId] }))
        .filter((p) => p.ex)
    : [];

  const upcoming = next
    ? plan.sessions
        .filter((s) => s.id !== next.id && !logs.some((l) => l.sessionId === s.id))
        .slice(0, 3)
    : [];

  const weekMinutes = week.reduce((sum, d) => sum + d.minutes, 0);

  return (
    <div className="screen home-screen">
      <header className="home-head">
        <div>
          <div className="eyebrow">{formatDateLong(now)}</div>
          <h1>
            Olá, <span className="text-accent">{profile.name.split(' ')[0]}</span>
          </h1>
        </div>
        <button type="button" className="avatar-chip" onClick={() => onNavigate('profile')} aria-label="Abrir perfil">
          <Ring progress={level.progress} size={46} stroke={4}>
            <span>{level.level}</span>
          </Ring>
        </button>
      </header>

      <section className="hero-card dark-card">
        <div className="hero-copy">
          {activeSession ? (
            <>
              <div className="eyebrow">
                <span className="live-dot" /> Treino em andamento
              </div>
              <h2>{activeSession.title}</h2>
              <p>{activeSession.emphasis}</p>
              <div className="hero-meta">
                <span>
                  <Clock size={15} /> {formatDuration(active?.elapsedSeconds ?? 0)}
                </span>
                <span>
                  <Check size={15} /> {active?.setsDone.length ?? 0} séries feitas
                </span>
              </div>
              <button type="button" className="btn btn-primary btn-lg" onClick={() => onStart(activeSession.id)}>
                <Play size={19} fill="currentColor" /> Continuar treino
              </button>
            </>
          ) : next ? (
            <>
              <div className="eyebrow">
                <span className="live-dot" /> {trainedToday ? 'Próximo treino' : 'Treino de hoje'}
              </div>
              <h2>{next.title}</h2>
              <p>{next.emphasis}</p>
              <div className="hero-meta">
                <span>
                  <Clock size={15} /> {next.estimatedMinutes} min
                </span>
                <span>
                  <Flame size={15} /> Semana {next.week} de {plan.profile.weeks}
                </span>
              </div>
              <button type="button" className="btn btn-primary btn-lg" onClick={() => onStart(next.id)}>
                <Play size={19} fill="currentColor" /> {trainedToday ? 'Treinar novamente' : 'Começar treino'}
              </button>
            </>
          ) : (
            <>
              <div className="eyebrow">
                <Sparkles size={14} /> Plano concluído
              </div>
              <h2>Você completou o plano!</h2>
              <p>
                Foram {doneCount} treinos em {plan.profile.weeks} semanas. Reconfigure o plano para continuar evoluindo ou
                repita qualquer treino na aba Plano.
              </p>
              <button type="button" className="btn btn-primary btn-lg" onClick={() => onNavigate('plan')}>
                Ver meu plano <ArrowRight size={18} />
              </button>
            </>
          )}
        </div>
        <div className="hero-art">
          <div className="stage-glow" />
          <Humanoid
            animation={activeSession ? 'squat' : next?.isTest ? 'pushup' : next ? 'pushup' : 'handstand'}
            label="Boneco animado do próximo exercício"
          />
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
            return (
              <div key={day.label} className={`week-day ${day.trained ? 'is-trained' : ''} ${isToday ? 'is-today' : ''}`}>
                <span>{day.label}</span>
                <em>{day.trained ? <Check size={15} /> : isToday ? <span className="today-dot" /> : null}</em>
              </div>
            );
          })}
        </div>
        <div className="week-progress-copy">
          <span>
            {logs.length} treinos concluídos · {totalSets} séries
          </span>
          <strong>{plan.summary.weeklyVolumeLabel.split('•')[0].trim()} por semana</strong>
        </div>
      </section>

      <section className="stat-grid">
        <StatTile
          icon={<Flame size={19} />}
          label="Sequência atual"
          value={`${streak.current} ${streak.current === 1 ? 'dia' : 'dias'}`}
          hint={streak.current > 0 ? `Recorde: ${streak.best} dias` : 'Treine hoje para começar'}
          tone="orange"
        />
        <StatTile
          icon={<Zap size={19} />}
          label="XP nesta semana"
          value={`${xpWeek} XP`}
          hint={`Nível ${level.level} · ${level.title}`}
        />
        <StatTile
          icon={<Target size={19} />}
          label="Treinos do plano"
          value={`${doneCount}/${plan.sessions.length}`}
          hint={`${Math.round((doneCount / Math.max(1, plan.sessions.length)) * 100)}% concluído`}
          tone="blue"
        />
        <StatTile
          icon={<TrendingUp size={19} />}
          label="Próximo nível"
          value={`${Math.max(0, level.nextLevelXp - level.xp)} XP`}
          hint={`${Math.round(level.progress * 100)}% até o nível ${level.level + 1}`}
          tone="pink"
        />
      </section>

      {next && previewExercises.length > 0 && (
        <section className="home-section">
          <SectionHeader
            eyebrow="Aquecimento + principal + finalização"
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
                  <Humanoid animation={ex.animation} label={`Demonstração de ${ex.name}`} />
                </span>
                <span className="compact-row-copy">
                  <strong>{ex.name}</strong>
                  <span>
                    {item.sets} séries · {ex.unit === 'seconds' ? `${item.seconds ?? 30}s` : `${item.reps ?? 8} reps`}
                    {item.perSide ? ' por lado' : ''}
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

      <ProgressBar value={level.progress} />
      <p className="micro-note center">
        Nível {level.level} · {level.title} — {level.xp} XP acumulados
      </p>
    </div>
  );
}
