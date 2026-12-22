// Figuras: exercícios com mochila carregada (a esfera representa a mochila).
import type { FigureSpec, Joint, StepSpec } from '../../lib/body';
import { goodMorning, squat } from './legs';
import { LYING_Y, STAND, STAND_Y, floor, mirrorStep, reach, straight } from './kit';

const HANDS: Joint[] = ['lHand', 'rHand'];
const ARMS: Joint[] = ['lShoulder', 'rShoulder', 'lElbow', 'rElbow'];

/** Mochila abraçada junto ao peito, mãos nesta altura. */
const hug = (x: number, y: number) => ({
  lArm: reach([x, y, 0.07], [30, 80]),
  rArm: reach([x, y, -0.07], [30, -80]),
});

export const backpackSquat: FigureSpec = {
  ...squat,
  yaw: -55,
  steps: squat.steps.map((s, i) => ({
    ...s,
    body: { ...s.body, ...(i === 0 ? hug(0.24, STAND_Y + 0.32) : hug(0.14, 0.8)) },
    holds: ['lHand'],
  })),
};

const hanging = { lArm: straight([0, 0]), rArm: straight([0, 0]) };

export const backpackDeadlift: FigureSpec = {
  yaw: -70,
  steps: goodMorning.steps.map((s, i) => ({
    ...s,
    body: { ...s.body, ...hanging },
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
      body: { ...ROW_BODY, lArm: { upper: [70, 180], lower: [15, 0] }, rArm: { upper: [70, 180], lower: [15, 0] } },
      active: ['chest', ...ARMS],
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
    { body: { ...STAND, ...hanging }, holds: HANDS, caption: 'Em pé, segurando a mochila pelas alças.', moveMs: 900, holdMs: 300 },
    {
      body: { ...STAND, lArm: { upper: [6, 0], lower: [145, 0] }, rArm: { upper: [6, 0], lower: [145, 0] } },
      active: ARMS,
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
      body: { ...STAND, lArm: { upper: [35, 70], lower: [170, -60] }, rArm: { upper: [35, -70], lower: [170, 60] } },
      holds: HANDS,
      caption: 'Mochila na altura do peito, abdômen firme.',
      moveMs: 900,
      holdMs: 300,
    },
    {
      body: { ...STAND, lArm: straight([175, 40]), rArm: straight([175, -40]) },
      active: ARMS,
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
    lArm: reach([-0.02, 0.28, z + 0.07], [60, 90]),
    rArm: reach([-0.02, 0.28, z - 0.07], [60, -90]),
    lLeg: reach(floor(0.55, 0.11), [180, 0]),
    rLeg: reach(floor(0.55, -0.11), [180, 0]),
  },
  active: ['pelvis', 'chest', 'neck'],
  holds: ['lHand'],
  caption,
  moveMs: 800,
  holdMs: 250,
});
const TWIST_RIGHT = twist(-0.3, -35, 'Gire o tronco levando a mochila ao lado direito.');

export const russianTwist: FigureSpec = {
  yaw: -45,
  pitch: 22,
  steps: [TWIST_RIGHT, mirrorStep(TWIST_RIGHT, 'Agora gire para o lado esquerdo.')],
  main: 0,
};
