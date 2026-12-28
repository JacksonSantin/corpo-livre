// Figuras: exercícios com mochila carregada (a esfera entre as mãos representa a mochila).
import type { FigureSpec, Joint, StepSpec } from '../../lib/body';
import { goodMorning, squat } from './legs';
import { LYING_Y, STAND, floor, handsOn, mirrorStep, reach, straight } from './kit';

const HANDS: Joint[] = ['lHand', 'rHand'];

/** Mochila abraçada à frente do peito. */
const HUG = handsOn([0.26, -0.17, 0.13], [35, 80]);

export const backpackSquat: FigureSpec = {
  ...squat,
  yaw: -55,
  steps: squat.steps.map((s) => ({
    ...s,
    body: { ...s.body, ...HUG },
    holds: HANDS,
  })),
};

/** Mochila pendurada pelas alças, abaixo dos ombros. */
const hanging = { lArm: straight([7, -90]), rArm: straight([7, 90]) };
/** O mesmo em pé: à frente das coxas. */
const atThighs = handsOn([0.2, -0.49, 0.13], [90, 180]);

export const backpackDeadlift: FigureSpec = {
  yaw: -70,
  steps: goodMorning.steps.map((s, i) => ({
    ...s,
    body: { ...s.body, ...(i === 0 ? atThighs : hanging) },
    holds: HANDS,
    caption: i === 0 ? 'Em pé, segurando a mochila pelas alças à frente das coxas.' : s.caption,
  })),
};

const ROW_BODY = {
  pelvis: [-0.17, 0.86, 0] as [number, number, number],
  trunk: [115, 0] as [number, number],
  head: [112, 0] as [number, number],
  lLeg: reach(floor(0, 0.13), [90, 0]),
  rLeg: reach(floor(0, -0.13), [90, 0]),
};

export const backpackRow: FigureSpec = {
  yaw: -65,
  main: 1,
  steps: [
    { body: { ...ROW_BODY, ...hanging }, holds: HANDS, caption: 'Tronco inclinado, coluna reta e braços estendidos.', moveMs: 900, holdMs: 300 },
    {
      body: { ...ROW_BODY, ...handsOn([0.24, -0.34, 0.13], [120, 165]) },
      holds: HANDS,
      caption: 'Puxe a mochila até o umbigo, cotovelos junto ao corpo.',
      moveMs: 900,
      holdMs: 500,
    },
  ],
};

export const backpackCurl: FigureSpec = {
  yaw: -55,
  main: 1,
  steps: [
    { body: { ...STAND, ...atThighs }, holds: HANDS, caption: 'Em pé, segurando a mochila pelas alças.', moveMs: 900, holdMs: 300 },
    {
      body: { ...STAND, ...handsOn([0.25, -0.12, 0.13], [0, 0]) },
      holds: HANDS,
      caption: 'Dobre os cotovelos sem afastá-los do corpo.',
      moveMs: 900,
      holdMs: 400,
    },
  ],
};

export const backpackPress: FigureSpec = {
  yaw: -35,
  main: 1,
  steps: [
    {
      body: { ...STAND, ...handsOn([0.24, -0.02, 0.14], [20, 70]) },
      holds: HANDS,
      caption: 'Mochila na altura do peito, abdômen firme.',
      moveMs: 900,
      holdMs: 300,
    },
    {
      body: { ...STAND, ...handsOn([0.03, 0.55, 0.14], [90, 60]) },
      holds: HANDS,
      caption: 'Empurre a mochila acima da cabeça sem arquear a lombar.',
      moveMs: 1000,
      holdMs: 500,
    },
  ],
};

const twist = (z: number, deg: number, caption: string): StepSpec => ({
  body: {
    pelvis: [0, LYING_Y, 0],
    trunk: [215, 0],
    twist: deg,
    lArm: { on: [0.27, -0.27, z + 0.12], bend: [60, 90] },
    rArm: { on: [0.27, -0.27, z - 0.12], bend: [60, -90] },
    lLeg: reach(floor(0.55, 0.11), [180, 0]),
    rLeg: reach(floor(0.55, -0.11), [180, 0]),
  },
  holds: HANDS,
  caption,
  moveMs: 800,
  holdMs: 250,
});
const TWIST_RIGHT = twist(-0.12, -40, 'Gire o tronco levando a mochila ao lado direito.');

export const russianTwist: FigureSpec = {
  yaw: -45,
  pitch: 22,
  steps: [TWIST_RIGHT, mirrorStep(TWIST_RIGHT, 'Agora gire para o lado esquerdo.')],
  main: 0,
};
