// Peças reutilizáveis para escrever figuras (sem three.js).
import { FLOOR, SEG, mirror, mirrorJoint, type BodySpec, type LimbFK, type LimbSpec, type StepSpec, type V3 } from '../../lib/body';

/** Altura da pelve em pé, pernas estendidas. */
export const STAND_Y = FLOOR + SEG.thigh + SEG.shin;
/** Altura das juntas do tronco deitado no chão (raio do tronco). */
export const LYING_Y = 0.11;

/** Braços relaxados ao lado do corpo. */
export const ARM_DOWN_L: LimbFK = { upper: [6, 80], lower: [8, 40] };
export const ARM_DOWN_R: LimbFK = { upper: [6, -80], lower: [8, -40] };

/** As duas mãos num ponto simétrico do corpo: ver `LimbOn`. `bend` é o lado do cotovelo esquerdo. */
export const handsOn = ([fwd, up, side]: V3, [pitch, azimuth]: [number, number]): { lArm: LimbSpec; rArm: LimbSpec } => ({
  lArm: { on: [fwd, up, side], bend: [pitch, azimuth] },
  rArm: { on: [fwd, up, -side], bend: [pitch, -azimuth] },
});

/** Mãos na cintura, cotovelos para fora. */
export const { lArm: HANDS_HIPS_L, rArm: HANDS_HIPS_R } = handsOn([0.02, -0.37, 0.18], [90, 125]);

/** Mãos ao lado da cabeça, cotovelos abertos. */
export const HANDS_HEAD = handsOn([0.02, 0.13, 0.155], [90, 90]);

/** Palmas juntas à frente do peito. */
export const HANDS_TOGETHER = handsOn([0.27, -0.12, 0.04], [35, 90]);

/** Braços estendidos à frente, na altura dos ombros. */
export const ARM_FRONT_L: LimbFK = { upper: [90, 4], lower: [90, 0] };
export const ARM_FRONT_R: LimbFK = { upper: [90, -4], lower: [90, 0] };

/** Pernas estendidas para baixo, levemente afastadas. */
export const LEG_DOWN_L: LimbFK = { upper: [2, 90], lower: [0, 0] };
export const LEG_DOWN_R: LimbFK = { upper: [2, -90], lower: [0, 0] };

/** Em pé, parado. */
export const STAND: BodySpec = {
  pelvis: [0, STAND_Y, 0],
  lArm: ARM_DOWN_L,
  rArm: ARM_DOWN_R,
  lLeg: LEG_DOWN_L,
  rLeg: LEG_DOWN_R,
};

/** Membro reto numa direção (braço ou perna estendidos). */
export const straight = (dir: [number, number]): LimbFK => ({ upper: dir, lower: dir });

/** Ponto no chão. */
export const floor = (x: number, z: number): V3 => [x, FLOOR, z];

/** Atalho para IK até um ponto. */
export const reach = (to: V3, bend: [number, number]): LimbSpec => ({ to, bend });

/** Mantém a ponta onde estava. */
export const keep = (bend: [number, number]): LimbSpec => ({ keep: true, bend });

/** Espelha um passo inteiro: corpo, pesos e elásticos. */
export function mirrorStep(step: StepSpec, caption = step.caption): StepSpec {
  return {
    ...step,
    body: mirror(step.body),
    holds: step.holds?.map(mirrorJoint),
    straps: step.straps?.map((st) => ({
      from: mirrorJoint(st.from),
      to: typeof st.to === 'string' ? mirrorJoint(st.to) : ([st.to[0], st.to[1], -st.to[2]] as V3),
    })),
    caption,
  };
}
