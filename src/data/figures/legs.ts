// Figuras: pernas.
import { add, dirVec, scale, sub, type BodySpec, type Dir, type FigureSpec, type Joint, type StepSpec, type V3 } from '../../lib/body';
import {
  ARM_FRONT_L,
  ARM_FRONT_R,
  ARM_DOWN_L,
  ARM_DOWN_R,
  HANDS_HIPS_L,
  HANDS_HIPS_R,
  LYING_Y,
  STAND,
  floor,
  keep,
  mirrorStep,
  LEG_DOWN_L,
  LEG_DOWN_R,
  STAND_Y,
  straight,
  reach,
} from './kit';

const GLUTES_QUADS: Joint[] = ['pelvis', 'lHip', 'rHip', 'lKnee', 'rKnee'];

export const squat: FigureSpec = {
  steps: [
    { body: STAND, caption: 'Em pé, pés na largura do quadril.', moveMs: 1000, holdMs: 400 },
    {
      body: {
        pelvis: [-0.24, 0.47, 0],
        trunk: [142, 0],
        lArm: ARM_FRONT_L,
        rArm: ARM_FRONT_R,
        lLeg: keep([90, 20]),
        rLeg: keep([90, -20]),
      },
      active: GLUTES_QUADS,
      caption: 'Leve o quadril para trás e desça até as coxas ficarem paralelas ao chão.',
      moveMs: 1300,
      holdMs: 400,
    },
  ],
};

const BRIDGE_DOWN = {
  pelvis: [0, LYING_Y, 0] as [number, number, number],
  trunk: [270, 0] as [number, number],
  head: [270, 0] as [number, number],
  lArm: reach([-0.04, 0.05, 0.27], [180, 0]),
  rArm: reach([-0.04, 0.05, -0.27], [180, 0]),
  lLeg: reach(floor(0.42, 0.13), [180, 0]),
  rLeg: reach(floor(0.42, -0.13), [180, 0]),
};

export const gluteBridge: FigureSpec = {
  yaw: -78,
  steps: [
    { body: BRIDGE_DOWN, caption: 'Deitado de barriga para cima, joelhos dobrados e pés apoiados.', moveMs: 1000, holdMs: 300 },
    {
      body: {
        trunk: [296, 0],
        head: [270, 0],
        anchor: 'neck',
        lArm: keep([180, 0]),
        rArm: keep([180, 0]),
        lLeg: keep([160, 0]),
        rLeg: keep([160, 0]),
      },
      active: ['pelvis', 'lHip', 'rHip'],
      caption: 'Empurre o chão com os calcanhares e eleve o quadril até alinhar ombros, quadril e joelhos.',
      moveMs: 1000,
      holdMs: 900,
    },
  ],
};

/** Afundo reverso com a perna direita indo para trás; o outro lado vem por mirror(). */
const LUNGE_RIGHT_BACK: StepSpec = {
  body: {
    pelvis: [-0.36, 0.53, 0],
    lArm: HANDS_HIPS_L,
    rArm: HANDS_HIPS_R,
    lLeg: keep([90, 0]),
    rLeg: reach([-0.82, 0.07, -0.1], [20, 0]),
  },
  active: ['pelvis', 'lHip', 'lKnee', 'rHip'],
  caption: 'Dê um passo para trás com a perna direita e desça o joelho de trás em direção ao chão.',
  moveMs: 1100,
  holdMs: 350,
};

const STAND_HIPS: StepSpec = {
  body: { ...STAND, lArm: HANDS_HIPS_L, rArm: HANDS_HIPS_R },
  caption: 'Empurre o chão com a perna da frente e volte a ficar em pé.',
  moveMs: 1000,
  holdMs: 300,
};

export const reverseLunge: FigureSpec = {
  steps: [
    { ...STAND_HIPS, caption: 'Em pé, pés na largura do quadril e mãos na cintura.' },
    LUNGE_RIGHT_BACK,
    STAND_HIPS,
    mirrorStep(LUNGE_RIGHT_BACK, 'Agora troque: a perna esquerda vai para trás.'),
  ],
};


// ───────────── sumô ─────────────
const SUMO_TOP_Y = 0.05 + 0.88 * Math.cos((16 * Math.PI) / 180);
const SUMO_FOOT_Z = 0.1 + 0.88 * Math.sin((16 * Math.PI) / 180);

export const sumoSquat: FigureSpec = {
  yaw: -40,
  steps: [
    {
      body: {
        pelvis: [0, SUMO_TOP_Y, 0],
        lArm: reach([0.24, 1.18, 0.04], [60, 90]),
        rArm: reach([0.24, 1.18, -0.04], [60, -90]),
        lLeg: straight([16, 90]),
        rLeg: straight([16, -90]),
      },
      caption: 'Pés bem afastados, pontas para fora e tronco ereto.',
      moveMs: 1000,
      holdMs: 400,
    },
    {
      body: {
        pelvis: [-0.08, 0.5, 0],
        trunk: [168, 0],
        lArm: reach([0.26, 0.8, 0.04], [60, 90]),
        rArm: reach([0.26, 0.8, -0.04], [60, -90]),
        lLeg: reach([0, 0.05, SUMO_FOOT_Z], [90, 55]),
        rLeg: reach([0, 0.05, -SUMO_FOOT_Z], [90, -55]),
      },
      active: ['pelvis', 'lHip', 'rHip', 'lKnee', 'rKnee'],
      caption: 'Desça o quadril entre os calcanhares, joelhos na direção dos pés.',
      moveMs: 1300,
      holdMs: 400,
    },
  ],
};

// ───────────── agachamento com salto ─────────────
const FOOT_L: V3 = [0, 0.05, 0.115];
const FOOT_R: V3 = [0, 0.05, -0.115];

export const jumpSquat: FigureSpec = {
  steps: [
    { body: STAND, caption: 'Em pé, pés na largura do quadril.', moveMs: 700, holdMs: 200 },
    {
      body: {
        pelvis: [-0.2, 0.55, 0],
        trunk: [145, 0],
        lArm: straight([35, 175]),
        rArm: straight([35, -175]),
        lLeg: reach(FOOT_L, [90, 15]),
        rLeg: reach(FOOT_R, [90, -15]),
      },
      active: GLUTES_QUADS,
      caption: 'Desça em um agachamento controlado, tronco inclinado à frente.',
      moveMs: 800,
      holdMs: 150,
    },
    {
      body: {
        pelvis: [0, STAND_Y + 0.2, 0],
        lArm: straight([162, 60]),
        rArm: straight([162, -60]),
        lLeg: { upper: [2, 90], lower: [8, 180] },
        rLeg: { upper: [2, -90], lower: [8, 180] },
      },
      active: ['pelvis', 'lHip', 'rHip', 'lKnee', 'rKnee', 'lFoot', 'rFoot'],
      caption: 'Exploda para cima estendendo quadril, joelhos e tornozelos.',
      moveMs: 380,
      holdMs: 80,
    },
    {
      body: {
        pelvis: [-0.17, 0.6, 0],
        trunk: [150, 0],
        lArm: ARM_FRONT_L,
        rArm: ARM_FRONT_R,
        lLeg: reach(FOOT_L, [90, 15]),
        rLeg: reach(FOOT_R, [90, -15]),
      },
      active: GLUTES_QUADS,
      caption: 'Aterrisse suave, joelhos flexionados, e absorva o impacto.',
      moveMs: 420,
      holdMs: 250,
    },
  ],
};

// ───────────── afundo alternado (passo à frente) ─────────────
const LUNGE_RIGHT_FWD: StepSpec = {
  body: {
    pelvis: [0.4, 0.53, 0],
    lArm: HANDS_HIPS_L,
    rArm: HANDS_HIPS_R,
    lLeg: keep([10, 0]),
    rLeg: reach([0.82, 0.05, -0.11], [90, 0]),
  },
  active: ['pelvis', 'rHip', 'rKnee', 'lHip'],
  caption: 'Dê um passo à frente com a direita e desça até o joelho de trás quase tocar o chão.',
  moveMs: 1000,
  holdMs: 300,
};

export const alternatingLunge: FigureSpec = {
  steps: [
    { ...STAND_HIPS, caption: 'Em pé, abdômen contraído e olhar à frente.' },
    LUNGE_RIGHT_FWD,
    { ...STAND_HIPS, caption: 'Empurre com a perna da frente para voltar.' },
    mirrorStep(LUNGE_RIGHT_FWD, 'Agora avance com a perna esquerda.'),
  ],
};

// ───────────── búlgaro ─────────────
const SOFA = { center: [-0.78, 0.21, 0] as V3, size: [0.5, 0.42, 0.95] as V3 };

const BULGARIAN_TOP: StepSpec = {
  body: {
    pelvis: [-0.05, 0.86, 0],
    trunk: [172, 0],
    lArm: HANDS_HIPS_L,
    rArm: HANDS_HIPS_R,
    lLeg: reach(floor(0.28, 0.11), [90, 0]),
    rLeg: reach([-0.62, 0.47, -0.08], [0, 0]),
  },
  caption: 'Peito do pé direito apoiado no sofá, a outra perna à frente.',
  moveMs: 900,
  holdMs: 300,
};

const BULGARIAN_BOTTOM: StepSpec = {
  body: {
    pelvis: [-0.12, 0.5, 0],
    trunk: [160, 0],
    lArm: HANDS_HIPS_L,
    rArm: HANDS_HIPS_R,
    lLeg: keep([90, 0]),
    rLeg: keep([0, 0]),
  },
  active: ['pelvis', 'lHip', 'lKnee'],
  caption: 'Desça o quadril na vertical até a coxa da frente ficar quase paralela ao chão.',
  moveMs: 1200,
  holdMs: 350,
};

export const bulgarianSquat: FigureSpec = {
  props: [SOFA],
  steps: [
    BULGARIAN_TOP,
    BULGARIAN_BOTTOM,
    { ...BULGARIAN_TOP, caption: 'Empurre com o pé da frente para subir.' },
    mirrorStep(BULGARIAN_TOP, 'Troque o lado: pé esquerdo no sofá.'),
    mirrorStep(BULGARIAN_BOTTOM),
    mirrorStep(BULGARIAN_TOP, 'Empurre com o pé da frente para subir.'),
  ],
};

// ───────────── cadeirinha na parede ─────────────
const WALL_SIT: BodySpec = {
  pelvis: [-0.3, 0.49, 0],
  lLeg: reach(floor(0.14, 0.13), [90, 0]),
  rLeg: reach(floor(0.14, -0.13), [90, 0]),
};

export const wallSit: FigureSpec = {
  props: [{ center: [-0.47, 0.75, 0], size: [0.1, 1.5, 1.2] }],
  steps: [
    {
      body: { ...WALL_SIT, lArm: ARM_DOWN_L, rArm: ARM_DOWN_R },
      active: ['pelvis', 'lHip', 'rHip', 'lKnee', 'rKnee'],
      caption: 'Costas apoiadas na parede, coxas paralelas ao chão e joelhos a 90°.',
      moveMs: 1200,
      holdMs: 1400,
    },
    {
      body: { ...WALL_SIT, head: [175, 0], lArm: ARM_FRONT_L, rArm: ARM_FRONT_R },
      active: ['pelvis', 'lHip', 'rHip', 'lKnee', 'rKnee'],
      caption: 'Segure a posição respirando normalmente, joelhos sobre os tornozelos.',
      moveMs: 1200,
      holdMs: 1400,
    },
  ],
};

// ───────────── panturrilha ─────────────
const CALF_BASE: BodySpec = { lArm: HANDS_HIPS_L, rArm: HANDS_HIPS_R, lLeg: LEG_DOWN_L, rLeg: LEG_DOWN_R };

export const calfRaise: FigureSpec = {
  yaw: -60,
  steps: [
    { body: { ...CALF_BASE, pelvis: [0, STAND_Y, 0] }, caption: 'Em pé, pés na largura do quadril.', moveMs: 900, holdMs: 300 },
    {
      body: { ...CALF_BASE, pelvis: [0, STAND_Y + 0.07, 0] },
      active: ['lKnee', 'rKnee', 'lFoot', 'rFoot'],
      caption: 'Suba na ponta dos pés o mais alto que conseguir e aperte as panturrilhas.',
      moveMs: 800,
      holdMs: 600,
    },
  ],
};

// ───────────── ponte unilateral ─────────────
const SLB_DOWN: StepSpec = {
  body: { ...BRIDGE_DOWN, rLeg: straight([112, 0]) },
  caption: 'Deitado, um pé apoiado e a perna direita estendida.',
  moveMs: 900,
  holdMs: 300,
};

const SLB_UP: StepSpec = {
  body: {
    trunk: [296, 0],
    head: [270, 0],
    anchor: 'neck',
    lArm: keep([180, 0]),
    rArm: keep([180, 0]),
    lLeg: keep([160, 0]),
    rLeg: straight([116, 0]),
  },
  active: ['pelvis', 'lHip', 'rHip', 'lKnee'],
  caption: 'Empurre com o calcanhar e eleve o quadril nivelado até alinhar joelho e ombro.',
  moveMs: 1000,
  holdMs: 800,
};

export const singleLegBridge: FigureSpec = {
  yaw: -78,
  steps: [
    SLB_DOWN,
    SLB_UP,
    { ...SLB_DOWN, caption: 'Desça com controle.' },
    mirrorStep(SLB_DOWN, 'Troque o lado: agora a perna esquerda estendida.'),
    mirrorStep(SLB_UP),
    mirrorStep(SLB_DOWN, 'Desça com controle.'),
  ],
};

// ───────────── bom dia ─────────────
/** Mãos atrás da cabeça, cotovelos abertos, para um tronco com esta pelve e direção. */
function handsBehindHead(pelvis: V3, trunk: Dir): Pick<BodySpec, 'lArm' | 'rArm'> {
  const up = dirVec(trunk);
  const fwd = dirVec([trunk[0] - 90, trunk[1]]);
  const back = add(add(pelvis, scale(up, 0.54 + 0.1)), scale(fwd, -0.12));
  return {
    lArm: reach(add(back, [0, 0, 0.1]), [95, 70]),
    rArm: reach(sub(back, [0, 0, 0.1]), [95, -70]),
  };
}

const GM_TOP_PELVIS: V3 = [0, STAND_Y - 0.02, 0];
const GM_DOWN_PELVIS: V3 = [-0.17, 0.89, 0];

export const goodMorning: FigureSpec = {
  steps: [
    {
      body: {
        pelvis: GM_TOP_PELVIS,
        ...handsBehindHead(GM_TOP_PELVIS, [180, 0]),
        lLeg: reach(FOOT_L, [90, 0]),
        rLeg: reach(FOOT_R, [90, 0]),
      },
      caption: 'Em pé, joelhos levemente flexionados e mãos atrás da cabeça.',
      moveMs: 1100,
      holdMs: 300,
    },
    {
      body: {
        pelvis: GM_DOWN_PELVIS,
        trunk: [100, 0],
        head: [110, 0],
        ...handsBehindHead(GM_DOWN_PELVIS, [100, 0]),
        lLeg: keep([90, 0]),
        rLeg: keep([90, 0]),
      },
      active: ['pelvis', 'lHip', 'rHip', 'chest'],
      caption: 'Leve o quadril para trás e incline o tronco com a coluna neutra.',
      moveMs: 1400,
      holdMs: 400,
    },
  ],
};

// ───────────── pistol assistido ─────────────
const PISTOL_TOP: StepSpec = {
  body: {
    pelvis: [0, STAND_Y, 0],
    trunk: [174, 0],
    lArm: reach([0.36, 1.12, 0.36], [40, 60]),
    rArm: reach([0.36, 1.12, -0.36], [40, -60]),
    lLeg: reach(floor(0.0, 0.11), [90, 0]),
    rLeg: straight([50, 0]),
  },
  caption: 'De frente para um batente, segurando-o de leve, perna direita estendida à frente.',
  moveMs: 900,
  holdMs: 300,
};

const PISTOL_BOTTOM: StepSpec = {
  body: {
    pelvis: [-0.22, 0.4, 0],
    trunk: [145, 0],
    lArm: keep([30, 60]),
    rArm: keep([30, -60]),
    lLeg: keep([90, 0]),
    rLeg: straight([96, 0]),
  },
  active: ['pelvis', 'lHip', 'lKnee'],
  caption: 'Leve o quadril para trás e desça na perna de apoio, calcanhar no chão.',
  moveMs: 1400,
  holdMs: 350,
};

export const pistolSquat: FigureSpec = {
  // De perfil, com um só batente ao fundo: a perna estendida aparece inteira em vez de vir para a lente.
  yaw: -70,
  props: [{ center: [0.44, 0.9, 0.44], size: [0.07, 1.8, 0.07] }],
  steps: [
    PISTOL_TOP,
    PISTOL_BOTTOM,
    { ...PISTOL_TOP, caption: 'Empurre para subir usando a perna de apoio.' },
    mirrorStep(PISTOL_TOP, 'Troque o lado: perna esquerda estendida.'),
    mirrorStep(PISTOL_BOTTOM),
    mirrorStep(PISTOL_TOP, 'Empurre para subir usando a perna de apoio.'),
  ],
};
