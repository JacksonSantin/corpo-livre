import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  CalendarDays,
  Check,
  ChevronRight,
  CircleDot,
  Clock,
  Flame,
  HeartPulse,
  Info,
  PersonStanding,
  Shield,
  Sparkles,
  Target,
  Timer,
  TrendingUp,
  X,
  Zap,
} from 'lucide-react';
import { ExerciseFigure } from '../components/ExerciseFigure';
import { figureFor } from '../data/figures';
import { Stepper, WeekdayPicker } from '../components/ui';
import { defaultTrainingDays, generatePlan, sanitizeTrainingDays } from '../lib/plan';
import {
  DAYS_OPTIONS,
  DAYS_OPTIONS as _DAYS,
  FOCUS_DESCRIPTIONS,
  FOCUS_LABELS,
  GOAL_LABELS,
  GOAL_OPTIONS,
  LEVEL_DESCRIPTIONS,
  LEVEL_LABELS,
  LIMITATION_OPTIONS,
  MINUTES_OPTIONS,
  SEX_LABELS,
  WEEKDAYS_SHORT,
  WEEKS_OPTIONS,
  bmiFor,
} from '../lib/labels';
import type {
  Assessment,
  FocusArea,
  Goal,
  Level,
  Limitation,
  Plan,
  Profile,
  Sex,
} from '../types';

void _DAYS;

const GOAL_ICONS: Record<Goal, ReactNode> = {
  emagrecer: <Flame size={22} />,
  hipertrofia: <TrendingUp size={22} />,
  forca: <Shield size={22} />,
  resistencia: <Timer size={22} />,
  habilidades: <Sparkles size={22} />,
  saude: <HeartPulse size={22} />,
};

const FOCUS_ICONS: Record<FocusArea, ReactNode> = {
  'corpo-inteiro': <PersonStanding size={22} />,
  superiores: <ArrowUp size={22} />,
  inferiores: <ArrowDown size={22} />,
  core: <CircleDot size={22} />,
};

const MINUTE_LABELS: Record<number, string> = {
  15: 'Express',
  25: 'Enxuto',
  35: 'Equilibrado',
  45: 'Completo',
  60: 'Intenso',
};

const GEN_MESSAGES = [
  'Analisando seu objetivo e seu porte físico…',
  'Calibrando o ponto de partida dos exercícios…',
  'Montando a periodização semana a semana…',
  'Selecionando variações e descansos ideais…',
  'Preparando seu primeiro treino…',
];

interface Draft {
  name: string;
  sex: Sex;
  age: number;
  heightCm: number;
  weightKg: number;
  goal: Goal | null;
  level: Level | null;
  daysPerWeek: number;
  trainingDays: number[];
  sessionMinutes: number;
  weeks: number;
  focus: FocusArea;
  limitations: Limitation[];
  assessment: Assessment;
}

function pushPreviewAnimation(pushups: number, shouldersLimited: boolean): { id: string; label: string } {
  if (pushups <= 1) return { id: 'flexao-parede', label: 'Flexão na parede' };
  if (pushups <= 4) return { id: 'flexao-inclinada', label: 'Flexão inclinada' };
  if (pushups <= 9) return { id: 'flexao-joelhos', label: 'Flexão com joelhos' };
  if (pushups <= 19) return { id: 'flexao', label: 'Flexão tradicional' };
  if (shoudersSafe(shouldersLimited)) return { id: pushups <= 29 ? 'flexao-diamante' : 'flexao-archer', label: pushups <= 29 ? 'Flexão diamante' : 'Flexão archer' };
  return { id: 'flexao', label: 'Flexão tradicional' };
}

function shoudersSafe(limited: boolean): boolean {
  return !limited;
}

function initialDraft(initial?: Profile): Draft {
  if (initial) {
    return {
      name: initial.name,
      sex: initial.sex,
      age: initial.age,
      heightCm: initial.heightCm,
      weightKg: initial.weightKg,
      goal: initial.goal,
      level: initial.level,
      daysPerWeek: initial.daysPerWeek,
      trainingDays: sanitizeTrainingDays(initial.trainingDays) ?? defaultTrainingDays(initial.daysPerWeek),
      sessionMinutes: initial.sessionMinutes,
      weeks: initial.weeks,
      focus: initial.focus,
      limitations: [...initial.limitations],
      assessment: { ...initial.assessment },
    };
  }
  return {
    name: '',
    sex: 'outro',
    age: 28,
    heightCm: 172,
    weightKg: 72,
    goal: null,
    level: null,
    daysPerWeek: 3,
    trainingDays: defaultTrainingDays(3),
    sessionMinutes: 35,
    weeks: 12,
    focus: 'corpo-inteiro',
    limitations: [],
    assessment: { pushups: 5, squats: 15, plankSeconds: 30 },
  };
}

export interface OnboardingProps {
  initial?: Profile;
  mode: 'initial' | 'reconfigure';
  onComplete: (profile: Profile) => void;
  onCancel?: () => void;
}

export function Onboarding({ initial, mode, onComplete, onCancel }: OnboardingProps) {
  const [step, setStep] = useState(initial ? 1 : 0);
  const [draft, setDraft] = useState<Draft>(() => initialDraft(initial));
  const [preview, setPreview] = useState<Plan | null>(null);
  const [genPhase, setGenPhase] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);

  const patch = (p: Partial<Draft>) => setDraft((d) => ({ ...d, ...p }));

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0, behavior: 'auto' });
  }, [step]);

  useEffect(() => {
    if (step !== 6) return;
    setGenPhase(0);
    const phaseTimers = [1, 2, 3, 4].map((i) => window.setTimeout(() => setGenPhase(i), i * 420));
    const finish = window.setTimeout(() => {
      if (!draft.goal || !draft.level) return;
      const profile: Profile = {
        name: draft.name.trim() || 'Atleta',
        sex: draft.sex,
        age: draft.age,
        heightCm: draft.heightCm,
        weightKg: draft.weightKg,
        level: draft.level,
        goal: draft.goal,
        focus: draft.focus,
        daysPerWeek: draft.daysPerWeek,
        trainingDays: draft.trainingDays,
        sessionMinutes: draft.sessionMinutes,
        weeks: draft.weeks,
        limitations: draft.limitations,
        assessment: draft.assessment,
      };
      setPreview(generatePlan(profile));
      setStep(7);
    }, 2100);
    return () => {
      phaseTimers.forEach(window.clearTimeout);
      window.clearTimeout(finish);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const bmi = useMemo(() => bmiFor(draft.weightKg, draft.heightCm), [draft.weightKg, draft.heightCm]);
  const pushPreview = useMemo(
    () => pushPreviewAnimation(draft.assessment.pushups, draft.limitations.includes('ombros') || draft.limitations.includes('punhos')),
    [draft.assessment.pushups, draft.limitations],
  );
  const totalSessions = draft.daysPerWeek * draft.weeks;

  const goBack = () => {
    if (step === 0 || (step === 1 && mode === 'reconfigure')) {
      onCancel?.();
      return;
    }
    setStep((s) => Math.max(0, s - 1));
  };

  const canAdvance = (): boolean => {
    if (step === 1) return draft.goal !== null;
    if (step === 3) return draft.level !== null;
    return true;
  };

  const toggleLimitation = (id: Limitation) => {
    patch({
      limitations: draft.limitations.includes(id)
        ? draft.limitations.filter((l) => l !== id)
        : [...draft.limitations, id],
    });
  };

  const progressStep = step >= 1 && step <= 5 ? step : 0;
  const showChrome = step >= 1 && step <= 5;

  if (step === 0) {
    return (
      <div className="onboarding onboarding-welcome">
        <div className="welcome-top">
          <div className="brand-mark">
            <BrandGlyph />
            <span>Corpo Livre</span>
          </div>
          <span className="pill pill-accent-soft">100% sem aparelhos</span>
        </div>
        <div className="welcome-hero anim-stage dark-card">
          <div className="hero-orb hero-orb-1" aria-hidden="true" />
          <div className="hero-orb hero-orb-2" aria-hidden="true" />
          <div className="hero-pedestal" aria-hidden="true" />
          <ExerciseFigure figure={figureFor('pike-isometrico')} name="Pike isométrico" className="hero-humanoid" captions={false} />
          <div className="hero-float hero-float-1">
            <Zap size={14} /> Sem academia
          </div>
          <div className="hero-float hero-float-2">
            <Sparkles size={14} /> Plano sob medida
          </div>
        </div>
        <div className="welcome-copy">
          <div className="eyebrow">Calistenia no seu ritmo</div>
          <h1>
            Seu corpo é o seu
            <br />
            <span className="text-gradient">equipamento.</span>
          </h1>
          <p>
            Um plano de treino personalizado para o seu objetivo, seu porte físico e o tempo que você tem. Só o peso do
            corpo, onde você estiver.
          </p>
        </div>
        <div className="welcome-features">
          <div className="feature-row">
            <span className="feature-icon tone-ember"><Target size={20} /></span>
            <div>
              <strong>Plano montado para você</strong>
              <span>Objetivo, nível, dias e duração em semanas definem cada treino.</span>
            </div>
          </div>
          <div className="feature-row">
            <span className="feature-icon tone-indigo"><Activity size={20} /></span>
            <div>
              <strong>Bonecos animados ensinam cada movimento</strong>
              <span>Veja a execução, os erros comuns e as dicas de técnica.</span>
            </div>
          </div>
          <div className="feature-row">
            <span className="feature-icon tone-mint"><TrendingUp size={20} /></span>
            <div>
              <strong>Acompanhe sua evolução</strong>
              <span>Histórico, recordes, peso, sequência de treinos e conquistas.</span>
            </div>
          </div>
        </div>
        <div className="welcome-cta">
          <button type="button" className="btn btn-primary btn-lg" onClick={() => setStep(1)}>
            Montar meu plano <ChevronRight size={20} />
          </button>
          <p className="micro-note">Leva menos de 2 minutos · Funciona offline</p>
        </div>
      </div>
    );
  }

  if (step === 6) {
    return (
      <div className="onboarding onboarding-generating">
        <div className="gen-orb">
          <div className="gen-ring gen-ring-1" />
          <div className="gen-ring gen-ring-2" />
          <div className="gen-ring gen-ring-3"><span className="gen-orbit-dot" /></div>
          <div className="gen-core">
            <ExerciseFigure figure={figureFor('hollow-hold')} name="Hollow hold" captions={false} interactive={false} />
          </div>
        </div>
        <div className="eyebrow">Personalizando</div>
        <h1>Montando seu plano<br />sob medida…</h1>
        <div className="gen-progress" aria-hidden="true">
          <span style={{ width: `${((genPhase + 1) / GEN_MESSAGES.length) * 100}%` }} />
        </div>
        <div className="gen-messages">
          {GEN_MESSAGES.map((message, i) => (
            <div key={message} className={`gen-message ${i <= genPhase ? 'is-done' : ''} ${i === genPhase ? 'is-active' : ''}`}>
              <span className="gen-dot">{i < genPhase ? <Check size={13} /> : i === genPhase ? <span className="spinner-dot" /> : null}</span>
              {message}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (step === 7 && preview) {
    const firstWeek = preview.sessions.filter((s) => s.week === 1);
    return (
      <div className="onboarding onboarding-result">
        <div className="result-scroll">
          <div className="result-top">
            {mode === 'reconfigure' && onCancel ? (
              <button type="button" className="icon-btn" onClick={onCancel} aria-label="Cancelar">
                <X size={20} />
              </button>
            ) : (
              <span className="brand-mark brand-mark-sm"><BrandGlyph /><span>Corpo Livre</span></span>
            )}
            <span className="pill pill-accent"><Check size={14} /> Plano pronto</span>
          </div>

          <div className="result-hero dark-card">
            <div className="result-hero-copy">
              <div className="eyebrow">{GOAL_LABELS[preview.profile.goal]}</div>
              <h1>
                Bora, {preview.profile.name.split(' ')[0]}!
                <br />
                Seu plano está pronto.
              </h1>
              <p>{preview.summary.outcome}</p>
            </div>
            <div className="result-hero-art">
              <ExerciseFigure figure={figureFor(pushPreview.id)} name={pushPreview.label} captions={false} />
            </div>
          </div>

          <div className="result-stats">
            <div className="mini-stat tone-ember">
              <CalendarDays size={18} />
              <strong>{preview.profile.weeks} semanas</strong>
              <span>de plano</span>
            </div>
            <div className="mini-stat tone-indigo">
              <Zap size={18} />
              <strong>{preview.summary.totalSessions} treinos</strong>
              <span>{preview.summary.weeklyVolumeLabel}</span>
            </div>
            <div className="mini-stat tone-amber">
              <Clock size={18} />
              <strong>{preview.profile.sessionMinutes} min</strong>
              <span>por sessão</span>
            </div>
            <div className="mini-stat tone-mint">
              <Activity size={18} />
              <strong>IMC {preview.bmi}</strong>
              <span>{preview.bmiLabel}</span>
            </div>
          </div>

          <section className="result-section">
            <h2>Como seu plano evolui</h2>
            <div className="phase-path">
              {preview.phases.map((phase, i) => (
                <div className="phase-step" key={phase.name}>
                  <div className="phase-step-marker">
                    <span>{i + 1}</span>
                  </div>
                  <div className="phase-step-card">
                    <div className="phase-step-head">
                      <strong>{phase.name}</strong>
                      <span>Semanas {phase.startWeek}–{phase.endWeek}</span>
                    </div>
                    <p>{phase.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="result-section">
            <h2>Primeira semana</h2>
            <div className="result-week">
              {firstWeek.map((session) => (
                <div className="result-session" key={session.id}>
                  <div className="result-session-day">
                    <span>{WEEKDAYS_SHORT[session.dayIndex]}</span>
                  </div>
                  <div className="result-session-body">
                    <strong>{session.title}</strong>
                    <span>{session.emphasis}</span>
                  </div>
                  <div className="result-session-meta">
                    <span>{session.estimatedMinutes} min</span>
                    <em>{session.items.filter((i) => i.block === 'principal').length} exercícios</em>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {preview.profile.limitations.length > 0 && (
            <div className="notice notice-warn">
              <AlertTriangle size={18} />
              <p>
                Seu plano foi adaptado para proteger: {preview.profile.limitations.map((l) => LIMITATION_OPTIONS.find((o) => o.id === l)?.label).join(', ')}. Se
                algum movimento causar dor, pule ou troque pela versão mais fácil.
              </p>
            </div>
          )}
          <div className="notice">
            <Info size={18} />
            <p>
              Este aplicativo apoia seus treinos, mas não substitui avaliação médica ou acompanhamento profissional. Em
              caso de lesão, condição de saúde ou gravidez, consulte um profissional antes de começar.
            </p>
          </div>
          <p className="micro-note center">Você pode ajustar tudo isso depois em Perfil → Reconfigurar plano.</p>
        </div>

        <div className="onboarding-footer">
          <button type="button" className="btn btn-primary btn-lg" onClick={() => onComplete(preview.profile)}>
            {mode === 'reconfigure' ? 'Usar este novo plano' : 'Começar meu plano'} <ChevronRight size={20} />
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => setStep(1)}>
            Ajustar respostas
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="onboarding onboarding-steps">
      <header className="ob-header">
        <button type="button" className="icon-btn" onClick={goBack} aria-label="Voltar">
          <ArrowLeft size={20} />
        </button>
        {showChrome && (
          <div className="ob-progress" aria-label={`Etapa ${progressStep} de 5`}>
            {[1, 2, 3, 4, 5].map((i) => (
              <span key={i} className={`ob-progress-seg ${i <= progressStep ? 'is-filled' : ''} ${i === progressStep ? 'is-current' : ''}`}>
                <span />
              </span>
            ))}
          </div>
        )}
        {onCancel && mode === 'reconfigure' ? (
          <button type="button" className="icon-btn" onClick={onCancel} aria-label="Cancelar">
            <X size={20} />
          </button>
        ) : (
          <span className="ob-step-count">{progressStep}/5</span>
        )}
      </header>

      <div className="ob-content" ref={scrollRef}>
        {step === 1 && (
          <div className="ob-step">
            <div className="eyebrow">Passo 1 · Objetivo</div>
            <h1>Qual é a sua principal meta?</h1>
            <p className="ob-sub">Escolha o que mais importa para você agora. O plano inteiro gira em torno disso.</p>
            <div className="option-grid option-grid-2">
              {GOAL_OPTIONS.map((goal) => (
                <button
                  key={goal.id}
                  type="button"
                  className={`option-card goal-card ${draft.goal === goal.id ? 'is-selected' : ''}`}
                  onClick={() => patch({ goal: goal.id })}
                  aria-pressed={draft.goal === goal.id}
                >
                  <span className="option-icon">{GOAL_ICONS[goal.id]}</span>
                  <strong>{goal.label}</strong>
                  <span>{goal.tagline}</span>
                  {draft.goal === goal.id && <span className="option-check"><Check size={14} /></span>}
                </button>
              ))}
            </div>
            <div className="notice notice-soft">
              <Info size={18} />
              <p>Todos os planos usam apenas o peso do corpo: sem halteres, barras ou máquinas.</p>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="ob-step">
            <div className="eyebrow">Passo 2 · Seu corpo</div>
            <h1>Conte um pouco sobre você</h1>
            <p className="ob-sub">Usamos esses dados para calibrar volume, gasto estimado e referências de saúde.</p>

            <label className="field">
              <span>Como podemos te chamar?</span>
              <input
                className="text-input"
                type="text"
                value={draft.name}
                onChange={(e) => patch({ name: e.target.value.slice(0, 28) })}
                placeholder="Seu nome ou apelido"
                autoComplete="given-name"
                maxLength={28}
              />
            </label>

            <div className="field">
              <span>Sexo biológico</span>
              <div className="segmented">
                {(['feminino', 'masculino', 'outro'] as Sex[]).map((s) => (
                  <button
                    key={s}
                    type="button"
                    className={draft.sex === s ? 'is-active' : ''}
                    onClick={() => patch({ sex: s })}
                  >
                    {SEX_LABELS[s]}
                  </button>
                ))}
              </div>
            </div>

            <div className="stepper-grid">
              <div className="stepper-card">
                <span>Idade</span>
                <Stepper label="Idade" value={draft.age} onChange={(v) => patch({ age: v })} min={12} max={90} suffix="anos" />
              </div>
              <div className="stepper-card">
                <span>Altura</span>
                <Stepper label="Altura" value={draft.heightCm} onChange={(v) => patch({ heightCm: v })} min={120} max={230} suffix="cm" />
              </div>
              <div className="stepper-card">
                <span>Peso</span>
                <Stepper label="Peso" value={draft.weightKg} onChange={(v) => patch({ weightKg: v })} min={30} max={250} step={0.5} suffix="kg" />
              </div>
            </div>

            <div className="bmi-card">
              <div>
                <span className="eyebrow">Seu IMC agora</span>
                <strong>{bmi.value}</strong>
                <span className="bmi-label">{bmi.label}</span>
              </div>
              <div className="bmi-scale" aria-hidden="true">
                <span className="bmi-scale-bar" />
                <span className="bmi-scale-marker" style={{ left: `${Math.min(100, Math.max(0, ((bmi.value - 15) / 20) * 100))}%` }} />
                <span className="bmi-scale-labels">
                  <em>18,5</em>
                  <em>25</em>
                  <em>30</em>
                </span>
              </div>
              <p>O IMC é só uma referência inicial. Seu plano prioriza movimento e consistência, não rótulos.</p>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="ob-step">
            <div className="eyebrow">Passo 3 · Ponto de partida</div>
            <h1>Qual é a sua experiência?</h1>
            <p className="ob-sub">Seja sincero: o plano fica mais eficiente quando começa no nível certo.</p>
            <div className="level-list">
              {(['iniciante', 'intermediario', 'avancado'] as Level[]).map((level) => (
                <button
                  key={level}
                  type="button"
                  className={`level-card ${draft.level === level ? 'is-selected' : ''}`}
                  onClick={() => patch({ level })}
                  aria-pressed={draft.level === level}
                >
                  <span className={`level-badge level-badge-${level}`}>
                    {level === 'iniciante' ? '1' : level === 'intermediario' ? '2' : '3'}
                  </span>
                  <span className="level-card-copy">
                    <strong>{LEVEL_LABELS[level]}</strong>
                    <span>{LEVEL_DESCRIPTIONS[level]}</span>
                  </span>
                  {draft.level === level && <span className="option-check"><Check size={14} /></span>}
                </button>
              ))}
            </div>

            <div className="assessment-card">
              <div className="assessment-head">
                <div>
                  <h2>Autoavaliação rápida</h2>
                  <p>Aproxime os números do que você consegue fazer hoje, com boa técnica.</p>
                </div>
                <div className="anim-stage assessment-stage">
                  <ExerciseFigure figure={figureFor(pushPreview.id)} name={pushPreview.label} captions={false} interactive={false} />
                  <span className="stage-caption">{pushPreview.label}</span>
                </div>
              </div>
              <div className="assessment-row">
                <div>
                  <strong>Flexões seguidas</strong>
                  <span>Flexão completa, sem parar</span>
                </div>
                <Stepper label="Flexões seguidas" value={draft.assessment.pushups} onChange={(v) => patch({ assessment: { ...draft.assessment, pushups: v } })} min={0} max={100} />
              </div>
              <div className="assessment-row">
                <div>
                  <strong>Agachamentos seguidos</strong>
                  <span>Descendo até as coxas paralelas ao chão</span>
                </div>
                <Stepper label="Agachamentos seguidos" value={draft.assessment.squats} onChange={(v) => patch({ assessment: { ...draft.assessment, squats: v } })} min={0} max={150} step={5} />
              </div>
              <div className="assessment-row">
                <div>
                  <strong>Prancha frontal</strong>
                  <span>Tempo que consegue sustentar a posição</span>
                </div>
                <Stepper label="Prancha em segundos" value={draft.assessment.plankSeconds} onChange={(v) => patch({ assessment: { ...draft.assessment, plankSeconds: v } })} min={0} max={300} step={5} suffix="s" />
              </div>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="ob-step">
            <div className="eyebrow">Passo 4 · Sua rotina</div>
            <h1>Quanto tempo você tem?</h1>
            <p className="ob-sub">Escolha uma rotina que você consiga manter até nas semanas corridas.</p>

            <div className="field">
              <div className="field-head">
                <span>Treinos por semana</span>
                <strong>{draft.daysPerWeek} dias</strong>
              </div>
              <div className="days-picker">
                {DAYS_OPTIONS.map((d) => (
                  <button
                    key={d}
                    type="button"
                    className={draft.daysPerWeek === d ? 'is-active' : ''}
                    onClick={() => patch({ daysPerWeek: d, trainingDays: defaultTrainingDays(d) })}
                    aria-pressed={draft.daysPerWeek === d}
                  >
                    {d}
                  </button>
                ))}
              </div>
              <div className="field-head">
                <span>Quais dias da semana?</span>
                <strong>{draft.trainingDays.map((d) => WEEKDAYS_SHORT[d]).join(' · ')}</strong>
              </div>
              <WeekdayPicker value={draft.trainingDays} onChange={(days) => patch({ trainingDays: days, daysPerWeek: days.length })} />
            </div>

            <div className="field">
              <div className="field-head">
                <span>Duração de cada treino</span>
                <strong>{draft.sessionMinutes} min</strong>
              </div>
              <div className="chip-row">
                {MINUTES_OPTIONS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    className={`choice-chip ${draft.sessionMinutes === m ? 'is-active' : ''}`}
                    onClick={() => patch({ sessionMinutes: m })}
                  >
                    <strong>{m} min</strong>
                    <span>{MINUTE_LABELS[m]}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="field">
              <div className="field-head">
                <span>Em quanto tempo quer chegar lá?</span>
                <strong>{draft.weeks} semanas</strong>
              </div>
              <div className="chip-row chip-row-4">
                {WEEKS_OPTIONS.map((w) => (
                  <button
                    key={w}
                    type="button"
                    className={`choice-chip choice-chip-sm ${draft.weeks === w ? 'is-active' : ''}`}
                    onClick={() => patch({ weeks: w })}
                  >
                    <strong>{w}</strong>
                    <span>semanas</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="summary-banner">
              <CalendarDays size={20} />
              <div>
                <strong>{totalSessions} treinos no total</strong>
                <span>
                  {draft.daysPerWeek} por semana · {draft.sessionMinutes} min cada · {Math.round((draft.weeks / 4.33) * 10) / 10} meses de jornada
                </span>
              </div>
            </div>
          </div>
        )}

        {step === 5 && (
          <div className="ob-step">
            <div className="eyebrow">Passo 5 · Preferências</div>
            <h1>O que mais importa para você?</h1>
            <p className="ob-sub">Escolha o foco principal do seu plano. Depois, conte se existe algo que devemos proteger.</p>

            <div className="field">
              <div className="field-head">
                <span>Foco do treino</span>
                <strong>{FOCUS_LABELS[draft.focus]}</strong>
              </div>
              <div className="option-grid option-grid-2">
                {(Object.keys(FOCUS_LABELS) as FocusArea[]).map((focus) => (
                  <button
                    key={focus}
                    type="button"
                    className={`option-card focus-card ${draft.focus === focus ? 'is-selected' : ''}`}
                    onClick={() => patch({ focus })}
                    aria-pressed={draft.focus === focus}
                  >
                    <span className="option-icon">{FOCUS_ICONS[focus]}</span>
                    <strong>{FOCUS_LABELS[focus]}</strong>
                    <span>{FOCUS_DESCRIPTIONS[focus]}</span>
                    {draft.focus === focus && <span className="option-check"><Check size={14} /></span>}
                  </button>
                ))}
              </div>
            </div>

            <div className="field">
              <div className="field-head">
                <span>Alguma região sensível?</span>
                <strong>{draft.limitations.length === 0 ? 'Nenhuma' : `${draft.limitations.length} selecionada(s)`}</strong>
              </div>
              <p className="field-hint">Marque apenas o que sente dor ou limitação. O plano troca exercícios de impacto ou sobrecarga nessas regiões.</p>
              <div className="limitation-grid">
                {LIMITATION_OPTIONS.map((lim) => {
                  const active = draft.limitations.includes(lim.id);
                  return (
                    <button
                      key={lim.id}
                      type="button"
                      className={`limitation-chip ${active ? 'is-active' : ''}`}
                      onClick={() => toggleLimitation(lim.id)}
                      aria-pressed={active}
                    >
                      <span className="lim-check">{active ? <Check size={13} /> : null}</span>
                      <strong>{lim.label}</strong>
                      <span>{lim.description}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="notice notice-soft">
              <Info size={18} />
              <p>
                Seu plano usará só o chão, a parede e, em poucos exercícios, um sofá ou cama firme como apoio. Nada de
                aparelhos ou academia.
              </p>
            </div>
          </div>
        )}
      </div>

      <footer className="onboarding-footer">
        <button
          type="button"
          className="btn btn-primary btn-lg"
          disabled={!canAdvance()}
          onClick={() => setStep((s) => (s === 5 ? 6 : s + 1))}
        >
          {step === 5 ? (
            <>
              <Sparkles size={19} /> Gerar meu plano
            </>
          ) : (
            <>
              Continuar <ChevronRight size={20} />
            </>
          )}
        </button>
      </footer>
    </div>
  );
}

export function BrandGlyph({ size = 28 }: { size?: number }) {
  const gid = `brand-${useId().replace(/:/g, '')}`;
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className="brand-glyph">
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FF9A52" />
          <stop offset="0.45" stopColor="#FF6B3D" />
          <stop offset="1" stopColor="#FF4566" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="10" fill={`url(#${gid})`} />
      <circle cx="16" cy="7.6" r="3.1" fill="#1C0A05" />
      <path d="M9.5 13.2 16 11l6.5 2.2M16 11v8.2M16 19.2l-4.2 6.4M16 19.2l4.2 6.4" fill="none" stroke="#1C0A05" strokeWidth="2.9" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M7.4 10.4 9.5 13.2M24.6 10.4 22.5 13.2" fill="none" stroke="#1C0A05" strokeWidth="2.9" strokeLinecap="round" />
    </svg>
  );
}
