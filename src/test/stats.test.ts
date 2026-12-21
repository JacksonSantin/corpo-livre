import { describe, expect, it } from 'vitest';
import { EXERCISE_MAP } from '../data/exercises';
import {
  achievements,
  bmiAdvice,
  estimateCalories,
  lastNDays,
  levelInfo,
  personalRecords,
  streakInfo,
  totalSetsInLog,
  trainingTotals,
  muscleVolume,
  weeklySeries,
  weekActivity,
  weeklyXp,
  workoutCalories,
  workoutXp,
  xpForLevel,
} from '../lib/stats';
import { generatePlan } from '../lib/plan';
import { DEFAULT_SETTINGS } from '../lib/store';
import type { Profile, WorkoutLog } from '../types';

const profile: Profile = {
  name: 'Teste',
  sex: 'outro',
  age: 30,
  heightCm: 175,
  weightKg: 75,
  level: 'intermediario',
  goal: 'hipertrofia',
  focus: 'corpo-inteiro',
  daysPerWeek: 3,
  sessionMinutes: 35,
  weeks: 12,
  limitations: [],
  assessment: { pushups: 10, squats: 25, plankSeconds: 45 },
};

function makeLog(
  id: string,
  completedAt: Date,
  patch: Partial<WorkoutLog> = {},
): WorkoutLog {
  return {
    id,
    sessionId: `s-${id}`,
    week: 1,
    dayIndex: 0,
    title: 'Treino',
    completedAt: completedAt.toISOString(),
    durationSeconds: 1800,
    exercises: [
      { exerciseId: 'flexao', sets: [{ reps: 10 }, { reps: 12 }] },
      { exerciseId: 'prancha-frontal', sets: [{ seconds: 45 }] },
    ],
    difficulty: 'na-medida',
    xp: 90,
    estimatedCalories: 200,
    ...patch,
  };
}

describe('estatísticas', () => {
  it('calcula níveis e XP de forma cumulativa', () => {
    expect(xpForLevel(1)).toBe(0);
    expect(xpForLevel(2)).toBe(100);
    expect(xpForLevel(3)).toBe(300);
    expect(levelInfo(0).level).toBe(1);
    expect(levelInfo(0).progress).toBe(0);
    expect(levelInfo(99).level).toBe(1);
    expect(levelInfo(100).level).toBe(2);
    expect(levelInfo(250).level).toBe(2);
    expect(levelInfo(250).progress).toBeCloseTo(0.75, 6);
    expect(levelInfo(300).level).toBe(3);
    expect(levelInfo(10_000_000).level).toBe(20);
    expect(levelInfo(10_000_000).title).toBe('Lenda da calistenia');
  });

  it('XP do treino cresce com séries e é maior em treinos pesados', () => {
    expect(workoutXp(0, 'leve')).toBe(50);
    expect(workoutXp(0, 'na-medida')).toBe(55);
    expect(workoutXp(0, 'pesado')).toBe(60);
    expect(workoutXp(10, 'na-medida')).toBe(95);
    expect(workoutXp(10, 'pesado')).toBeGreaterThan(workoutXp(10, 'na-medida'));
    expect(workoutXp(10, 'na-medida')).toBeGreaterThan(workoutXp(10, 'leve'));
  });

  it('estima calorias proporcionalmente ao peso e ao tempo', () => {
    const plan = generatePlan(profile, new Date(2026, 0, 5, 12));
    const session = plan.sessions[0];
    const item = session.items[0];
    const ex = EXERCISE_MAP[item.exerciseId];
    const light = estimateCalories(ex, item, 60);
    const heavy = estimateCalories(ex, item, 120);
    expect(light).toBeGreaterThanOrEqual(0);
    expect(heavy).toBeGreaterThanOrEqual(light * 2 - 1);

    const full = workoutCalories(
      plan,
      session.id,
      session.items.map((i) => ({ exerciseId: i.exerciseId, sets: Array(i.sets).fill({}) })),
      75,
    );
    const half = workoutCalories(
      plan,
      session.id,
      session.items.slice(0, 1).map((i) => ({ exerciseId: i.exerciseId, sets: [{}] })),
      75,
    );
    expect(full).toBeGreaterThan(half);
    expect(workoutCalories(plan, 'nao-existe', [], 75)).toBe(0);
  });

  it('streak considera treino de hoje ou de ontem e guarda o melhor', () => {
    const now = new Date(2026, 0, 15, 12, 0, 0);
    expect(streakInfo([], now)).toEqual({ current: 0, best: 0, trainedToday: false });

    const logs = [
      makeLog('a', new Date(2026, 0, 13, 8)),
      makeLog('b', new Date(2026, 0, 14, 8)),
      makeLog('c', new Date(2026, 0, 15, 8)),
      makeLog('d', new Date(2026, 0, 15, 20)),
      makeLog('e', new Date(2026, 0, 2, 8)),
      makeLog('f', new Date(2026, 0, 3, 8)),
      makeLog('g', new Date(2026, 0, 4, 8)),
      makeLog('h', new Date(2026, 0, 5, 8)),
    ];
    const info = streakInfo(logs, now);
    expect(info.current).toBe(3);
    expect(info.best).toBe(4);
    expect(info.trainedToday).toBe(true);

    // Sem treinar hoje, mas com ontem: sequência continua viva.
    expect(streakInfo(logs.slice(0, 2), now).current).toBe(2);
    expect(streakInfo(logs.slice(0, 2), now).trainedToday).toBe(false);
    // Último treino há 2 dias zera a sequência atual.
    expect(streakInfo([logs[0]], now).current).toBe(0);
    expect(streakInfo([logs[0]], now).best).toBe(1);
  });

  it('registra recordes pessoais por exercício, separando repetições e segundos', () => {
    const logs = [
      makeLog('a', new Date(2026, 0, 1), {
        exercises: [
          { exerciseId: 'flexao', sets: [{ reps: 8 }, { reps: 12 }] },
          { exerciseId: 'prancha-frontal', sets: [{ seconds: 30 }] },
        ],
      }),
      makeLog('b', new Date(2026, 0, 2), {
        exercises: [
          { exerciseId: 'flexao', sets: [{ reps: 10 }] },
          { exerciseId: 'prancha-frontal', sets: [{ seconds: 70 }] },
          { exerciseId: 'inexistente', sets: [{ reps: 99 }] },
        ],
      }),
    ];
    const records = personalRecords(logs);
    const flexao = records.find((r) => r.exerciseId === 'flexao');
    const prancha = records.find((r) => r.exerciseId === 'prancha-frontal');
    expect(flexao).toMatchObject({ best: 12, unit: 'reps' });
    expect(prancha).toMatchObject({ best: 70, unit: 'seconds' });
    expect(records.find((r) => r.exerciseId === 'inexistente')).toBeUndefined();
    expect(records).toHaveLength(2);
  });

  it('calcula XP semanal apenas dos últimos 7 dias', () => {
    const now = new Date();
    const recent = new Date(now);
    recent.setDate(now.getDate() - 2);
    const old = new Date(now);
    old.setDate(now.getDate() - 20);
    const logs = [
      makeLog('a', now, { xp: 100 }),
      makeLog('b', recent, { xp: 50 }),
      makeLog('c', old, { xp: 999 }),
    ];
    expect(weeklyXp(logs)).toBe(150);
    expect(weeklyXp([])).toBe(0);
  });

  it('monta a atividade da semana de segunda a domingo', () => {
    const now = new Date(2026, 0, 14, 12); // quarta-feira
    const logs = [
      makeLog('a', new Date(2026, 0, 12, 9), { durationSeconds: 1200 }),
      makeLog('b', new Date(2026, 0, 14, 9), { durationSeconds: 2400 }),
      makeLog('c', new Date(2026, 0, 14, 19), { durationSeconds: 600 }),
      makeLog('d', new Date(2026, 0, 11, 9), { durationSeconds: 3000 }), // domingo anterior
    ];
    const week = weekActivity(logs, now);
    expect(week.map((w) => w.label)).toEqual(['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']);
    expect(week[0]).toMatchObject({ trained: true, minutes: 20 });
    expect(week[1]).toMatchObject({ trained: false, minutes: 0 });
    expect(week[2]).toMatchObject({ trained: true, minutes: 50 });
    expect(week.slice(3).every((w) => !w.trained)).toBe(true);
  });

  it('lista os últimos N dias marcando treinos', () => {
    const now = new Date(2026, 0, 14, 12);
    const logs = [makeLog('a', new Date(2026, 0, 14, 9)), makeLog('b', new Date(2026, 0, 10, 9))];
    const days = lastNDays(logs, 7, now);
    expect(days).toHaveLength(7);
    expect(days[6].trained).toBe(true);
    expect(days[2].trained).toBe(true);
    expect(days.filter((d) => d.trained)).toHaveLength(2);
    expect(new Set(days.map((d) => d.key)).size).toBe(7);
  });

  it('desbloqueia conquistas conforme o uso', () => {
    const none = achievements([], 0);
    expect(none).toHaveLength(8);
    expect(none.every((a) => !a.unlocked)).toBe(true);

    const now = new Date();
    const logs = Array.from({ length: 10 }, (_, i) => {
      const day = new Date(now);
      day.setDate(now.getDate() - (9 - i));
      return makeLog(`l${i}`, day, {
        durationSeconds: 1800,
        exercises: [{ exerciseId: EXERCISE_MAP[Object.keys(EXERCISE_MAP)[i]].id, sets: [{ reps: 5 }] }],
      });
    });
    const many = achievements(logs, 3);
    const byId = Object.fromEntries(many.map((a) => [a.id, a]));
    expect(byId.first.unlocked).toBe(true);
    expect(byId.streak3.unlocked).toBe(true);
    expect(byId.streak7.unlocked).toBe(true);
    expect(byId.ten.unlocked).toBe(true);
    expect(byId.minutes300.unlocked).toBe(true);
    expect(byId.explorer.unlocked).toBe(true);
    expect(byId.scale.unlocked).toBe(true);
    expect(byId.streak30.unlocked).toBe(false);
    expect(byId.streak30.progress).toBeCloseTo(10 / 30, 6);
  });

  it('dá conselhos de IMC coerentes com o objetivo', () => {
    expect(bmiAdvice(profile, 22)).toMatch(/Hidrate-se/);
    expect(bmiAdvice({ ...profile, goal: 'emagrecer' }, 30)).toMatch(/caminhadas/);
    expect(bmiAdvice({ ...profile, goal: 'saude' }, 17)).toMatch(/abaixo da faixa/);
  });

  it('conta séries totais de um treino', () => {
    expect(totalSetsInLog(makeLog('a', new Date()))).toBe(3);
  });

  it('configurações padrão são válidas', () => {
    expect(DEFAULT_SETTINGS.sound).toBe(true);
    expect(DEFAULT_SETTINGS.reminderTime).toMatch(/^\d{2}:\d{2}$/);
    expect(typeof DEFAULT_SETTINGS.autoAdvance).toBe('boolean');
  });
});

describe('séries para os gráficos de evolução', () => {
  // Quarta-feira, 16/12/2026, meio-dia.
  const now = new Date(2026, 11, 16, 12, 0, 0);

  it('weeklySeries agrupa por semana (segunda a domingo) e termina na semana atual', () => {
    const logs = [
      makeLog('a', new Date(2026, 11, 14, 8)), // segunda desta semana
      makeLog('b', new Date(2026, 11, 13, 20)), // domingo da semana anterior
      makeLog('c', new Date(2026, 11, 7, 9), { durationSeconds: 600 }),
      makeLog('old', new Date(2026, 9, 1, 9)), // fora da janela
    ];
    const weeks = weeklySeries(logs, 4, now);
    expect(weeks).toHaveLength(4);
    expect(weeks[3].key).toBe('2026-12-14');
    expect(weeks[3].label).toBe('14/12');
    expect(weeks.map((w) => w.workouts)).toEqual([0, 0, 2, 1]);
    expect(weeks[2].minutes).toBe(40);
    expect(weeks[3].sets).toBe(3);
    expect(weeklySeries([], 3, now).every((w) => w.workouts === 0 && w.minutes === 0)).toBe(true);
  });

  it('muscleVolume compara o período atual com o anterior', () => {
    const logs = [
      makeLog('a', new Date(2026, 11, 10)),
      makeLog('b', new Date(2026, 10, 1), { exercises: [{ exerciseId: 'flexao', sets: [{ reps: 8 }] }] }),
      makeLog('fora', new Date(2026, 5, 1)),
    ];
    const vol = muscleVolume(logs, 28, now);
    const peitoral = vol.find((m) => m.muscle === 'Peitoral');
    expect(peitoral).toEqual({ muscle: 'Peitoral', sets: 2, previous: 1 });
    expect(vol[0].sets).toBeGreaterThanOrEqual(vol[vol.length - 1].sets);
    expect(muscleVolume([], 28, now)).toEqual([]);
  });

  it('trainingTotals soma séries, repetições, segundos e exercícios distintos', () => {
    const t = trainingTotals([makeLog('a', now), makeLog('b', now)]);
    expect(t).toEqual({ workouts: 2, minutes: 60, sets: 6, reps: 44, holdSeconds: 90, uniqueExercises: 2 });
    expect(trainingTotals([]).sets).toBe(0);
  });
});
