import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Home,
  TrendingUp,
  UserRound,
  X,
  type LucideIcon,
} from 'lucide-react';
import { BottomNav } from './components/BottomNav';
import { WorkoutPlayer } from './components/WorkoutPlayer';
import { Sheet } from './components/ui';
import { applyStatusBarTheme, initNative, isNative, onBackButton, syncReminder } from './lib/native';
import { useAppStore } from './lib/store';
import { HomeScreen } from './screens/Home';
import { PlanScreen } from './screens/Plan';
import { LibraryScreen, ExerciseDetailSheet } from './screens/Library';
import { ProgressScreen } from './screens/Progress';
import { ProfileScreen } from './screens/Profile';
import { Onboarding } from './screens/Onboarding';
import type { Tab } from './types-ui';

const NAV_ITEMS: { id: Tab; label: string; icon: LucideIcon }[] = [
  { id: 'home', label: 'Início', icon: Home },
  { id: 'plan', label: 'Plano', icon: CalendarDays },
  { id: 'library', label: 'Biblioteca', icon: BookOpen },
  { id: 'progress', label: 'Progresso', icon: TrendingUp },
  { id: 'profile', label: 'Perfil', icon: UserRound },
];

export default function App() {
  const profile = useAppStore((s) => s.profile);
  const plan = useAppStore((s) => s.plan);
  const active = useAppStore((s) => s.activeWorkout);
  const settings = useAppStore((s) => s.settings);
  const completeOnboarding = useAppStore((s) => s.completeOnboarding);
  const regeneratePlan = useAppStore((s) => s.regeneratePlan);
  const startWorkout = useAppStore((s) => s.startWorkout);

  const [tab, setTab] = useState<Tab>('home');
  const [detailId, setDetailId] = useState<string | null>(null);
  const [reconfiguring, setReconfiguring] = useState(false);
  // O player pode ser minimizado mantendo o treino em andamento para continuar depois.
  const [playerOpen, setPlayerOpen] = useState(() => !!useAppStore.getState().activeWorkout);
  const [pendingSession, setPendingSession] = useState<string | null>(null);
  const [toast, setToast] = useState<{ id: number; message: string } | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);
  const mainRef = useRef<HTMLDivElement>(null);

  const showToast = useCallback((message: string) => {
    setToast({ id: Date.now(), message });
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2400);
  }, []);

  // Inicialização nativa + tema.
  useEffect(() => {
    void initNative(settings.theme);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme;
    document.documentElement.dataset.reducedMotion = String(settings.reducedMotion);
    const meta = document.querySelector('meta[name="theme-color"]');
    meta?.setAttribute('content', settings.theme === 'dark' ? '#09090f' : '#f2f0f8');
    void applyStatusBarTheme(settings.theme);
  }, [settings.theme, settings.reducedMotion]);

  // Lembretes diários (Android nativo).
  useEffect(() => {
    if (settings.remindersEnabled && isNative) {
      void syncReminder(settings).then((result) => {
        if (result === 'denied') showToast('Permissão de notificações negada. Ative nas configurações do aparelho.');
        else if (result === 'scheduled') showToast(`Lembrete diário ativado para ${settings.reminderTime}.`);
      });
    } else if (!settings.remindersEnabled && isNative) {
      void syncReminder(settings);
    }
  }, [settings.remindersEnabled, settings.reminderTime]); // eslint-disable-line react-hooks/exhaustive-deps

  // Botão físico de voltar (Android).
  useEffect(() => {
    return onBackButton(() => {
      if (pendingSession) {
        setPendingSession(null);
        return true;
      }
      if (detailId) {
        setDetailId(null);
        return true;
      }
      if (reconfiguring) {
        setReconfiguring(false);
        return true;
      }
      if (active && playerOpen) {
        showToast('Use o X para sair ou finalizar o treino.');
        return true;
      }
      if (tab !== 'home') {
        setTab('home');
        mainRef.current?.scrollTo({ top: 0 });
        return true;
      }
      return false;
    });
  }, [pendingSession, detailId, reconfiguring, active, playerOpen, tab, showToast]);

  // Rola para o topo ao trocar de aba.
  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [tab]);

  // Se os dados forem apagados, volta para a aba inicial.
  useEffect(() => {
    if (!profile) {
      setTab('home');
      setReconfiguring(false);
    }
  }, [profile]);

  const handleStart = useCallback(
    (sessionId: string) => {
      if (active && active.sessionId !== sessionId) {
        setPendingSession(sessionId);
        return;
      }
      startWorkout(sessionId);
      setPlayerOpen(true);
      setReconfiguring(false);
    },
    [active, startWorkout],
  );

  if (!profile || !plan) {
    return (
      <div className="app-viewport">
        <div className="app-frame onboarding-frame">
          <Onboarding
            mode="initial"
            onComplete={(p) => {
              completeOnboarding(p);
              setTab('home');
              showToast('Plano criado! Bora para o primeiro treino.');
            }}
          />
          <Toast toast={toast} onClose={() => setToast(null)} />
        </div>
      </div>
    );
  }

  return (
    <div className="app-viewport">
      <div className="app-frame">
        <main className="app-main" ref={mainRef}>
          {tab === 'home' && <HomeScreen onNavigate={setTab} onStart={handleStart} onOpenExercise={setDetailId} />}
          {tab === 'plan' && <PlanScreen onStart={handleStart} onReconfigure={() => setReconfiguring(true)} />}
          {tab === 'library' && <LibraryScreen onOpen={setDetailId} />}
          {tab === 'progress' && <ProgressScreen onGoPlan={() => setTab('plan')} />}
          {tab === 'profile' && <ProfileScreen onReconfigure={() => setReconfiguring(true)} />}
        </main>

        <BottomNav items={NAV_ITEMS} active={tab} onChange={setTab} />

        {active && playerOpen && (
          <WorkoutPlayer
            onExit={(saved) => {
              setPlayerOpen(false);
              setTab('home');
              if (saved) showToast('Treino salvo! Progresso atualizado.');
            }}
            onOpenExercise={setDetailId}
          />
        )}

        <ExerciseDetailSheet exerciseId={detailId} onClose={() => setDetailId(null)} onOpenExercise={setDetailId} />

        {reconfiguring && (
          <div className="fullscreen-layer">
            <Onboarding
              mode="reconfigure"
              initial={profile}
              onCancel={() => setReconfiguring(false)}
              onComplete={(p) => {
                regeneratePlan(p);
                setReconfiguring(false);
                setTab('home');
                showToast('Novo plano gerado com sucesso!');
              }}
            />
          </div>
        )}

        <Sheet open={!!pendingSession} onClose={() => setPendingSession(null)} title="Substituir treino em andamento?">
          <div className="sheet-stack">
            <p className="sheet-lead">
              Você tem um treino em andamento. Iniciar outro agora descarta o progresso do treino atual.
            </p>
            <div className="sheet-actions">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  if (pendingSession) {
                    startWorkout(pendingSession);
                    setPlayerOpen(true);
                  }
                  setPendingSession(null);
                }}
              >
                Começar novo treino
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => setPendingSession(null)}>
                Manter o atual
              </button>
            </div>
          </div>
        </Sheet>

        <Toast toast={toast} onClose={() => setToast(null)} />
      </div>
    </div>
  );
}

function Toast({ toast, onClose }: { toast: { id: number; message: string } | null; onClose: () => void }) {
  if (!toast) return null;
  return (
    <div className="toast" role="status" key={toast.id}>
      <CheckCircle2 size={18} />
      <span>{toast.message}</span>
      <button type="button" onClick={onClose} aria-label="Fechar aviso">
        <X size={15} />
      </button>
    </div>
  );
}
