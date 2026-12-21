import { describe, expect, it } from 'vitest';
import { ANIMATIONS } from '../data/animations';
import { CATEGORY_LABELS, EXERCISES, EXERCISE_MAP, getExercise } from '../data/exercises';
import { resolvedPoseAt } from '../data/animation-kit';
import { BODY, solvePose } from '../lib/mannequin';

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

  it('todas as animações têm poses 3D e durações coerentes', () => {
    for (const [id, def] of Object.entries(ANIMATIONS)) {
      expect(def.poses.length, id).toBeGreaterThanOrEqual(2);
      expect(def.poses.length, id).toBe(def.durations.length);
      for (const d of def.durations) expect(d, id).toBeGreaterThan(0);
      for (const pose of def.poses) {
        for (const key of ['hip', 'chest', 'handL', 'handR', 'footL', 'footR'] as const) {
          expect(pose[key], `${id}.${key}`).toHaveLength(3);
          for (const n of pose[key]) expect(Number.isFinite(n), `${id}.${key}`).toBe(true);
        }
      }
    }
  });

  it('o solver de IK mantém ossos com comprimento fixo e juntas finitas', () => {
    for (const [id, def] of Object.entries(ANIMATIONS)) {
      const sk = solvePose(resolvedPoseAt(def, 0.37));
      const dist = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
      for (const [a, b, len] of [
        [sk.shoulderL, sk.elbowL, BODY.upperArm],
        [sk.elbowL, sk.wristL, BODY.forearm],
        [sk.shoulderR, sk.elbowR, BODY.upperArm],
        [sk.elbowR, sk.wristR, BODY.forearm],
        [sk.hipL, sk.kneeL, BODY.thigh],
        [sk.kneeL, sk.ankleL, BODY.shin],
        [sk.hipR, sk.kneeR, BODY.thigh],
        [sk.kneeR, sk.ankleR, BODY.shin],
        [sk.hip, sk.chest, BODY.torso],
      ] as const) {
        expect(dist(a, b), id).toBeCloseTo(len, 2);
      }
      expect(sk.head[1], id).toBeLessThan(2.6);
      expect(sk.kneeL[1], id).toBeGreaterThan(-0.25);
    }
  });

  it('getExercise devolve o exercício ou lança erro para ID inválido', () => {
    expect(getExercise('flexao')?.name).toBe('Flexão tradicional');
    expect(() => getExercise('nao-existe')).toThrow();
  });
});
