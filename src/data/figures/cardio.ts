// Figuras: cardio.
import type { BodySpec, FigureSpec, Joint, LimbFK, StepSpec, V3 } from '../../lib/body';
import { STAND, STAND_Y, floor, mirrorStep, reach, straight } from './kit';

const LEGS: Joint[] = ['pelvis', 'lHip', 'rHip', 'lKnee', 'rKnee', 'lFoot', 'rFoot'];
const ALL_BIG: Joint[] = ['pelvis', 'lHip', 'rHip', 'lKnee', 'rKnee', 'lShoulder', 'rShoulder', 'lElbow', 'rElbow'];

// ───────── braços de corrida/marcha (cotovelo dobrado) ─────────
const ARM_SWING_FWD_L: LimbFK = { upper: [35, 10], lower: [110, 0] };
const ARM_SWING_BACK_R: LimbFK = { upper: [30, 180], lower: [50, 0] };
const ARM_RUN_L: LimbFK = { upper: [10, 60], lower: [90, 10] };
const ARM_RUN_R: LimbFK = { upper: [10, -60], lower: [90, -10] };

// ───────── marcha parada ─────────
const MARCH_R_UP: StepSpec = {
  body: {
    pelvis: [0, STAND_Y, 0],
    lArm: ARM_SWING_FWD_L,
    rArm: ARM_SWING_BACK_R,
    lLeg: { upper: [0, 0], lower: [0, 0] },
    rLeg: { upper: [88, -4], lower: [2, 0] },
  },
  active: ['rHip', 'rKnee', 'pelvis'],
  caption: 'Eleve o joelho direito até a altura do quadril e balance o braço oposto.',
  moveMs: 500,
  holdMs: 120,
};
const MARCH_DOWN: StepSpec = {
  body: STAND,
  caption: 'Apoie o pé no chão com o tronco ereto.',
  moveMs: 450,
  holdMs: 60,
};

export const march: FigureSpec = {
  steps: [
    { ...MARCH_DOWN, caption: 'Em pé, pés na largura do quadril e braços relaxados.' },
    MARCH_R_UP,
    MARCH_DOWN,
    mirrorStep(MARCH_R_UP, 'Agora o joelho esquerdo, em ritmo constante.'),
  ],
};

// ───────── polichinelo ─────────
const jack = (pelvisY: number, legDeg: number, armPitch: number): BodySpec => ({
  pelvis: [0, pelvisY, 0],
  lArm: straight([armPitch, 90]),
  rArm: straight([armPitch, -90]),
  lLeg: straight([legDeg, 90]),
  rLeg: straight([legDeg, -90]),
});
// Pernas retas a θ graus: pé a 0,88·cos θ abaixo da pelve.
const legDrop = (deg: number) => 0.88 * Math.cos((deg * Math.PI) / 180);

export const jumpingJack: FigureSpec = {
  yaw: -25,
  main: 2,
  steps: [
    { body: jack(0.05 + legDrop(4), 4, 8), caption: 'Pés juntos e braços ao lado do corpo.', moveMs: 380, holdMs: 120 },
    {
      body: jack(0.11 + legDrop(9), 9, 95),
      active: ['lShoulder', 'rShoulder', 'lHip', 'rHip'],
      caption: 'Salte abrindo as pernas e levantando os braços.',
      moveMs: 300,
      holdMs: 0,
    },
    {
      body: jack(0.05 + legDrop(16), 16, 168),
      active: ['lShoulder', 'rShoulder', 'lHip', 'rHip'],
      caption: 'Aterrisse com as pernas abertas e as mãos acima da cabeça.',
      moveMs: 300,
      holdMs: 100,
    },
    {
      body: jack(0.11 + legDrop(9), 9, 95),
      caption: 'Salte de novo fechando pernas e braços.',
      moveMs: 300,
      holdMs: 0,
    },
  ],
};

// ───────── corrida no lugar (joelhos altos) ─────────
const KNEES_R_UP: StepSpec = {
  body: {
    pelvis: [0, STAND_Y + 0.03, 0],
    trunk: [176, 0],
    lArm: { upper: [40, 10], lower: [120, 0] },
    rArm: { upper: [35, 180], lower: [60, 0] },
    lLeg: { upper: [4, 180], lower: [8, 180] },
    rLeg: { upper: [100, -4], lower: [10, 180] },
  },
  active: ['rHip', 'rKnee', 'pelvis'],
  caption: 'Suba o joelho direito bem alto, na ponta do pé de apoio.',
  moveMs: 300,
  holdMs: 40,
};
const KNEES_LAND: StepSpec = {
  body: {
    trunk: [176, 0],
    lArm: ARM_RUN_L,
    rArm: ARM_RUN_R,
    lLeg: { upper: [8, 10], lower: [6, 180] },
    rLeg: { upper: [8, -10], lower: [6, 180] },
  },
  caption: 'Aterrisse leve, na ponta dos pés.',
  moveMs: 260,
  holdMs: 20,
};

export const highKnees: FigureSpec = {
  steps: [
    KNEES_R_UP,
    KNEES_LAND,
    mirrorStep(KNEES_R_UP, 'Agora o joelho esquerdo, mantendo o tronco ereto.'),
    { ...KNEES_LAND, caption: 'Troque rápido, em ritmo forte e constante.' },
  ],
  main: 0,
};

// ───────── prancha alta (base do escalador, burpee e minhoca) ─────────
/** Prancha alta com as mãos em x = handX: ombros sobre as mãos, corpo reto a ~23°. */
function plank(handX: number, extra: Partial<BodySpec> = {}): BodySpec {
  return {
    pelvis: [handX - 0.5, 0.4, 0],
    trunk: [113, 0],
    head: [105, 0],
    lArm: reach(floor(handX, 0.19), [90, 180]),
    rArm: reach(floor(handX, -0.19), [90, 180]),
    lLeg: reach(floor(handX - 1.31, 0.11), [0, 0]),
    rLeg: reach(floor(handX - 1.31, -0.11), [0, 0]),
    ...extra,
  };
}

// ───────── escalador ─────────
const CLIMB_R: StepSpec = {
  body: plank(0.45, {
    pelvis: [-0.05, 0.42, 0],
    rLeg: { upper: [72, -2], lower: [55, 180] },
  }),
  active: ['rHip', 'rKnee', 'pelvis', 'chest'],
  caption: 'Traga o joelho direito em direção ao peito sem subir o quadril.',
  moveMs: 380,
  holdMs: 60,
};

export const mountainClimber: FigureSpec = {
  yaw: -72,
  steps: [
    { body: plank(0.45), caption: 'Prancha alta, mãos abaixo dos ombros e abdômen firme.', moveMs: 400, holdMs: 120 },
    CLIMB_R,
    mirrorStep(CLIMB_R, 'Troque de perna rapidamente, como se corresse na horizontal.'),
  ],
};

// ───────── burpee ─────────
const HAND_X = 0.36;
/** Agachado com as mãos no chão à frente dos pés. */
const SQUAT_HANDS: BodySpec = {
  pelvis: [-0.17, 0.44, 0],
  trunk: [106, 0],
  head: [100, 0],
  lArm: reach(floor(HAND_X, 0.19), [90, 180]),
  rArm: reach(floor(HAND_X, -0.19), [90, 180]),
  lLeg: reach(floor(0.02, 0.13), [100, 15]),
  rLeg: reach(floor(0.02, -0.13), [100, -15]),
};

export const burpee: FigureSpec = {
  main: 2,
  steps: [
    { body: STAND, caption: 'Em pé, pés na largura do quadril.', moveMs: 500, holdMs: 150 },
    {
      body: SQUAT_HANDS,
      active: LEGS,
      caption: 'Agache e apoie as mãos no chão à frente dos pés.',
      moveMs: 500,
      holdMs: 80,
    },
    {
      body: plank(HAND_X),
      active: ['pelvis', 'chest', 'lShoulder', 'rShoulder'],
      caption: 'Salte com os pés para trás até a prancha alta.',
      moveMs: 380,
      holdMs: 200,
    },
    {
      body: SQUAT_HANDS,
      active: LEGS,
      caption: 'Salte trazendo os pés de volta para perto das mãos.',
      moveMs: 380,
      holdMs: 80,
    },
    {
      body: {
        pelvis: [0, STAND_Y + 0.12, 0],
        lArm: straight([170, 30]),
        rArm: straight([170, -30]),
        lLeg: { upper: [2, 90], lower: [4, 180] },
        rLeg: { upper: [2, -90], lower: [4, 180] },
      },
      active: ALL_BIG,
      caption: 'Salte para cima estendendo o corpo, com os braços acima da cabeça.',
      moveMs: 420,
      holdMs: 60,
    },
  ],
};

// ───────── burpee sem salto ─────────
/** Perna direita já atrás, esquerda ainda perto das mãos. */
const HALF_R_BACK: StepSpec = {
  body: {
    pelvis: [-0.2, 0.42, 0],
    trunk: [108, 0],
    head: [100, 0],
    lArm: reach(floor(HAND_X, 0.19), [90, 180]),
    rArm: reach(floor(HAND_X, -0.19), [90, 180]),
    lLeg: reach(floor(0.02, 0.13), [100, 10]),
    rLeg: reach(floor(HAND_X - 1.31, -0.11), [0, 0]),
  },
  active: ['rHip', 'rKnee', 'pelvis'],
  caption: 'Leve a perna direita para trás, sem saltar.',
  moveMs: 550,
  holdMs: 80,
};

export const burpeeNoJump: FigureSpec = {
  main: 3,
  steps: [
    { body: STAND, caption: 'Em pé, pés na largura do quadril.', moveMs: 700, holdMs: 200 },
    { body: SQUAT_HANDS, active: LEGS, caption: 'Agache e apoie as mãos no chão à frente dos pés.', moveMs: 600, holdMs: 100 },
    HALF_R_BACK,
    {
      body: plank(HAND_X),
      active: ['lHip', 'lKnee', 'pelvis', 'chest'],
      caption: 'Leve a perna esquerda e fique na prancha alta.',
      moveMs: 550,
      holdMs: 250,
    },
    mirrorStep({ ...HALF_R_BACK, active: ['lHip', 'lKnee', 'pelvis'] }, 'Traga o pé direito de volta para perto das mãos.'),
    {
      body: SQUAT_HANDS,
      active: LEGS,
      caption: 'Traga o pé esquerdo e suba sem saltar.',
      moveMs: 550,
      holdMs: 100,
    },
  ],
};

// ───────── minhoca ─────────
const FOOT_L: V3 = floor(0.0, 0.11);
const FOOT_R: V3 = floor(0.0, -0.11);
/** Quadril alto (pike) com as mãos em x = handX e pés parados. */
function pike(pelvis: V3, trunk: number, handX: number): BodySpec {
  return {
    pelvis,
    trunk: [trunk, 0],
    head: [Math.max(10, trunk - 10), 0],
    lArm: reach(floor(handX, 0.19), [90, 180]),
    rArm: reach(floor(handX, -0.19), [90, 180]),
    lLeg: reach(FOOT_L, [90, 0]),
    rLeg: reach(FOOT_R, [90, 0]),
  };
}
const FOLD = pike([-0.1, 0.9, 0], 28, 0.3);
const HALF_OUT = pike([0.22, 0.83, 0], 52, 0.78);

export const inchworm: FigureSpec = {
  main: 3,
  steps: [
    {
      body: { ...STAND, lLeg: reach(FOOT_L, [90, 0]), rLeg: reach(FOOT_R, [90, 0]) },
      caption: 'Em pé, pés na largura do quadril.',
      moveMs: 800,
      holdMs: 250,
    },
    { body: FOLD, active: ['pelvis', 'lHip', 'rHip'], caption: 'Incline o tronco e apoie as mãos no chão.', moveMs: 800, holdMs: 200 },
    {
      body: HALF_OUT,
      active: ['lShoulder', 'rShoulder', 'chest'],
      caption: 'Caminhe com as mãos para frente…',
      moveMs: 650,
      holdMs: 100,
    },
    {
      body: plank(1.31),
      active: ['lShoulder', 'rShoulder', 'chest', 'pelvis'],
      caption: '…até chegar à prancha alta, com o quadril firme.',
      moveMs: 650,
      holdMs: 400,
    },
    { body: HALF_OUT, caption: 'Caminhe com as mãos de volta em direção aos pés.', moveMs: 650, holdMs: 100 },
    { body: FOLD, caption: 'Com as mãos perto dos pés, suba devagar.', moveMs: 650, holdMs: 150 },
  ],
};

// ───────── urso caminhada ─────────
/** Quatro apoios com os joelhos ~5 cm acima do chão; deslocamentos em x de cada apoio. */
function bear(lh: number, rh: number, lf: number, rf: number): BodySpec {
  const px = (lh + rh + lf + rf) / 4;
  return {
    pelvis: [-0.1 + px, 0.54, 0],
    trunk: [97, 0],
    head: [95, 0],
    lArm: reach(floor(0.44 + lh, 0.19), [90, 180]),
    rArm: reach(floor(0.44 + rh, -0.19), [90, 180]),
    lLeg: reach(floor(-0.5 + lf, 0.11), [30, 0]),
    rLeg: reach(floor(-0.5 + rf, -0.11), [30, 0]),
  };
}
const D = 0.16;

export const bearCrawl: FigureSpec = {
  yaw: -68,
  main: 1,
  steps: [
    {
      body: bear(0, 0, 0, 0),
      active: ['pelvis', 'chest', 'lKnee', 'rKnee'],
      caption: 'De quatro, joelhos alguns centímetros acima do chão e costas planas.',
      moveMs: 500,
      holdMs: 150,
    },
    {
      body: bear(0, D, D, 0),
      active: ['rShoulder', 'rElbow', 'rHand', 'lHip', 'lKnee', 'lFoot'],
      caption: 'Avance mão direita e pé esquerdo ao mesmo tempo.',
      moveMs: 500,
      holdMs: 80,
    },
    {
      body: bear(D, D, D, D),
      active: ['lShoulder', 'lElbow', 'lHand', 'rHip', 'rKnee', 'rFoot'],
      caption: 'Agora mão esquerda e pé direito, com o quadril baixo.',
      moveMs: 500,
      holdMs: 150,
    },
    {
      body: bear(D, 0, 0, D),
      active: ['rShoulder', 'rElbow', 'rHand', 'lHip', 'lKnee', 'lFoot'],
      caption: 'Sem espaço? Volte de ré com os mesmos pares de apoio.',
      moveMs: 500,
      holdMs: 80,
    },
  ],
};

