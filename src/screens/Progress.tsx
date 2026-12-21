import { useId, useMemo, useState } from 'react';
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Award,
  CalendarDays,
  Check,
  Clock,
  Dumbbell,
  Flame,
  Footprints,
  History,
  Minus,
  Plus,
  Scale,
  Target,
  Trash2,
  TrendingUp,
  Trophy,
  Zap,
} from 'lucide-react';
import { Ring, SectionHeader, StatTile } from '../components/ui';
import { EXERCISE_MAP } from '../data/exercises';
import { MINUTES_OPTIONS, formatDateShort, formatDuration } from '../lib/labels';
import {
  achievements,
  levelInfo,
  muscleVolume,
  personalRecords,
  streakInfo,
  trainingTotals,
  weekActivity,
  weeklySeries,
  weeklyXp,
  type Achievement,
  type MuscleVolume,
  type WeekBucket,
} from '../lib/stats';
import { useAppStore } from '../lib/store';

const ACHIEVEMENT_ICONS: Record<Achievement['icon'], typeof Footprints> = {
  footprints: Footprints,
  flame: Flame,
  calendar: CalendarDays,
  trophy: Trophy,
  clock: Clock,
  compass: Target,
  scale: Scale,
  star: Award,
};

const nf = new Intl.NumberFormat('pt-BR');

/** Escala "bonita" para o eixo: 1, 2, 5 × 10^n. */
function niceMax(value: number): number {
  if (value <= 0) return 1;
  const pow = 10 ** Math.floor(Math.log10(value));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * pow >= value) return m * pow;
  return 10 * pow;
}

/** Barra vertical com só o topo arredondado (4 px), ancorada na linha de base. */
function barPath(x: number, y: number, w: number, h: number, r = 4): string {
  if (h <= 0) return '';
  const rr = Math.min(r, w / 2, h);
  return `M${x},${y + h} V${y + rr} Q${x},${y} ${x + rr},${y} H${x + w - rr} Q${x + w},${y} ${x + w},${y + rr} V${y + h} Z`;
}

// ───────────── Frequência semanal (treinos / minutos / séries) ─────────────
type Metric = 'workouts' | 'minutes' | 'sets';
const METRICS: { id: Metric; label: string; unit: (n: number) => string }[] = [
  { id: 'workouts', label: 'Treinos', unit: (n) => (n === 1 ? 'treino' : 'treinos') },
  { id: 'minutes', label: 'Minutos', unit: () => 'min' },
  { id: 'sets', label: 'Séries', unit: (n) => (n === 1 ? 'série' : 'séries') },
];

function WeeklyTrend({ weeks }: { weeks: WeekBucket[] }) {
  const gid = useId().replace(/:/g, '');
  const [metric, setMetric] = useState<Metric>('workouts');
  // Começa na semana atual; se ela ainda está vazia, na mais recente com treino.
  const [selected, setSelected] = useState(() => {
    for (let i = weeks.length - 1; i >= 0; i -= 1) if (weeks[i].workouts > 0) return i;
    return weeks.length - 1;
  });
  const m = METRICS.find((x) => x.id === metric)!;
  const values = weeks.map((w) => w[metric]);
  const total = values.reduce((a, b) => a + b, 0);
  const active = weeks.filter((w) => w.workouts > 0).length;
  const avg = active > 0 ? total / weeks.length : 0;
  const peak = Math.max(...values);
  // Treinos são inteiros: escala par (meio da escala também inteiro).
  const top = metric === 'workouts' ? Math.max(4, Math.ceil(peak / 2) * 2) : niceMax(Math.max(peak, 1));

  const W = 336;
  const H = 168;
  const padL = 26;
  const padR = 6;
  const padT = 12;
  const padB = 24;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const slot = plotW / weeks.length;
  const barW = Math.min(26, slot - 10);
  const y = (v: number) => padT + plotH * (1 - v / top);
  const sel = weeks[selected];
  const selValue = sel ? sel[metric] : 0;
  const isCurrent = selected === weeks.length - 1;

  return (
    <div className="trend">
      <div className="segmented trend-metrics" role="tablist" aria-label="Métrica do gráfico">
        {METRICS.map((x) => (
          <button
            key={x.id}
            type="button"
            role="tab"
            aria-selected={metric === x.id}
            className={metric === x.id ? 'is-active' : ''}
            onClick={() => setMetric(x.id)}
          >
            {x.label}
          </button>
        ))}
      </div>

      <div className="trend-readout" aria-live="polite">
        <strong>
          {nf.format(selValue)} <span>{m.unit(selValue)}</span>
        </strong>
        <em>{isCurrent ? 'nesta semana' : `semana de ${sel?.label}`}</em>
        {total > 0 && (
          <small>
            Média de {avg.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} {m.unit(2)} por semana nas últimas{' '}
            {weeks.length}
          </small>
        )}
      </div>

      <div className="trend-plot">
      {total === 0 && <p className="chart-empty-note">Seus treinos das últimas {weeks.length} semanas aparecem aqui.</p>}
      <svg className="chart trend-chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${m.label} por semana nas últimas ${weeks.length} semanas`}>
        <defs>
          <linearGradient id={`${gid}-bar`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" style={{ stopColor: 'var(--accent-bright)' }} />
            <stop offset="100%" style={{ stopColor: 'var(--accent)' }} />
          </linearGradient>
        </defs>
        {[0, 0.5, 1].map((g) => (
          <g key={g}>
            <line className="chart-grid" x1={padL} x2={W - padR} y1={y(top * g)} y2={y(top * g)} />
            <text className="chart-tick" x={padL - 6} y={y(top * g) + 3.5} textAnchor="end">
              {nf.format(Math.round(top * g * 10) / 10)}
            </text>
          </g>
        ))}
        {avg > 0 && (
          <line className="chart-avg" x1={padL} x2={W - padR} y1={y(avg)} y2={y(avg)}>
            <title>Média semanal</title>
          </line>
        )}
        {weeks.map((w, i) => {
          const v = w[metric];
          const x = padL + slot * i + (slot - barW) / 2;
          const h = plotH * (v / top);
          const on = i === selected;
          return (
            <g key={w.key} className={`trend-bar ${on ? 'is-selected' : ''}`} style={{ animationDelay: `${i * 45}ms` }}>
              {v > 0 ? (
                <path d={barPath(x, y(v), barW, h)} fill={`url(#${gid}-bar)`} />
              ) : (
                <rect className="chart-empty-bar" x={x} y={padT + plotH - 2} width={barW} height={2} rx={1} />
              )}
              <text className={`chart-x ${on ? 'is-on' : ''}`} x={x + barW / 2} y={H - 7} textAnchor="middle">
                {i === weeks.length - 1 ? 'Atual' : w.label}
              </text>
              {/* Área de toque maior que a barra. */}
              <rect
                className="chart-hit"
                x={padL + slot * i}
                y={padT}
                width={slot}
                height={plotH + padB}
                onMouseEnter={() => setSelected(i)}
                onClick={() => setSelected(i)}
              >
                <title>{`${w.label}: ${nf.format(v)} ${m.unit(v)}`}</title>
              </rect>
            </g>
          );
        })}
      </svg>
      </div>

      <table className="sr-only">
        <caption>{m.label} por semana</caption>
        <thead>
          <tr>
            <th>Semana</th>
            <th>Treinos</th>
            <th>Minutos</th>
            <th>Séries</th>
          </tr>
        </thead>
        <tbody>
          {weeks.map((w) => (
            <tr key={w.key}>
              <td>{w.label}</td>
              <td>{w.workouts}</td>
              <td>{w.minutes}</td>
              <td>{w.sets}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ───────────── Volume por grupo muscular ─────────────
function MuscleChart({ data, days }: { data: MuscleVolume[]; days: number }) {
  const rows = data.slice(0, 7);
  const max = Math.max(1, ...rows.map((r) => Math.max(r.sets, r.previous)));
  const hasPrevious = rows.some((r) => r.previous > 0);
  return (
    <div className="muscles">
      {hasPrevious && (
        <div className="chart-legend" aria-hidden="true">
          <span>
            <i className="swatch swatch-current" /> Últimas {days / 7} semanas
          </span>
          <span>
            <i className="swatch swatch-previous" /> {days / 7} semanas antes
          </span>
        </div>
      )}
      <ul className="muscle-list">
        {rows.map((r, i) => {
          const delta = r.sets - r.previous;
          return (
            <li key={r.muscle} className="muscle-row" style={{ animationDelay: `${i * 50}ms` }}>
              <div className="muscle-top">
                <span className="muscle-name">{r.muscle}</span>
                <span className="muscle-value">
                  <strong>{r.sets}</strong> {r.sets === 1 ? 'série' : 'séries'}
                  {hasPrevious && (
                    <em className={`muscle-delta ${delta > 0 ? 'is-up' : delta < 0 ? 'is-down' : ''}`}>
                      {delta > 0 ? <ArrowUpRight size={12} /> : delta < 0 ? <ArrowDownRight size={12} /> : <Minus size={12} />}
                      {delta > 0 ? `+${delta}` : delta}
                    </em>
                  )}
                </span>
              </div>
              <div className="muscle-track">
                {hasPrevious && <span className="muscle-prev" style={{ width: `${(r.previous / max) * 100}%` }} />}
                <span className="muscle-bar" style={{ width: `${(r.sets / max) * 100}%` }} />
              </div>
            </li>
          );
        })}
      </ul>
      <table className="sr-only">
        <caption>Séries por grupo muscular</caption>
        <thead>
          <tr>
            <th>Músculo</th>
            <th>Últimas {days / 7} semanas</th>
            <th>{days / 7} semanas antes</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.muscle}>
              <td>{r.muscle}</td>
              <td>{r.sets}</td>
              <td>{r.previous}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ───────────── Peso corporal ─────────────
function WeightChart({ entries, goal }: { entries: { date: string; kg: number }[]; goal: string }) {
  const gid = useId().replace(/:/g, '');
  const points = entries.slice(-12);
  const [selected, setSelected] = useState<number | null>(null);
  if (points.length === 0) return null;
  const W = 336;
  const H = 150;
  const padX = 14;
  const padT = 16;
  const padB = 14;
  const values = points.map((p) => p.kg);
  const min = Math.floor(Math.min(...values) - 0.6);
  const max = Math.ceil(Math.max(...values) + 0.6);
  const span = Math.max(1, max - min);
  const coords = points.map((p, i) => ({
    x: points.length === 1 ? W / 2 : padX + (i * (W - padX * 2)) / (points.length - 1),
    y: padT + (1 - (p.kg - min) / span) * (H - padT - padB),
  }));
  const line = coords.map((c, i) => `${i ? 'L' : 'M'}${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
  const area = `${line} L${coords[coords.length - 1].x.toFixed(1)},${H - padB} L${coords[0].x.toFixed(1)},${H - padB} Z`;
  const first = points[0].kg;
  const last = points[points.length - 1].kg;
  const diff = Math.round((last - first) * 10) / 10;
  const milestone = goal === 'emagrecer' ? diff < 0 : goal === 'hipertrofia' ? diff > 0 : null;
  const sel = selected ?? points.length - 1;
  const selPoint = points[sel];

  return (
    <div className="weight-chart">
      <div className="weight-chart-head">
        <div>
          <div className="eyebrow">{selected === null ? 'Último registro' : formatDateShort(selPoint.date)}</div>
          <strong>
            {selPoint.kg.toFixed(1)} <span>kg</span>
          </strong>
        </div>
        {points.length > 1 && (
          <span className={`trend-pill ${milestone ? 'is-good' : diff === 0 ? '' : milestone === false ? 'is-warn' : ''}`}>
            <TrendingUp size={14} style={{ transform: diff < 0 ? 'scaleY(-1)' : undefined }} />
            {diff > 0 ? '+' : ''}
            {diff.toFixed(1)} kg no período
          </span>
        )}
      </div>
      <svg
        className="chart weight-svg"
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`Gráfico de evolução do peso: de ${first.toFixed(1)} kg a ${last.toFixed(1)} kg em ${points.length} registros`}
        onMouseLeave={() => setSelected(null)}
      >
        <defs>
          <linearGradient id={`${gid}-area`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" style={{ stopColor: 'var(--indigo)', stopOpacity: 0.32 }} />
            <stop offset="100%" style={{ stopColor: 'var(--indigo)', stopOpacity: 0 }} />
          </linearGradient>
        </defs>
        {[0, 0.5, 1].map((g) => (
          <line key={g} className="chart-grid" x1={padX} x2={W - padX} y1={padT + g * (H - padT - padB)} y2={padT + g * (H - padT - padB)} />
        ))}
        {points.length > 1 && <path className="weight-area" d={area} fill={`url(#${gid}-area)`} />}
        {points.length > 1 && <path className="weight-line" d={line} pathLength={1} />}
        <line className="chart-cross" x1={coords[sel].x} x2={coords[sel].x} y1={padT - 6} y2={H - padB} />
        {coords.map((c, i) => (
          <circle key={i} className={`weight-dot ${i === sel ? 'is-on' : ''}`} cx={c.x} cy={c.y} r={i === sel ? 5.5 : 4} />
        ))}
        {coords.map((c, i) => {
          const left = i === 0 ? c.x : (coords[i - 1].x + c.x) / 2;
          const right = i === coords.length - 1 ? c.x : (coords[i + 1].x + c.x) / 2;
          return (
            <rect
              key={`hit-${i}`}
              className="chart-hit"
              x={points.length === 1 ? 0 : left - (i === 0 ? padX : 0)}
              y={0}
              width={points.length === 1 ? W : right - left + (i === 0 || i === coords.length - 1 ? padX : 0)}
              height={H}
              onMouseEnter={() => setSelected(i)}
              onClick={() => setSelected(i)}
            >
              <title>{`${formatDateShort(points[i].date)}: ${points[i].kg.toFixed(1)} kg`}</title>
            </rect>
          );
        })}
      </svg>
      <div className="weight-axis">
        <span>{formatDateShort(points[0].date)}</span>
        <span className="weight-axis-range">
          {min}–{max} kg
        </span>
        {points.length > 1 && <span>{formatDateShort(points[points.length - 1].date)}</span>}
      </div>
      {points.length === 1 && <p className="chart-empty-note is-inline">Registre de novo nos próximos dias para ver a tendência.</p>}
    </div>
  );
}

export function ProgressScreen({ onGoPlan }: { onGoPlan: () => void }) {
  const profile = useAppStore((s) => s.profile)!;
  const plan = useAppStore((s) => s.plan)!;
  const logs = useAppStore((s) => s.logs);
  const weights = useAppStore((s) => s.weights);
  const addWeight = useAppStore((s) => s.addWeight);
  const removeWeight = useAppStore((s) => s.removeWeight);

  const [weightInput, setWeightInput] = useState(profile.weightKg.toFixed(1));
  const [showAllLogs, setShowAllLogs] = useState(false);
  const [added, setAdded] = useState(false);

  const now = new Date();
  const totalXp = logs.reduce((sum, l) => sum + l.xp, 0);
  const level = levelInfo(totalXp);
  const streak = streakInfo(logs, now);
  const week = weekActivity(logs, now);
  const totals = useMemo(() => trainingTotals(logs), [logs]);
  const totalCalories = logs.reduce((s, l) => s + l.estimatedCalories, 0);
  const weeks = useMemo(() => weeklySeries(logs, 8), [logs]);
  const muscles = useMemo(() => muscleVolume(logs, 28), [logs]);
  const records = useMemo(() => personalRecords(logs), [logs]);
  const badges = useMemo(() => achievements(logs, weights.length), [logs, weights.length]);
  const unlocked = badges.filter((b) => b.unlocked).length;
  const maxWeekMinutes = Math.max(1, ...week.map((d) => d.minutes));
  const recentLogs = [...logs].reverse();
  const visibleLogs = showAllLogs ? recentLogs : recentLogs.slice(0, 6);
  const sortedWeights = [...weights].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  const planProgress = plan.summary.totalSessions > 0 ? Math.min(1, logs.length / plan.summary.totalSessions) : 0;
  const weekMinTotal = week.reduce((s, d) => s + d.minutes, 0);
  const todayIndex = (now.getDay() + 6) % 7;

  const submitWeight = () => {
    const value = Number(weightInput.replace(',', '.'));
    if (!Number.isFinite(value) || value < 30 || value > 250) return;
    addWeight(Math.round(value * 10) / 10);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1800);
  };

  return (
    <div className="screen progress-screen">
      <header className="page-head">
        <div>
          <div className="eyebrow">Sua evolução em números</div>
          <h1>Progresso</h1>
        </div>
        <span className="pill pill-accent-soft">
          <Zap size={13} /> {nf.format(totalXp)} XP
        </span>
      </header>

      <section className="level-card dark-card">
        <div className="level-main">
          <div className="level-ring-wrap">
            <Ring progress={level.progress} size={96} stroke={8} color="url(#levelRingGrad)">
              <div className="level-ring-text">
                <strong>{level.level}</strong>
                <span>nível</span>
              </div>
            </Ring>
            <svg width="0" height="0" aria-hidden="true" className="svg-defs">
              <defs>
                <linearGradient id="levelRingGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" style={{ stopColor: 'var(--accent-bright)' }} />
                  <stop offset="100%" style={{ stopColor: 'var(--rose)' }} />
                </linearGradient>
              </defs>
            </svg>
          </div>
          <div className="level-card-copy">
            <div className="eyebrow">Nível {level.level}</div>
            <h2>{level.title}</h2>
            <p>
              {nf.format(Math.max(0, level.nextLevelXp - totalXp))} XP para o nível {level.level + 1}. Cada treino concluído
              soma XP e mantém a sequência viva.
            </p>
          </div>
        </div>
        <div className="level-strip">
          <div className="level-streak">
            <span className="level-streak-icon">
              <Flame size={16} />
            </span>
            <div>
              <strong>
                {streak.current} {streak.current === 1 ? 'dia' : 'dias'}
              </strong>
              <span>sequência · recorde {streak.best}</span>
            </div>
          </div>
          <div className="level-plan">
            <div className="level-plan-top">
              <span>Plano</span>
              <strong>
                {logs.length}/{plan.summary.totalSessions}
              </strong>
            </div>
            <div className="progress-track" style={{ height: 6 }}>
              <div className="progress-fill tone-accent" style={{ width: `${Math.round(planProgress * 100)}%` }} />
            </div>
          </div>
        </div>
      </section>

      <section className="stat-grid stat-grid-4">
        <StatTile icon={<Check size={19} />} label="Treinos feitos" value={String(logs.length)} hint={`${plan.summary.totalSessions} no plano`} />
        <StatTile icon={<Clock size={19} />} label="Tempo total" value={formatDuration(totals.minutes * 60)} hint="de movimento" tone="blue" />
        <StatTile icon={<Flame size={19} />} label="Calorias estimadas" value={nf.format(totalCalories)} hint="kcal (estimativa)" tone="orange" />
        <StatTile icon={<Zap size={19} />} label="XP nesta semana" value={nf.format(weeklyXp(logs))} hint={`${nf.format(level.xp)} XP totais`} tone="pink" />
      </section>

      <section className="totals-strip glass" aria-label="Volume acumulado">
        <div>
          <Dumbbell size={16} />
          <strong>{nf.format(totals.sets)}</strong>
          <span>séries</span>
        </div>
        <div>
          <Activity size={16} />
          <strong>{nf.format(totals.reps)}</strong>
          <span>repetições</span>
        </div>
        <div>
          <Clock size={16} />
          <strong>{formatDuration(totals.holdSeconds)}</strong>
          <span>em isometria</span>
        </div>
        <div>
          <Target size={16} />
          <strong>{totals.uniqueExercises}</strong>
          <span>exercícios</span>
        </div>
      </section>

      <section className="card chart-card">
        <div className="card-head">
          <div>
            <div className="eyebrow">Frequência de treino</div>
            <h3>Últimas 8 semanas</h3>
          </div>
          <span className="chart-hint">Toque nas barras</span>
        </div>
        <WeeklyTrend weeks={weeks} />
      </section>

      <section className="card week-activity-card">
        <div className="card-head">
          <div>
            <div className="eyebrow">Atividade da semana</div>
            <h3>{weekMinTotal > 0 ? `${weekMinTotal} minutos treinados` : 'Nenhum treino ainda esta semana'}</h3>
          </div>
          <span className="muted small">Seg – Dom</span>
        </div>
        <div className="bar-chart">
          {week.map((d) => (
            <div className={`bar-col ${d.dayIndex === todayIndex ? 'is-today' : ''}`} key={d.label}>
              <span className="bar-value">{d.minutes > 0 ? `${d.minutes}'` : ''}</span>
              <div className="bar-track">
                <div
                  className={`bar-fill ${d.trained ? 'is-trained' : ''}`}
                  style={{ height: d.trained ? `${Math.max(16, (d.minutes / maxWeekMinutes) * 100)}%` : '0%' }}
                />
              </div>
              <span className={`bar-label ${d.trained ? 'is-trained' : ''}`}>{d.label}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="progress-section">
        <SectionHeader eyebrow="Evolução por grupo muscular" title="Onde você mais trabalhou" />
        {muscles.length === 0 ? (
          <div className="card empty-inline">
            <span className="empty-inline-icon">
              <Dumbbell size={20} />
            </span>
            <p>Conclua um treino para ver as séries feitas por músculo nas últimas 4 semanas.</p>
          </div>
        ) : (
          <div className="card">
            <MuscleChart data={muscles} days={28} />
          </div>
        )}
      </section>

      <section className="progress-section">
        <SectionHeader eyebrow="Acompanhe o porte físico" title="Peso corporal" />
        <div className="card weight-card">
          {sortedWeights.length > 0 ? (
            <WeightChart entries={sortedWeights} goal={profile.goal} />
          ) : (
            <p className="muted">Registre seu peso para acompanhar a evolução ao longo das semanas.</p>
          )}
          <div className="weight-form">
            <label className="weight-input">
              <span>Peso de hoje</span>
              <div>
                <input
                  type="text"
                  inputMode="decimal"
                  value={weightInput}
                  onChange={(e) => setWeightInput(e.target.value.replace(/[^0-9.,]/g, ''))}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') submitWeight();
                  }}
                  aria-label="Peso em quilogramas"
                />
                <em>kg</em>
              </div>
            </label>
            <button type="button" className={`btn btn-primary ${added ? 'is-done' : ''}`} onClick={submitWeight}>
              {added ? (
                <>
                  <Check size={16} /> Registrado
                </>
              ) : (
                <>
                  <Plus size={16} /> Registrar
                </>
              )}
            </button>
          </div>
          {sortedWeights.length > 0 && (
            <div className="weight-history">
              {[...sortedWeights].reverse().slice(0, 4).map((w) => (
                <div key={w.id} className="weight-row">
                  <span>{formatDateShort(w.date)}</span>
                  <strong>{w.kg.toFixed(1)} kg</strong>
                  <button type="button" className="icon-btn icon-btn-sm" onClick={() => removeWeight(w.id)} aria-label="Remover registro de peso">
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
          <p className="micro-note">O peso oscila naturalmente. Olhe a tendência de várias semanas, não um único dia.</p>
        </div>
      </section>

      <section className="progress-section">
        <SectionHeader eyebrow="Recordes pessoais" title="Seus melhores números" />
        {records.length === 0 ? (
          <div className="card empty-inline">
            <span className="empty-inline-icon is-amber">
              <Trophy size={20} />
            </span>
            <p>Seus recordes aparecerão aqui depois do primeiro treino concluído.</p>
          </div>
        ) : (
          <div className="records-grid">
            {records.slice(0, 9).map((r, i) => {
              const ex = EXERCISE_MAP[r.exerciseId];
              if (!ex) return null;
              return (
                <div key={r.exerciseId} className={`record-card ${i === 0 ? 'is-top' : ''}`}>
                  <span className="record-icon">
                    <Trophy size={15} />
                  </span>
                  <div className="record-copy">
                    <strong>
                      {r.best}
                      <small>{r.unit === 'seconds' ? 's' : ' reps'}</small>
                    </strong>
                    <span>{ex.name}</span>
                    <em>{formatDateShort(r.date)}</em>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="progress-section">
        <SectionHeader eyebrow={`${unlocked} de ${badges.length} desbloqueadas`} title="Conquistas" />
        <div className="badge-grid">
          {badges.map((b) => {
            const Icon = ACHIEVEMENT_ICONS[b.icon];
            return (
              <div key={b.id} className={`badge-card ${b.unlocked ? 'is-unlocked' : ''}`}>
                <span className="badge-icon">
                  <Icon size={20} />
                </span>
                <strong>{b.title}</strong>
                <span>{b.description}</span>
                {!b.unlocked && (
                  <div className="badge-progress">
                    <div className="progress-track" style={{ height: 4 }}>
                      <div className="progress-fill tone-blue" style={{ width: `${Math.round(b.progress * 100)}%` }} />
                    </div>
                    <em>{Math.round(b.progress * 100)}%</em>
                  </div>
                )}
                {b.unlocked && (
                  <span className="badge-unlocked">
                    <Check size={12} /> Conquistada
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <section className="progress-section">
        <SectionHeader
          eyebrow="Tudo que você já fez"
          title="Histórico de treinos"
          action={
            recentLogs.length > 6 ? (
              <button type="button" className="link-btn" onClick={() => setShowAllLogs((v) => !v)}>
                {showAllLogs ? 'Ver menos' : `Ver todos (${recentLogs.length})`}
              </button>
            ) : undefined
          }
        />
        {recentLogs.length === 0 ? (
          <div className="empty-state card">
            <div className="empty-icon">
              <History size={26} />
            </div>
            <h3>Seu histórico começa no primeiro treino</h3>
            <p>Conclua um treino do plano para registrar tempo, séries, XP e recordes aqui.</p>
            <button type="button" className="btn btn-primary btn-sm" onClick={onGoPlan}>
              <Activity size={16} /> Ir para o plano
            </button>
          </div>
        ) : (
          <div className="history-list card">
            {visibleLogs.map((log) => {
              const sets = log.exercises.reduce((sum, e) => sum + e.sets.length, 0);
              return (
                <div className="history-row" key={log.id}>
                  <span className="history-check">
                    <Check size={15} />
                  </span>
                  <div className="history-copy">
                    <div className="history-top">
                      <strong>{log.title}</strong>
                      <time dateTime={log.completedAt}>{formatDateShort(log.completedAt)}</time>
                    </div>
                    <span>
                      Semana {log.week} · {formatDuration(log.durationSeconds)} · {sets} séries
                    </span>
                    <span className="history-tags">
                      <em className={`pill pill-diff-${log.difficulty}`}>
                        {log.difficulty === 'leve' ? 'Leve' : log.difficulty === 'na-medida' ? 'Na medida' : 'Pesado'}
                      </em>
                      <em>{log.xp} XP</em>
                      <em>{log.estimatedCalories} kcal</em>
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <div className="notice notice-soft">
        <Scale size={18} />
        <p>
          Calorias e IMC são estimativas de referência e não substituem avaliação profissional. O mais importante é a
          constância: {MINUTES_OPTIONS[1]} minutos bem-feitos já transformam o seu dia.
        </p>
      </div>
    </div>
  );
}
