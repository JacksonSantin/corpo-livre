import { beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, useAppStore } from '../lib/store';
import type { Profile, WorkoutLog } from '../types';

const profile: Profile = {
  name: 'Jackson',
  sex: 'masculino',
  age: 32,
  heightCm: 178,
  weightKg: 82,
  level: 'intermediario',
  goal: 'emagrecer',
  focus: 'corpo-inteiro',
  daysPerWeek: 3,
  sessionMinutes: 35,
  weeks: 12,
  limitations: ['joelhos'],
  assessment: { pushups: 12, squats: 30, plankSeconds: 50 },
};

const log = (id: string, sessionId: string): WorkoutLog => ({
  id,
  sessionId,
  week: 1,
  dayIndex: 0,
  title: 'Treino',
  completedAt: new Date().toISOString(),
  durationSeconds: 1500,
  exercises: [{ exerciseId: 'flexao', sets: [{ reps: 10 }] }],
  difficulty: 'na-medida',
  xp: 80,
  estimatedCalories: 110,
});

describe('store do app', () => {
  beforeEach(() => {
    useAppStore.getState().resetAll();
  });

  it('começa vazio com as configurações padrão', () => {
    const s = useAppStore.getState();
    expect(s.profile).toBeNull();
    expect(s.plan).toBeNull();
    expect(s.logs).toEqual([]);
    expect(s.weights).toEqual([]);
    expect(s.settings).toEqual(DEFAULT_SETTINGS);
    expect(s.activeWorkout).toBeNull();
  });

  it('completeOnboarding cria plano, normaliza o perfil e registra o peso inicial', () => {
    useAppStore.getState().completeOnboarding(profile);
    const s = useAppStore.getState();
    expect(s.profile?.name).toBe('Jackson');
    expect(s.plan?.sessions).toHaveLength(3 * 12);
    expect(s.plan?.profile.limitations).toEqual(['joelhos']);
    expect(s.weights).toHaveLength(1);
    expect(s.weights[0].kg).toBe(82);
    for (const session of s.plan!.sessions) {
      for (const item of session.items) {
        expect(item.exerciseId).not.toBe('agachamento-com-salto');
        expect(item.exerciseId).not.toBe('agachamento-pistol');
      }
    }
  });

  it('regeneratePlan troca o plano, mantém o histórico e descarta treino ativo', () => {
    const store = useAppStore.getState();
    store.completeOnboarding(profile);
    const firstPlanId = useAppStore.getState().plan!.sessions[0].id;
    const firstSession = useAppStore.getState().plan!.sessions[0];
    useAppStore.getState().startWorkout(firstSession.id);
    useAppStore.getState().saveWorkout(log('l1', firstSession.id));
    expect(useAppStore.getState().activeWorkout).not.toBeNull();

    useAppStore.getState().regeneratePlan({ ...profile, daysPerWeek: 5, level: 'avancado' });
    const s = useAppStore.getState();
    expect(s.profile?.daysPerWeek).toBe(5);
    expect(s.plan?.sessions).toHaveLength(5 * 12);
    expect(s.plan?.sessions[0].id).not.toBe(firstPlanId);
    expect(s.logs).toHaveLength(1);
    expect(s.activeWorkout).toBeNull();
  });

  it('startWorkout inicia, mantém o mesmo treino e substitui por outro', () => {
    useAppStore.getState().completeOnboarding(profile);
    const [a, b] = useAppStore.getState().plan!.sessions;
    useAppStore.getState().startWorkout(a.id);
    const started = useAppStore.getState().activeWorkout!;
    expect(started.sessionId).toBe(a.id);
    expect(started.itemIndex).toBe(0);
    expect(started.setsDone).toEqual([]);

    useAppStore.getState().updateActiveWorkout({ itemIndex: 2, elapsedSeconds: 45 });
    useAppStore.getState().startWorkout(a.id);
    expect(useAppStore.getState().activeWorkout?.itemIndex).toBe(2);
    expect(useAppStore.getState().activeWorkout?.elapsedSeconds).toBe(45);

    useAppStore.getState().startWorkout(b.id);
    expect(useAppStore.getState().activeWorkout?.sessionId).toBe(b.id);
    expect(useAppStore.getState().activeWorkout?.itemIndex).toBe(0);
    expect(useAppStore.getState().activeWorkout?.elapsedSeconds).toBe(0);
  });

  it('saveWorkout adiciona o registro e marca o treino ativo como salvo', () => {
    useAppStore.getState().completeOnboarding(profile);
    const first = useAppStore.getState().plan!.sessions[0];
    useAppStore.getState().startWorkout(first.id);
    useAppStore.getState().saveWorkout(log('l1', first.id));
    const s = useAppStore.getState();
    expect(s.logs).toHaveLength(1);
    expect(s.logs[0].id).toBe('l1');
    expect(s.activeWorkout?.saved).toBe(true);
    expect(s.activeWorkout?.elapsedSeconds).toBe(1500);
    useAppStore.getState().clearActiveWorkout();
    expect(useAppStore.getState().activeWorkout).toBeNull();
  });

  it('addWeight cria/atualiza o registro do dia e removeWeight apaga', () => {
    useAppStore.getState().addWeight(80, '2026-01-01T10:00:00');
    useAppStore.getState().addWeight(79.2, '2026-01-01T20:00:00');
    useAppStore.getState().addWeight(78.8, '2026-01-03T08:00:00');
    let weights = useAppStore.getState().weights;
    expect(weights).toHaveLength(2);
    expect(weights.find((w) => w.date.startsWith('2026-01-01'))?.kg).toBe(79.2);
    expect(weights.map((w) => w.kg)).toEqual([79.2, 78.8]);
    useAppStore.getState().removeWeight(weights[0].id);
    weights = useAppStore.getState().weights;
    expect(weights).toHaveLength(1);
    expect(weights[0].kg).toBe(78.8);
  });

  it('updateSettings mescla alterações parciais', () => {
    useAppStore.getState().updateSettings({ theme: 'light', sound: false });
    const s = useAppStore.getState();
    expect(s.settings.theme).toBe('light');
    expect(s.settings.sound).toBe(false);
    expect(s.settings.haptics).toBe(true);
    expect(s.settings.reminderTime).toBe('19:00');
  });

  it('replaceData importa backup e protege contra campos inválidos', () => {
    useAppStore.getState().completeOnboarding(profile);
    const { profile: p, plan, logs, weights, settings } = useAppStore.getState();
    useAppStore.getState().resetAll();
    useAppStore.getState().replaceData({
      profile: p,
      plan,
      logs: [...logs, log('l1', plan!.sessions[0].id)],
      weights,
      settings: { ...settings, theme: 'light' },
    });
    let s = useAppStore.getState();
    expect(s.profile?.name).toBe('Jackson');
    expect(s.logs).toHaveLength(1);
    expect(s.settings.theme).toBe('light');
    expect(s.settings.haptics).toBe(true);

    useAppStore.getState().replaceData({ logs: 'inválido' as unknown as WorkoutLog[], activeWorkout: { foo: 1 } as never });
    s = useAppStore.getState();
    expect(s.logs).toHaveLength(1);
    expect(s.activeWorkout).toBeNull();
  });

  it('resetAll limpa tudo e restaura as configurações padrão', () => {
    useAppStore.getState().completeOnboarding(profile);
    useAppStore.getState().updateSettings({ theme: 'light', remindersEnabled: true });
    useAppStore.getState().resetAll();
    const s = useAppStore.getState();
    expect(s.profile).toBeNull();
    expect(s.plan).toBeNull();
    expect(s.logs).toEqual([]);
    expect(s.weights).toEqual([]);
    expect(s.activeWorkout).toBeNull();
    expect(s.settings).toEqual(DEFAULT_SETTINGS);
  });

  it('updateTrainingDays com a mesma quantidade move só os treinos pendentes', () => {
    useAppStore.getState().completeOnboarding(profile);
    const before = useAppStore.getState().plan!;
    const first = before.sessions[0];
    useAppStore.getState().startWorkout(first.id);
    useAppStore.getState().saveWorkout(log('l1', first.id));
    const [d0, d1, d2] = before.trainingDays;

    useAppStore.getState().updateTrainingDays([1, 3, 5]);
    const s = useAppStore.getState();
    expect(s.plan!.sessions).toHaveLength(before.sessions.length);
    expect(s.plan!.sessions.map((x) => x.id)).toEqual(before.sessions.map((x) => x.id));
    expect(s.plan!.trainingDays).toEqual([1, 3, 5]);
    expect(s.profile!.trainingDays).toEqual([1, 3, 5]);
    // O treino já feito mantém o dia em que aconteceu; os pendentes seguem a posição na semana.
    expect(s.plan!.sessions[0].dayIndex).toBe(first.dayIndex);
    const pending = s.plan!.sessions.filter((x) => x.id !== first.id);
    expect(pending.every((x) => [1, 3, 5].includes(x.dayIndex))).toBe(true);
    expect(s.plan!.sessions[1].dayIndex).toBe([1, 3, 5][[d0, d1, d2].indexOf(before.sessions[1].dayIndex)]);
    expect(s.logs).toHaveLength(1);
  });

  it('updateTrainingDays com outra quantidade gera um novo plano e mantém o histórico', () => {
    useAppStore.getState().completeOnboarding(profile);
    const first = useAppStore.getState().plan!.sessions[0];
    useAppStore.getState().startWorkout(first.id);
    useAppStore.getState().saveWorkout(log('l1', first.id));

    useAppStore.getState().updateTrainingDays([0, 1, 2, 4]);
    const s = useAppStore.getState();
    expect(s.plan!.trainingDays).toEqual([0, 1, 2, 4]);
    expect(s.profile!.daysPerWeek).toBe(4);
    expect(s.plan!.sessions).toHaveLength(4 * s.profile!.weeks);
    expect(s.logs).toHaveLength(1);
    expect(s.activeWorkout).toBeNull();
  });

  it('updateTrainingDays ignora seleção inválida', () => {
    useAppStore.getState().completeOnboarding(profile);
    const before = useAppStore.getState().plan;
    useAppStore.getState().updateTrainingDays([3]);
    expect(useAppStore.getState().plan).toBe(before);
  });

  it('replaceData (importar backup) migra o id antigo da parada de mãos', () => {
    useAppStore.getState().completeOnboarding(profile);
    const plan = JSON.parse(JSON.stringify(useAppStore.getState().plan));
    plan.sessions[0].items[0].exerciseId = 'handstand-parede';
    useAppStore.getState().replaceData({ plan });
    expect(useAppStore.getState().plan!.sessions[0].items[0].exerciseId).toBe('pike-isometrico');
  });

  it('elástico adiciona 2 extras nos treinos pendentes sem tirar nenhum, e desligar desfaz', () => {
    const state = () => useAppStore.getState();
    state().completeOnboarding(profile);
    const before = state().plan!.sessions;
    state().saveWorkout(log('l1', before[0].id));

    state().updateSettings({ band: true });
    const after = state().plan!.sessions;
    expect(after[0]).toEqual(before[0]);
    expect(after[after.length - 1]).toEqual(before[before.length - 1]);
    const ids = after[1].items.map((i) => i.exerciseId);
    expect(ids).toEqual(expect.arrayContaining(before[1].items.map((i) => i.exerciseId)));
    expect(ids).toHaveLength(before[1].items.length + 2);
    // limitação de joelhos do perfil
    expect(JSON.stringify(after)).not.toContain('agachamento-elastico');

    state().regeneratePlan(profile);
    expect(state().plan!.sessions[0].items.some((i) => i.exerciseId.endsWith('-elastico'))).toBe(true);

    state().updateSettings({ band: false });
    expect(JSON.stringify(state().plan)).not.toContain('-elastico');
  });

  it('mochila adiciona 2 extras e convive com o elástico', () => {
    const state = () => useAppStore.getState();
    state().completeOnboarding(profile);
    const base = state().plan!.sessions[0].items.length;

    state().updateSettings({ backpack: true });
    expect(state().plan!.sessions[0].items).toHaveLength(base + 2);
    state().updateSettings({ band: true });
    expect(state().plan!.sessions[0].items).toHaveLength(base + 4);
    state().updateSettings({ backpack: false });
    expect(state().plan!.sessions[0].items).toHaveLength(base + 2);
    expect(JSON.stringify(state().plan)).not.toContain('-mochila');
  });
});
