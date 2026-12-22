import { describe, expect, it } from 'vitest';
import { CATEGORY_LABELS, EXERCISES, EXERCISE_MAP, getExercise, migrateLegacyIds } from '../data/exercises';
import { hasFigure } from '../data/figures';

describe('catálogo de exercícios', () => {
  it('tem 63 exercícios com IDs únicos', () => {
    expect(EXERCISES).toHaveLength(63);
    expect(new Set(EXERCISES.map((e) => e.id)).size).toBe(63);
    expect(Object.keys(EXERCISE_MAP)).toHaveLength(63);
  });

  it('cobre as seis categorias', () => {
    const counts: Record<string, number> = {};
    for (const ex of EXERCISES) counts[ex.category] = (counts[ex.category] ?? 0) + 1;
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CATEGORY_LABELS).sort());
    for (const cat of Object.keys(CATEGORY_LABELS)) expect(counts[cat]).toBeGreaterThanOrEqual(cat === 'puxar' ? 2 : 6);
  });

  it('cada exercício tem figura 3D e conteúdo didático completo', () => {
    for (const ex of EXERCISES) {
      expect(hasFigure(ex.id), ex.id).toBe(true);
      expect(ex.name.length).toBeGreaterThan(2);
      expect(ex.description.length).toBeGreaterThan(30);
      expect(ex.steps.length).toBeGreaterThanOrEqual(3);
      expect(ex.tips.length).toBeGreaterThanOrEqual(2);
      expect(ex.mistakes.length).toBeGreaterThanOrEqual(2);
      expect(ex.muscles.length).toBeGreaterThanOrEqual(1);
      expect(ex.met).toBeGreaterThan(2);
      expect([1, 2, 3]).toContain(ex.level);
      expect(['reps', 'seconds']).toContain(ex.unit);
    }
  });

  it('getExercise devolve o exercício ou lança erro para ID inválido', () => {
    expect(getExercise('flexao')?.name).toBe('Flexão tradicional');
    expect(() => getExercise('nao-existe')).toThrow();
  });

  it('migrateLegacyIds troca o id antigo da parada de mãos em plano, histórico e treino ativo', () => {
    const old = {
      plan: { sessions: [{ items: [{ exerciseId: 'handstand-parede' }, { exerciseId: 'flexao' }] }] },
      logs: [{ exercises: [{ exerciseId: 'handstand-parede', sets: [] }] }],
      activeWorkout: { setsDone: [{ exerciseId: 'handstand-parede' }] },
    };
    const next = migrateLegacyIds(old);
    expect(JSON.stringify(next)).not.toContain('handstand-parede');
    expect(next.plan.sessions[0].items.map((i) => i.exerciseId)).toEqual(['pike-isometrico', 'flexao']);
    expect(getExercise(next.logs[0].exercises[0].exerciseId).name).toBe('Pike isométrico');
  });
});
