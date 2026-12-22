import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type {
  ActiveWorkout,
  AppData,
  Profile,
  Settings,
  WeightEntry,
  WorkoutLog,
} from '../types';
import { migrateLegacyIds } from '../data/exercises';
import { generatePlan, sanitizeTrainingDays, withExtras } from './plan';
import { dateKey } from './labels';

export const DEFAULT_SETTINGS: Settings = {
  sound: true,
  haptics: true,
  reducedMotion: false,
  remindersEnabled: false,
  reminderTime: '19:00',
  theme: 'dark',
  autoAdvance: true,
  band: false,
  backpack: false,
};

const EMPTY_DATA: AppData = {
  profile: null,
  plan: null,
  logs: [],
  weights: [],
  settings: DEFAULT_SETTINGS,
  activeWorkout: null,
};

export interface AppStore extends AppData {
  completeOnboarding: (profile: Profile) => void;
  regeneratePlan: (profile: Profile) => void;
  /** Troca os dias da semana de treino. Mesma quantidade de dias: mantém o plano e o progresso; senão gera um novo plano. */
  updateTrainingDays: (days: number[]) => void;
  saveWorkout: (log: WorkoutLog) => void;
  addWeight: (kg: number, date?: string) => void;
  removeWeight: (id: string) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  startWorkout: (sessionId: string) => void;
  updateActiveWorkout: (patch: Partial<ActiveWorkout>) => void;
  clearActiveWorkout: () => void;
  replaceData: (data: Partial<AppData>) => void;
  resetAll: () => void;
}

let idCounter = 0;
const newId = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${(idCounter += 1).toString(36)}`;

export const useAppStore = create<AppStore>()(
  persist(
    (set, get) => {
      const newPlan = (profile: Profile) => withExtras(generatePlan(profile), get().settings);
      return {
        ...EMPTY_DATA,
        completeOnboarding: (profile) => {
          const plan = newPlan(profile);
          const weights = get().weights;
          const hasToday = weights.some((w) => dateKey(new Date(w.date)) === dateKey(new Date()));
          const nextWeights: WeightEntry[] =
            weights.length === 0 || !hasToday
              ? [
                  ...weights,
                  { id: newId('w'), date: new Date().toISOString(), kg: profile.weightKg },
                ]
              : weights;
          set({
            profile: plan.profile,
            plan,
            weights: nextWeights,
            activeWorkout: null,
          });
        },
        regeneratePlan: (profile) => {
          const plan = newPlan(profile);
          set({ profile: plan.profile, plan, activeWorkout: null });
        },
        updateTrainingDays: (days) => {
          const { profile, plan, logs } = get();
          const chosen = sanitizeTrainingDays(days);
          if (!profile || !plan || !chosen) return;
          if (chosen.length !== plan.trainingDays.length) {
            const next = newPlan({ ...profile, daysPerWeek: chosen.length, trainingDays: chosen });
            set({ profile: next.profile, plan: next, activeWorkout: null });
            return;
          }
          // Mesma quantidade: cada sessão pendente vai para o dia que ocupa a mesma posição na semana.
          const done = new Set(logs.map((l) => l.sessionId));
          const position = new Map(plan.trainingDays.map((d, i) => [d, i]));
          const sessions = plan.sessions.map((session) => {
            const pos = position.get(session.dayIndex);
            if (done.has(session.id) || pos === undefined) return session;
            return { ...session, dayIndex: chosen[pos] };
          });
          set({
            plan: { ...plan, sessions, trainingDays: chosen, profile: { ...plan.profile, trainingDays: chosen } },
            profile: { ...profile, trainingDays: chosen },
          });
        },
        saveWorkout: (log) => {
          set((state) => ({
            logs: [...state.logs, log],
            activeWorkout: state.activeWorkout
              ? { ...state.activeWorkout, saved: true, elapsedSeconds: log.durationSeconds }
              : null,
          }));
        },
        addWeight: (kg, date) => {
          const iso = date ?? new Date().toISOString();
          const key = dateKey(new Date(iso));
          set((state) => {
            const existing = state.weights.find((w) => dateKey(new Date(w.date)) === key);
            if (existing) {
              return {
                weights: state.weights.map((w) => (w.id === existing.id ? { ...w, kg, date: iso } : w)),
              };
            }
            return {
              weights: [...state.weights, { id: newId('w'), date: iso, kg }].sort(
                (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
              ),
            };
          });
        },
        removeWeight: (id) => set((state) => ({ weights: state.weights.filter((w) => w.id !== id) })),
        updateSettings: (patch) =>
          set((state) => {
            const settings = { ...state.settings, ...patch };
            if ((patch.band === undefined && patch.backpack === undefined) || !state.plan) return { settings };
            const keep = new Set(state.logs.map((l) => l.sessionId));
            if (state.activeWorkout) keep.add(state.activeWorkout.sessionId);
            return { settings, plan: withExtras(state.plan, settings, keep) };
          }),
        startWorkout: (sessionId) => {
          const existing = get().activeWorkout;
          if (existing && existing.sessionId === sessionId) return;
          set({
            activeWorkout: {
              sessionId,
              startedAt: Date.now(),
              elapsedSeconds: 0,
              itemIndex: 0,
              setsDone: [],
              passed: [],
            },
          });
        },
        updateActiveWorkout: (patch) =>
          set((state) => (state.activeWorkout ? { activeWorkout: { ...state.activeWorkout, ...patch } } : {})),
        clearActiveWorkout: () => set({ activeWorkout: null }),
        replaceData: (raw) => {
          const data = migrateLegacyIds(raw);
          set((state) => ({
            profile: data.profile ?? state.profile,
            plan: data.plan ?? state.plan,
            logs: Array.isArray(data.logs) ? data.logs : state.logs,
            weights: Array.isArray(data.weights) ? data.weights : state.weights,
            settings: { ...DEFAULT_SETTINGS, ...(data.settings ?? state.settings) },
            activeWorkout: null,
          }));
        },
        resetAll: () => set({ ...EMPTY_DATA, settings: { ...DEFAULT_SETTINGS } }),
      };
    },
    {
      name: 'corpo-livre-v1',
      storage: createJSONStorage(() => localStorage),
      merge: (persisted, current) => ({ ...current, ...migrateLegacyIds(persisted as Partial<AppStore>) }),
      partialize: (state) => ({
        profile: state.profile,
        plan: state.plan,
        logs: state.logs,
        weights: state.weights,
        settings: state.settings,
        activeWorkout: state.activeWorkout,
      }),
    },
  ),
);
