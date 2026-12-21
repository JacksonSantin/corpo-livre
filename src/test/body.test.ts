import { describe, expect, it } from 'vitest';
import {
  BONES,
  FLOOR,
  JOINTS,
  blend,
  cycleMs,
  distance,
  makeFigure,
  mirror,
  mirrorJoint,
  poseAt,
  resolveBody,
  solveTwoBone,
  type BodySpec,
  type Pose,
} from '../lib/body';
import { FIGURE_IDS, figureFor } from '../data/figures';
import { STAND } from '../data/figures/kit';
import { EXERCISES } from '../data/exercises';

function expectBones(pose: Pose, label: string) {
  for (const bone of BONES) {
    expect(distance(pose[bone.from], pose[bone.to]), `${label}: ${bone.from}→${bone.to}`).toBeCloseTo(bone.length, 6);
  }
}

function expectAboveFloor(pose: Pose, label: string) {
  for (const j of JOINTS) {
    expect(pose[j][1], `${label}: ${j}`).toBeGreaterThanOrEqual(FLOOR - 1e-6);
    for (const n of pose[j]) expect(Number.isFinite(n), `${label}: ${j}`).toBe(true);
  }
}

describe('cinemática do boneco', () => {
  it('em pé: pés no chão e cabeça a ~1,64 m', () => {
    const pose = resolveBody(STAND);
    expectBones(pose, 'em pé');
    expect(pose.lFoot[1]).toBeCloseTo(FLOOR, 3);
    expect(pose.head[1]).toBeCloseTo(FLOOR + 0.88 + 0.54 + 0.17, 2);
    expect(pose.lHip[2]).toBeGreaterThan(0); // z = esquerda
    expect(pose.rShoulder[2]).toBeLessThan(0);
  });

  it('IK de dois ossos alcança o alvo e preserva os comprimentos', () => {
    const { mid, end } = solveTwoBone([0, 1, 0], [0.3, 0.6, 0], 0.44, 0.44, [1, 0, 0]);
    expect(distance(end, [0.3, 0.6, 0])).toBeLessThan(1e-9);
    expect(distance([0, 1, 0], mid)).toBeCloseTo(0.44, 9);
    expect(distance(mid, end)).toBeCloseTo(0.44, 9);
    expect(mid[0]).toBeGreaterThan(0.15); // dobra para o lado do pole
  });

  it('posicionamento automático encosta a junta mais baixa no chão', () => {
    const pose = resolveBody({ ...STAND, pelvis: undefined, trunk: [90, 0], lLeg: { upper: [90, 180], lower: [90, 180] } });
    const min = Math.min(...JOINTS.map((j) => pose[j][1]));
    expect(min).toBeCloseTo(FLOOR, 6);
  });

  it('keep mantém o pé plantado e anchor mantém a junta no lugar', () => {
    const a = resolveBody(STAND);
    const b = resolveBody({ ...STAND, pelvis: [-0.2, 0.6, 0], lLeg: { keep: true, bend: [90, 0] }, rLeg: { keep: true, bend: [90, 0] } }, a);
    expect(distance(a.lFoot, b.lFoot)).toBeLessThan(1e-9);
    const c = resolveBody({ trunk: [150, 0], anchor: 'lFoot', lLeg: { upper: [10, 0], lower: [0, 0] }, rLeg: { upper: [10, 0], lower: [0, 0] } }, a);
    expect(distance(a.lFoot, c.lFoot)).toBeLessThan(1e-6);
  });

  it('mirror troca os lados e é uma involução', () => {
    const spec: BodySpec = {
      trunk: [150, 20],
      roll: 15,
      twist: -10,
      lArm: { upper: [90, 30], lower: [120, 10] },
      rArm: { to: [0.3, 1.2, -0.3], bend: [90, -90] },
      lLeg: { keep: true, bend: [90, 10] },
      pelvis: [0, 0.9, 0.05],
      anchor: 'rFoot',
    };
    expect(mirror(mirror(spec))).toEqual(spec);
    expect(mirrorJoint('lShoulder')).toBe('rShoulder');
    expect(mirrorJoint('rFoot')).toBe('lFoot');
    expect(mirrorJoint('pelvis')).toBe('pelvis');

    const fk: BodySpec = { pelvis: [0, 0.93, 0], trunk: [160, 30], lArm: { upper: [90, 40], lower: [100, 60] } };
    const p = resolveBody(fk);
    const m = resolveBody(mirror(fk));
    for (const j of JOINTS) {
      const q = m[mirrorJoint(j)];
      expect(q[0]).toBeCloseTo(p[j][0], 9);
      expect(q[1]).toBeCloseTo(p[j][1], 9);
      expect(q[2]).toBeCloseTo(-p[j][2], 9);
    }
  });

  it('blend preserva os ossos, inclusive com direções opostas, e devolve as pontas', () => {
    const a = resolveBody({ ...STAND, lArm: { upper: [0, 0], lower: [0, 0] } });
    const b = resolveBody({ ...STAND, lArm: { upper: [180, 0], lower: [180, 0] } });
    for (const k of [0.1, 0.5, 0.9]) {
      const p = blend(a, b, k);
      expectBones(p, `blend ${k}`);
      expectAboveFloor(p, `blend ${k}`);
    }
    // Braço oposto gira pela frente (+x).
    expect(blend(a, b, 0.5).lHand[0]).toBeGreaterThan(0.3);
    expect(blend(a, b, 0)).toEqual(a);
    expect(blend(a, b, 1)).toEqual(b);
  });

  it('enquadra a câmera pela bounding box (distância mínima 2,4)', () => {
    const fig = makeFigure({ steps: [{ body: STAND, caption: 'Em pé.' }] });
    expect(fig.distance).toBeGreaterThanOrEqual(2.4);
    expect(fig.target[1]).toBeGreaterThan(0.7);
    expect(fig.target[1]).toBeLessThan(1.1);
    expect(poseAt(fig.steps, 12345).pose).toBe(fig.steps[0].pose);
  });
});

describe('figuras dos exercícios', () => {
  it('todo exercício tem figura e toda figura pertence a um exercício', () => {
    const ids = new Set(EXERCISES.map((e) => e.id));
    for (const id of ids) expect(FIGURE_IDS, id).toContain(id);
    for (const id of FIGURE_IDS) expect(ids.has(id), id).toBe(true);
  });

  it('ossos com comprimento constante e nenhuma junta abaixo do chão em vários instantes de poseAt', () => {
    for (const id of FIGURE_IDS) {
      const fig = figureFor(id);
      expect(fig.steps.length, id).toBeGreaterThanOrEqual(1);
      for (const s of fig.steps) {
        expect(s.caption.length, id).toBeGreaterThan(8);
        expect(s.moveMs, id).toBeGreaterThan(0);
      }
      const total = cycleMs(fig.steps);
      const samples = 97;
      for (let i = 0; i <= samples; i += 1) {
        const ms = (total * i) / samples;
        const { pose, step } = poseAt(fig.steps, ms);
        expect(step, id).toBeGreaterThanOrEqual(0);
        expect(step, id).toBeLessThan(fig.steps.length);
        expectBones(pose, `${id} @${ms.toFixed(0)}ms`);
        expectAboveFloor(pose, `${id} @${ms.toFixed(0)}ms`);
      }
    }
  });

  it('câmera e passo principal válidos', () => {
    for (const id of FIGURE_IDS) {
      const fig = figureFor(id);
      expect(fig.distance, id).toBeGreaterThanOrEqual(2.4);
      expect(fig.main, id).toBeLessThan(fig.steps.length);
      for (const n of fig.target) expect(Number.isFinite(n), id).toBe(true);
    }
  });

  it('o joelho não dá estalo (não inverte a dobra) nas flexões e pranchas de perna reta', () => {
    // Perna reta nas duas poses-chave: a direção da dobra no meio do caminho era arbitrária e o
    // joelho saltava ~12 cm em um quadro (e hiperestendia). Agora segue a frente do corpo.
    for (const id of ['flexao', 'flexao-inclinada', 'flexao-diamante', 'flexao-parede', 'flexao-pike', 'prancha-frontal']) {
      const fig = figureFor(id);
      let prev: Pose | null = null;
      for (let t = 0; t < cycleMs(fig.steps); t += 16) {
        const { pose } = poseAt(fig.steps, t);
        if (prev) {
          expect(distance(pose.lKnee, prev.lKnee), `${id} @${t}ms (esq.)`).toBeLessThan(0.05);
          expect(distance(pose.rKnee, prev.rKnee), `${id} @${t}ms (dir.)`).toBeLessThan(0.05);
        }
        prev = pose;
      }
    }
  });
});
