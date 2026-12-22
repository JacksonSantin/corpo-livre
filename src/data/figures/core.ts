// Figuras: core.
import type { BodySpec, Dir, FigureSpec, Joint, LimbFK, StepSpec, V3 } from '../../lib/body';
import { LYING_Y, floor, keep, mirrorStep, reach, straight } from './kit';

const CORE: Joint[] = ['pelvis', 'chest', 'neck'];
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
      active: CORE,
      caption: 'Antebraços no chão, cotovelos abaixo dos ombros e pernas estendidas.',
      moveMs: 1400,
      holdMs: 1200,
    },
    {
      body: { ...PLANK, pelvis: [-0.528, 0.24, 0], spine: 2 },
      active: [...CORE, 'lHip', 'rHip'],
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
    lArm: straight([70, 180]),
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
  active: [...CORE, 'rHip', 'lHip', 'rShoulder'],
  caption: 'Eleve o quadril até o corpo formar uma linha reta e segure.',
  moveMs: 1100,
  holdMs: 1500,
};

export const sidePlank: FigureSpec = {
  yaw: 70,
  pitch: 12,
  main: 1,
  steps: [
    SIDE_DOWN,
    SIDE_UP,
    mirrorStep(SIDE_DOWN, 'Troque o lado: apoie o outro antebraço no chão.'),
    mirrorStep(SIDE_UP, 'Eleve o quadril de novo e segure o mesmo tempo.'),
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
      active: [...CORE, 'lHip', 'rHip'],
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
      active: ['pelvis', 'chest', 'neck', 'lHip', 'rHip'],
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
  active: [...CORE, 'rShoulder', 'rElbow', 'rHand', 'lHip', 'lKnee', 'lFoot'],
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
  active: [...CORE, 'lHip', 'lKnee', 'lFoot', 'rShoulder', 'rElbow', 'rHand'],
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
  body: { ...HIGH_PLANK, roll: 4, rArm: reach([0.09, 0.56, 0.13], [40, -90]) },
  active: [...CORE, 'lShoulder', 'lElbow', 'lHand'],
  caption: 'Tire a mão direita do chão e toque o ombro esquerdo, sem balançar o quadril.',
  moveMs: 700,
  holdMs: 350,
};
const HIGH_PLANK_STEP: StepSpec = {
  body: HIGH_PLANK,
  active: CORE,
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
  steps: [
    {
      body: {
        ...SUPINE,
        ...KNEES_UP,
        lArm: reach([-0.4, 0.23, -0.06], [55, 90]),
        rArm: reach([-0.4, 0.25, 0.06], [55, -90]),
      },
      caption: 'Deite com joelhos flexionados, pés apoiados e mãos cruzadas no peito.',
      moveMs: 1000,
      holdMs: 300,
    },
    {
      body: {
        pelvis: PELVIS_LYING,
        trunk: [245, 0],
        spine: 25,
        ...KNEES_UP,
        lArm: reach([-0.3, 0.34, -0.06], [55, 90]),
        rArm: reach([-0.3, 0.36, 0.06], [55, -90]),
      },
      active: CORE,
      caption: 'Contraia o abdômen e tire as escápulas do chão, sem puxar o pescoço.',
      moveMs: 900,
      holdMs: 500,
    },
  ],
};

// ───────────── abdominal reverso ─────────────
export const reverseCrunch: FigureSpec = {
  yaw: -75,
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
      active: ['pelvis', 'chest', 'lHip', 'rHip'],
      caption: 'Enrole o quadril e leve os joelhos em direção ao peito, tirando o quadril do chão.',
      moveMs: 1000,
      holdMs: 400,
    },
  ],
};

// ───────────── elevação de pernas ─────────────
export const legRaise: FigureSpec = {
  yaw: -75,
  steps: [
    {
      body: { ...SUPINE, ...HANDS_BY_HIPS, lLeg: straight([97, 2]), rLeg: straight([97, -2]) },
      active: ['pelvis', 'lHip', 'rHip'],
      caption: 'Barriga para cima, pernas estendidas e quase encostando no chão.',
      moveMs: 1300,
      holdMs: 300,
    },
    {
      body: { ...SUPINE, ...HANDS_BY_HIPS, lLeg: straight([176, 2]), rLeg: straight([176, -2]) },
      active: ['pelvis', 'lHip', 'rHip'],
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
      active: CORE,
      caption: 'Suba o tronco até quase sentar, levando as mãos à frente.',
      moveMs: 1200,
      holdMs: 400,
    },
  ],
};

// ───────────── toque nos calcanhares ─────────────
const HEEL_BASE: BodySpec = { pelvis: PELVIS_LYING, trunk: [250, 0], spine: 20, ...KNEES_UP };
const HEEL_RIGHT: StepSpec = {
  body: { ...HEEL_BASE, roll: -8, rArm: reach([0.3, 0.08, -0.24], [180, 0]), lArm: reach([0, 0.18, 0.28], [180, 0]) },
  active: CORE,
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
  active: ['pelvis', 'lHip', 'rHip'],
  caption: 'Lombar colada no chão: uma perna sobe enquanto a outra desce.',
  moveMs: 600,
  holdMs: 100,
};

export const scissors: FigureSpec = {
  yaw: -75,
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
      active: [...CORE, 'lHip', 'rHip'],
      caption: 'Suba tronco e pernas juntos, levando as mãos em direção aos pés.',
      moveMs: 1100,
      holdMs: 500,
    },
  ],
};

// ───────────── abdominal bicicleta ─────────────
const HANDS_BEHIND_HEAD = {
  lArm: reach([-0.62, 0.38, 0.09], [120, 90]),
  rArm: reach([-0.62, 0.38, -0.09], [120, -90]),
};
const TUCK: LimbFK = { upper: [190, 0], lower: [100, 0] };
const EXTEND: Dir = [100, 0];
const BIKE_RIGHT: StepSpec = {
  body: {
    pelvis: PELVIS_LYING,
    trunk: [245, 0],
    spine: 20,
    twist: 35,
    ...HANDS_BEHIND_HEAD,
    lLeg: TUCK,
    rLeg: straight([EXTEND[0], -3]),
  },
  active: [...CORE, 'lHip', 'lKnee', 'rShoulder'],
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
