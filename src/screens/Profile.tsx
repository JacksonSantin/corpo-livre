import { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  CalendarDays,
  Check,
  ChevronRight,
  ClipboardCopy,
  Download,
  FileJson,
  HeartPulse,
  Info,
  RefreshCw,
  Scale,
  Settings2,
  Shield,
  Smartphone,
  Trash2,
  Upload,
  UserRound,
  Vibrate,
  Volume2,
  Backpack,
  Dumbbell,
  Eye,
  Moon,
  Sun,
  Zap,
} from 'lucide-react';
import { Sheet, Toggle, WeekdayPicker } from '../components/ui';
import { UpdatePanel } from '../components/UpdatePanel';
import {
  FOCUS_LABELS,
  GOAL_LABELS,
  LEVEL_LABELS,
  LIMITATION_OPTIONS,
  SEX_LABELS,
  WEEKDAYS_SHORT,
} from '../lib/labels';
import { bmiFor } from '../lib/labels';
import { bmiAdvice, levelInfo, streakInfo } from '../lib/stats';
import { useAppStore } from '../lib/store';
import type { AppData, Settings } from '../types';

export function ProfileScreen({ onReconfigure }: { onReconfigure: () => void }) {
  const profile = useAppStore((s) => s.profile)!;
  const plan = useAppStore((s) => s.plan)!;
  const logs = useAppStore((s) => s.logs);
  const weights = useAppStore((s) => s.weights);
  const settings = useAppStore((s) => s.settings);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const replaceData = useAppStore((s) => s.replaceData);
  const resetAll = useAppStore((s) => s.resetAll);

  const [sheet, setSheet] = useState<'export' | 'import' | 'reset' | 'days' | null>(null);
  const updateTrainingDays = useAppStore((s) => s.updateTrainingDays);
  const hasActiveWorkout = useAppStore((s) => s.activeWorkout !== null);
  const [dayDraft, setDayDraft] = useState<number[]>([]);
  const [exportText, setExportText] = useState('');
  const [importText, setImportText] = useState('');
  const [importError, setImportError] = useState('');
  const [copied, setCopied] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const bmi = useMemo(() => bmiFor(profile.weightKg, profile.heightCm), [profile.weightKg, profile.heightCm]);
  const totalXp = logs.reduce((s, l) => s + l.xp, 0);
  const level = levelInfo(totalXp);
  const streak = streakInfo(logs);
  const advice = bmiAdvice(profile, bmi.value);

  const openExport = () => {
    const payload = {
      app: 'Corpo Livre',
      version: 1,
      exportedAt: new Date().toISOString(),
      profile,
      plan,
      logs,
      weights,
      settings,
    };
    setExportText(JSON.stringify(payload, null, 2));
    setCopied(false);
    setSheet('export');
  };

  const copyExport = async () => {
    try {
      await navigator.clipboard.writeText(exportText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      const el = document.getElementById('export-json') as HTMLTextAreaElement | null;
      el?.select();
      document.execCommand?.('copy');
      setCopied(true);
    }
  };

  const downloadExport = () => {
    const blob = new Blob([exportText], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `corpo-livre-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const readFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => setImportText(String(reader.result ?? ''));
    reader.readAsText(file);
  };

  const applyImport = () => {
    try {
      const parsed = JSON.parse(importText) as Partial<AppData> & { app?: string };
      if (!parsed || typeof parsed !== 'object' || !parsed.profile || !parsed.plan) {
        setImportError('O arquivo não parece ser um backup válido do Corpo Livre (faltam perfil ou plano).');
        return;
      }
      replaceData({
        profile: parsed.profile,
        plan: parsed.plan,
        logs: Array.isArray(parsed.logs) ? parsed.logs : [],
        weights: Array.isArray(parsed.weights) ? parsed.weights : [],
        settings: parsed.settings,
      });
      setImportError('');
      setImportText('');
      setSheet(null);
    } catch {
      setImportError('Não foi possível ler o JSON. Verifique se o texto foi colado por completo.');
    }
  };

  const toggle = (key: keyof Settings) => (next: boolean) => updateSettings({ [key]: next } as Partial<Settings>);

  const limitationsText =
    profile.limitations.length > 0
      ? profile.limitations.map((l) => LIMITATION_OPTIONS.find((o) => o.id === l)?.label ?? l).join(', ')
      : 'Nenhuma';

  return (
    <div className="screen profile-screen">
      <header className="page-head">
        <div>
          <div className="eyebrow">Conta e preferências</div>
          <h1>Perfil</h1>
        </div>
        <span className="page-mark" aria-hidden="true">
          <UserRound size={19} />
        </span>
      </header>

      <section className="profile-card dark-card">
        <div className="profile-top">
          <div className="profile-avatar">{profile.name.trim().charAt(0).toUpperCase() || 'A'}</div>
          <div className="profile-copy">
            <h2>{profile.name}</h2>
            <p>
              {SEX_LABELS[profile.sex] === 'Prefiro não informar' ? '' : `${SEX_LABELS[profile.sex]} · `}
              {profile.age} anos · {profile.heightCm} cm · {profile.weightKg.toFixed(1)} kg
            </p>
            <span className="pill pill-accent">
              <Zap size={13} /> Nível {level.level} · {level.title}
            </span>
          </div>
        </div>
        <div className="profile-xp">
          <div className="profile-xp-head">
            <span>{totalXp} XP</span>
            <span>
              {Math.max(0, level.nextLevelXp - totalXp)} XP para o nível {level.level + 1}
            </span>
          </div>
          <div
            className="progress-track profile-xp-track"
            role="progressbar"
            aria-label="Progresso até o próximo nível"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(level.progress * 100)}
          >
            <div className="progress-fill tone-accent" style={{ width: `${Math.max(4, level.progress * 100)}%` }} />
          </div>
        </div>
        <div className="profile-facts">
          <div>
            <span>Objetivo</span>
            <strong>{GOAL_LABELS[profile.goal]}</strong>
          </div>
          <div>
            <span>Experiência</span>
            <strong>{LEVEL_LABELS[profile.level]}</strong>
          </div>
          <div>
            <span>Foco</span>
            <strong>{FOCUS_LABELS[profile.focus]}</strong>
          </div>
          <div>
            <span>Rotina</span>
            <strong>
              {profile.daysPerWeek}× · {profile.sessionMinutes} min
            </strong>
          </div>
          <div>
            <span>Plano</span>
            <strong>{profile.weeks} semanas</strong>
          </div>
          <div>
            <span>Sequência</span>
            <strong>{streak.current} dias</strong>
          </div>
        </div>
        <div className="profile-limitations">
          <Shield size={15} />
          <span>
            <strong>Cuidados:</strong> {limitationsText}
          </span>
        </div>
      </section>

      <section className="card profile-bmi">
        <div className="bmi-top">
          <span className="bmi-icon">
            <Scale size={20} />
          </span>
          <div>
            <div className="eyebrow">IMC atual</div>
            <strong className="bmi-value">{bmi.value}</strong>
            <span className="bmi-tag">{bmi.label}</span>
          </div>
        </div>
        <p>{advice}</p>
        <div className="profile-bmi-scale" aria-hidden="true">
          <span className="seg-1" />
          <span className="seg-2" />
          <span className="seg-3" />
          <span className="seg-4" />
          <i style={{ left: `${Math.min(96, Math.max(4, ((bmi.value - 14) / 26) * 100))}%` }} />
        </div>
        <div className="profile-bmi-legend">
          <span>Baixo</span>
          <span>Saudável</span>
          <span>Sobrepeso</span>
          <span>Obesidade</span>
        </div>
      </section>

      <section className="card action-card">
        <button type="button" className="action-row" onClick={onReconfigure}>
          <span className="action-icon">
            <RefreshCw size={19} />
          </span>
          <span className="action-copy">
            <strong>Reconfigurar meu plano</strong>
            <span>
              Mude objetivo, rotina, foco ou limitações. Refaz as autoavaliações e gera um novo plano de {profile.weeks}{' '}
              semanas — seu histórico é mantido.
            </span>
          </span>
          <ChevronRight size={18} className="muted" />
        </button>
        <button
          type="button"
          className="action-row"
          onClick={() => {
            setDayDraft(plan.trainingDays);
            setSheet('days');
          }}
        >
          <span className="action-icon tone-indigo">
            <CalendarDays size={19} />
          </span>
          <span className="action-copy">
            <strong>Dias de treino</strong>
            <span>{plan.trainingDays.map((d) => WEEKDAYS_SHORT[d]).join(' · ')} — escolha em quais dias da semana você quer treinar.</span>
          </span>
          <ChevronRight size={18} className="muted" />
        </button>
        <div className="action-row action-row-static">
          <span className="action-icon tone-mint">
            <HeartPulse size={19} />
          </span>
          <span className="action-copy">
            <strong>Autoavaliação inicial</strong>
            <span>
              {profile.assessment.pushups} flexões · {profile.assessment.squats} agachamentos · prancha de{' '}
              {profile.assessment.plankSeconds}s
            </span>
          </span>
        </div>
      </section>

      <section className="settings-section">
        <div className="section-head">
          <div>
            <div className="eyebrow">Durante o treino</div>
            <h2 className="section-title">Experiência</h2>
          </div>
          <Settings2 size={18} className="muted" />
        </div>
        <div className="card settings-card">
          <div className="setting-row">
            <span className="setting-icon tone-indigo">
              <Volume2 size={19} />
            </span>
            <div className="setting-copy">
              <strong>Sons do treino</strong>
              <span>Bipes para início, descanso e fim de série.</span>
            </div>
            <Toggle checked={settings.sound} onChange={toggle('sound')} label="Sons do treino" />
          </div>
          <div className="setting-row">
            <span className="setting-icon tone-amber">
              <Vibrate size={19} />
            </span>
            <div className="setting-copy">
              <strong>Vibração</strong>
              <span>Toque háptico ao concluir séries e descansos.</span>
            </div>
            <Toggle checked={settings.haptics} onChange={toggle('haptics')} label="Vibração" />
          </div>
          <div className="setting-row">
            <span className="setting-icon tone-mint">
              <Eye size={19} />
            </span>
            <div className="setting-copy">
              <strong>Animações reduzidas</strong>
              <span>Bonecos em pose estática para economizar bateria.</span>
            </div>
            <Toggle checked={settings.reducedMotion} onChange={toggle('reducedMotion')} label="Animações reduzidas" />
          </div>
          <div className="setting-row">
            <span className="setting-icon tone-mint">
              <Dumbbell size={19} />
            </span>
            <div className="setting-copy">
              <strong>Tenho elástico</strong>
              <span>Adiciona 2 exercícios com mini band a cada treino que falta.</span>
            </div>
            <Toggle checked={!!settings.band} onChange={(v) => updateSettings({ band: v })} label="Tenho elástico" />
          </div>
          <div className="setting-row">
            <span className="setting-icon tone-mint">
              <Backpack size={19} />
            </span>
            <div className="setting-copy">
              <strong>Mochila com peso</strong>
              <span>Adiciona 2 exercícios com mochila e livros a cada treino que falta.</span>
            </div>
            <Toggle checked={!!settings.backpack} onChange={(v) => updateSettings({ backpack: v })} label="Mochila com peso" />
          </div>
          <div className="setting-row">
            <span className="setting-icon tone-accent">
              {settings.theme === 'dark' ? <Moon size={19} /> : <Sun size={19} />}
            </span>
            <div className="setting-copy">
              <strong>Tema escuro</strong>
              <span>Ideal para treinar à noite e economizar bateria.</span>
            </div>
            <Toggle
              checked={settings.theme === 'dark'}
              onChange={(v) => updateSettings({ theme: v ? 'dark' : 'light' })}
              label="Tema escuro"
            />
          </div>
        </div>
      </section>

      <section className="settings-section">
        <div className="section-head">
          <div>
            <div className="eyebrow">Rotina</div>
            <h2 className="section-title">Lembretes</h2>
          </div>
          <Bell size={18} className="muted" />
        </div>
        <div className="card settings-card">
          <div className="setting-row">
            <span className="setting-icon tone-indigo">
              <Smartphone size={19} />
            </span>
            <div className="setting-copy">
              <strong>Lembrete diário</strong>
              <span>Uma notificação no horário escolhido para lembrar de treinar (app Android).</span>
            </div>
            <Toggle
              checked={settings.remindersEnabled}
              onChange={(v) => updateSettings({ remindersEnabled: v })}
              label="Lembrete diário"
            />
          </div>
          {settings.remindersEnabled && (
            <div className="setting-row setting-row-time">
              <span className="setting-icon tone-amber">
                <Bell size={18} />
              </span>
              <div className="setting-copy">
                <strong>Horário do lembrete</strong>
                <span>Escolha o momento em que você costuma estar livre.</span>
              </div>
              <input
                type="time"
                className="time-input"
                value={settings.reminderTime}
                onChange={(e) => updateSettings({ reminderTime: e.target.value || '19:00' })}
                aria-label="Horário do lembrete"
              />
            </div>
          )}
        </div>
      </section>

      <UpdatePanel />

      <section className="settings-section">
        <div className="section-head">
          <div>
            <div className="eyebrow">Seus dados ficam no aparelho</div>
            <h2 className="section-title">Backup e privacidade</h2>
          </div>
          <FileJson size={18} className="muted" />
        </div>
        <div className="card action-card">
          <button type="button" className="action-row" onClick={openExport}>
            <span className="action-icon">
              <Download size={19} />
            </span>
            <span className="action-copy">
              <strong>Exportar meus dados</strong>
              <span>Gere um arquivo JSON com perfil, plano, histórico e pesos.</span>
            </span>
            <ChevronRight size={18} className="muted" />
          </button>
          <button type="button" className="action-row" onClick={() => { setImportText(''); setImportError(''); setSheet('import'); }}>
            <span className="action-icon tone-indigo">
              <Upload size={19} />
            </span>
            <span className="action-copy">
              <strong>Importar backup</strong>
              <span>Restaure seus dados a partir de um arquivo exportado.</span>
            </span>
            <ChevronRight size={18} className="muted" />
          </button>
          <button type="button" className="action-row action-row-danger" onClick={() => { setConfirmText(''); setSheet('reset'); }}>
            <span className="action-icon">
              <Trash2 size={19} />
            </span>
            <span className="action-copy">
              <strong>Apagar tudo e recomeçar</strong>
              <span>Remove perfil, plano, histórico e registros deste aparelho.</span>
            </span>
            <ChevronRight size={18} className="muted" />
          </button>
        </div>
      </section>

      <div className="notice">
        <Info size={18} />
        <p>
          O Corpo Livre funciona offline e não envia seus dados para servidores. Ele apoia seus treinos, mas não substitui
          avaliação médica ou acompanhamento profissional. Em caso de lesão, condição de saúde ou gravidez, consulte um
          profissional antes de começar.
        </p>
      </div>

      <div className="about-foot">
        <span>Corpo Livre · versão 1.0.0</span>
        <span>Feito para treinar em qualquer lugar.</span>
      </div>

      <Sheet open={sheet === 'days'} onClose={() => setSheet(null)} title="Dias de treino">
        <div className="sheet-stack">
          <p className="muted">Marque os dias da semana em que você quer treinar. Os treinos que ainda não foram feitos passam para os novos dias.</p>
          <WeekdayPicker value={dayDraft} onChange={setDayDraft} />
          {dayDraft.length !== plan.trainingDays.length && (
            <div className="notice notice-soft">
              <Info size={16} />
              <span>
                Mudar de {plan.trainingDays.length} para {dayDraft.length} dias por semana gera um novo plano. Seu histórico é mantido.{hasActiveWorkout ? ' O treino em andamento será descartado.' : ''}
              </span>
            </div>
          )}
          <button
            type="button"
            className="btn btn-primary btn-block"
            disabled={dayDraft.join() === plan.trainingDays.join()}
            onClick={() => {
              updateTrainingDays(dayDraft);
              setSheet(null);
            }}
          >
            <Check size={18} /> Salvar dias
          </button>
        </div>
      </Sheet>

      <Sheet open={sheet === 'export'} onClose={() => setSheet(null)} title="Exportar dados">
        <div className="sheet-stack">
          <p className="sheet-lead">
            Este é o seu backup completo. Copie o texto ou baixe o arquivo e guarde em um lugar seguro.
          </p>
          <textarea id="export-json" className="json-area" readOnly value={exportText} rows={9} aria-label="Dados exportados em JSON" />
          <div className="sheet-actions">
            <button type="button" className="btn btn-primary" onClick={copyExport}>
              {copied ? <Check size={17} /> : <ClipboardCopy size={17} />} {copied ? 'Copiado!' : 'Copiar JSON'}
            </button>
            <button type="button" className="btn btn-secondary" onClick={downloadExport}>
              <Download size={17} /> Baixar arquivo
            </button>
          </div>
          <p className="micro-note">
            No APK Android, o botão “Copiar JSON” é a forma mais simples de guardar o backup em outro app.
          </p>
        </div>
      </Sheet>

      <Sheet open={sheet === 'import'} onClose={() => setSheet(null)} title="Importar backup">
        <div className="sheet-stack">
          <p className="sheet-lead">
            Selecione um arquivo JSON exportado pelo Corpo Livre ou cole o conteúdo abaixo. Isso substitui os dados atuais
            do app.
          </p>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="file-input"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) readFile(file);
            }}
          />
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => fileRef.current?.click()}>
            <Upload size={16} /> Escolher arquivo JSON
          </button>
          <textarea
            className="json-area"
            rows={8}
            value={importText}
            onChange={(e) => {
              setImportText(e.target.value);
              setImportError('');
            }}
            placeholder="Cole aqui o conteúdo do backup…"
            aria-label="Backup em JSON para importar"
          />
          {importError && (
            <div className="notice notice-warn">
              <AlertTriangle size={18} />
              <p>{importError}</p>
            </div>
          )}
          <button type="button" className="btn btn-primary" onClick={applyImport} disabled={!importText.trim()}>
            <Upload size={17} /> Importar e substituir dados
          </button>
        </div>
      </Sheet>

      <Sheet open={sheet === 'reset'} onClose={() => setSheet(null)} title="Apagar tudo">
        <div className="sheet-stack">
          <div className="notice notice-warn">
            <AlertTriangle size={18} />
            <p>
              Isso apaga perfil, plano, histórico de treinos, pesos e preferências deste aparelho. Não há como desfazer.
            </p>
          </div>
          <label className="field">
            <span>Digite APAGAR para confirmar</span>
            <input
              className="text-input"
              type="text"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value.toUpperCase())}
              placeholder="APAGAR"
              autoCapitalize="characters"
            />
          </label>
          <button
            type="button"
            className="btn btn-danger"
            disabled={confirmText.trim() !== 'APAGAR'}
            onClick={() => {
              setSheet(null);
              resetAll();
            }}
          >
            <Trash2 size={17} /> Apagar tudo e recomeçar
          </button>
        </div>
      </Sheet>
    </div>
  );
}
