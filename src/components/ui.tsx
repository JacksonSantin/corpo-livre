import { Minus, Plus, X } from 'lucide-react';
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { WEEKDAYS_LONG, WEEKDAYS_SHORT } from '../lib/labels';
import { playCue } from '../lib/native';

export function Ring({
  progress,
  size = 64,
  stroke = 6,
  color,
  track,
  children,
  className,
}: {
  progress: number;
  size?: number;
  stroke?: number;
  color?: string;
  track?: string;
  children?: ReactNode;
  className?: string;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const clamped = Math.min(1, Math.max(0, progress));
  return (
    <div className={`ring ${className ?? ''}`} style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track ?? 'var(--ring-track)'} strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color ?? 'var(--accent)'}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - clamped)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: 'stroke-dashoffset 0.35s ease' }}
        />
      </svg>
      <div className="ring-content">{children}</div>
    </div>
  );
}

export function ProgressBar({ value, tone = 'accent', height = 8 }: { value: number; tone?: 'accent' | 'blue' | 'orange'; height?: number }) {
  return (
    <div className="progress-track" style={{ height }} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value * 100)}>
      <div className={`progress-fill tone-${tone}`} style={{ width: `${Math.min(100, Math.max(0, value * 100))}%` }} />
    </div>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className={`toggle ${checked ? 'is-on' : ''}`}
      onClick={() => onChange(!checked)}
    >
      <span className="toggle-thumb" />
    </button>
  );
}

export function Stepper({
  value,
  onChange,
  min,
  max,
  step = 1,
  suffix,
  label,
}: {
  value: number;
  onChange: (next: number) => void;
  min: number;
  max: number;
  step?: number;
  suffix?: string;
  label: string;
}) {
  const [draft, setDraft] = useState(String(value));
  useEffect(() => setDraft(String(value)), [value]);
  const clamp = (n: number) => Math.min(max, Math.max(min, Math.round(n / step) * step));
  const commit = (raw: string) => {
    const parsed = Number(raw.replace(',', '.'));
    if (Number.isFinite(parsed)) onChange(clamp(parsed));
    else setDraft(String(value));
  };
  return (
    <div className="stepper" role="group" aria-label={label}>
      <button type="button" onClick={() => onChange(clamp(value - step))} disabled={value <= min} aria-label={`Diminuir ${label}`}>
        <Minus size={18} />
      </button>
      <div className="stepper-value">
        <input
          inputMode="decimal"
          value={draft}
          aria-label={label}
          onChange={(e) => setDraft(e.target.value.replace(/[^0-9.,]/g, ''))}
          onBlur={(e) => commit(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
          }}
        />
        {suffix && <span>{suffix}</span>}
      </div>
      <button type="button" onClick={() => onChange(clamp(value + step))} disabled={value >= max} aria-label={`Aumentar ${label}`}>
        <Plus size={18} />
      </button>
    </div>
  );
}

export function Sheet({
  open,
  onClose,
  title,
  children,
  full,
}: {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  full?: boolean;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  // Portal no quadro do app: a sheet fica sempre acima da navegação flutuante e do player,
  // sem depender do contexto de empilhamento de quem a abriu.
  const host = typeof document !== 'undefined' ? document.querySelector('.app-frame') : null;
  const layer = (
    <div className={`sheet-layer ${full ? 'is-full' : ''}`} role="dialog" aria-modal="true" aria-label={title ?? 'Painel'}>
      <button type="button" className="sheet-backdrop" aria-label="Fechar" onClick={onClose} />
      <div className="sheet-panel">
        <div className="sheet-handle" />
        {title && (
          <div className="sheet-head">
            <h2>{title}</h2>
            <button type="button" className="icon-btn" onClick={onClose} aria-label="Fechar">
              <X size={20} />
            </button>
          </div>
        )}
        <div className="sheet-body">{children}</div>
      </div>
    </div>
  );
  return host ? createPortal(layer, host) : layer;
}

export function StatTile({
  icon,
  label,
  value,
  hint,
  tone,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  hint?: string;
  tone?: 'accent' | 'orange' | 'blue' | 'pink' | 'mint';
}) {
  return (
    <div className="stat-tile">
      <div className={`stat-icon tone-${tone ?? 'accent'}`}>{icon}</div>
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
      {hint && <div className="stat-hint">{hint}</div>}
    </div>
  );
}

export function SectionHeader({
  eyebrow,
  title,
  action,
}: {
  eyebrow?: string;
  title: string;
  action?: ReactNode;
}) {
  return (
    <div className="section-head">
      <div>
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        <h2 className="section-title">{title}</h2>
      </div>
      {action}
    </div>
  );
}

export function BackHeader({
  title,
  onBack,
  right,
}: {
  title: string;
  onBack: () => void;
  right?: ReactNode;
}) {
  return (
    <div className="back-header">
      <button type="button" className="icon-btn" onClick={onBack} aria-label="Voltar">
        <span aria-hidden="true">←</span>
      </button>
      <h1>{title}</h1>
      <div className="back-header-right">{right}</div>
    </div>
  );
}

export function LevelPill({ level, small }: { level: 1 | 2 | 3; small?: boolean }) {
  const labels = { 1: 'Iniciante', 2: 'Intermediário', 3: 'Avançado' };
  return <span className={`level-pill level-${level} ${small ? 'is-small' : ''}`}>{labels[level]}</span>;
}

export function useTap(enabled: boolean) {
  return () => playCue('tap', enabled);
}

export function cssVars(vars: Record<string, string | number>): CSSProperties {
  return vars as CSSProperties;
}

/**
 * Calendário semanal: o usuário escolhe os dias em que quer treinar.
 * `value` são índices 0 (segunda) … 6 (domingo); a seleção fica entre `min` e `max` dias.
 */
export function WeekdayPicker({
  value,
  onChange,
  min = 2,
  max = 6,
}: {
  value: number[];
  onChange: (days: number[]) => void;
  min?: number;
  max?: number;
}) {
  const [hint, setHint] = useState<string | null>(null);
  const today = (new Date().getDay() + 6) % 7;
  const toggle = (day: number) => {
    const on = value.includes(day);
    if (on && value.length <= min) {
      setHint(`Escolha pelo menos ${min} dias por semana.`);
      return;
    }
    if (!on && value.length >= max) {
      setHint(`No máximo ${max} dias: reserve ao menos um dia para descansar.`);
      return;
    }
    setHint(null);
    onChange((on ? value.filter((d) => d !== day) : [...value, day]).sort((a, b) => a - b));
  };
  return (
    <div className="weekday-picker">
      <div className="weekday-grid" role="group" aria-label="Dias da semana para treinar">
        {WEEKDAYS_SHORT.map((label, day) => {
          const on = value.includes(day);
          return (
            <button
              key={label}
              type="button"
              className={`weekday-btn ${on ? 'is-on' : ''} ${day === today ? 'is-today' : ''}`}
              aria-pressed={on}
              aria-label={WEEKDAYS_LONG[day]}
              onClick={() => toggle(day)}
            >
              <span>{label}</span>
              <i aria-hidden="true">{on ? '●' : ''}</i>
            </button>
          );
        })}
      </div>
      <p className={`weekday-hint ${hint ? 'is-warn' : ''}`} role="status" aria-live="polite">
        {hint ?? `${value.length} ${value.length === 1 ? 'dia' : 'dias'} por semana · toque para marcar ou desmarcar`}
      </p>
    </div>
  );
}
