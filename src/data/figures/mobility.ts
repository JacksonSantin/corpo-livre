// Figuras: mobilidade.
import type { BodySpec, Dir, FigureSpec, Joint, StepSpec, V3 } from '../../lib/body';
import {
  HANDS_HIPS_L,
  HANDS_HIPS_R,
  LYING_Y,
  STAND,
  floor,
  mirrorStep,
  reach,
  straight,
} from './kit';

/** Converte um vetor (não precisa ser unitário) em [pitch, azimute]. */
function toDir([x, y, z]: V3): Dir {
  const l = Math.hypot(x, y, z) || 1;
  const pitch = (Math.acos(Math.max(-1, Math.min(1, -y / l))) * 180) / Math.PI;
  const azimuth = (Math.atan2(z, x) * 180) / Math.PI;
  return [pitch, azimuth];
}

// ───────────── Círculos de braços ─────────────
const SHOULDERS: Joint[] = ['lShoulder', 'rShoulder', 'lElbow', 'rElbow'];
const CONE = (28 * Math.PI) / 180;

/** Braço esquerdo num ponto do círculo: θ = 0 em cima, 90° na frente, 180° embaixo. */
function armOnCircle(theta: number): Dir {
  const t = (theta * Math.PI) / 180;
  const s = Math.sin(CONE);
  return toDir([s * Math.sin(t), s * Math.cos(t), Math.cos(CONE)]);
}

function circleStep(theta: number, caption: string): StepSpec {
  const [p, a] = armOnCircle(theta);
  return {
    body: { ...STAND, lArm: straight([p, a]), rArm: straight([p, -a]) },
    active: SHOULDERS,
    caption,
    moveMs: 380,
    holdMs: 0,
  };
}

const FORWARD_CAPTION = 'Faça círculos amplos e controlados para frente.';
const BACKWARD_CAPTION = 'Agora inverta o sentido dos círculos.';
const ANGLES = [0, 45, 90, 135, 180, 225, 270, 315];

export const armCircles: FigureSpec = {
  yaw: -32,
  pitch: 8,
  main: 1,
  steps: [
    {
      body: { ...STAND, lArm: straight([90, 90]), rArm: straight([90, -90]) },
      caption: 'Em pé, pés na largura do quadril e braços estendidos para os lados.',
      moveMs: 1200,
      holdMs: 600,
    },
    ...ANGLES.map((a) => circleStep(a, FORWARD_CAPTION)),
    ...ANGLES.map((a) => circleStep(a, FORWARD_CAPTION)),
    ...[...ANGLES].reverse().map((a) => circleStep(a, BACKWARD_CAPTION)),
    ...[...ANGLES].reverse().map((a) => circleStep(a, BACKWARD_CAPTION)),
  ],
};

// ───────────── Gato-camelo ─────────────
const QUAD_HANDS = {
  lArm: reach(floor(0.53, 0.19), [90, 180]),
  rArm: reach(floor(0.53, -0.19), [90, 180]),
};
const QUAD_LEGS = {
  lLeg: { upper: [0, 0] as Dir, lower: [90, 180] as Dir },
  rLeg: { upper: [0, 0] as Dir, lower: [90, 180] as Dir },
};
const QUAD: BodySpec = {
  pelvis: [0, 0.49, 0],
  trunk: [103, 0],
  head: [95, 0],
  ...QUAD_HANDS,
  ...QUAD_LEGS,
};
const SPINE: Joint[] = ['pelvis', 'chest', 'neck', 'head'];

export const catCow: FigureSpec = {
  yaw: -80,
  pitch: 8,
  main: 2,
  steps: [
    {
      body: QUAD,
      caption: 'De quatro: mãos abaixo dos ombros e joelhos abaixo do quadril.',
      moveMs: 1400,
      holdMs: 400,
    },
    {
      body: { ...QUAD, spine: -32, head: [122, 0] },
      active: SPINE,
      caption: 'Inspire: deixe a barriga descer e olhe levemente para cima (vaca).',
      moveMs: 1600,
      holdMs: 700,
    },
    {
      body: { ...QUAD, spine: 38, head: [35, 0] },
      active: SPINE,
      caption: 'Expire: arredonde as costas e olhe para o umbigo (gato).',
      moveMs: 1800,
      holdMs: 700,
    },
  ],
};

// ───────────── Círculos de quadril ─────────────
const HIP_FEET = {
  lLeg: reach(floor(0, 0.2), [90, 10]),
  rLeg: reach(floor(0, -0.2), [90, -10]),
};
const HIPS: Joint[] = ['pelvis', 'lHip', 'rHip'];

/** Quadril deslocado na direção `az` (0 = frente, -90 = direita); o tronco compensa. */
function hipStep(az: number, caption: string): StepSpec {
  const r = 0.075;
  const a = (az * Math.PI) / 180;
  return {
    body: {
      pelvis: [r * Math.cos(a), 0.885, r * Math.sin(a)],
      trunk: [172, az + 180],
      roll: -(az + 180), // o tronco inclina sem virar o corpo: o quadril segue de frente
      lArm: HANDS_HIPS_L,
      rArm: HANDS_HIPS_R,
      ...HIP_FEET,
    },
    active: HIPS,
    caption,
    moveMs: 650,
    holdMs: 0,
  };
}

const HIP_CW = 'Leve o quadril em círculo para a direita: frente, lado, trás e lado.';
const HIP_CCW = 'Depois gire para o outro lado, com os joelhos levemente flexionados.';

export const hipCircles: FigureSpec = {
  yaw: -35,
  pitch: 12,
  main: 1,
  steps: [
    {
      body: { pelvis: [0, 0.9, 0], lArm: HANDS_HIPS_L, rArm: HANDS_HIPS_R, ...HIP_FEET },
      caption: 'Pés um pouco mais afastados que os ombros e mãos na cintura.',
      moveMs: 1000,
      holdMs: 500,
    },
    ...[0, -90, 180, 90, 0, -90, 180, 90].map((az) => hipStep(az, HIP_CW)),
    ...[0, 90, 180, -90, 0, 90, 180, -90].map((az) => hipStep(az, HIP_CCW)),
  ],
};

// ───────────── Mobilidade de tornozelo (parede) ─────────────
const WALL_X = 0.6;
const WALL_HANDS = {
  lArm: reach([WALL_X - 0.09, 1.3, 0.2], [90, 120]),
  rArm: reach([WALL_X - 0.09, 1.3, -0.2], [90, -120]),
};
const ANKLE_FEET = {
  rLeg: reach(floor(0.35, -0.1), [90, 0]),
  lLeg: reach(floor(-0.25, 0.1), [90, 0]),
};

const ANKLE_READY: StepSpec = {
  body: { pelvis: [0.05, 0.86, 0], trunk: [176, 0], ...WALL_HANDS, ...ANKLE_FEET },
  caption: 'De frente para a parede, pé direito à frente e mãos apoiadas.',
  moveMs: 1300,
  holdMs: 400,
};

const ANKLE_KNEE: StepSpec = {
  body: { pelvis: [0.19, 0.76, 0], trunk: [168, 0], ...WALL_HANDS, ...ANKLE_FEET },
  active: ['rKnee', 'rFoot'],
  caption: 'Leve o joelho da frente em direção à parede, sem tirar o calcanhar do chão.',
  moveMs: 1500,
  holdMs: 700,
};

export const ankleMobility: FigureSpec = {
  yaw: -95,
  pitch: 10,
  props: [{ center: [WALL_X + 0.05, 1.0, 0], size: [0.1, 2.0, 1.2] }],
  steps: [
    ANKLE_READY,
    ANKLE_KNEE,
    { ...ANKLE_READY, caption: 'Volte devagar, sem deixar o joelho cair para dentro.' },
    ANKLE_KNEE,
    mirrorStep(ANKLE_READY, 'Troque o lado: pé esquerdo à frente.'),
    mirrorStep(ANKLE_KNEE, 'Joelho esquerdo à frente, calcanhar firme no chão.'),
    mirrorStep(ANKLE_READY, 'Volte devagar, sem deixar o joelho cair para dentro.'),
    mirrorStep(ANKLE_KNEE, 'Joelho esquerdo à frente, calcanhar firme no chão.'),
  ],
};

// ───────────── Postura da criança ─────────────
const KNEEL_PELVIS: V3 = [-0.08, 0.27, 0];
const KNEEL_LEGS = {
  lLeg: reach(floor(-0.14, 0.1), [90, 0]),
  rLeg: reach(floor(-0.14, -0.1), [90, 0]),
};
const CHILD: BodySpec = {
  pelvis: KNEEL_PELVIS,
  trunk: [78, 0],
  spine: 25,
  head: [60, 0],
  lArm: reach(floor(1.0, 0.22), [180, 0]),
  rArm: reach(floor(1.0, -0.22), [180, 0]),
  ...KNEEL_LEGS,
};
const CHILD_ACTIVE: Joint[] = ['pelvis', 'chest', 'neck', 'lShoulder', 'rShoulder'];

export const childPose: FigureSpec = {
  yaw: -75,
  pitch: 10,
  main: 1,
  steps: [
    {
      body: {
        pelvis: KNEEL_PELVIS,
        lArm: { upper: [4, 90], lower: [4, 30] },
        rArm: { upper: [4, -90], lower: [4, -30] },
        ...KNEEL_LEGS,
      },
      caption: 'Ajoelhe-se e sente os glúteos sobre os calcanhares.',
      moveMs: 1500,
      holdMs: 600,
    },
    {
      body: CHILD,
      active: CHILD_ACTIVE,
      caption: 'Incline o tronco à frente e estenda os braços no chão.',
      moveMs: 1800,
      holdMs: 1200,
    },
    {
      body: { ...CHILD, spine: 33 },
      active: CHILD_ACTIVE,
      caption: 'Relaxe a testa em direção ao chão e respire fundo.',
      moveMs: 1600,
      holdMs: 1200,
    },
    {
      body: CHILD,
      active: CHILD_ACTIVE,
      caption: 'Permaneça na posição, soltando o ar devagar.',
      moveMs: 1600,
      holdMs: 1200,
    },
  ],
};

// ───────────── Alongamento cobra ─────────────
const PRONE_LEGS = {
  lLeg: straight([87, 175]),
  rLeg: straight([87, -175]),
};
const COBRA_HANDS = (bend: Dir) => ({
  lArm: reach(floor(0.3, 0.3), [bend[0], 180 - bend[1]]),
  rArm: reach(floor(0.3, -0.3), [bend[0], -180 + bend[1]]),
});

export const cobra: FigureSpec = {
  yaw: -75,
  pitch: 10,
  steps: [
    {
      body: {
        pelvis: [0, LYING_Y, 0],
        trunk: [90, 0],
        head: [90, 0],
        ...COBRA_HANDS([150, 35]),
        ...PRONE_LEGS,
      },
      caption: 'Deite de bruços, mãos no chão ao lado do peito e pernas estendidas.',
      moveMs: 1600,
      holdMs: 600,
    },
    {
      body: {
        pelvis: [0, LYING_Y, 0],
        trunk: [128, 0],
        spine: -45,
        head: [108, 0],
        ...COBRA_HANDS([110, 25]),
        ...PRONE_LEGS,
      },
      active: ['pelvis', 'chest', 'neck'],
      caption: 'Empurre o chão e eleve o peito, mantendo o quadril apoiado.',
      moveMs: 1800,
      holdMs: 1600,
    },
  ],
};
