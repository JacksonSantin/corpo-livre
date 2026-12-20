import { useMemo, useState } from 'react';
import {
  Activity,
  Award,
  CalendarDays,
  Check,
  Clock,
  Flame,
  Footprints,
  History,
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
import { MINUTES_OPTIONS } from '../lib/labels';
import { formatDateShort } from '../lib/labels';
import {
  achievements,
  levelInfo,
  personalRecords,
  streakInfo,
  weekActivity,
  weeklyXp,
  type Achievement,
} from '../lib/stats';
import { useAppStore } from '../lib/store';
import { formatDuration } from '../lib/labels';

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

function WeightChart({ entries, goal }: { entries: { date: string; kg: number }[]; goal: string }) {
  const points = entries.slice(-12);
  if (points.length === 0) return null;
  const W = 320;
  const H = 150;
  const padX = 16;
  const padY = 18;
  const values = points.map((p) => p.kg);
  const min = Math.min(...values) - 1;
  const max = Math.max(...values) + 1;
  const span = Math.max(1, max - min);
  const coords = points.map((p, i) => ({
    x: points.length === 1 ? W / 2 : padX + (i * (W - padX * 2)) / (points.length - 1),
    y: padY + (1 - (p.kg - min) / span) * (H - padY * 2),
  }));
  const line = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
  const area = `${padX},${H - padY} ${line} ${coords[coords.length - 1].x.toFixed(1)},${H - padY}`;
  const first = points[0].kg;
  const last = points[points.length - 1].kg;
  const diff = Math.round((last - first) * 10) / 10;
  const milestone = goal === 'emagrecer' ? diff < 0 : goal === 'hipertrofia' ? diff > 0 : null;
  return (
    <div className="weight-chart">
      <div className="weight-chart-head">
        <div>
          <div className="eyebrow">Últimos registros</div>
          <strong>{last.toFixed(1)} kg</strong>
        </div>
        {points.length > 1 && (
          <span className={`trend-pill ${milestone ? 'is-good' : diff === 0 ? '' : milestone === false ? 'is-warn' : ''}`}>
            <TrendingUp size={14} style={{ transform: diff < 0 ? 'scaleY(-1)' : undefined }} />
            {diff > 0 ? '+' : ''}
            {diff.toFixed(1)} kg no período
          </span>
        )}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Gráfico de evolução do peso">
        <defs>
          <linearGradient id="weightArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#C8F53C" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#C8F53C" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75].map((g) => (
          <line key={g} x1={padX} x2={W - padX} y1={H * g} y2={H * g} stroke="rgba(255,255,255,0.07)" strokeWidth="1" />
        ))}
        {points.length > 1 && <polygon points={area} fill="url(#weightArea)" />}
        {points.length > 1 && (
          <polyline points={line} fill="none" stroke="#C8F53C" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        )}
        {coords.map((c, i) => (
          <g key={i}>
            <circle cx={c.x} cy={c.y} r="4.5" fill="#0c0f0a" stroke="#C8F53C" strokeWidth="2.4" />
            {(i === 0 || i === coords.length - 1 || points.length <= 6) && (
              <text
                x={c.x}
                y={c.y - 10}
                textAnchor={i === 0 ? 'start' : i === coords.length - 1 ? 'end' : 'middle'}
                fontSize="10"
                fill="rgba(255,255,255,0.7)"
                fontWeight="600"
              >
                {points[i].kg.toFixed(1)}
              </text>
            )}
          </g>
        ))}
      </svg>
      <div className="weight-axis">
        <span>{formatDateShort(points[0].date)}</span>
        {points.length > 1 && <span>{formatDateShort(points[points.length - 1].date)}</span>}
      </div>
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
  const totalMinutes = Math.round(logs.reduce((s, l) => s + l.durationSeconds, 0) / 60);
  const totalCalories = logs.reduce((s, l) => s + l.estimatedCalories, 0);
  const records = useMemo(() => personalRecords(logs), [logs]);
  const badges = useMemo(() => achievements(logs, weights.length), [logs, weights.length]);
  const unlocked = badges.filter((b) => b.unlocked).length;
  const maxWeekMinutes = Math.max(1, ...week.map((d) => d.minutes));
  const recentLogs = [...logs].reverse();
  const visibleLogs = showAllLogs ? recentLogs : recentLogs.slice(0, 6);
  const sortedWeights = [...weights].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  const submitWeight = () => {
    const value = Number(weightInput.replace(',', '.'));
    if (!Number.isFinite(value) || value < 30 || value > 250) return;
    addWeight(Math.round(value * 10) / 10);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1800);
  };

  const weekMinTotal = week.reduce((s, d) => s + d.minutes, 0);

  return (
    <div className="screen progress-screen">
      <header className="page-head">
        <div>
          <div className="eyebrow">Sua evolução em números</div>
          <h1>Progresso</h1>
        </div>
        <span className="pill pill-accent-soft">
          <Zap size={13} /> {totalXp} XP
        </span>
      </header>

      <section className="level-card dark-card">
        <div className="level-ring-wrap">
          <Ring progress={level.progress} size={92} stroke={8}>
            <div className="level-ring-text">
              <strong>{level.level}</strong>
              <span>nível</span>
            </div>
          </Ring>
        </div>
        <div className="level-card-copy">
          <div className="eyebrow">Nível {level.level}</div>
          <h2>{level.title}</h2>
          <p>
            {Math.max(0, level.nextLevelXp - totalXp)} XP para o nível {level.level + 1}. Cada treino concluído soma XP e
            mantém a sequência viva.
          </p>
          <div className="streak-inline">
            <Flame size={16} /> Sequência de {streak.current} {streak.current === 1 ? 'dia' : 'dias'} · recorde {streak.best}
          </div>
        </div>
      </section>

      <section className="stat-grid stat-grid-4">
        <StatTile icon={<Check size={19} />} label="Treinos feitos" value={String(logs.length)} hint={`${plan.summary.totalSessions} no plano`} />
        <StatTile icon={<Clock size={19} />} label="Tempo total" value={formatDuration(totalMinutes * 60)} hint="de movimento" tone="blue" />
        <StatTile icon={<Flame size={19} />} label="Calorias estimadas" value={`${totalCalories}`} hint="kcal (estimativa)" tone="orange" />
        <StatTile icon={<Zap size={19} />} label="XP nesta semana" value={`${weeklyXp(logs)}`} hint={`${level.xp} XP totais`} tone="pink" />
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
            <div className="bar-col" key={d.label}>
              <span className="bar-value">{d.minutes > 0 ? `${d.minutes}'` : ''}</span>
              <div className="bar-track">
                <div
                  className={`bar-fill ${d.trained ? 'is-trained' : ''}`}
                  style={{ height: d.trained ? `${Math.max(16, (d.minutes / maxWeekMinutes) * 100)}%` : '6%' }}
                />
              </div>
              <span className={`bar-label ${d.trained ? 'is-trained' : ''}`}>{d.label}</span>
            </div>
          ))}
        </div>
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
            <button type="button" className="btn btn-primary btn-sm" onClick={submitWeight}>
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
          <p className="micro-note">
            O peso oscila naturalmente. Olhe a tendência de várias semanas, não um único dia.
          </p>
        </div>
      </section>

      <section className="progress-section">
        <SectionHeader eyebrow="Recordes pessoais" title="Seus melhores números" />
        {records.length === 0 ? (
          <div className="card empty-inline">
            <Trophy size={22} />
            <p>Seus recordes aparecerão aqui depois do primeiro treino concluído.</p>
          </div>
        ) : (
          <div className="records-grid">
            {records.slice(0, 8).map((r) => {
              const ex = EXERCISE_MAP[r.exerciseId];
              if (!ex) return null;
              return (
                <div key={r.exerciseId} className="record-card">
                  <span className="record-icon">
                    <Trophy size={16} />
                  </span>
                  <strong>
                    {r.best}
                    {r.unit === 'seconds' ? 's' : ' reps'}
                  </strong>
                  <span>{ex.name}</span>
                  <em>{formatDateShort(r.date)}</em>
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
                      <div className="progress-fill tone-accent" style={{ width: `${Math.round(b.progress * 100)}%` }} />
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
          <div className="history-list">
            {visibleLogs.map((log) => {
              const sets = log.exercises.reduce((sum, e) => sum + e.sets.length, 0);
              return (
                <div className="history-row card" key={log.id}>
                  <span className="history-check">
                    <Check size={17} />
                  </span>
                  <div className="history-copy">
                    <strong>{log.title}</strong>
                    <span>
                      {formatDateShort(log.completedAt)} · Semana {log.week} · {formatDuration(log.durationSeconds)} · {sets} séries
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
