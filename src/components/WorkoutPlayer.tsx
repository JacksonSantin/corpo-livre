import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Flame,
  Hand,
  Info,
  Laugh,
  Minus,
  Pause,
  Play,
  Plus,
  SkipForward,
  Sparkles,
  Star,
  Target,
  X,
  Zap,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { ExerciseFigure } from './ExerciseFigure';
import { Ring, Sheet } from './ui';
import { EXERCISE_MAP } from '../data/exercises';
import { figureFor } from '../data/figures';
import { formatMinutes } from '../lib/labels';
import { hapticTap, playCue } from '../lib/native';
import { workoutCalories, workoutXp } from '../lib/stats';
import { useAppStore } from '../lib/store';
import type { Difficulty, DoneSet, PlanSession, PlanItem, WorkoutLog } from '../types';

/** Gradiente brasa usado nos anéis (referenciado por url(#player-ember)). */
function PlayerDefs() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="player-ember" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ff9a52" />
          <stop offset="50%" stopColor="#ff6b3d" />
          <stop offset="100%" stopColor="#ff4566" />
        </linearGradient>
        <linearGradient id="player-mint" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#5af0bd" />
          <stop offset="100%" stopColor="#22c993" />
        </linearGradient>
      </defs>
    </svg>
  );
}

const BLOCK_LABEL = { aquecimento: 'Aquecimento', principal: 'Treino principal', finalizacao: 'Volta à calma' } as const;

function groupSets(session: PlanSession, sets: DoneSet[]) {
  const used = new Set<string>();
  const grouped: { exerciseId: string; sets: { reps?: number; seconds?: number }[] }[] = [];
  for (const item of session.items) {
    if (used.has(item.exerciseId)) continue;
    const own = sets
      .filter((s) => s.exerciseId === item.exerciseId)
      .map((s) => (s.reps !== undefined ? { reps: s.reps } : { seconds: s.seconds ?? 0 }));
    if (own.length) {
      grouped.push({ exerciseId: item.exerciseId, sets: own });
      used.add(item.exerciseId);
    }
  }
  return grouped;
}

export function WorkoutPlayer({
  onExit,
  onOpenExercise,
}: {
  onExit: (saved?: boolean) => void;
  onOpenExercise: (id: string) => void;
}) {
  const active = useAppStore((s) => s.activeWorkout);
  const plan = useAppStore((s) => s.plan)!;
  const settings = useAppStore((s) => s.settings);
  const saveWorkout = useAppStore((s) => s.saveWorkout);
  const updateActive = useAppStore((s) => s.updateActiveWorkout);
  const clearActive = useAppStore((s) => s.clearActiveWorkout);

  const session = useMemo(
    () => (active ? plan.sessions.find((s) => s.id === active.sessionId) ?? null : null),
    [active?.sessionId, plan.sessions], // eslint-disable-line react-hooks/exhaustive-deps
  );

  const [elapsed, setElapsed] = useState(active?.elapsedSeconds ?? 0);
  const elapsedRef = useRef(active?.elapsedSeconds ?? 0);
  const [workElapsed, setWorkElapsed] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reps, setReps] = useState(0);
  const [rest, setRest] = useState<{ remaining: number; total: number } | null>(null);
  const [finishing, setFinishing] = useState(!!active?.saved);
  const [saved, setSaved] = useState(!!active?.saved);
  const [difficulty, setDifficulty] = useState<Difficulty>('na-medida');
  const [note, setNote] = useState('');
  const [showExit, setShowExit] = useState(false);
  const [finalSetResult, setFinalSetResult] = useState<DoneSet[] | null>(active?.saved ? active.setsDone : null);
  const [lastDone, setLastDone] = useState<{ n: number; of: number } | null>(null);
  const busyRef = useRef(false);
  const firedRestCue = useRef<number>(-1);

  const totalSetsPlanned = useMemo(
    () => (session ? session.items.reduce((sum, i) => sum + i.sets, 0) : 0),
    [session],
  );
  const itemIndex = active?.itemIndex ?? 0;
  const items = session?.items ?? [];
  const currentItem: PlanItem | undefined = items[itemIndex];
  const currentEx = currentItem ? EXERCISE_MAP[currentItem.exerciseId] : undefined;
  const nextItem = items[itemIndex + 1];
  const setsDone = active?.setsDone ?? [];
  const itemSetsDone = currentItem ? setsDone.filter((s) => s.exerciseId === currentItem.exerciseId).length : 0;
  /** Ao voltar para um exercício já concluído, não registra séries além do planejado. */
  const itemComplete = !!currentItem && itemSetsDone >= currentItem.sets;
  const targetSeconds = currentItem?.seconds ?? (currentEx?.unit === 'seconds' ? 30 : 0);
  const plannedReps = currentItem?.reps ?? 8;
  const secondsLeft = Math.max(0, targetSeconds - workElapsed);

  // Reinicia o estado local ao trocar de exercício.
  useEffect(() => {
    setWorkElapsed(0);
    setPaused(false);
    setReps(items[itemIndex]?.reps ?? 8);
    busyRef.current = false;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [itemIndex, active?.sessionId]);

  // Se o treino terminar (índice além do último item), encerra.
  useEffect(() => {
    if (!session || !active) return;
    if (itemIndex >= session.items.length && !finishing && !saved) {
      if (setsDone.length === 0) {
        clearActive();
        onExit();
      } else {
        setFinalSetResult(setsDone);
        setFinishing(true);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [itemIndex, session, active, finishing, saved]);

  // Cronômetro geral do treino.
  useEffect(() => {
    if (finishing || saved) return;
    const id = window.setInterval(() => {
      elapsedRef.current += 1;
      setElapsed(elapsedRef.current);
    }, 1000);
    return () => window.clearInterval(id);
  }, [finishing, saved]);

  // Salva o tempo decorrido periodicamente e ao desmontar.
  useEffect(() => {
    return () => {
      const state = useAppStore.getState();
      if (state.activeWorkout) state.updateActiveWorkout({ elapsedSeconds: elapsedRef.current });
    };
  }, []);

  // Cronômetro da série atual (contagem regressiva para exercícios de tempo).
  // O ref permite pausar sem recriar o intervalo a cada mudança.
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  useEffect(() => {
    if (finishing || saved || rest || !currentItem || !currentEx || itemComplete) return;
    const id = window.setInterval(() => {
      if (pausedRef.current) return;
      setWorkElapsed((w) => (currentEx.unit === 'seconds' ? Math.min(targetSeconds, w + 1) : w + 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [finishing, saved, rest, currentEx, targetSeconds, itemIndex, itemComplete]);

  // Timer de descanso.
  const restTotal = rest?.total ?? 0;
  useEffect(() => {
    if (!rest) return;
    const id = window.setInterval(() => {
      setRest((r) => (r ? { ...r, remaining: Math.max(0, r.remaining - 1) } : null));
    }, 1000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [restTotal]);

  useEffect(() => {
    if (!rest) {
      firedRestCue.current = -1;
      return;
    }
    if (rest.remaining === 0) {
      playCue('go', settings.sound);
      void hapticTap(settings.haptics, 'medium');
      setRest(null);
    } else if (rest.remaining <= 3 && firedRestCue.current !== rest.remaining) {
      firedRestCue.current = rest.remaining;
      playCue('tick', settings.sound);
    }
  }, [rest, settings.sound, settings.haptics]);

  const openFinish = useCallback(
    (sets: DoneSet[]) => {
      if (sets.length === 0) {
        clearActive();
        onExit();
        return;
      }
      setRest(null);
      setFinalSetResult(sets);
      setFinishing(true);
      setSaved(false);
    },
    [clearActive, onExit],
  );

  const performSet = useCallback(
    (autoSeconds?: number) => {
      if (!active || !session || !currentItem || !currentEx || rest || finishing || saved) return;
      if (itemSetsDone >= currentItem.sets) return;
      if (busyRef.current) return;
      busyRef.current = true;
      window.setTimeout(() => {
        busyRef.current = false;
      }, 320);

      const result: DoneSet =
        currentEx.unit === 'seconds'
          ? {
              exerciseId: currentEx.id,
              seconds: Math.max(
                1,
                Math.min(targetSeconds, Math.round(autoSeconds ?? Math.max(1, workElapsed))),
              ),
            }
          : { exerciseId: currentEx.id, reps: Math.max(1, reps) };

      const nextSets = [...active.setsDone, result];
      const finishedItem = itemSetsDone + 1 >= currentItem.sets;
      const nextIndex = finishedItem ? itemIndex + 1 : itemIndex;

      updateActive({ setsDone: nextSets, itemIndex: nextIndex, elapsedSeconds: elapsedRef.current });
      setLastDone({ n: itemSetsDone + 1, of: currentItem.sets });
      // A próxima série começa do zero; sem isto ela já nasce "completa" e pula para o descanso.
      setWorkElapsed(0);
      setPaused(false);
      playCue('done', settings.sound);
      void hapticTap(settings.haptics, 'medium');

      if (finishedItem && nextIndex >= session.items.length) {
        openFinish(nextSets);
        return;
      }
      setRest({ remaining: currentItem.restSeconds, total: currentItem.restSeconds });
    },
    [
      active,
      session,
      currentItem,
      currentEx,
      rest,
      finishing,
      saved,
      targetSeconds,
      workElapsed,
      reps,
      itemSetsDone,
      itemIndex,
      updateActive,
      settings.sound,
      settings.haptics,
      openFinish,
    ],
  );

  // Conclui automaticamente exercícios por tempo ao zerar.
  useEffect(() => {
    if (finishing || saved || rest || paused || itemComplete || !currentEx || currentEx.unit !== 'seconds') return;
    if (targetSeconds > 0 && workElapsed >= targetSeconds) {
      const id = window.setTimeout(() => performSet(targetSeconds), 420);
      return () => window.clearTimeout(id);
    }
  }, [workElapsed, targetSeconds, finishing, saved, rest, paused, itemComplete, currentEx, performSet]);

  const skipExercise = () => {
    if (!active || !session || finishing || saved) return;
    const nextIndex = itemIndex + 1;
    const passed = Array.from(new Set([...(active.passed ?? []), itemIndex]));
    updateActive({ itemIndex: nextIndex, passed, elapsedSeconds: elapsedRef.current });
    setRest(null);
    playCue('tap', settings.sound);
    if (nextIndex >= session.items.length) {
      openFinish(active.setsDone);
    }
  };

  /** Volta ao exercício anterior. As séries já registradas continuam valendo. */
  const goBack = () => {
    if (!active || !session || finishing || saved || itemIndex <= 0) return;
    updateActive({ itemIndex: itemIndex - 1, elapsedSeconds: elapsedRef.current });
    setRest(null);
    playCue('tap', settings.sound);
  };

  /** Segue para o próximo exercício a partir de um exercício já concluído (sem marcá-lo como pulado). */
  const goNext = () => {
    if (!active || !session || finishing || saved) return;
    const nextIndex = itemIndex + 1;
    updateActive({ itemIndex: nextIndex, elapsedSeconds: elapsedRef.current });
    playCue('tap', settings.sound);
    if (nextIndex >= session.items.length) openFinish(active.setsDone);
  };

  const requestExit = () => {
    const state = useAppStore.getState();
    if (state.activeWorkout) {
      state.updateActiveWorkout({
        elapsedSeconds: elapsedRef.current,
        setsDone: active?.setsDone,
        itemIndex: itemIndex,
      });
    }
    setShowExit(false);
    onExit(false);
  };

  const adjustRest = (delta: number) => {
    setRest((r) => (r ? { ...r, remaining: Math.max(0, r.remaining + delta), total: Math.max(1, r.total + delta) } : r));
  };

  const skipRest = () => {
    setRest(null);
    playCue('tap', settings.sound);
  };

  const finalLog = useMemo<WorkoutLog | null>(() => {
    if (!session || !finalSetResult) return null;
    const grouped = groupSets(session, finalSetResult);
    const calories = workoutCalories(plan, session.id, grouped, plan.profile.weightKg);
    return {
      id: `log-${Date.now()}`,
      sessionId: session.id,
      week: session.week,
      dayIndex: session.dayIndex,
      title: session.title,
      completedAt: new Date().toISOString(),
      durationSeconds: Math.max(30, elapsedRef.current),
      exercises: grouped,
      difficulty,
      xp: workoutXp(finalSetResult.length, difficulty),
      estimatedCalories: calories,
      note: note.trim() || undefined,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, finalSetResult, difficulty, note, plan]);

  const celebrate = () => {
    if (settings.reducedMotion) return;
    const base = { spread: 70, ticks: 160, gravity: 0.9, scalar: 1, colors: ['#FF9A52', '#FF6B3D', '#FF4566', '#8F80FF', '#3EE3A8', '#ffffff'] };
    confetti({ ...base, particleCount: 90, origin: { x: 0.2, y: 0.7 }, angle: 60 });
    confetti({ ...base, particleCount: 90, origin: { x: 0.8, y: 0.7 }, angle: 120 });
    window.setTimeout(() => confetti({ ...base, particleCount: 60, origin: { x: 0.5, y: 0.4 }, spread: 100, startVelocity: 34 }), 220);
  };

  const confirmSave = () => {
    if (!finalLog) return;
    const log = { ...finalLog, id: `log-${Date.now()}`, completedAt: new Date().toISOString(), xp: workoutXp(finalSetResult?.length ?? 0, difficulty) };
    saveWorkout(log);
    setSaved(true);
    playCue('done', settings.sound);
    void hapticTap(settings.haptics, 'heavy');
    celebrate();
  };

  if (!active || !session) return null;

  const diffPct = Math.min(1, setsDone.length / Math.max(1, totalSetsPlanned));
  const progressPct = Math.round(diffPct * 100);
  const nextItemForRest = items[Math.min(itemIndex, items.length - 1)];
  const blockCount = items.filter((i) => i.block === currentItem?.block).length;
  const blockPos = currentItem ? items.filter((i) => i.block === currentItem.block).indexOf(currentItem) + 1 : 0;
  const firstName = plan.profile.name.split(' ')[0];

  // ───────────── TELA DE RESUMO / SALVO ─────────────
  if (finishing) {
    const savedLog = finalLog;
    const grouped = finalSetResult ? groupSets(session, finalSetResult) : [];
    const totalVolume = grouped.reduce((sum, g) => sum + g.sets.length, 0);
    const totalXp = workoutXp(finalSetResult?.length ?? 0, difficulty);
    const calories = savedLog?.estimatedCalories ?? 0;
    const finishPct = Math.round(Math.min(1, totalVolume / Math.max(1, totalSetsPlanned)) * 100);

    if (saved) {
      return (
        <div className="player player-celebration" key="saved">
          <div className="saved-screen">
            <div className="saved-burst" aria-hidden="true">
              <span className="saved-ring saved-ring-1" />
              <span className="saved-ring saved-ring-2" />
              <div className="saved-check">
                <Check size={44} strokeWidth={3} />
              </div>
            </div>
            <div className="eyebrow saved-eyebrow">
              <Sparkles size={14} /> Treino concluído
            </div>
            <h1>Mandou bem, {firstName}!</h1>
            <p>Mais um treino no bolso e um passo a mais rumo ao seu objetivo.</p>
            <div className="saved-stats">
              <div className="saved-stat tone-accent">
                <Zap size={18} />
                <strong>+{savedLog?.xp ?? totalXp} XP</strong>
                <span>experiência</span>
              </div>
              <div className="saved-stat tone-amber">
                <Flame size={18} />
                <strong>{calories} kcal</strong>
                <span>estimativa</span>
              </div>
              <div className="saved-stat tone-indigo">
                <Clock size={18} />
                <strong>{formatMinutes(Math.max(30, elapsedRef.current))}</strong>
                <span>de treino</span>
              </div>
              <div className="saved-stat tone-mint">
                <CheckCircle2 size={18} />
                <strong>
                  {totalVolume} {totalVolume === 1 ? 'série' : 'séries'}
                </strong>
                <span>{totalVolume === 1 ? 'concluída' : 'concluídas'}</span>
              </div>
            </div>
            <div className="saved-phrase">
              <Star size={16} />
              <span>
                {session.isTest
                  ? 'Teste registrado! Compare seus números com a autoavaliação inicial no seu perfil.'
                  : 'Seu histórico, XP e recordes já foram atualizados na aba Progresso.'}
              </span>
            </div>
            <button
              type="button"
              className="btn btn-primary btn-lg btn-block"
              onClick={() => {
                clearActive();
                onExit(true);
              }}
            >
              Voltar ao início <ChevronRight size={20} />
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className="player player-finish" key="finish">
        <PlayerDefs />
        <header className="player-head">
          <button type="button" className="icon-btn" onClick={() => { setFinishing(false); setFinalSetResult(null); }} aria-label="Voltar ao treino">
            <ArrowLeft size={20} />
          </button>
          <div className="player-head-copy">
            <strong>Encerrar treino</strong>
            <span>{session.title}</span>
          </div>
          <button type="button" className="icon-btn" onClick={requestExit} aria-label="Sair do treino">
            <X size={20} />
          </button>
        </header>
        <div className="player-scroll finish-scroll">
          <div className="finish-hero dark-card">
            <Ring progress={finishPct / 100} size={112} stroke={9} color="url(#player-ember)" className="finish-ring">
              <div className="finish-ring-value">
                <strong>{finishPct}%</strong>
                <span>do volume</span>
              </div>
            </Ring>
            <div className="finish-hero-copy">
              <h1>{session.isTest ? 'Teste concluído!' : 'Treino concluído!'}</h1>
              <p>{session.isTest ? 'Registre como foi o esforço e salve seus resultados.' : 'Você chegou até aqui. Registre como foi e salve seu progresso.'}</p>
            </div>
          </div>
          <div className="finish-stats">
            <div>
              <CheckCircle2 size={16} />
              <strong>{totalVolume}</strong>
              <span>de {totalSetsPlanned} séries</span>
            </div>
            <div>
              <Clock size={16} />
              <strong>{formatMinutes(Math.max(30, elapsedRef.current))}</strong>
              <span>de treino</span>
            </div>
            <div>
              <Flame size={16} />
              <strong>{calories}</strong>
              <span>kcal estimadas</span>
            </div>
          </div>

          <section className="finish-section">
            <h3>Como foi o treino para você?</h3>
            <div className="difficulty-grid">
              {(
                [
                  { id: 'leve', title: 'Foi leve', desc: 'Consigo aumentar o desafio', Icon: Laugh },
                  { id: 'na-medida', title: 'Na medida', desc: 'Esforço ideal', Icon: Target },
                  { id: 'pesado', title: 'Foi pesado', desc: 'Quase no limite', Icon: Flame },
                ] as { id: Difficulty; title: string; desc: string; Icon: typeof Laugh }[]
              ).map((option) => (
                <button
                  key={option.id}
                  type="button"
                  className={`difficulty-card diff-${option.id} ${difficulty === option.id ? 'is-active' : ''}`}
                  onClick={() => setDifficulty(option.id)}
                  aria-pressed={difficulty === option.id}
                >
                  <span className="difficulty-emoji" aria-hidden="true">
                    <option.Icon size={22} strokeWidth={2.1} />
                  </span>
                  <strong>{option.title}</strong>
                  <span>{option.desc}</span>
                </button>
              ))}
            </div>
          </section>

          <section className="finish-section">
            <h3>Anotação rápida <span className="muted small">(opcional)</span></h3>
            <textarea
              className="note-area"
              rows={3}
              maxLength={240}
              placeholder="Ex.: última série difícil, joelho ok, aumentar repetições…"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </section>

          <div className="notice notice-soft">
            <Info size={18} />
            <p>
              {difficulty === 'leve'
                ? 'Na próxima, tente somar 1 a 2 repetições ou reduzir o descanso. Seu plano já considera a progressão semanal.'
                : difficulty === 'pesado'
                  ? 'Tudo bem ir no limite de vez em quando. Priorize sono, água e proteína, e respeite o próximo descanso.'
                  : 'Ótimo! Esforço na medida certa é o que sustenta a consistência semana após semana.'}
            </p>
          </div>

          <div className="finish-xp-preview">
            <span className="finish-xp-icon">
              <Zap size={18} />
            </span>
            <span>Você vai ganhar</span>
            <strong key={totalXp}>+{totalXp} XP</strong>
          </div>

          <div className="finish-actions">
            <button type="button" className="btn btn-primary btn-lg btn-block" onClick={confirmSave}>
              <Check size={20} /> Salvar treino
            </button>
            {itemIndex < session.items.length && (
              <button type="button" className="btn btn-ghost btn-block" onClick={() => { setFinishing(false); setFinalSetResult(null); }}>
                Continuar treinando
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ───────────── DESCANSO ─────────────
  if (rest && currentEx) {
    const restPct = rest.total > 0 ? rest.remaining / rest.total : 0;
    const nextEx = EXERCISE_MAP[nextItemForRest.exerciseId] ?? currentEx;
    const ending = rest.remaining <= 3;
    return (
      <div className="player player-rest" key="rest">
        <PlayerDefs />
        <header className="player-head">
          <button type="button" className="icon-btn" onClick={requestExit} aria-label="Sair do treino">
            <X size={20} />
          </button>
          <div className="player-head-copy">
            <strong>Descanso</strong>
            <span>{session.title}</span>
          </div>
          <span className="player-elapsed">
            <Clock size={15} /> {formatMinutes(elapsed)}
          </span>
        </header>
        <div className="player-progress">
          <div className="progress-track" style={{ height: 5 }}>
            <div className="progress-fill tone-accent" style={{ width: `${progressPct}%` }} />
          </div>
        </div>
        <div className="rest-body">
          {lastDone && (
            <div className="set-done-badge" key={setsDone.length} role="status">
              <span className="set-done-check">
                <Check size={15} strokeWidth={3} />
              </span>
              Série {lastDone.n} de {lastDone.of} concluída
            </div>
          )}
          <div className={`rest-ring-wrap ${ending ? 'is-ending' : ''}`}>
            <span className="rest-halo" aria-hidden="true" />
            <Ring progress={restPct} size={236} stroke={12} color="url(#player-ember)">
              <div className="rest-time">
                <span className="rest-label">Respire fundo</span>
                <strong>{formatMinutes(rest.remaining)}</strong>
                <span>de descanso</span>
              </div>
            </Ring>
          </div>
          <div className="rest-adjust">
            <button type="button" className="btn btn-secondary" onClick={() => adjustRest(-15)} aria-label="Diminuir 15 segundos">
              <Minus size={18} /> 15s
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => adjustRest(15)} aria-label="Adicionar 15 segundos">
              <Plus size={18} /> 15s
            </button>
          </div>
          <div className="rest-next card">
            <div className="rest-next-art">
              <ExerciseFigure figure={figureFor(nextEx.id)} name={nextEx.name} captions={false} interactive={false} />
            </div>
            <div className="rest-next-copy">
              <span className="rest-next-label">A seguir</span>
              <strong>{nextEx.name}</strong>
              <span>
                {itemIndex === session.items.indexOf(nextItemForRest)
                  ? `${itemSetsDone + 1}ª de ${nextItemForRest.sets} séries · ${
                      nextItemForRest.seconds ? `${nextItemForRest.seconds}s` : `${nextItemForRest.reps} reps`
                    }`
                  : 'Próximo exercício'}
                {nextItemForRest.perSide ? ' por lado' : ''}
              </span>
            </div>
          </div>
          <div className="rest-footer">
            <div className="rest-progress-label">
              <span>
                Série {Math.min(setsDone.length, totalSetsPlanned)} de {totalSetsPlanned}
              </span>
              <span>{progressPct}%</span>
            </div>
            <button type="button" className="btn btn-primary btn-lg btn-block" onClick={skipRest}>
              Pular descanso <SkipForward size={19} />
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!currentItem || !currentEx) return null;

  const isTime = currentEx.unit === 'seconds';
  const currentSetNumber = itemSetsDone + 1;

  return (
    <div className="player player-work" key="work">
      <PlayerDefs />
      <header className="player-head">
        <button type="button" className="icon-btn" onClick={() => setShowExit(true)} aria-label="Sair do treino">
          <X size={20} />
        </button>
        <div className="player-head-copy">
          <strong>{session.title}</strong>
          <span>
            Exercício {itemIndex + 1} de {items.length} · {formatMinutes(elapsed)}
          </span>
        </div>
        <button
          type="button"
          className="player-finish-btn"
          onClick={() => { updateActive({ elapsedSeconds: elapsedRef.current }); openFinish(active.setsDone); }}
          disabled={setsDone.length === 0}
        >
          Finalizar
        </button>
      </header>
      <div className="player-progress" aria-label={`${progressPct}% do treino concluído`}>
        <div className="player-segments">
          {items.map((it, i) => {
            const done = setsDone.filter((d) => d.exerciseId === it.exerciseId).length >= it.sets;
            return <span key={i} className={i === itemIndex ? 'is-current' : done ? 'is-done' : ''} />;
          })}
        </div>
      </div>

      <div className="player-scroll">
        <div className="player-stage dark-card">
          <div className="player-stage-top">
            <span className="pill pill-dark">
              {BLOCK_LABEL[currentItem.block]} · {blockPos}/{blockCount}
            </span>
            {currentEx.support && currentEx.support !== 'Apenas o chão' && (
              <span className="pill pill-dark">
                <Hand size={12} /> {currentEx.support}
              </span>
            )}
          </div>
          <ExerciseFigure key={currentEx.id} figure={figureFor(currentEx.id)} name={currentEx.name} className="player-humanoid" />
          <button type="button" className="stage-info-btn" onClick={() => onOpenExercise(currentEx.id)}>
            <Info size={15} /> Ver execução e dicas
          </button>
        </div>

        <div className="player-exercise">
          <div className="eyebrow">{currentEx.muscles.join(' · ')}</div>
          <h1>{currentEx.name}</h1>
          <p>{currentEx.description}</p>
        </div>

        <div className="player-set-card card">
          <div className="set-head">
            <div>
              <div className="eyebrow">
                {itemComplete ? 'Exercício concluído' : `Série ${Math.min(currentSetNumber, currentItem.sets)} de ${currentItem.sets}`}
              </div>
              <strong>
                Meta: {isTime ? `${targetSeconds} segundos` : `${plannedReps} repetições`}
                {currentItem.perSide ? ' por lado' : ''}
              </strong>
            </div>
            <div className="set-dots" aria-label={`${itemSetsDone} de ${currentItem.sets} séries concluídas`}>
              {Array.from({ length: currentItem.sets }, (_, i) => (
                <span key={i} className={i < itemSetsDone ? 'is-done' : i === itemSetsDone ? 'is-current' : ''}>
                  {i < itemSetsDone ? <Check size={13} strokeWidth={3} /> : i + 1}
                </span>
              ))}
            </div>
          </div>

          {itemComplete ? (
            <div className="item-done-panel">
              <span className="item-done-icon">
                <CheckCircle2 size={30} />
              </span>
              <div>
                <strong>Todas as séries registradas</strong>
                <span>
                  {itemSetsDone} {itemSetsDone === 1 ? 'série concluída' : 'séries concluídas'} neste exercício.
                </span>
              </div>
            </div>
          ) : isTime ? (
            <div className="timer-panel">
              <div className={`timer-ring ${paused ? 'is-paused' : ''} ${secondsLeft === 0 ? 'is-ready' : ''}`}>
                <Ring progress={targetSeconds > 0 ? secondsLeft / targetSeconds : 0} size={190} stroke={11} color={secondsLeft === 0 ? 'url(#player-mint)' : 'url(#player-ember)'}>
                  <div className={`timer-value ${paused ? 'is-paused' : ''}`}>
                    <strong>{formatMinutes(secondsLeft)}</strong>
                    <span>{paused ? 'pausado' : workElapsed >= targetSeconds ? 'completou!' : 'restantes'}</span>
                  </div>
                </Ring>
              </div>
              <button type="button" className="btn btn-secondary btn-sm timer-toggle" onClick={() => setPaused((p) => !p)}>
                {paused ? <Play size={16} /> : <Pause size={16} />} {paused ? 'Retomar cronômetro' : 'Pausar cronômetro'}
              </button>
              {currentItem.note && <p className="set-note">{currentItem.note}</p>}
            </div>
          ) : (
            <div className="reps-panel">
              <button type="button" className="rep-btn" onClick={() => setReps((r) => Math.max(1, r - 1))} aria-label="Diminuir repetições">
                <Minus size={26} />
              </button>
              <div className="rep-value">
                <strong key={reps}>{reps}</strong>
                <span>repetições {currentItem.perSide ? 'por lado' : 'feitas'}</span>
              </div>
              <button type="button" className="rep-btn" onClick={() => setReps((r) => r + 1)} aria-label="Aumentar repetições">
                <Plus size={26} />
              </button>
            </div>
          )}

          {currentItem.note && !isTime && !itemComplete && <p className="set-note">{currentItem.note}</p>}

          {itemComplete ? (
            <button type="button" className="btn btn-primary btn-lg btn-block" onClick={goNext}>
              {itemIndex + 1 >= items.length ? 'Ir para o resumo' : 'Seguir para o próximo'} <ChevronRight size={20} />
            </button>
          ) : (
            <button
              type="button"
              className={`btn btn-primary btn-lg btn-block complete-set-btn ${isTime && secondsLeft === 0 ? 'is-ready' : ''}`}
              onClick={() => performSet(isTime ? secondsLeft === 0 ? targetSeconds : Math.max(1, workElapsed) : undefined)}
            >
              <Check size={21} strokeWidth={2.6} /> Concluir série
            </button>
          )}
          <div className="set-nav">
            <button type="button" className="set-nav-btn" onClick={goBack} disabled={itemIndex === 0} aria-label="Voltar ao exercício anterior">
              <ChevronLeft size={18} /> Anterior
            </button>
            {!itemComplete && (
              <button type="button" className="set-nav-btn" onClick={skipExercise}>
                Pular exercício <SkipForward size={16} />
              </button>
            )}
          </div>
          <p className="set-rest-hint">
            <Clock size={13} /> Descanso após a série: {currentItem.restSeconds}s
          </p>
        </div>

        <div className="player-upnext">
          <div className="eyebrow">Depois deste</div>
          {nextItem ? (
            <div className="upnext-row">
              <span className="upnext-thumb">
                <ExerciseFigure
                  figure={figureFor(nextItem.exerciseId)}
                  name={EXERCISE_MAP[nextItem.exerciseId]?.name ?? ''}
                  still
                  captions={false}
                  interactive={false}
                />
              </span>
              <div>
                <strong>{EXERCISE_MAP[nextItem.exerciseId]?.name}</strong>
                <span>
                  {nextItem.sets} séries · {nextItem.seconds ? `${nextItem.seconds}s` : `${nextItem.reps} reps`}
                  {nextItem.perSide ? ' por lado' : ''}
                </span>
              </div>
            </div>
          ) : (
            <div className="upnext-row">
              <span className="upnext-thumb upnext-thumb-final">
                <Flame size={20} />
              </span>
              <div>
                <strong>Último exercício do treino</strong>
                <span>Depois de concluir, é só registrar como foi e comemorar.</span>
              </div>
            </div>
          )}
        </div>
      </div>

      <Sheet open={showExit} onClose={() => setShowExit(false)} title="Sair do treino?">
        <div className="sheet-stack">
          <div className="exit-summary">
            <Ring progress={diffPct} size={58} stroke={6} color="url(#player-ember)">
              <span className="exit-summary-pct">{progressPct}%</span>
            </Ring>
            <p className="sheet-lead">
              Seu progresso neste treino fica salvo. Você pode continuar de onde parou quando quiser.
            </p>
          </div>
          <div className="sheet-actions">
            <button type="button" className="btn btn-primary" onClick={() => setShowExit(false)}>
              Continuar treinando
            </button>
            <button type="button" className="btn btn-danger-soft" onClick={requestExit}>
              Sair e continuar depois
            </button>
          </div>
        </div>
      </Sheet>
    </div>
  );
}
