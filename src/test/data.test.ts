import { describe, expect, it } from 'vitest';
import { ANIMATIONS } from '../data/animations';
import { CATEGORY_LABELS, EXERCISES, EXERCISE_MAP, getExercise } from '../data/exercises';

describe('catálogo de exercícios', () => {
  it('tem 46 exercícios com IDs únicos', () => {
    expect(EXERCISES).toHaveLength(46);
    expect(new Set(EXERCISES.map((e) => e.id)).size).toBe(46);
    expect(Object.keys(EXERCISE_MAP)).toHaveLength(46);
  });

  it('cobre as cinco categorias', () => {
    const counts: Record<string, number> = {};
    for (const ex of EXERCISES) counts[ex.category] = (counts[ex.category] ?? 0) + 1;
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CATEGORY_LABELS).sort());
    for (const cat of Object.keys(CATEGORY_LABELS)) expect(counts[cat]).toBeGreaterThanOrEqual(6);
  });

  it('cada exercício tem animação válida e conteúdo didático completo', () => {
    for (const ex of EXERCISES) {
      expect(ANIMATIONS[ex.animation], `${ex.id} → ${ex.animation}`).toBeDefined();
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

  it('todas as animações têm poses e durações coerentes', () => {
    for (const [id, def] of Object.entries(ANIMATIONS)) {
      expect(def.poses.length, id).toBeGreaterThanOrEqual(2);
      if (def.durations) expect(def.durations, id).toHaveLength(def.poses.length);
      for (const pose of def.poses) {
        if (def.rig === 'side') {
          expect(pose, id).toHaveProperty('shoulder');
          expect(pose, id).toHaveProperty('wrist');
          expect(pose, id).toHaveProperty('ankle');
        } else {
          expect(pose, id).toHaveProperty('chest');
          expect(pose, id).toHaveProperty('wristL');
          expect(pose, id).toHaveProperty('kneeR');
        }
      }
    }
  });

  it('getExercise devolve o exercício ou lança erro para ID inválido', () => {
    expect(getExercise('flexao')?.name).toBe('Flexão tradicional');
    expect(() => getExercise('nao-existe')).toThrow();
  });
});
