// Figuras: empurrar.
import { FLOOR, SEG, type BodySpec, type FigureSpec, type Joint, type StepSpec } from '../../lib/body';
import { floor, mirrorStep, reach, straight } from './kit';

const LEG = SEG.thigh + SEG.shin;
const PUSH: Joint[] = ['neck', 'lShoulder', 'rShoulder', 'lElbow', 'rElbow'];
const PUSH_CORE: Joint[] = [...PUSH, 'chest', 'pelvis'];
const SHOULDERS: Joint[] = ['neck', 'lShoulder', 'rShoulder', 'lElbow', 'rElbow', 'lHand', 'rHand'];

/**
 * Corpo em linha reta inclinado `theta` graus acima do chão, girando em torno de um apoio
 * (pés ou joelhos) em x = baseX; `legLen` é a distância apoio → quadril.
 */
function line(theta: number, baseX: number, legLen = LEG, baseY = FLOOR): Pick<BodySpec, 'pelvis' | 'trunk'> {
  const t = (theta * Math.PI) / 180;
  return { pelvis: [baseX + legLen * Math.cos(t), baseY + legLen * Math.sin(t), 0], trunk: [90 + theta, 0] };
}

/** Pernas estendidas na linha do corpo, levemente afastadas. */
const legsLine = (theta: number, spread = 4): Pick<BodySpec, 'lLeg' | 'rLeg'> => ({
  lLeg: straight([90 - theta, 180 - spread]),
  rLeg: straight([90 - theta, -(180 - spread)]),
});

/** Mãos no chão em x, afastadas ±z, cotovelos para trás e para fora (45°). */
const handsFloor = (x: number, z: number, bend: [number, number] = [110, 140]): Pick<BodySpec, 'lArm' | 'rArm'> => ({
  lArm: reach(floor(x, z), bend),
  rArm: reach(floor(x, -z), [bend[0], -bend[1]]),
});

/** Prancha alta / baixa sobre os pés (mãos em x = 0). */
const plank = (theta: number, handZ = 0.24, bend: [number, number] = [110, 140], footX = -1.3): BodySpec => ({
  ...line(theta, footX),
  ...legsLine(theta),
  ...handsFloor(0, handZ, bend),
});

// ───────────── flexão na parede ─────────────
const WALL_X = 0.75;
const wallHands = (bend: [number, number]): Pick<BodySpec, 'lArm' | 'rArm'> => ({
  lArm: reach([WALL_X - 0.11, 1.35, 0.25], bend),
  rArm: reach([WALL_X - 0.11, 1.35, -0.25], [bend[0], -bend[1]]),
});

export const wallPushup: FigureSpec = {
  props: [{ center: [WALL_X, 1.1, 0], size: [0.12, 2.2, 1.4] }],
  // De trás do ombro: com a oscilação da câmera a parede nunca fica na frente do boneco.
  yaw: -100,
  steps: [
    {
      body: { ...line(72, -0.3), ...legsLine(72, 6), ...wallHands([60, 130]) },
      caption: 'De frente para a parede, mãos na altura dos ombros e corpo reto.',
      moveMs: 900,
      holdMs: 300,
    },
    {
      body: { ...line(62, -0.3), ...legsLine(62, 6), ...wallHands([60, 130]) },
      active: PUSH_CORE,
      caption: 'Desça o peito em direção à parede, mantendo a linha da cabeça aos calcanhares.',
      moveMs: 1100,
      holdMs: 300,
    },
  ],
};

// ───────────── flexão inclinada ─────────────
const BOX_TOP = 0.5;
const boxHands = (bend: [number, number]): Pick<BodySpec, 'lArm' | 'rArm'> => ({
  lArm: reach([0.3, BOX_TOP + 0.05, 0.24], bend),
  rArm: reach([0.3, BOX_TOP + 0.05, -0.24], [bend[0], -bend[1]]),
});

export const inclinePushup: FigureSpec = {
  props: [{ center: [0.4, BOX_TOP / 2, 0], size: [0.5, BOX_TOP, 1.0] }],
  steps: [
    {
      body: { ...line(44, -0.7), ...legsLine(44), ...boxHands([110, 140]) },
      caption: 'Mãos na borda de um sofá firme, pernas estendidas e corpo alinhado.',
      moveMs: 900,
      holdMs: 300,
    },
    {
      body: { ...line(29, -0.7), ...legsLine(29), ...boxHands([110, 140]) },
      active: PUSH_CORE,
      caption: 'Desça o peito até a borda, cotovelos a cerca de 45° do tronco.',
      moveMs: 1100,
      holdMs: 300,
    },
  ],
};

// ───────────── flexão com joelhos ─────────────
const KNEE_X = -0.8;
/** Canelas para cima e para trás; o ângulo muda um pouco com o tronco (pés acompanham). */
const kneeLegs = (theta: number): Pick<BodySpec, 'lLeg' | 'rLeg'> => ({
  lLeg: { upper: [90 - theta, 176], lower: [112 + theta / 2, 176] },
  rLeg: { upper: [90 - theta, -176], lower: [112 + theta / 2, -176] },
});

export const kneePushup: FigureSpec = {
  steps: [
    {
      body: { ...line(35, KNEE_X, SEG.thigh), ...kneeLegs(35), ...handsFloor(0, 0.25) },
      caption: 'Mãos e joelhos no chão, cabeça, tronco e quadril alinhados.',
      moveMs: 900,
      holdMs: 300,
    },
    {
      body: { ...line(11, KNEE_X, SEG.thigh), ...kneeLegs(11), ...handsFloor(0, 0.25) },
      active: PUSH_CORE,
      caption: 'Desça o peito até quase encostar no chão, cotovelos a 45°.',
      moveMs: 1100,
      holdMs: 300,
    },
  ],
};

// ───────────── flexão tradicional ─────────────
export const pushup: FigureSpec = {
  steps: [
    { body: plank(23), caption: 'Prancha alta: mãos um pouco além dos ombros e corpo em linha reta.', moveMs: 900, holdMs: 300 },
    {
      body: plank(7),
      active: PUSH_CORE,
      caption: 'Desça o peito até perto do chão, cotovelos a cerca de 45° do tronco.',
      moveMs: 1100,
      holdMs: 300,
    },
  ],
};

// ───────────── flexão diamante ─────────────
export const diamondPushup: FigureSpec = {
  steps: [
    {
      body: plank(23, 0.06, [110, 172]),
      caption: 'Mãos juntas sob o peito formando um diamante, corpo em prancha alta.',
      moveMs: 900,
      holdMs: 300,
    },
    {
      body: plank(8, 0.06, [110, 172]),
      active: PUSH_CORE,
      caption: 'Desça o peito em direção às mãos, cotovelos colados ao tronco.',
      moveMs: 1200,
      holdMs: 300,
    },
  ],
};

// ───────────── flexão archer ─────────────
const ARCHER_HAND = 0.58;
const ARCHER_TOP: StepSpec = {
  body: {
    ...line(16, -1.3),
    ...legsLine(16, 12),
    ...handsFloor(0, ARCHER_HAND, [140, 100]),
  },
  caption: 'Mãos bem afastadas e pés abertos, corpo em prancha alta.',
  moveMs: 900,
  holdMs: 250,
};

const ARCHER_LOW = line(5, -1.3);
const ARCHER_RIGHT: StepSpec = {
  body: {
    ...ARCHER_LOW,
    pelvis: [ARCHER_LOW.pelvis![0], ARCHER_LOW.pelvis![1], -0.16],
    // Pés quase no mesmo lugar com o quadril deslocado para a direita.
    lLeg: straight([85, 157]),
    rLeg: straight([85, 180]),
    lArm: reach(floor(0, ARCHER_HAND), [180, 0]),
    rArm: reach(floor(0, -ARCHER_HAND), [120, -150]),
  },
  active: ['neck', 'rShoulder', 'rElbow', 'chest'],
  caption: 'Desça sobre o braço direito; o esquerdo fica quase estendido.',
  moveMs: 1200,
  holdMs: 300,
};

export const archerPushup: FigureSpec = {
  // Mais de frente e de cima para o deslocamento lateral ficar legível.
  yaw: -20,
  pitch: 18,
  steps: [
    ARCHER_TOP,
    ARCHER_RIGHT,
    { ...ARCHER_TOP, caption: 'Empurre de volta ao centro.' },
    mirrorStep(ARCHER_RIGHT, 'Agora desça sobre o braço esquerdo.'),
  ],
};

// ───────────── flexão explosiva ─────────────
const flightHands = (): Pick<BodySpec, 'lArm' | 'rArm'> => ({
  lArm: reach([0.02, 0.17, 0.24], [110, 140]),
  rArm: reach([0.02, 0.17, -0.24], [110, -140]),
});

export const explosivePushup: FigureSpec = {
  steps: [
    { body: plank(23), caption: 'Comece na prancha alta, corpo alinhado e core firme.', moveMs: 700, holdMs: 250 },
    { body: plank(7), active: PUSH_CORE, caption: 'Desça de forma controlada até o peito perto do chão.', moveMs: 1000, holdMs: 150 },
    {
      body: { ...line(30, -1.3), ...legsLine(30), ...flightHands() },
      active: PUSH,
      caption: 'Empurre com força explosiva e tire as mãos do chão.',
      moveMs: 280,
      holdMs: 120,
    },
    {
      body: plank(19, 0.24, [120, 140]),
      caption: 'Aterrisse com os cotovelos levemente flexionados e absorva o impacto.',
      moveMs: 300,
      holdMs: 450,
    },
  ],
};

// ───────────── flexão pike ─────────────
const pikeLegs = (): Pick<BodySpec, 'lLeg' | 'rLeg'> => ({
  lLeg: reach(floor(-0.8, 0.12), [90, 0]),
  rLeg: reach(floor(-0.8, -0.12), [90, 0]),
});

export const pikePushup: FigureSpec = {
  yaw: -75,
  steps: [
    {
      body: { pelvis: [-0.78, 0.83, 0], trunk: [45, 0], ...pikeLegs(), ...handsFloor(0, 0.24, [100, 180]) },
      caption: 'Quadril alto em V invertido, pernas estendidas e olhar entre as mãos.',
      moveMs: 900,
      holdMs: 300,
    },
    {
      body: { pelvis: [-0.3, 0.74, 0], trunk: [45, 0], ...pikeLegs(), ...handsFloor(0, 0.24, [150, 175]) },
      active: SHOULDERS,
      caption: 'Flexione os cotovelos e leve o topo da cabeça em direção ao chão.',
      moveMs: 1200,
      holdMs: 300,
    },
  ],
};

// ───────────── pike isométrico ─────────────
export const pikeHold: FigureSpec = {
  yaw: -75,
  steps: [
    {
      body: { pelvis: [-0.78, 0.83, 0], trunk: [45, 0], ...pikeLegs(), ...handsFloor(0, 0.24, [100, 180]) },
      active: SHOULDERS,
      caption: 'Quadril alto em V invertido, pernas e braços estendidos, mãos firmes no chão.',
      moveMs: 900,
      holdMs: 900,
    },
    {
      body: { pelvis: [-0.74, 0.84, 0], trunk: [45, 0], ...pikeLegs(), ...handsFloor(0, 0.24, [100, 180]) },
      active: [...SHOULDERS, 'chest'],
      caption: 'Empurre o chão afastando as orelhas dos ombros; respire e mantenha.',
      moveMs: 700,
      holdMs: 2200,
    },
  ],
};

// ───────────── flexão pike com pés elevados ─────────────
const ELEV_TOP = 0.4; // altura do degrau (topo)
const ELEV_X = -0.95;
const elevLegs = (): Pick<BodySpec, 'lLeg' | 'rLeg'> => ({
  lLeg: reach([ELEV_X, ELEV_TOP + FLOOR, 0.12], [90, 0]),
  rLeg: reach([ELEV_X, ELEV_TOP + FLOOR, -0.12], [90, 0]),
});

export const elevatedPikePushup: FigureSpec = {
  yaw: -75,
  props: [{ center: [ELEV_X, ELEV_TOP / 2, 0], size: [0.5, ELEV_TOP, 0.7] }],
  steps: [
    {
      body: { pelvis: [-0.52, 1.18, 0], trunk: [32, 0], ...elevLegs(), ...handsFloor(0.05, 0.24, [100, 180]) },
      caption: 'Pés em um degrau firme, quadril bem alto e olhar entre as mãos.',
      moveMs: 900,
      holdMs: 300,
    },
    {
      body: { pelvis: [-0.3, 1.1, 0], trunk: [32, 0], ...elevLegs(), ...handsFloor(0.05, 0.24, [150, 175]) },
      active: SHOULDERS,
      caption: 'Flexione os cotovelos e leve o topo da cabeça em direção ao chão.',
      moveMs: 1200,
      holdMs: 300,
    },
  ],
};
