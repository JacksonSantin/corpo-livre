import { describe, expect, it } from 'vitest';
import { EXERCISE_MAP } from '../data/exercises';
import { generatePlan, getNextSession, getPhaseForWeek } from '../lib/plan';
import type { Goal, Level, Limitation, Plan, Profile } from '../types';

const NOW = new Date('2026-01-05T12:00:00.000Z');

function makeProfile(patch: Partial<Profile> = {}): Profile {
  return {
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
    ...patch,
  };
}

const GOALS: Goal[] = ['emagrecer', 'hipertrofia', 'forca', 'resistencia', 'habilidades', 'saude'];
const LEVELS: Level[] = ['iniciante', 'intermediario', 'avancado'];
const LIMITATIONS: Limitation[] = ['joelhos', 'ombros', 'lombar', 'punhos'];

function validatePlan(plan: Plan) {
  const { profile } = plan;
  expect(plan.sessions).toHaveLength(profile.daysPerWeek * profile.weeks);
  expect(new Set(plan.sessions.map((s) => s.id)).size).toBe(plan.sessions.length);
  expect(plan.trainingDays).toHaveLength(profile.daysPerWeek);
  expect(plan.trainingDays.every((d) => d >= 0 && d <= 6)).toBe(true);

  // Fases contíguas cobrindo todas as semanas.
  expect(plan.phases[0].startWeek).toBe(1);
  expect(plan.phases[plan.phases.length - 1].endWeek).toBe(profile.weeks);
  plan.phases.forEach((phase, i) => {
    expect(phase.endWeek).toBeGreaterThanOrEqual(phase.startWeek);
    if (i > 0) expect(phase.startWeek).toBe(plan.phases[i - 1].endWeek + 1);
    expect(getPhaseForWeek(plan, phase.startWeek).name).toBe(phase.name);
  });

  const testSessions = plan.sessions.filter((s) => s.isTest);
  expect(testSessions).toHaveLength(1);
  expect(testSessions[0].week).toBe(profile.weeks);
  expect(testSessions[0].items.some((i) => i.exerciseId === 'agachamento')).toBe(true);
  expect(testSessions[0].items.some((i) => i.exerciseId === 'prancha-frontal')).toBe(true);

  for (const session of plan.sessions) {
    expect(session.items.length).toBeGreaterThanOrEqual(4);
    expect(session.estimatedMinutes).toBeGreaterThanOrEqual(5);
    expect(session.estimatedMinutes).toBeLessThanOrEqual(profile.sessionMinutes * 2 + 10);
    const blocks = new Set(session.items.map((i) => i.block));
    expect(blocks.has('aquecimento')).toBe(true);
    expect(blocks.has('principal')).toBe(true);
    expect(blocks.has('finalizacao')).toBe(true);

    const principals = session.items.filter((i) => i.block === 'principal');
    expect(principals.length).toBeGreaterThanOrEqual(session.isTest ? 3 : 3);

    const ids = session.items.map((i) => i.exerciseId);
    expect(new Set(ids).size, `duplicate exercise in ${session.id}: ${ids.join(', ')}`).toBe(ids.length);

    for (const item of session.items) {
      const ex = EXERCISE_MAP[item.exerciseId];
      expect(ex, `missing exercise ${item.exerciseId}`).toBeDefined();
      expect(item.sets).toBeGreaterThanOrEqual(1);
      expect(item.sets).toBeLessThanOrEqual(4);
      expect(item.restSeconds).toBeGreaterThanOrEqual(5);
      if (ex.unit === 'seconds') {
        expect(item.seconds, `${ex.id} seconds`).toBeGreaterThanOrEqual(10);
        expect(item.reps).toBeUndefined();
      } else {
        expect(item.reps, `${ex.id} reps`).toBeGreaterThanOrEqual(3);
        expect(item.seconds).toBeUndefined();
      }
      for (const limitation of profile.limitations) {
        expect(
          ex.contraindications ?? [],
          `${ex.id} contraindicado para ${limitation} em ${session.id}`,
        ).not.toContain(limitation);
      }
    }
  }

  // Deloads.
  for (const week of plan.summary.deloadWeeks) {
    const sessions = plan.sessions.filter((s) => s.week === week);
    expect(sessions.every((s) => s.isDeload)).toBe(true);
    const previous = plan.sessions.filter((s) => s.week === week - 1);
    const sumSets = (list: typeof sessions) =>
      list.reduce((sum, s) => sum + s.items.reduce((a, i) => a + i.sets, 0), 0);
    expect(sumSets(sessions)).toBeLessThan(sumSets(previous));
  }

  expect(plan.summary.totalSessions).toBe(plan.sessions.length);
  expect(plan.summary.totalMinutes).toBe(plan.sessions.reduce((sum, s) => sum + s.estimatedMinutes, 0));
  expect(plan.summary.goalLabel.length).toBeGreaterThan(2);
  expect(plan.summary.weeklyVolumeLabel.length).toBeGreaterThan(5);
  expect(plan.bmi).toBeGreaterThan(15);
}

describe('gerador de plano', () => {
  it('é determinístico para o mesmo perfil e data', () => {
    const profile = makeProfile();
    expect(generatePlan(profile, NOW)).toEqual(generatePlan(profile, NOW));
  });

  it('gera plano consistente para todos os objetivos e níveis', () => {
    for (const goal of GOALS) {
      for (const level of LEVELS) {
        const plan = generatePlan(makeProfile({ goal, level }), NOW);
        validatePlan(plan);
      }
    }
  });

  it('funciona para todas as frequências, durações e semanas', () => {
    for (const daysPerWeek of [2, 3, 4, 5, 6]) {
      for (const sessionMinutes of [15, 25, 35, 45, 60]) {
        validatePlan(generatePlan(makeProfile({ daysPerWeek, sessionMinutes }), NOW));
      }
    }
    for (const weeks of [8, 12, 16, 24]) {
      validatePlan(generatePlan(makeProfile({ weeks }), NOW));
    }
  });

  it('respeita cada limitação isolada e todas juntas em todos os níveis', () => {
    for (const level of LEVELS) {
      for (const lim of LIMITATIONS) {
        validatePlan(generatePlan(makeProfile({ level, limitations: [lim], goal: 'forca' }), NOW));
        validatePlan(generatePlan(makeProfile({ level, limitations: [lim], goal: 'emagrecer' }), NOW));
      }
      validatePlan(generatePlan(makeProfile({ level, limitations: LIMITATIONS, goal: 'habilidades' }), NOW));
    }
  });

  it('faz o volume evoluir ao longo das semanas (sem contar deload e teste)', () => {
    for (const goal of GOALS) {
      const plan = generatePlan(makeProfile({ goal, level: 'intermediario', weeks: 12, daysPerWeek: 4, sessionMinutes: 45 }), NOW);
      const volume = (week: number) =>
        plan.sessions
          .filter((s) => s.week === week && !s.isTest)
          .reduce(
            (sum, s) =>
              sum +
              s.items.reduce(
                (a, i) => a + i.sets * (EXERCISE_MAP[i.exerciseId].unit === 'seconds' ? i.seconds ?? 0 : i.reps ?? 0),
                0,
              ),
            0,
          );
      const early = volume(2);
      const late = Math.max(volume(plan.summary.deloadWeeks[0] - 1), volume(plan.summary.deloadWeeks[0] + 2), volume(10));
      expect(late, `progressão de volume para ${goal}: ${early} → ${late}`).toBeGreaterThan(early * 1.12);
    }
  });

  it('adaptação de deload: semanas 8 não têm deload; 12+ têm semanas leves', () => {
    expect(generatePlan(makeProfile({ weeks: 8 }), NOW).summary.deloadWeeks).toHaveLength(0);
    expect(generatePlan(makeProfile({ weeks: 12 }), NOW).summary.deloadWeeks).toEqual([6]);
    expect(generatePlan(makeProfile({ weeks: 24 }), NOW).summary.deloadWeeks).toEqual([12, 18]);
  });

  it('o foco muda a distribuição de exercícios', () => {
    const count = (plan: Plan, categories: string[]) =>
      plan.sessions
        .filter((s) => !s.isTest)
        .flatMap((s) => s.items.filter((i) => i.block === 'principal'))
        .filter((i) => categories.includes(EXERCISE_MAP[i.exerciseId].category)).length;
    const upper = generatePlan(makeProfile({ focus: 'superiores' }), NOW);
    const lower = generatePlan(makeProfile({ focus: 'inferiores' }), NOW);
    const core = generatePlan(makeProfile({ focus: 'core' }), NOW);
    expect(count(upper, ['empurrar'])).toBeGreaterThan(count(lower, ['empurrar']));
    expect(count(lower, ['pernas'])).toBeGreaterThan(count(upper, ['pernas']));
    expect(count(core, ['core'])).toBeGreaterThan(count(upper, ['core']));
  });

  it('o nível e a autoavaliação mudam o ponto de partida', () => {
    const weak = generatePlan(makeProfile({ level: 'iniciante', assessment: { pushups: 0, squats: 5, plankSeconds: 10 } }), NOW);
    const strong = generatePlan(makeProfile({ level: 'avancado', assessment: { pushups: 40, squats: 60, plankSeconds: 120 } }), NOW);
    const firstPush = (plan: Plan) => {
      const item = plan.sessions[0].items.find(
        (i) => i.block === 'principal' && EXERCISE_MAP[i.exerciseId].category === 'empurrar',
      );
      return item ? EXERCISE_MAP[item.exerciseId].level : 0;
    };
    expect(firstPush(strong)).toBeGreaterThan(firstPush(weak));

    const weakTest = weak.sessions[weak.sessions.length - 1];
    expect(weakTest.isTest).toBe(true);
    expect(
      weakTest.items.find((i) => (i.note ?? '').startsWith('Teste de flexões')),
    ).toBeDefined();
  });

  it('limita o volume principal conforme a duração da sessão', () => {
    const short = generatePlan(makeProfile({ sessionMinutes: 15, daysPerWeek: 6, level: 'avancado', goal: 'hipertrofia' }), NOW);
    const long = generatePlan(makeProfile({ sessionMinutes: 60, daysPerWeek: 6, level: 'avancado', goal: 'hipertrofia' }), NOW);
    const mainCount = (p: Plan) => p.sessions[0].items.filter((i) => i.block === 'principal').length;
    const totalMain = (p: Plan) =>
      p.sessions.reduce((sum, s) => sum + s.items.filter((i) => i.block === 'principal').length, 0);
    expect(mainCount(short)).toBeLessThan(mainCount(long));
    expect(totalMain(short)).toBeLessThan(totalMain(long));
  });

  it('getNextSession devolve o primeiro treino ainda não concluído', () => {
    const plan = generatePlan(makeProfile(), NOW);
    expect(getNextSession(plan, [])?.id).toBe(plan.sessions[0].id);
    expect(getNextSession(plan, [{ sessionId: plan.sessions[0].id }])?.id).toBe(plan.sessions[1].id);
    expect(
      getNextSession(plan, plan.sessions.map((s) => ({ sessionId: s.id }))),
    ).toBeNull();
  });

  it('normaliza perfis com valores fora da faixa', () => {
    const plan = generatePlan(
      makeProfile({ name: '', age: 5, heightCm: 100, weightKg: 10, daysPerWeek: 9, sessionMinutes: 5, weeks: 3 }),
      NOW,
    );
    expect(plan.profile.age).toBe(12);
    expect(plan.profile.heightCm).toBe(120);
    expect(plan.profile.weightKg).toBe(30);
    expect(plan.profile.daysPerWeek).toBe(6);
    expect(plan.profile.sessionMinutes).toBe(15);
    expect(plan.profile.weeks).toBe(8);
    expect(plan.profile.name).toBe('Atleta');
    validatePlan(plan);
  });

  it('perfis magros/obesos recebem IMC coerente', () => {
    const low = generatePlan(makeProfile({ weightKg: 45, heightCm: 180 }), NOW);
    const high = generatePlan(makeProfile({ weightKg: 130, heightCm: 170 }), NOW);
    expect(low.bmi).toBeLessThan(18.5);
    expect(low.bmiLabel).toBe('Abaixo do peso');
    expect(high.bmi).toBeGreaterThanOrEqual(30);
    expect(high.bmiLabel).toBe('Obesidade');
  });

  describe('dias da semana escolhidos pelo usuário', () => {
    it('usa exatamente os dias escolhidos em todas as semanas', () => {
      const plan = generatePlan(makeProfile({ daysPerWeek: 3, trainingDays: [1, 3, 6] }), NOW);
      validatePlan(plan);
      expect(plan.trainingDays).toEqual([1, 3, 6]);
      expect(plan.profile.trainingDays).toEqual([1, 3, 6]);
      expect(new Set(plan.sessions.map((s) => s.dayIndex))).toEqual(new Set([1, 3, 6]));
    });

    it('a quantidade de dias escolhidos manda sobre daysPerWeek', () => {
      const plan = generatePlan(makeProfile({ daysPerWeek: 3, trainingDays: [0, 2, 3, 4, 5] }), NOW);
      expect(plan.profile.daysPerWeek).toBe(5);
      expect(plan.sessions).toHaveLength(5 * plan.profile.weeks);
    });

    it('ordena, remove repetidos e ignora seleção inválida', () => {
      expect(generatePlan(makeProfile({ trainingDays: [4, 0, 4, 2] }), NOW).trainingDays).toEqual([0, 2, 4]);
      // 1 dia só, 7 dias ou índices fora de 0–6: volta ao padrão da frequência.
      for (const trainingDays of [[2], [0, 1, 2, 3, 4, 5, 6], [9, -1]]) {
        const plan = generatePlan(makeProfile({ daysPerWeek: 3, trainingDays }), NOW);
        expect(plan.trainingDays).toEqual([0, 2, 4]);
      }
    });
  });
});
