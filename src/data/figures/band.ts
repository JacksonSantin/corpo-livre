// Figuras: exercícios com elástico (mini band).
import type { FigureSpec, Joint, StepSpec, Strap } from '../../lib/body';
import { gluteBridge, squat } from './legs';
import {
  ARM_FRONT_L,
  ARM_FRONT_R,
  HANDS_HIPS_L,
  HANDS_HIPS_R,
  LEG_DOWN_L,
  STAND,
  STAND_Y,
  floor,
  mirrorStep,
  reach,
  straight,
} from './kit';

const KNEES: Strap[] = [{ from: 'lKnee', to: 'rKnee' }];
const ANKLES: Strap[] = [{ from: 'lFoot', to: 'rFoot' }];
const HIPS: Joint[] = ['pelvis', 'lHip', 'rHip', 'lKnee', 'rKnee'];

const withBand = (spec: FigureSpec): FigureSpec => ({ ...spec, steps: spec.steps.map((s) => ({ ...s, straps: KNEES })) });

export const bandSquat: FigureSpec = { ...withBand(squat), yaw: -45 };
export const bandBridge: FigureSpec = { ...withBand(gluteBridge), yaw: -48, pitch: 22 };

function walk(pelvisZ: number, leftZ: number, rightZ: number, caption: string): StepSpec {
  return {
    body: {
      pelvis: [-0.12, 0.74, pelvisZ],
      trunk: [160, 0],
      lArm: HANDS_HIPS_L,
      rArm: HANDS_HIPS_R,
      lLeg: reach(floor(0, leftZ), [90, 10]),
      rLeg: reach(floor(0, rightZ), [90, -10]),
    },
    active: HIPS,
    straps: KNEES,
    caption,
    moveMs: 600,
    holdMs: 150,
  };
}

export const sideWalk: FigureSpec = {
  yaw: -25,
  steps: [
    walk(0, 0.17, -0.17, 'Meio agachamento, elástico acima dos joelhos.'),
    walk(-0.13, 0.17, -0.43, 'Passo curto para o lado com a perna direita.'),
    walk(-0.26, -0.09, -0.43, 'Traga a esquerda sem juntar os pés.'),
    walk(-0.13, 0.17, -0.43, 'Agora volte: abra com a perna esquerda.'),
  ],
};

function oneLeg(rightLeg: [number, number], trunkPitch: number, caption: string): StepSpec {
  return {
    body: {
      pelvis: [0, STAND_Y, 0],
      trunk: [trunkPitch, 0],
      lArm: HANDS_HIPS_L,
      rArm: HANDS_HIPS_R,
      lLeg: LEG_DOWN_L,
      rLeg: straight(rightLeg),
    },
    active: ['pelvis', 'rHip', 'lHip'],
    straps: ANKLES,
    caption,
    moveMs: 900,
    holdMs: 400,
  };
}

/** Sobe e desce a perna direita, depois repete espelhado. */
function bothSides(down: StepSpec, up: StepSpec): StepSpec[] {
  return [down, up, down, mirrorStep(down, 'Troque o lado.'), mirrorStep(up), mirrorStep(down)];
}

export const bandAbduction: FigureSpec = {
  yaw: -20,
  steps: bothSides(
    oneLeg([4, -90], 180, 'Em pé, elástico nos tornozelos e mãos na cintura.'),
    oneLeg([30, -90], 180, 'Abra a perna para o lado sem inclinar o tronco.'),
  ),
};

export const bandKickback: FigureSpec = {
  steps: bothSides(
    oneLeg([4, -90], 165, 'Tronco levemente inclinado, elástico nos tornozelos.'),
    oneLeg([35, 180], 160, 'Leve a perna estendida para trás e aperte o glúteo.'),
  ),
};

const HANDS_BAND: Strap[] = [{ from: 'lHand', to: 'rHand' }];

export const pullApart: FigureSpec = {
  yaw: -35,
  pitch: 18,
  steps: [
    {
      body: { ...STAND, lArm: ARM_FRONT_L, rArm: ARM_FRONT_R },
      straps: HANDS_BAND,
      caption: 'Braços à frente, segurando o elástico esticado de leve.',
      moveMs: 1000,
      holdMs: 300,
    },
    {
      body: { ...STAND, lArm: straight([90, 55]), rArm: straight([90, -55]) },
      active: ['chest', 'lShoulder', 'rShoulder', 'lElbow', 'rElbow'],
      straps: HANDS_BAND,
      caption: 'Abra os braços e aproxime as escápulas.',
      moveMs: 1000,
      holdMs: 600,
    },
  ],
};
