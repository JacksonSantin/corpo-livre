import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  CalendarDays,
  Dumbbell,
  Layers,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flame,
  Lock,
  Play,
  RefreshCw,
  Shield,
  Sparkles,
  Target,
  Zap,
} from 'lucide-react';
import { ExerciseFigure } from '../components/ExerciseFigure';
import { figureFor } from '../data/figures';
import { SectionHeader } from '../components/ui';
import { EXERCISE_MAP } from '../data/exercises';
import { getNextSession, getPhaseForWeek } from '../lib/plan';
import { WEEKDAYS_LONG, formatDateShort } from '../lib/labels';
import { useAppStore } from '../lib/store';
import type { PlanItem, PlanSession } from '../types';

function itemLabel(item: PlanItem): string {
  const ex = EXERCISE_MAP[item.exerciseId];
  if (!ex) return '';
  const target = ex.unit === 'seconds' ? `${item.seconds ?? 30}s` : `${item.reps ?? 8} reps`;
  return `${item.sets} × ${target}${item.perSide ? ' / lado' : ''}`;
}

const INTENSITY_LABELS = { 1: 'Leve', 2: 'Moderada', 3: 'Intensa' } as const;

function SessionCard({
  session,
  done,
  isNext,
  onStart,
  logs,
}: {
  session: PlanSession;
  done: boolean;
  isNext: boolean;
  onStart: (id: string) => void;
  logs: { sessionId: string; completedAt: string; durationSeconds: number; xp: number }[];
}) {
  const [open, setOpen] = useState(isNext);
  const log = [...logs].reverse().find((l) => l.sessionId === session.id);
  const mainItems = session.items.filter((i) => i.block === 'principal');
  const first = mainItems[0];
  const firstEx = first ? EXERCISE_MAP[first.exerciseId] : null;
  const mainCount = mainItems.length;
  const totalSets = session.items.reduce((sum, i) => sum + i.sets, 0);
  const muscles = Array.from(
    new Set(mainItems.flatMap((i) => EXERCISE_MAP[i.exerciseId]?.muscles ?? [])),
  ).slice(0, 3);
  return (
    <article
      className={`session-card ${done ? 'is-done' : ''} ${isNext ? 'is-next' : ''} ${session.isTest ? 'is-test' : ''}`}
      id={`session-${session.id}`}
    >
      <div className="session-main">
        <button
          type="button"
          className="session-toggle"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-label={`Ver exercícios de ${session.title}`}
        >
          <span className="session-day">
            {done ? <Check size={18} strokeWidth={3} /> : <strong>{WEEKDAYS_LONG[session.dayIndex].slice(0, 3)}</strong>}
            <span>{done ? WEEKDAYS_LONG[session.dayIndex].slice(0, 3) : `S${session.week}`}</span>
          </span>
          <span className="session-info">
            <span className="session-badges">
              {isNext && <span className="pill pill-accent">A seguir</span>}
              {done && (
                <span className="pill pill-done">
                  <Check size={12} /> Feito
                </span>
              )}
              {session.isDeload && <span className="pill pill-blue">Semana leve</span>}
              {session.isTest && (
                <span className="pill pill-orange">
                  <Target size={12} /> Teste
                </span>
              )}
              <span
                className={`intensity intensity-${session.intensity}`}
                aria-label={`Intensidade ${session.intensity} de 3`}
              >
                <span className="intensity-bars" aria-hidden="true">
                  {[1, 2, 3].map((n) => (
                    <i key={n} className={n <= session.intensity ? 'is-on' : ''} />
                  ))}
                </span>
                {INTENSITY_LABELS[session.intensity]}
              </span>
            </span>
            <strong className="session-title">{session.title}</strong>
            <span className="session-emphasis">{session.emphasis}</span>
            <span className="session-meta">
              <span>
                <Clock size={13} /> ~{session.estimatedMinutes} min
              </span>
              <span>
                <Layers size={13} /> {mainCount} exercícios
              </span>
              <span>
                <Dumbbell size={13} /> {totalSets} séries
              </span>
            </span>
            {muscles.length > 0 && (
              <span className="session-muscles">
                {muscles.map((m) => (
                  <em key={m}>{m}</em>
                ))}
              </span>
            )}
            {log && <span className="session-done-note">Concluído em {formatDateShort(log.completedAt)}</span>}
          </span>
          <ChevronDown size={18} className={`session-chevron ${open ? 'is-open' : ''}`} />
        </button>
        <div className="session-actions">
          {firstEx && (
            <div className="session-thumb" aria-hidden="true">
              <ExerciseFigure figure={figureFor(firstEx.id)} name={firstEx.name} still captions={false} interactive={false} />
            </div>
          )}
          <button
            type="button"
            className={`btn ${done ? 'btn-secondary' : isNext ? 'btn-primary' : 'btn-ghost'} btn-sm`}
            onClick={() => onStart(session.id)}
          >
            <Play size={15} fill="currentColor" /> {done ? 'Refazer' : 'Treinar'}
          </button>
        </div>
      </div>
      {open && (
        <div className="session-detail">
          {(['aquecimento', 'principal', 'finalizacao'] as const).map((block) => {
            const items = session.items.filter((i) => i.block === block);
            if (!items.length) return null;
            const titles = { aquecimento: 'Aquecimento', principal: 'Treino principal', finalizacao: 'Volta à calma' };
            return (
              <div className={`session-block block-${block}`} key={block}>
                <div className="eyebrow">
                  <span className="block-dot" /> {titles[block]}
                </div>
                <ul className="session-item-list">
                  {items.map((item) => {
                    const ex = EXERCISE_MAP[item.exerciseId];
                    if (!ex) return null;
                    return (
                      <li key={`${block}-${item.exerciseId}`}>
                        <span className="item-thumb" aria-hidden="true">
                          <ExerciseFigure figure={figureFor(ex.id)} name={ex.name} still captions={false} interactive={false} />
                        </span>
                        <div>
                          <strong>{ex.name}</strong>
                          <span>
                            <b className="item-sets">{itemLabel(item)}</b> · descanso {item.restSeconds}s
                            {item.note ? ` — ${item.note}` : ''}
                          </span>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
          {session.isTest && (
            <div className="notice">
              <Target size={18} />
              <p>
                Faça cada teste com a melhor técnica possível e registre o resultado. Compare com a sua autoavaliação
                inicial para ver o quanto evoluiu.
              </p>
            </div>
          )}
        </div>
      )}
    </article>
  );
}

export function PlanScreen({
  onStart,
  onReconfigure,
}: {
  onStart: (sessionId: string) => void;
  onReconfigure: () => void;
}) {
  const plan = useAppStore((s) => s.plan)!;
  const logs = useAppStore((s) => s.logs);
  const active = useAppStore((s) => s.activeWorkout);
  const doneIds = useMemo(() => new Set(logs.map((l) => l.sessionId)), [logs]);
  const next = useMemo(() => getNextSession(plan, logs), [plan, logs]);
  const weeks = useMemo(() => Array.from({ length: plan.profile.weeks }, (_, i) => i + 1), [plan.profile.weeks]);
  const [selectedWeek, setSelectedWeek] = useState(() => next?.week ?? 1);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (next) setSelectedWeek((w) => (logs.length === 0 ? next.week : w));
  }, [next?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const phase = getPhaseForWeek(plan, selectedWeek);
  const sessions = plan.sessions.filter((s) => s.week === selectedWeek);
  const doneCount = plan.sessions.filter((s) => doneIds.has(s.id)).length;
  const weekDoneCount = sessions.filter((s) => doneIds.has(s.id)).length;
  const phaseWeeks = weeks.filter((w) => w >= phase.startWeek && w <= phase.endWeek);
  const activeSession = active ? plan.sessions.find((s) => s.id === active.sessionId) : null;

  const jumpToWeek = (w: number) => {
    setSelectedWeek(w);
    requestAnimationFrame(() => {
      document.getElementById(`week-${w}`)?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    });
  };

  return (
    <div className="screen plan-screen">
      <header className="page-head">
        <div>
          <div className="eyebrow">Seu plano de {plan.profile.weeks} semanas</div>
          <h1>Plano</h1>
        </div>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onReconfigure}>
          <RefreshCw size={15} /> Reconfigurar
        </button>
      </header>

      <section className="plan-summary dark-card">
        <div className="plan-summary-top">
          <div>
            <div className="eyebrow">
              <Target size={14} /> {plan.summary.goalLabel}
            </div>
            <h2>{plan.profile.name.split(' ')[0]}, foco em {plan.summary.goalLabel.toLowerCase()}</h2>
            <p>{plan.summary.focusNote}</p>
          </div>
          <div className="plan-progress-ring">
            <RingBig value={doneCount / Math.max(1, plan.sessions.length)} />
          </div>
        </div>
        <div className="plan-summary-stats">
          <span>
            <Flame size={15} /> {plan.profile.daysPerWeek}× por semana
          </span>
          <span>
            <Clock size={15} /> {plan.profile.sessionMinutes} min por treino
          </span>
          <span>
            <Zap size={15} /> {doneCount}/{plan.summary.totalSessions} treinos
          </span>
        </div>
        {activeSession && (
          <button type="button" className="resume-banner" onClick={() => onStart(activeSession.id)}>
            <span className="live-dot" />
            <span>
              <strong>Treino em andamento:</strong> {activeSession.title}
            </span>
            <span className="resume-cta">
              Continuar <ChevronRight size={16} />
            </span>
          </button>
        )}
      </section>

      <section className="phase-block">
        <div className="eyebrow">Fases do plano</div>
        <div className="phase-track">
          {plan.phases.map((p, i) => {
            const isActive = selectedWeek >= p.startWeek && selectedWeek <= p.endWeek;
            const pSessions = plan.sessions.filter((s) => s.week >= p.startWeek && s.week <= p.endWeek);
            const pDone = pSessions.filter((s) => doneIds.has(s.id)).length;
            const pProgress = pDone / Math.max(1, pSessions.length);
            return (
              <button
                type="button"
                key={p.name}
                className={`phase-chip ${isActive ? 'is-active' : ''}`}
                onClick={() => jumpToWeek(p.startWeek)}
              >
                <span className="phase-num">{pProgress >= 1 ? <Check size={14} strokeWidth={3} /> : i + 1}</span>
                <span className="phase-copy">
                  <strong>{p.name}</strong>
                  <em>
                    Sem {p.startWeek}–{p.endWeek} · {pDone}/{pSessions.length}
                  </em>
                  <span className="phase-bar" aria-hidden="true">
                    <span style={{ width: `${Math.round(pProgress * 100)}%` }} />
                  </span>
                </span>
              </button>
            );
          })}
        </div>
        <div className="phase-current card">
          <div className="card-head">
            <div>
              <div className="eyebrow">Semana {selectedWeek}</div>
              <h3>{phase.name}</h3>
            </div>
            <span className="pill pill-accent-soft">
              <CalendarDays size={13} /> {phaseWeeks.length} semanas
            </span>
          </div>
          <p>{phase.description}</p>
          {plan.summary.deloadWeeks.length > 0 && (
            <div className="deload-note">
              <Shield size={15} /> Semanas de descarga planejadas: {plan.summary.deloadWeeks.join(', ')} — menos séries para
              recuperar e voltar mais forte.
            </div>
          )}
        </div>
      </section>

      <section className="weeks-section">
        <SectionHeader
          eyebrow="Navegue pelas semanas"
          title={`Semana ${selectedWeek}`}
          action={
            <span className="muted small">
              {weekDoneCount}/{sessions.length} feitos
            </span>
          }
        />
        <div className="weeks-scroller" ref={listRef}>
          {weeks.map((w) => {
            const wSessions = plan.sessions.filter((s) => s.id && s.week === w);
            const completed = wSessions.filter((s) => doneIds.has(s.id)).length;
            const isDeload = wSessions[0]?.isDeload;
            const isTestWeek = wSessions.some((s) => s.isTest);
            const hasNext = next?.week === w;
            return (
              <button
                type="button"
                key={w}
                id={`week-${w}`}
                className={`week-pill ${selectedWeek === w ? 'is-active' : ''} ${completed === wSessions.length ? 'is-done' : ''}`}
                onClick={() => setSelectedWeek(w)}
                aria-pressed={selectedWeek === w}
              >
                <span>Semana</span>
                <strong>{w}</strong>
                <em>
                  {completed === wSessions.length ? <Check size={12} /> : null}
                  {isDeload ? 'leve' : isTestWeek ? 'teste' : hasNext ? 'atual' : `${completed}/${wSessions.length}`}
                </em>
                <span className="week-pill-bar" aria-hidden="true">
                  <span style={{ width: `${Math.round((completed / Math.max(1, wSessions.length)) * 100)}%` }} />
                </span>
              </button>
            );
          })}
        </div>
        <div className="week-nav">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            disabled={selectedWeek <= 1}
            onClick={() => setSelectedWeek((w) => Math.max(1, w - 1))}
          >
            <ChevronLeft size={16} /> Anterior
          </button>
          <span className="muted small">
            {phase.name} · semana {selectedWeek - phase.startWeek + 1} de {phase.endWeek - phase.startWeek + 1}
          </span>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            disabled={selectedWeek >= plan.profile.weeks}
            onClick={() => setSelectedWeek((w) => Math.min(plan.profile.weeks, w + 1))}
          >
            Próxima <ChevronRight size={16} />
          </button>
        </div>
      </section>

      <div className="session-list">
        {sessions.map((session) => (
          <SessionCard
            key={session.id}
            session={session}
            done={doneIds.has(session.id)}
            isNext={next?.id === session.id}
            onStart={onStart}
            logs={logs}
          />
        ))}
      </div>

      {selectedWeek === plan.profile.weeks && sessions.some((s) => s.isTest) && (
        <div className="card test-callout">
          <div className="test-callout-icon">
            <Sparkles size={22} />
          </div>
          <div>
            <h3>Teste de evolução</h3>
            <p>
              No último treino do plano, você repete os movimentos-base e registra o máximo de repetições com qualidade.
              Compare com sua autoavaliação inicial para comemorar a evolução.
            </p>
          </div>
        </div>
      )}

      <section className="plan-faq card">
        <div className="eyebrow">Como aproveitar melhor</div>
        <ul className="faq-list">
          <li>
            <Activity size={17} />
            <span>
              <strong>Respeite os descansos.</strong> Eles controlam a intensidade: mais curtos para fôlego, mais longos
              para força.
            </span>
          </li>
          <li>
            <Lock size={17} />
            <span>
              <strong>Semana leve não é recuo.</strong> É planejada para o corpo assimilar o treino e reduzir o risco de
              lesões.
            </span>
          </li>
          <li>
            <Flame size={17} />
            <span>
              <strong>Faltou um dia?</strong> Não pule semanas: faça o treino pendente no próximo dia livre e siga o
              plano.
            </span>
          </li>
        </ul>
      </section>
    </div>
  );
}

function RingBig({ value }: { value: number }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  const clamped = Math.min(1, Math.max(0, value));
  const pct = Math.round(clamped * 100);
  return (
    <div className="ring-big">
      <svg viewBox="0 0 88 88" width="88" height="88" aria-hidden="true">
        <defs>
          <linearGradient id="plan-ring-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ff9a52" />
            <stop offset="55%" stopColor="#ff6b3d" />
            <stop offset="100%" stopColor="#ff4566" />
          </linearGradient>
        </defs>
        <circle cx="44" cy="44" r={r} fill="none" stroke="var(--ring-track)" strokeWidth="8" />
        <circle
          className="ring-big-arc"
          cx="44"
          cy="44"
          r={r}
          fill="none"
          stroke="url(#plan-ring-grad)"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - clamped)}
          transform="rotate(-90 44 44)"
        />
      </svg>
      <div>
        <strong>{pct}%</strong>
        <span>feito</span>
      </div>
    </div>
  );
}
