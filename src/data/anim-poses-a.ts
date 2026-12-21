// Poses 3D: empurrar e pernas.
// Convenção: de perfil o boneco olha para +X; câmera em +Z (lado esquerdo perto).
import { v3, cycle, type Pose3D, type AnimationDef } from './animation-kit';

export type Anim = Omit<AnimationDef, 'poses' | 'durations'> & { poses: Pose3D[]; durations: number[] };

/** Base dos pés apoiados no chão (tornozelos a 0,07). */
const feet = (xL: number, xR: number, z = 0.11) => ({
  footL: v3(xL, 0.07, z),
  footR: v3(xR, 0.07, -z),
});

export const STAND: Pose3D = {
  hip: v3(0, 0.92, 0),
  chest: v3(0, 1.44, 0),
  handL: v3(0.03, 0.905, 0.15),
  handR: v3(0.03, 0.905, -0.15),
  ...feet(0, 0),
};

const FLAT_TOE_L = v3(0.95, -0.3, 0.05);
const FLAT_TOE_R = v3(0.95, -0.3, -0.05);
const TOES = { toeL: FLAT_TOE_L, toeR: FLAT_TOE_R };
const KNEE_FWD = { kneeL: v3(1, 0.25, 0.1), kneeR: v3(1, 0.25, -0.1) };

// Tronco de bruços (prancha): corpo ao longo de +X, rosto para o chão.
const PUSH_TOP: Pose3D = {
  hip: v3(-0.05, 0.45, 0),
  chest: v3(0.42, 0.57, 0),
  fwd: v3(0, -1, 0),
  handL: v3(0.46, 0.05, 0.17),
  handR: v3(0.46, 0.05, -0.17),
  footL: v3(-0.78, 0.17, 0.10),
  footR: v3(-0.78, 0.17, -0.10),
  toeL: v3(0.6, -0.75, 0.1),
  toeR: v3(0.6, -0.75, -0.1),
  kneeL: v3(1, 0, 0.1),
  kneeR: v3(1, 0, -0.1),
};

const PUSH_BOTTOM: Pose3D = {
  ...PUSH_TOP,
  hip: v3(-0.05, 0.20, 0),
  chest: v3(0.43, 0.35, 0),
  handL: v3(0.46, 0.05, 0.20),
  handR: v3(0.46, 0.05, -0.20),
};

/** Empurrar. */
export const PUSH_ANIMS: Record<string, Anim> = {
  'wall-pushup': {
    wallX: 0.62,
    ...cycle(
      {
        hip: v3(-0.32, 0.92, 0),
        chest: v3(0.05, 1.36, 0),
        handL: v3(0.60, 1.30, 0.16),
        handR: v3(0.60, 1.30, -0.16),
        ...feet(-0.30, -0.30),
        ...TOES,
        ...KNEE_FWD,
      },
      {
        hip: v3(-0.18, 0.92, 0),
        chest: v3(0.15, 1.32, 0),
        handL: v3(0.60, 1.30, 0.18),
        handR: v3(0.60, 1.30, -0.18),
        ...feet(-0.30, -0.30),
        ...TOES,
        ...KNEE_FWD,
      },
      1.0,
      1.0,
    ),
  },
  'incline-pushup': {
    boxes: [{ x1: 0.12, x2: 0.72, top: 0.55, halfZ: 0.34 }],
    ...cycle(
      {
        hip: v3(-0.215, 0.71, 0),
        chest: v3(0.17, 1.06, 0),
        fwd: v3(0, -1, 0),
        handL: v3(0.42, 0.57, 0.17),
        handR: v3(0.42, 0.57, -0.17),
        footL: v3(-0.80, 0.17, 0.10),
        footR: v3(-0.80, 0.17, -0.10),
        toeL: v3(0.6, -0.75, 0.1),
        toeR: v3(0.6, -0.75, -0.1),
        ...KNEE_FWD,
      },
      {
        hip: v3(-0.17, 0.55, 0),
        chest: v3(0.18, 0.88, 0),
        fwd: v3(0, -1, 0),
        handL: v3(0.42, 0.57, 0.19),
        handR: v3(0.42, 0.57, -0.19),
        footL: v3(-0.80, 0.17, 0.10),
        footR: v3(-0.80, 0.17, -0.10),
        toeL: v3(0.6, -0.75, 0.1),
        toeR: v3(0.6, -0.75, -0.1),
        ...KNEE_FWD,
      },
      1.0,
      1.0,
    ),
  },
  'knee-pushup': {
    ...cycle(
      {
        hip: v3(-0.06, 0.34, 0),
        chest: v3(0.40, 0.60, 0),
        fwd: v3(0, -1, 0),
        handL: v3(0.40, 0.05, 0.17),
        handR: v3(0.40, 0.05, -0.17),
        footL: v3(-0.84, 0.08, 0.10),
        footR: v3(-0.84, 0.08, -0.10),
        toeL: v3(-0.85, -0.5, 0.05),
        toeR: v3(-0.85, -0.5, -0.05),
        kneeL: v3(0.8, -0.6, 0.1),
        kneeR: v3(0.8, -0.6, -0.1),
      },
      {
        hip: v3(-0.06, 0.17, 0),
        chest: v3(0.40, 0.36, 0),
        fwd: v3(0, -1, 0),
        handL: v3(0.40, 0.05, 0.20),
        handR: v3(0.40, 0.05, -0.20),
        footL: v3(-0.84, 0.08, 0.10),
        footR: v3(-0.84, 0.08, -0.10),
        toeL: v3(-0.85, -0.5, 0.05),
        toeR: v3(-0.85, -0.5, -0.05),
        kneeL: v3(0.8, -0.6, 0.1),
        kneeR: v3(0.8, -0.6, -0.1),
      },
      1.0,
      1.0,
    ),
  },
  pushup: { ...cycle(PUSH_TOP, PUSH_BOTTOM, 1.0, 1.0) },
  'diamond-pushup': {
    ...cycle(
      { ...PUSH_TOP, handL: v3(0.46, 0.05, 0.06), handR: v3(0.46, 0.05, -0.06), elbowL: v3(0, 0.9, 0.25), elbowR: v3(0, 0.9, -0.25) },
      { ...PUSH_BOTTOM, handL: v3(0.46, 0.05, 0.06), handR: v3(0.46, 0.05, -0.06), elbowL: v3(0, 0.9, 0.25), elbowR: v3(0, 0.9, -0.25) },
      1.0,
      1.0,
    ),
  },
  'archer-pushup': (() => {
    const topL = {
      ...PUSH_TOP,
      hip: v3(-0.05, 0.45, 0.20),
      chest: v3(0.42, 0.57, 0.18),
      handL: v3(0.46, 0.05, 0.34),
      handR: v3(0.46, 0.05, -0.52),
      elbowL: v3(0, 0.8, 0.8),
      elbowR: v3(0, 0.4, -0.9),
      footL: v3(-0.78, 0.17, 0.26),
      footR: v3(-0.78, 0.17, -0.30),
    };
    const botL = {
      ...PUSH_BOTTOM,
      hip: v3(-0.05, 0.20, 0.22),
      chest: v3(0.43, 0.35, 0.20),
      handL: v3(0.46, 0.05, 0.36),
      handR: v3(0.46, 0.05, -0.52),
      elbowL: v3(0, 0.8, 0.8),
      elbowR: v3(0, 0.4, -0.9),
      footL: v3(-0.78, 0.17, 0.26),
      footR: v3(-0.78, 0.17, -0.30),
    };
    const topR = {
      ...PUSH_TOP,
      hip: v3(-0.05, 0.45, -0.20),
      chest: v3(0.42, 0.57, -0.18),
      handL: v3(0.46, 0.05, 0.52),
      handR: v3(0.46, 0.05, -0.34),
      elbowL: v3(0, 0.4, 0.9),
      elbowR: v3(0, 0.8, -0.8),
      footL: v3(-0.78, 0.17, 0.30),
      footR: v3(-0.78, 0.17, -0.26),
    };
    const botR = {
      ...PUSH_BOTTOM,
      hip: v3(-0.05, 0.20, -0.22),
      chest: v3(0.43, 0.35, -0.20),
      handL: v3(0.46, 0.05, 0.52),
      handR: v3(0.46, 0.05, -0.36),
      elbowL: v3(0, 0.4, 0.9),
      elbowR: v3(0, 0.8, -0.8),
      footL: v3(-0.78, 0.17, 0.30),
      footR: v3(-0.78, 0.17, -0.26),
    };
    return {
      camYaw: 62,
      poses: [topL, topL, botL, botL, topR, topR, botR, botR],
      durations: [0.2, 0.5, 0.2, 0.5, 0.2, 0.5, 0.2, 0.5],
    };
  })(),
  'explosive-pushup': {
    poses: [
      PUSH_TOP,
      PUSH_TOP,
      PUSH_BOTTOM,
      PUSH_BOTTOM,
      {
        ...PUSH_TOP,
        hip: v3(0.0, 0.62, 0),
        chest: v3(0.47, 0.74, 0),
        handL: v3(0.52, 0.26, 0.22),
        handR: v3(0.52, 0.26, -0.22),
        footL: v3(-0.72, 0.16, 0.10),
        footR: v3(-0.72, 0.16, -0.10),
      },
      PUSH_BOTTOM,
      PUSH_TOP,
    ],
    durations: [0.5, 0.16, 0.14, 0.1, 0.36, 0.18, 0.14],
  },
  'pike-pushup': {
    ...cycle(
      {
        hip: v3(-0.06, 0.97, 0),
        chest: v3(0.16, 0.56, 0),
        fwd: v3(0, -1, 0),
        handL: v3(0.30, 0.05, 0.17),
        handR: v3(0.30, 0.05, -0.17),
        footL: v3(-0.34, 0.17, 0.10),
        footR: v3(-0.34, 0.17, -0.10),
        toeL: v3(0.6, -0.75, 0.1),
        toeR: v3(0.6, -0.75, -0.1),
        kneeL: v3(1, 0, 0.1),
        kneeR: v3(1, 0, -0.1),
      },
      {
        hip: v3(-0.14, 0.80, 0),
        chest: v3(0.24, 0.50, 0),
        fwd: v3(0, -1, 0),
        handL: v3(0.34, 0.05, 0.20),
        handR: v3(0.34, 0.05, -0.20),
        footL: v3(-0.40, 0.17, 0.10),
        footR: v3(-0.40, 0.17, -0.10),
        toeL: v3(0.6, -0.75, 0.1),
        toeR: v3(0.6, -0.75, -0.1),
        kneeL: v3(1, 0, 0.1),
        kneeR: v3(1, 0, -0.1),
      },
      1.05,
      1.05,
    ),
  },
  handstand: {
    wallX: -0.42,
    camYaw: 38,
    poses: [
      {
        hip: v3(0.03, 1.10, 0),
        chest: v3(-0.02, 0.58, 0),
        fwd: v3(1, 0, 0),
        handL: v3(0.08, 0.05, 0.16),
        handR: v3(0.08, 0.05, -0.16),
        footL: v3(-0.10, 1.93, 0.09),
        footR: v3(-0.10, 1.93, -0.09),
        toeL: v3(-0.1, 0.99, 0),
        toeR: v3(-0.1, 0.99, 0),
        kneeL: v3(-0.2, 0.5, 0.2),
        kneeR: v3(-0.2, 0.5, -0.2),
        elbowL: v3(0.5, 0, 1),
        elbowR: v3(0.5, 0, -1),
      },
      {
        hip: v3(0.04, 1.105, 0),
        chest: v3(-0.01, 0.585, 0),
        fwd: v3(1, 0, 0),
        handL: v3(0.08, 0.05, 0.16),
        handR: v3(0.08, 0.05, -0.16),
        footL: v3(-0.11, 1.93, 0.09),
        footR: v3(-0.11, 1.93, -0.09),
        toeL: v3(-0.1, 0.99, 0),
        toeR: v3(-0.1, 0.99, 0),
        kneeL: v3(-0.2, 0.5, 0.2),
        kneeR: v3(-0.2, 0.5, -0.2),
        elbowL: v3(0.5, 0, 1),
        elbowR: v3(0.5, 0, -1),
      },
    ],
    durations: [1.3, 1.3],
  },
};

// ───────────────────────── PERNAS ─────────────────────────
const SQUAT_BOTTOM: Pose3D = {
  hip: v3(-0.20, 0.52, 0),
  chest: v3(0.20, 0.93, 0),
  handL: v3(0.62, 0.98, 0.14),
  handR: v3(0.62, 0.98, -0.14),
  ...feet(0, 0, 0.12),
  ...TOES,
  ...KNEE_FWD,
};

const JUMP_AIR: Pose3D = {
  hip: v3(0, 1.02, 0),
  chest: v3(0.02, 1.54, 0),
  handL: v3(0.08, 2.08, 0.17),
  handR: v3(0.08, 2.08, -0.17),
  footL: v3(0.03, 0.22, 0.12),
  footR: v3(0.03, 0.22, -0.12),
  toeL: v3(0.35, -0.9, 0.05),
  toeR: v3(0.35, -0.9, -0.05),
  kneeL: v3(1, 0.2, 0.1),
  kneeR: v3(1, 0.2, -0.1),
};

const LUNGE_TOP: Pose3D = {
  hip: v3(0, 0.90, 0),
  chest: v3(0, 1.42, 0),
  handL: v3(0.03, 0.885, 0.15),
  handR: v3(0.03, 0.885, -0.15),
  footL: v3(0.14, 0.07, 0.11),
  footR: v3(-0.26, 0.14, -0.11),
  toeL: FLAT_TOE_L,
  toeR: v3(0.8, -0.58, -0.05),
  ...KNEE_FWD,
};

const LUNGE_BOTTOM: Pose3D = {
  hip: v3(0.0, 0.52, 0),
  chest: v3(0.04, 1.0, 0),
  handL: v3(0.36, 0.96, 0.14),
  handR: v3(0.36, 0.96, -0.14),
  footL: v3(0.14, 0.07, 0.11),
  footR: v3(-0.26, 0.14, -0.11),
  toeL: FLAT_TOE_L,
  toeR: v3(0.8, -0.58, -0.05),
  kneeL: v3(1, 0.15, 0.1),
  kneeR: v3(1, -0.6, -0.1),
};

const WALL_SIT: Pose3D = {
  hip: v3(-0.16, 0.50, 0),
  chest: v3(-0.16, 1.02, 0),
  handL: v3(0.32, 0.94, 0.15),
  handR: v3(0.32, 0.94, -0.15),
  footL: v3(0.26, 0.07, 0.12),
  footR: v3(0.26, 0.07, -0.12),
  ...TOES,
  kneeL: v3(0.3, 1, 0.1),
  kneeR: v3(0.3, 1, -0.1),
};

const CALF_UP: Pose3D = {
  hip: v3(0, 0.99, 0),
  chest: v3(0, 1.51, 0),
  handL: v3(0.03, 0.975, 0.15),
  handR: v3(0.03, 0.975, -0.15),
  footL: v3(0, 0.14, 0.11),
  footR: v3(0, 0.14, -0.11),
  toeL: v3(0.72, -0.7, 0.05),
  toeR: v3(0.72, -0.7, -0.05),
  kneeL: v3(1, 0.1, 0.1),
  kneeR: v3(1, 0.1, -0.1),
};

// Deitado de costas: tronco ao longo de +X (cabeça para +X), barriga para +Y.
const BRIDGE_DOWN: Pose3D = {
  hip: v3(-0.05, 0.10, 0),
  chest: v3(0.47, 0.10, 0),
  fwd: v3(0, 1, 0),
  handL: v3(0.10, 0.05, -0.26),
  handR: v3(0.10, 0.05, 0.26),
  footL: v3(-0.25, 0.07, 0.11),
  footR: v3(-0.25, 0.07, -0.11),
  ...TOES,
  kneeL: v3(0.3, 1, 0.1),
  kneeR: v3(0.3, 1, -0.1),
};

const BRIDGE_UP: Pose3D = {
  ...BRIDGE_DOWN,
  hip: v3(0.0, 0.40, 0),
  chest: v3(0.46, 0.12, 0),
  handL: v3(0.12, 0.05, -0.27),
  handR: v3(0.12, 0.05, 0.27),
  kneeL: v3(0.6, 0.8, 0.1),
  kneeR: v3(0.6, 0.8, -0.1),
};

const HANDS_HEAD_UP: Pose3D = {
  ...STAND,
  handL: v3(-0.02, 1.62, 0.21),
  handR: v3(-0.02, 1.62, -0.21),
  elbowL: v3(0, 0.2, 0.9),
  elbowR: v3(0, 0.2, -0.9),
};

const HINGE: Pose3D = {
  ...STAND,
  hip: v3(-0.03, 0.90, 0),
  chest: v3(0.39, 0.59, 0),
  handL: v3(0.53, 0.50, 0.22),
  handR: v3(0.53, 0.50, -0.22),
  elbowL: v3(0, 0.2, 0.9),
  elbowR: v3(0, 0.2, -0.9),
  kneeL: v3(1, 0.15, 0.1),
  kneeR: v3(1, 0.15, -0.1),
};

const PISTOL_TOP: Pose3D = {
  hip: v3(0, 0.92, 0),
  chest: v3(0, 1.44, 0),
  handL: v3(0.34, 1.08, 0.15),
  handR: v3(0.34, 1.08, -0.15),
  footL: v3(0, 0.07, 0.10),
  footR: v3(0.40, 0.55, -0.11),
  toeL: FLAT_TOE_L,
  toeR: v3(0.2, 0.95, -0.1),
  kneeL: v3(1, 0.15, 0.1),
  kneeR: v3(0.3, 0.8, -0.2),
};

const PISTOL_BOTTOM: Pose3D = {
  hip: v3(-0.22, 0.40, 0),
  chest: v3(0.10, 0.82, 0),
  handL: v3(0.56, 0.88, 0.14),
  handR: v3(0.56, 0.88, -0.14),
  footL: v3(0.12, 0.07, 0.10),
  footR: v3(0.68, 0.16, -0.11),
  toeL: FLAT_TOE_L,
  toeR: v3(0.15, 0.95, -0.1),
  kneeL: v3(1, 0.2, 0.1),
  kneeR: v3(0.2, 0.8, -0.2),
};

export const LEG_ANIMS: Record<string, Anim> = {
  squat: { ...cycle(STAND, SQUAT_BOTTOM, 1.1, 1.1, 0.2) },
  'jump-squat': {
    poses: [STAND, STAND, SQUAT_BOTTOM, SQUAT_BOTTOM, JUMP_AIR, JUMP_AIR, SQUAT_BOTTOM, STAND],
    durations: [0.16, 0.36, 0.2, 0.12, 0.26, 0.1, 0.2, 0.3],
  },
  lunge: { ...cycle(LUNGE_TOP, LUNGE_BOTTOM, 1.1, 1.1, 0.18) },
  'wall-sit': {
    wallX: -0.34,
    poses: [WALL_SIT, { ...WALL_SIT, chest: v3(-0.155, 1.02, 0), hip: v3(-0.155, 0.50, 0) }],
    durations: [1.4, 1.4],
  },
  'calf-raise': { ...cycle(STAND, CALF_UP, 0.8, 0.8, 0.16) },
  'glute-bridge': { ...cycle(BRIDGE_DOWN, BRIDGE_UP, 1.1, 1.1, 0.22) },
  'good-morning': { ...cycle(HANDS_HEAD_UP, HINGE, 1.15, 1.15, 0.18) },
  'pistol-squat': {
    wallX: 0.98,
    ...cycle(PISTOL_TOP, PISTOL_BOTTOM, 1.2, 1.2, 0.2),
  },
};
