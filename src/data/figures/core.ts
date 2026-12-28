// Figuras: core.
import type { BodySpec, Dir, FigureSpec, LimbFK, StepSpec, V3 } from '../../lib/body';
import { HANDS_HEAD, LYING_Y, floor, keep, mirrorStep, reach, straight } from './kit';

const PELVIS_LYING: V3 = [0, LYING_Y, 0];

/** Deitado de barriga para cima (cabeça para trás, -x). */
const SUPINE: BodySpec = { pelvis: PELVIS_LYING, trunk: [270, 0], head: [270, 0] };
/** Deitado de bruços (cabeça para a frente, +x). */
const PRONE: BodySpec = { pelvis: PELVIS_LYING, trunk: [90, 0], head: [90, 0] };

/** Mãos apoiadas no chão ao lado do quadril (deitado de costas). */
const HANDS_BY_HIPS = {
  lArm: reach([-0.04, 0.05, 0.27], [180, 0]),
  rArm: reach([-0.04, 0.05, -0.27], [180, 0]),
};

// ───────────── prancha frontal (antebraços) ─────────────
// Cotovelos sob os ombros (ombro a 0,34 m); corpo reto até os pés: ~11,8° de inclinação.
const PLANK_TILT = 11.8;
const FOREARM_L: LimbFK = { upper: [0, 0], lower: [90, -10] };
const FOREARM_R: LimbFK = { upper: [0, 0], lower: [90, 10] };
const PLANK: BodySpec = {
  pelvis: [-0.528, 0.23, 0],
  trunk: [90 + PLANK_TILT, 0],
  head: [96, 0],
  lArm: FOREARM_L,
  rArm: FOREARM_R,
  lLeg: straight([90 - PLANK_TILT, 176]),
  rLeg: straight([90 - PLANK_TILT, -176]),
};

export const plank: FigureSpec = {
  yaw: -75,
  main: 1,
  steps: [
    {
      body: PLANK,
      caption: 'Antebraços no chão, cotovelos abaixo dos ombros e pernas estendidas.',
      moveMs: 1400,
      holdMs: 1200,
    },
    {
      body: { ...PLANK, pelvis: [-0.528, 0.24, 0], spine: 2 },
      caption: 'Contraia abdômen e glúteos, corpo reto da cabeça aos pés, e respire.',
      moveMs: 1400,
      holdMs: 1200,
    },
  ],
};

// ───────────── prancha lateral ─────────────
// Deitado sobre o lado direito (roll 90: peito virado para +z), apoiado no antebraço.
const SIDE_ARM_R: LimbFK = { upper: [0, 0], lower: [90, 80] };
const SIDE_DOWN: StepSpec = {
  body: {
    trunk: [122.5, 0],
    roll: 90,
    head: [118, 0],
    rArm: SIDE_ARM_R,
    lArm: reach(floor(0.62, 0.32), [90, 120]), // mão livre no chão, à frente do peito
    lLeg: straight([84, 180]),
    rLeg: straight([84, 180]),
  },
  caption: 'Deite de lado, antebraço no chão com o cotovelo abaixo do ombro e pés empilhados.',
  moveMs: 1100,
  holdMs: 500,
};
const SIDE_UP: StepSpec = {
  body: {
    trunk: [111.7, 0],
    roll: 90,
    head: [108, 0],
    anchor: 'rElbow',
    rArm: SIDE_ARM_R,
    lArm: straight([180, 0]),
    lLeg: straight([90 - PLANK_TILT, 180]),
    rLeg: straight([90 - PLANK_TILT, 180]),
  },
  caption: 'Eleve o quadril até o corpo formar uma linha reta e segure.',
  moveMs: 1100,
  holdMs: 1500,
};

/** Entre um lado e outro o corpo passa pela prancha, em vez de rolar no ar. */
const SIDE_SWITCH: StepSpec = {
  body: { ...PLANK, pelvis: [0, 0.23, 0] },
  caption: 'Passe pela prancha para trocar de lado.',
  moveMs: 900,
  holdMs: 200,
};

export const sidePlank: FigureSpec = {
  yaw: 70,
  pitch: 12,
  main: 1,
  steps: [
    SIDE_DOWN,
    SIDE_UP,
    SIDE_SWITCH,
    mirrorStep(SIDE_DOWN, 'Troque o lado: apoie o outro antebraço no chão.'),
    mirrorStep(SIDE_UP, 'Eleve o quadril de novo e segure o mesmo tempo.'),
    SIDE_SWITCH,
  ],
};

// ───────────── hollow hold ─────────────
export const hollowHold: FigureSpec = {
  yaw: -80,
  main: 1,
  steps: [
    {
      body: { ...SUPINE, lArm: straight([276, 0]), rArm: straight([276, 0]), lLeg: straight([86, 0]), rLeg: straight([86, 0]) },
      caption: 'Deite de barriga para cima, braços estendidos atrás da cabeça e pernas juntas.',
      moveMs: 1100,
      holdMs: 500,
    },
    {
      body: {
        pelvis: PELVIS_LYING,
        trunk: [254, 0],
        spine: 18,
        head: [235, 0],
        lArm: straight([250, 4]),
        rArm: straight([250, -4]),
        lLeg: straight([112, 2]),
        rLeg: straight([112, -2]),
      },
      caption: 'Lombar colada no chão: eleve ombros e pernas em forma de banana e segure.',
      moveMs: 1200,
      holdMs: 1600,
    },
  ],
};

// ───────────── superman ─────────────
export const superman: FigureSpec = {
  yaw: -80,
  main: 1,
  steps: [
    {
      body: { ...PRONE, lArm: straight([84, 6]), rArm: straight([84, -6]), lLeg: straight([86, 177]), rLeg: straight([86, -177]) },
      caption: 'Deite de bruços com braços estendidos à frente e pernas estendidas.',
      moveMs: 1100,
      holdMs: 400,
    },
    {
      body: {
        pelvis: PELVIS_LYING,
        trunk: [100, 0],
        spine: -22,
        head: [104, 0],
        lArm: straight([106, 6]),
        rArm: straight([106, -6]),
        lLeg: straight([100, 177]),
        rLeg: straight([100, -177]),
      },
      caption: 'Eleve braços, peito e pernas ao mesmo tempo, contraindo glúteos e costas.',
      moveMs: 1100,
      holdMs: 1500,
    },
  ],
};

// ───────────── bird dog ─────────────
// De quatro: ombros a 0,61 m (braços retos), quadril a 0,49 m (coxa vertical).
const QUAD_TILT = 12.8;
const QUADRUPED: BodySpec = {
  pelvis: [-0.26, 0.49, 0],
  trunk: [90 + QUAD_TILT, 0],
  head: [100, 0],
  lArm: straight([0, 0]),
  rArm: straight([0, 0]),
  lLeg: { upper: [0, 0], lower: [90, 180] },
  rLeg: { upper: [0, 0], lower: [90, 180] },
};
const BIRD_REACH: StepSpec = {
  body: { ...QUADRUPED, rArm: straight([98, -3]), lLeg: straight([95, 178]) },
  caption: 'Estenda o braço direito à frente e a perna esquerda para trás, quadril nivelado.',
  moveMs: 1100,
  holdMs: 900,
};
const QUAD_STEP: StepSpec = {
  body: QUADRUPED,
  caption: 'Volte com controle à posição de quatro apoios.',
  moveMs: 1000,
  holdMs: 300,
};

export const birdDog: FigureSpec = {
  yaw: -65,
  steps: [
    { ...QUAD_STEP, caption: 'De quatro, mãos abaixo dos ombros e joelhos abaixo do quadril.' },
    BIRD_REACH,
    QUAD_STEP,
    mirrorStep(BIRD_REACH, 'Agora o braço esquerdo e a perna direita, sem girar o quadril.'),
  ],
};

// ───────────── dead bug ─────────────
const DEAD_BUG_BASE: BodySpec = {
  ...SUPINE,
  lArm: straight([180, 0]),
  rArm: straight([180, 0]),
  lLeg: { upper: [180, 0], lower: [90, 0] },
  rLeg: { upper: [180, 0], lower: [90, 0] },
};
const DEAD_BUG_REACH: StepSpec = {
  body: { ...DEAD_BUG_BASE, rArm: straight([262, 0]), lLeg: straight([97, 0]) },
  caption: 'Estenda o braço direito atrás da cabeça e a perna esquerda à frente, lombar no chão.',
  moveMs: 1300,
  holdMs: 500,
};
const DEAD_BUG_CENTER: StepSpec = {
  body: DEAD_BUG_BASE,
  caption: 'Volte ao centro com controle.',
  moveMs: 1100,
  holdMs: 250,
};

export const deadBug: FigureSpec = {
  yaw: -70,
  pitch: 14,
  steps: [
    { ...DEAD_BUG_CENTER, caption: 'Barriga para cima, braços para o teto e joelhos flexionados a 90°.' },
    DEAD_BUG_REACH,
    DEAD_BUG_CENTER,
    mirrorStep(DEAD_BUG_REACH, 'Alterne: braço esquerdo para trás e perna direita à frente.'),
  ],
};

// ───────────── prancha com toque no ombro ─────────────
// Prancha alta: mãos sob os ombros (0,61 m), corpo reto até os pés: ~23° de inclinação.
const HIGH_TILT = 23.2;
const HIGH_PLANK: BodySpec = {
  pelvis: [-0.496, 0.397, 0],
  trunk: [90 + HIGH_TILT, 0],
  head: [100, 0],
  lArm: straight([0, 0]),
  rArm: straight([0, 0]),
  lLeg: straight([90 - HIGH_TILT, 173]),
  rLeg: straight([90 - HIGH_TILT, -173]),
};
const TAP_RIGHT: StepSpec = {
  body: { ...HIGH_PLANK, roll: 2, rArm: { on: [0.15, 0.04, -0.01], bend: [60, -60] } },
  caption: 'Tire a mão direita do chão e toque o ombro esquerdo, sem balançar o quadril.',
  moveMs: 700,
  holdMs: 350,
};
const HIGH_PLANK_STEP: StepSpec = {
  body: HIGH_PLANK,
  caption: 'Volte a mão ao chão.',
  moveMs: 650,
  holdMs: 200,
};

export const shoulderTaps: FigureSpec = {
  yaw: -45,
  pitch: 14,
  steps: [
    { ...HIGH_PLANK_STEP, caption: 'Prancha alta: mãos abaixo dos ombros e pés um pouco afastados.' },
    TAP_RIGHT,
    HIGH_PLANK_STEP,
    mirrorStep(TAP_RIGHT, 'Agora a mão esquerda toca o ombro direito.'),
  ],
};

// ───────────── abdominal crunch ─────────────
const KNEES_UP = {
  lLeg: reach(floor(0.42, 0.13), [180, 0]),
  rLeg: reach(floor(0.42, -0.13), [180, 0]),
};

export const crunch: FigureSpec = {
  yaw: -75,
  pitch: 28,
  steps: [
    {
      body: {
        pelvis: PELVIS_LYING,
        trunk: [264, 0],
        spine: 8,
        ...KNEES_UP,
        ...HANDS_HEAD,
      },
      caption: 'Deite com joelhos flexionados, pés apoiados e mãos ao lado da cabeça.',
      moveMs: 1000,
      holdMs: 300,
    },
    {
      body: {
        pelvis: PELVIS_LYING,
        trunk: [245, 0],
        spine: 25,
        ...KNEES_UP,
        ...HANDS_HEAD,
      },
      caption: 'Contraia o abdômen e tire as escápulas do chão, sem puxar o pescoço.',
      moveMs: 900,
      holdMs: 500,
    },
  ],
};

// ───────────── abdominal reverso ─────────────
export const reverseCrunch: FigureSpec = {
  yaw: -95,
  pitch: 34,
  steps: [
    {
      body: { ...SUPINE, ...HANDS_BY_HIPS, lLeg: { upper: [180, 0], lower: [90, 0] }, rLeg: { upper: [180, 0], lower: [90, 0] } },
      caption: 'Barriga para cima, braços ao lado do corpo, quadril e joelhos dobrados a 90°.',
      moveMs: 1000,
      holdMs: 300,
    },
    {
      body: {
        trunk: [284, 0],
        head: [270, 0],
        anchor: 'neck',
        lArm: keep([180, 0]),
        rArm: keep([180, 0]),
        lLeg: { upper: [196, 0], lower: [112, 0] },
        rLeg: { upper: [196, 0], lower: [112, 0] },
      },
      caption: 'Enrole o quadril e leve os joelhos em direção ao peito, tirando o quadril do chão.',
      moveMs: 1000,
      holdMs: 400,
    },
  ],
};

// ───────────── elevação de pernas ─────────────
export const legRaise: FigureSpec = {
  yaw: -75,
  pitch: 28,
  steps: [
    {
      body: { ...SUPINE, ...HANDS_BY_HIPS, lLeg: straight([97, 2]), rLeg: straight([97, -2]) },
      caption: 'Barriga para cima, pernas estendidas e quase encostando no chão.',
      moveMs: 1300,
      holdMs: 300,
    },
    {
      body: { ...SUPINE, ...HANDS_BY_HIPS, lLeg: straight([176, 2]), rLeg: straight([176, -2]) },
      caption: 'Eleve as pernas estendidas até a vertical, com a lombar colada no chão.',
      moveMs: 1100,
      holdMs: 300,
    },
  ],
};

// ───────────── abdominal completo ─────────────
export const sitUp: FigureSpec = {
  yaw: -75,
  steps: [
    {
      body: { ...SUPINE, ...KNEES_UP, lArm: straight([180, 0]), rArm: straight([180, 0]) },
      caption: 'Deite com joelhos flexionados, pés apoiados e braços para o teto.',
      moveMs: 1100,
      holdMs: 300,
    },
    {
      body: { pelvis: PELVIS_LYING, trunk: [200, 0], spine: 15, ...KNEES_UP, lArm: straight([95, 0]), rArm: straight([95, 0]) },
      caption: 'Suba o tronco até quase sentar, levando as mãos à frente.',
      moveMs: 1200,
      holdMs: 400,
    },
  ],
};

// ───────────── toque nos calcanhares ─────────────
/** Calcanhares perto do quadril, para a mão chegar neles. */
const HEEL_LEGS = { lLeg: reach(floor(0.3, 0.15), [180, 0]), rLeg: reach(floor(0.3, -0.15), [180, 0]) };
const HEEL_RIGHT: StepSpec = {
  body: {
    pelvis: PELVIS_LYING,
    trunk: [238, 14],
    spine: 25,
    ...HEEL_LEGS,
    rArm: reach([0.2, 0.1, -0.25], [90, -100]),
    lArm: reach([0, 0.16, 0.32], [90, 100]),
  },
  caption: 'Incline o tronco e toque o calcanhar direito.',
  moveMs: 700,
  holdMs: 250,
};

export const heelTaps: FigureSpec = {
  yaw: -55,
  pitch: 25,
  steps: [HEEL_RIGHT, mirrorStep(HEEL_RIGHT, 'Agora toque o calcanhar esquerdo, sem apoiar os ombros.')],
  main: 0,
};

// ───────────── tesoura ─────────────
const SCISSOR: StepSpec = {
  body: { ...SUPINE, ...HANDS_BY_HIPS, lLeg: straight([102, 2]), rLeg: straight([130, -2]) },
  caption: 'Lombar colada no chão: uma perna sobe enquanto a outra desce.',
  moveMs: 600,
  holdMs: 100,
};

export const scissors: FigureSpec = {
  yaw: -75,
  pitch: 28,
  steps: [SCISSOR, mirrorStep(SCISSOR, 'Troque as pernas sem encostar no chão.')],
  main: 0,
};

// ───────────── canivete ─────────────
export const vUp: FigureSpec = {
  yaw: -80,
  main: 1,
  steps: [
    {
      body: { ...SUPINE, lArm: straight([276, 0]), rArm: straight([276, 0]), lLeg: straight([95, 0]), rLeg: straight([95, 0]) },
      caption: 'Deite estendido, braços atrás da cabeça.',
      moveMs: 1100,
      holdMs: 300,
    },
    {
      body: { pelvis: PELVIS_LYING, trunk: [225, 0], spine: 10, lArm: straight([105, 0]), rArm: straight([105, 0]), lLeg: straight([140, 0]), rLeg: straight([140, 0]) },
      caption: 'Suba tronco e pernas juntos, levando as mãos em direção aos pés.',
      moveMs: 1100,
      holdMs: 500,
    },
  ],
};

// ───────────── abdominal bicicleta ─────────────
const TUCK: LimbFK = { upper: [204, 0], lower: [100, 0] };
const EXTEND: Dir = [100, 0];
const BIKE_RIGHT: StepSpec = {
  body: {
    pelvis: PELVIS_LYING,
    trunk: [234, 0],
    spine: 40,
    twist: 40,
    // Mãos ao lado da cabeça; o cotovelo direito vai ao joelho, o esquerdo abre.
    rArm: { on: [0.05, 0.13, -0.14], bend: [95, -30] },
    lArm: { on: [0.02, 0.13, 0.15], bend: [70, 100] },
    lLeg: TUCK,
    rLeg: straight([EXTEND[0], -3]),
  },
  caption: 'Gire o tronco levando o cotovelo direito ao joelho esquerdo e estenda a perna direita.',
  moveMs: 900,
  holdMs: 250,
};

export const bicycleCrunch: FigureSpec = {
  yaw: -70,
  pitch: 14,
  steps: [BIKE_RIGHT, mirrorStep(BIKE_RIGHT, 'Troque: cotovelo esquerdo ao joelho direito, perna esquerda estendida.')],
  main: 0,
};
