import { describe, expect, it } from 'vitest';
import { FIGURE_IDS, figureFor } from '../data/figures';
import { EXERCISES } from '../data/exercises';
import { STAND } from '../data/figures/kit';
import { cycleMs, dot, poseAt, resolveBody, type V3 } from '../lib/body';
import { boneMatrices, handContact, humanPoints, restMatrices, rigScene, supportHeight } from '../lib/human-rig';
import { overlapMeter, readHuman } from './body-overlap';
import { MUSCLE_GROUPS, muscleHighlight } from '../lib/muscles';

const human = readHuman();
const { rig } = human;
const overlap = overlapMeter(human);
const col = (m: number[], c: number): V3 => [m[c * 4], m[c * 4 + 1], m[c * 4 + 2]];

describe('corpo humano', () => {
  it('o .glb tem todos os ossos, em bases ortonormais e destras', () => {
    for (const m of restMatrices(rig)) {
      const [x, y, z] = [col(m, 0), col(m, 1), col(m, 2)];
      expect(dot(x, y)).toBeCloseTo(0, 5);
      expect(dot(x, x)).toBeCloseTo(1, 5);
      expect(x[1] * y[2] - x[2] * y[1]).toBeCloseTo(z[0], 5);
    }
  });

  it('em pé: pés chatos, apontando para a frente', () => {
    const { points: p } = humanPoints(rig, resolveBody(STAND), rigScene([]));
    for (const s of ['l', 'r'] as const) {
      expect(p[`${s}Ball`][1]).toBeCloseTo(0.02, 2);
      expect(p[`${s}Toe`][0]).toBeGreaterThan(p[`${s}Foot`][0] + 0.1);
    }
  });

  it('acha o apoio de mãos e pés em caixas', () => {
    const box = { center: [0, 0.2, 0] as V3, size: [0.4, 0.4, 0.4] as V3 };
    expect(supportHeight([0, 0.45, 0], [box])).toBeCloseTo(0.4);
    expect(supportHeight([1, 0.45, 0], [box])).toBe(0);
    expect(handContact([0.25, 0.3, 0], [box])).toEqual({ weight: 1, normal: [1, 0, 0] });
    expect(handContact([1, 1, 0], [box]).weight).toBe(0);
  });

  it('todo exercício tem músculos para destacar, o principal mais forte', () => {
    for (const ex of EXERCISES) for (const name of ex.muscles) expect(Math.max(...muscleHighlight([name])), `${ex.id}: ${name}`).toBe(1);
    const h = muscleHighlight(['Peitoral', 'Tríceps']);
    expect(h[MUSCLE_GROUPS.indexOf('pectorals')]).toBeGreaterThan(h[MUSCLE_GROUPS.indexOf('triceps')]);
    expect(h[MUSCLE_GROUPS.indexOf('quads')]).toBe(0);
  });

  it.each(FIGURE_IDS)('%s: movimento contínuo e acima do chão', (id) => {
    const fig = figureFor(id);
    const scene = rigScene(fig.steps.map((s) => s.pose), fig.props, fig.steps.some((s) => s.holds?.length === 2));
    const dt = 1000 / 60;
    let prev: number[][] | undefined;
    const low = { y: 0, at: '' };
    const jump = { deg: 0, at: '' };
    for (let t = 0; t <= cycleMs(fig.steps); t += dt) {
      const pose = poseAt(fig.steps, t).pose;
      const { points } = humanPoints(rig, pose, scene);
      for (const k of ['lBall', 'rBall', 'lToe', 'rToe', 'lHandTip', 'rHandTip'] as const) {
        if (points[k][1] < low.y) Object.assign(low, { y: points[k][1], at: `${k} em ${Math.round(t)} ms` });
      }
      const now = boneMatrices(rig, pose, scene);
      if (!now.flat().every(Number.isFinite)) throw new Error(`matriz inválida em ${Math.round(t)} ms`);
      if (prev) {
        for (let i = 0; i < now.length; i += 1) {
          for (const c of [0, 2]) {
            const deg = (Math.acos(Math.min(1, dot(col(now[i], c), col(prev[i], c)))) * 180) / Math.PI;
            if (deg > jump.deg) Object.assign(jump, { deg, at: `${rig.names[i]} em ${Math.round(t)} ms` });
          }
        }
      }
      prev = now;
    }
    expect(low.y, `abaixo do chão: ${low.at}`).toBeGreaterThan(-0.02);
    // Braço que estica rápido (burpee) chega a 65° por quadro; osso que vira de lado passa de 90°.
    expect(jump.deg, `giro brusco: ${jump.at}`).toBeLessThan(75);
  });

  it.each(FIGURE_IDS)('%s: uma parte do corpo não atravessa a outra', (id) => {
    for (const [pair, { depth, ms }] of Object.entries(overlap(figureFor(id)))) {
      // Mão apoiada na pele e barriga contra a coxa se comprimem; acima disto, atravessam.
      expect(depth, `${pair} em ${ms} ms`).toBeLessThan(pair === 'coxa no peito' ? 0.095 : 0.06);
    }
  });
});
