// Poses 3D: core, cardio e mobilidade.
import { v3, cycle, type Pose3D } from './animation-kit';
import type { Anim } from './anim-poses-a';

const FLAT_TOE_L = v3(0.95, -0.3, 0.05);
const FLAT_TOE_R = v3(0.95, -0.3, -0.05);
const TOES = { toeL: FLAT_TOE_L, toeR: FLAT_TOE_R };
const FEET = { footL: v3(0, 0.07, 0.11), footR: v3(0, 0.07, -0.11) };
const HANDS_HIPS = {
  handL: v3(0.02, 1.0, 0.21),
  handR: v3(0.02, 1.0, -0.21),
  elbowL: v3(0, 0.1, 1),
  elbowR: v3(0, 0.1, -1),
};
const HANDS_HEAD = {
  elbowL: v3(-0.7, 0.3, -0.7),
  elbowR: v3(-0.7, 0.3, 0.7),
};

// ───────────────────────── CORE ─────────────────────────
const PLANK: Pose3D = {
  hip: v3(-0.05, 0.22, 0),
  chest: v3(0.42, 0.33, 0),
  fwd: v3(0, -1, 0),
  handL: v3(0.64, 0.05, 0.17),
  handR: v3(0.64, 0.05, -0.17),
  footL: v3(-0.78, 0.17, 0.10),
  footR: v3(-0.78, 0.17, -0.10),
  toeL: v3(0.6, -0.75, 0.1),
  toeR: v3(0.6, -0.75, -0.1),
  kneeL: v3(1, 0, 0.1),
  kneeR: v3(1, 0, -0.1),
  elbowL: v3(0, -1, 0.25),
  elbowR: v3(0, -1, -0.25),
};

const SIDE_PLANK: Pose3D = {
  hip: v3(0.02, 0.36, 0),
  chest: v3(0.53, 0.47, 0),
  fwd: v3(0, 0, 1),
  handL: v3(0.46, 1.0, 0.0),
  handR: v3(0.77, 0.05, -0.02),
  footL: v3(-0.82, 0.17, 0.03),
  footR: v3(-0.82, 0.10, -0.04),
  toeL: v3(0.6, -0.7, 0.1),
  toeR: v3(0.6, -0.7, -0.05),
  elbowL: v3(0, 0.2, 0.5),
  elbowR: v3(-0.2, -1, 0),
  kneeL: v3(1, 0, 0.1),
  kneeR: v3(1, 0, -0.1),
};

const HOLLOW: Pose3D = {
  hip: v3(0, 0.25, 0),
  chest: v3(0.50, 0.18, 0),
  fwd: v3(0, 1, 0),
  handL: v3(0.94, 0.52, -0.16),
  handR: v3(0.94, 0.52, 0.16),
  footL: v3(-0.56, 0.66, 0.09),
  footR: v3(-0.56, 0.66, -0.09),
  toeL: v3(-0.3, 0.95, 0),
  toeR: v3(-0.3, 0.95, 0),
  kneeL: v3(0.2, 1, -0.1),
  kneeR: v3(0.2, 1, 0.1),
  elbowL: v3(0.6, 1, -0.2),
  elbowR: v3(0.6, 1, 0.2),
};

const SUPERMAN_UP: Pose3D = {
  hip: v3(-0.05, 0.11, 0),
  chest: v3(0.43, 0.17, 0),
  fwd: v3(0, -1, 0),
  handL: v3(0.95, 0.32, 0.14),
  handR: v3(0.95, 0.32, -0.14),
  footL: v3(-0.88, 0.24, 0.10),
  footR: v3(-0.88, 0.24, -0.10),
  toeL: v3(-0.85, -0.5, 0.05),
  toeR: v3(-0.85, -0.5, -0.05),
  kneeL: v3(1, 0, 0.1),
  kneeR: v3(1, 0, -0.1),
  elbowL: v3(0.3, 1, 0.2),
  elbowR: v3(0.3, 1, -0.2),
};

const SUPERMAN_DOWN: Pose3D = {
  ...SUPERMAN_UP,
  chest: v3(0.43, 0.09, 0),
  handL: v3(0.90, 0.07, 0.15),
  handR: v3(0.90, 0.07, -0.15),
  footL: v3(-0.86, 0.08, 0.10),
  footR: v3(-0.86, 0.08, -0.10),
  toeL: v3(-0.95, -0.25, 0.05),
  toeR: v3(-0.95, -0.25, -0.05),
};

// Quatro apoios (mãos e joelhos no chão).
const ALL_FOURS: Pose3D = {
  hip: v3(-0.05, 0.48, 0),
  chest: v3(0.40, 0.56, 0),
  fwd: v3(0, -1, 0),
  handL: v3(0.47, 0.05, 0.17),
  handR: v3(0.47, 0.05, -0.17),
  footL: v3(-0.50, 0.07, 0.10),
  footR: v3(-0.50, 0.07, -0.10),
  toeL: v3(-0.85, -0.5, 0.05),
  toeR: v3(-0.85, -0.5, -0.05),
  kneeL: v3(0.6, -0.8, 0.1),
  kneeR: v3(0.6, -0.8, -0.1),
};

const BIRD_DOG_L: Pose3D = {
  ...ALL_FOURS,
  handL: v3(0.96, 0.62, 0.10),
  footR: v3(-0.88, 0.44, -0.10),
  toeR: v3(-0.9, 0.3, 0),
  elbowL: v3(0.2, 1, 0.2),
  kneeR: v3(1, 0.1, -0.1),
};

const BIRD_DOG_R: Pose3D = {
  ...ALL_FOURS,
  handR: v3(0.96, 0.62, -0.10),
  footL: v3(-0.88, 0.44, 0.10),
  toeL: v3(-0.9, 0.3, 0),
  elbowR: v3(0.2, 1, -0.2),
  kneeL: v3(1, 0.1, 0.1),
};

// Deitado de costas: tronco ao longo de +X, barriga para +Y.
const SUPINE: Pose3D = {
  hip: v3(-0.05, 0.10, 0),
  chest: v3(0.47, 0.10, 0),
  fwd: v3(0, 1, 0),
  handL: v3(0.12, 0.05, -0.27),
  handR: v3(0.12, 0.05, 0.27),
  footL: v3(-0.28, 0.07, -0.11),
  footR: v3(-0.28, 0.07, 0.11),
  toeL: v3(0.95, -0.3, 0),
  toeR: v3(0.95, -0.3, 0),
  kneeL: v3(0.4, 1, -0.1),
  kneeR: v3(0.4, 1, 0.1),
};

const DEAD_BUG_A: Pose3D = {
  ...SUPINE,
  handL: v3(0.52, 0.62, -0.13),
  handR: v3(0.52, 0.62, 0.13),
  footL: v3(-0.05, 0.46, -0.11),
  footR: v3(-0.05, 0.46, 0.11),
  toeL: v3(0.2, 0.95, 0),
  toeR: v3(0.2, 0.95, 0),
  kneeL: v3(0.4, 1, -0.1),
  kneeR: v3(0.4, 1, 0.1),
  elbowL: v3(0.2, 1, -0.2),
  elbowR: v3(0.2, 1, 0.2),
};

const DEAD_BUG_B: Pose3D = {
  ...DEAD_BUG_A,
  handL: v3(0.94, 0.30, -0.14),
  handR: v3(0.52, 0.62, 0.13),
  footR: v3(-0.72, 0.34, 0.11),
  toeR: v3(0.1, 0.95, 0),
};

const DEAD_BUG_C: Pose3D = {
  ...DEAD_BUG_A,
  handR: v3(0.94, 0.30, 0.14),
  handL: v3(0.52, 0.62, -0.13),
  footL: v3(-0.72, 0.34, -0.11),
  toeL: v3(0.1, 0.95, 0),
};

const SHOULDER_TAP_BASE: Pose3D = {
  hip: v3(-0.05, 0.45, 0),
  chest: v3(0.42, 0.57, 0),
  fwd: v3(0, -1, 0),
  handL: v3(0.46, 0.05, 0.22),
  handR: v3(0.46, 0.05, -0.22),
  footL: v3(-0.78, 0.17, 0.17),
  footR: v3(-0.78, 0.17, -0.17),
  toeL: v3(0.6, -0.75, 0.1),
  toeR: v3(0.6, -0.75, -0.1),
  kneeL: v3(1, 0, 0.2),
  kneeR: v3(1, 0, -0.2),
};

const CRUNCH_UP: Pose3D = {
  ...SUPINE,
  chest: v3(0.40, 0.28, 0),
  handL: v3(0.60, 0.42, -0.23),
  handR: v3(0.60, 0.42, 0.23),
  ...HANDS_HEAD,
};

const CRUNCH_DOWN: Pose3D = {
  ...SUPINE,
  footL: v3(-0.28, 0.07, -0.11),
  footR: v3(-0.28, 0.07, 0.11),
  handL: v3(0.68, 0.16, -0.23),
  handR: v3(0.68, 0.16, 0.23),
  ...HANDS_HEAD,
};

const REVERSE_START: Pose3D = {
  ...SUPINE,
  handL: v3(0.10, 0.05, -0.27),
  handR: v3(0.10, 0.05, 0.27),
  footL: v3(-0.05, 0.46, -0.11),
  footR: v3(-0.05, 0.46, 0.11),
  toeL: v3(0.2, 0.95, 0),
  toeR: v3(0.2, 0.95, 0),
  kneeL: v3(0.4, 1, -0.1),
  kneeR: v3(0.4, 1, 0.1),
};
const REVERSE_END: Pose3D = {
  ...REVERSE_START,
  hip: v3(0.0, 0.24, 0),
  chest: v3(0.49, 0.09, 0),
  footL: v3(0.14, 0.52, -0.11),
  footR: v3(0.14, 0.52, 0.11),
  toeL: v3(0.2, 0.95, 0),
  toeR: v3(0.2, 0.95, 0),
  kneeL: v3(0.2, 1, -0.1),
  kneeR: v3(0.2, 1, 0.1),
};

const LEG_RAISE_DOWN: Pose3D = {
  ...SUPINE,
  footL: v3(-0.88, 0.14, -0.10),
  footR: v3(-0.88, 0.14, 0.10),
  toeL: v3(0.1, 0.95, 0),
  toeR: v3(0.1, 0.95, 0),
  kneeL: v3(0.2, 1, -0.1),
  kneeR: v3(0.2, 1, 0.1),
};

const LEG_RAISE_UP: Pose3D = {
  ...SUPINE,
  footL: v3(-0.02, 0.94, -0.10),
  footR: v3(-0.02, 0.94, 0.10),
  toeL: v3(0.2, 0.95, 0),
  toeR: v3(0.2, 0.95, 0),
  kneeL: v3(0.2, 0.3, -0.1),
  kneeR: v3(0.2, 0.3, 0.1),
};

const BIKE_A: Pose3D = {
  ...SUPINE,
  chest: v3(0.42, 0.28, 0),
  handL: v3(0.58, 0.44, 0.23),
  handR: v3(0.58, 0.44, -0.23),
  ...HANDS_HEAD,
  footL: v3(0.08, 0.50, -0.11),
  footR: v3(-0.74, 0.34, 0.11),
  toeL: v3(0.1, 0.95, 0),
  toeR: v3(0.1, 0.95, 0),
  kneeL: v3(0.2, 1, -0.1),
  kneeR: v3(0.2, 1, 0.1),
};

const BIKE_B: Pose3D = {
  ...BIKE_A,
  footR: v3(0.08, 0.50, 0.11),
  footL: v3(-0.74, 0.34, -0.11),
};

export const CORE_ANIMS: Record<string, Anim> = {
  plank: { poses: [PLANK, { ...PLANK, chest: v3(0.42, 0.34, 0) }], durations: [1.4, 1.4] },
  'side-plank': { poses: [SIDE_PLANK, { ...SIDE_PLANK, handL: v3(0.47, 1.03, 0.0) }], durations: [1.4, 1.4] },
  'hollow-hold': {
    poses: [HOLLOW, { ...HOLLOW, footL: v3(-0.57, 0.68, 0.09), footR: v3(-0.57, 0.68, -0.09) }],
    durations: [1.2, 1.2],
  },
  superman: { ...cycle(SUPERMAN_DOWN, SUPERMAN_UP, 1.15, 1.15, 0.2) },
  'bird-dog': {
    poses: [ALL_FOURS, ALL_FOURS, BIRD_DOG_L, BIRD_DOG_L, ALL_FOURS, ALL_FOURS, BIRD_DOG_R, BIRD_DOG_R],
    durations: [0.14, 0.4, 0.16, 0.5, 0.14, 0.4, 0.16, 0.5],
  },
  'dead-bug': {
    poses: [DEAD_BUG_A, DEAD_BUG_A, DEAD_BUG_B, DEAD_BUG_B, DEAD_BUG_A, DEAD_BUG_A, DEAD_BUG_C, DEAD_BUG_C],
    durations: [0.14, 0.34, 0.16, 0.5, 0.14, 0.34, 0.16, 0.5],
  },
  'shoulder-taps': {
    camYaw: -20,
    ...cycle(
      { ...SHOULDER_TAP_BASE, handR: v3(0.44, 0.60, 0.15), elbowR: v3(0, 0.8, 0.9) },
      { ...SHOULDER_TAP_BASE, handL: v3(0.44, 0.60, -0.15), elbowL: v3(0, 0.8, -0.9) },
      0.6,
      0.6,
      0.12,
    ),
  },
  crunch: { ...cycle(CRUNCH_DOWN, CRUNCH_UP, 0.95, 0.95, 0.14) },
  'reverse-crunch': { ...cycle(REVERSE_START, REVERSE_END, 0.95, 0.95, 0.14) },
  'leg-raise': { ...cycle(LEG_RAISE_DOWN, LEG_RAISE_UP, 1.1, 1.1, 0.16) },
  'bicycle-crunch': {
    poses: [BIKE_A, BIKE_A, BIKE_B, BIKE_B],
    durations: [0.12, 0.75, 0.12, 0.75],
  },
};

// ───────────────────────── FRONTAL (fwd = +Z) ─────────────────────────
const F_TOE_L = v3(-0.1, -0.3, 0.95);
const F_TOE_R = v3(0.1, -0.3, 0.95);

const F_STAND: Pose3D = {
  hip: v3(0, 0.92, 0),
  chest: v3(0, 1.44, 0),
  fwd: v3(0, 0, 1),
  handL: v3(-0.20, 0.905, 0.04),
  handR: v3(0.20, 0.905, 0.04),
  footL: v3(-0.11, 0.07, 0),
  footR: v3(0.11, 0.07, 0),
  toeL: F_TOE_L,
  toeR: F_TOE_R,
  kneeL: v3(0, 0.2, 1),
  kneeR: v3(0, 0.2, 1),
};

const MARCH_L: Pose3D = {
  ...F_STAND,
  hip: v3(0.01, 0.92, 0),
  footL: v3(-0.11, 0.52, 0.40),
  toeL: v3(0, -0.6, 0.8),
  kneeL: v3(0, 1, 1),
  handR: v3(0.22, 1.20, 0.28),
  elbowR: v3(0.1, -1, 0.2),
  handL: v3(-0.23, 0.98, -0.20),
  elbowL: v3(-0.2, -0.5, -0.8),
};

const MARCH_R: Pose3D = {
  ...MARCH_L,
  hip: v3(-0.01, 0.92, 0),
  footL: v3(-0.11, 0.07, 0),
  toeL: F_TOE_L,
  kneeL: v3(0, 0.2, 1),
  footR: v3(0.11, 0.52, 0.40),
  toeR: v3(0, -0.6, 0.8),
  kneeR: v3(0, 1, 1),
  handR: v3(0.23, 0.98, -0.20),
  elbowR: v3(0.2, -0.5, -0.8),
  handL: v3(-0.22, 1.20, 0.28),
  elbowL: v3(-0.1, -1, 0.2),
};

const JACK_CLOSED: Pose3D = { ...F_STAND, handL: v3(-0.19, 0.91, 0.05), handR: v3(0.19, 0.91, 0.05) };
const JACK_OPEN: Pose3D = {
  ...F_STAND,
  hip: v3(0, 0.90, 0),
  chest: v3(0, 1.42, 0),
  handL: v3(-0.43, 1.88, 0.05),
  handR: v3(0.43, 1.88, 0.05),
  footL: v3(-0.27, 0.09, 0),
  footR: v3(0.27, 0.09, 0),
  toeL: v3(-0.3, -0.3, 0.9),
  toeR: v3(0.3, -0.3, 0.9),
  elbowL: v3(-0.6, 0.2, -0.2),
  elbowR: v3(0.6, 0.2, -0.2),
};

const HIGH_KNEE_L: Pose3D = {
  ...MARCH_L,
  handR: v3(0.23, 1.12, 0.32),
  handL: v3(-0.24, 1.06, -0.26),
  footL: v3(-0.11, 0.62, 0.36),
};
const HIGH_KNEE_R: Pose3D = {
  ...MARCH_R,
  handL: v3(-0.23, 1.12, 0.32),
  handR: v3(0.24, 1.06, -0.26),
  footR: v3(0.11, 0.62, 0.36),
};

const MOUNTAIN_BASE: Pose3D = {
  hip: v3(-0.05, 0.45, 0),
  chest: v3(0.42, 0.57, 0),
  fwd: v3(0, -1, 0),
  handL: v3(0.46, 0.05, 0.17),
  handR: v3(0.46, 0.05, -0.17),
  toeL: v3(0.6, -0.75, 0.1),
  toeR: v3(0.6, -0.75, -0.1),
  kneeL: v3(1, 0.4, 0.3),
  kneeR: v3(1, 0.4, -0.3),
  footL: v3(0, 0.07, 0.1),
  footR: v3(0, 0.07, -0.1),
};
const MOUNTAIN_L: Pose3D = {
  ...MOUNTAIN_BASE,
  footL: v3(0.10, 0.20, 0.11),
  footR: v3(-0.78, 0.17, -0.10),
};
const MOUNTAIN_R: Pose3D = {
  ...MOUNTAIN_BASE,
  footL: v3(-0.78, 0.17, 0.10),
  footR: v3(0.10, 0.20, -0.11),
};

const BURPEE_SQUAT: Pose3D = {
  hip: v3(-0.20, 0.52, 0),
  chest: v3(0.20, 0.93, 0),
  handL: v3(0.60, 0.96, 0.15),
  handR: v3(0.60, 0.96, -0.15),
  footL: v3(0, 0.07, 0.12),
  footR: v3(0, 0.07, -0.12),
  ...TOES,
  kneeL: v3(1, 0.4, 0.1),
  kneeR: v3(1, 0.4, -0.1),
};
const BURPEE_PLANK: Pose3D = {
  ...MOUNTAIN_L,
  footL: v3(-0.78, 0.17, 0.10),
  footR: v3(-0.78, 0.17, -0.10),
  fwd: v3(0, -1, 0),
  toeL: v3(0.6, -0.75, 0.1),
  toeR: v3(0.6, -0.75, -0.1),
};
const BURPEE_LOW: Pose3D = {
  ...BURPEE_PLANK,
  hip: v3(-0.05, 0.20, 0),
  chest: v3(0.43, 0.35, 0),
  handL: v3(0.46, 0.05, 0.20),
  handR: v3(0.46, 0.05, -0.20),
  kneeL: v3(1, 0, 0.1),
  kneeR: v3(1, 0, -0.1),
};
const BURPEE_AIR: Pose3D = {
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

const INCH_HINGE: Pose3D = {
  hip: v3(-0.05, 0.78, 0),
  chest: v3(0.34, 0.36, 0),
  handL: v3(0.36, 0.05, 0.17),
  handR: v3(0.36, 0.05, -0.17),
  footL: v3(0, 0.07, 0.11),
  footR: v3(0, 0.07, -0.11),
  ...TOES,
  kneeL: v3(1, 0.2, 0.1),
  kneeR: v3(1, 0.2, -0.1),
  elbowL: v3(0, 0.4, 0.6),
  elbowR: v3(0, 0.4, -0.6),
};

const BEAR_BASE: Pose3D = {
  hip: v3(-0.05, 0.48, 0),
  chest: v3(0.42, 0.56, 0),
  fwd: v3(0, -1, 0),
  handL: v3(0.50, 0.05, 0.17),
  handR: v3(0.50, 0.05, -0.17),
  toeL: v3(0.6, -0.7, 0.05),
  toeR: v3(0.6, -0.7, -0.05),
  kneeL: v3(0.6, -0.8, 0.1),
  kneeR: v3(0.6, -0.8, -0.1),
  footL: v3(-0.30, 0.14, 0.11),
  footR: v3(-0.72, 0.10, -0.11),
};
const BEAR_A: Pose3D = {
  ...BEAR_BASE,
  footL: v3(-0.30, 0.14, 0.11),
  footR: v3(-0.72, 0.10, -0.11),
};
const BEAR_B: Pose3D = {
  ...BEAR_BASE,
  footL: v3(-0.72, 0.10, 0.11),
  footR: v3(-0.30, 0.14, -0.11),
};

// Círculos de braço: 8 posições uniformes no plano frontal.
const ARM_CIRCLE: Pose3D[] = Array.from({ length: 8 }, (_, i) => {
  const a = (i / 8) * Math.PI * 2;
  const x = Math.sin(a) * 0.53;
  const y = Math.cos(a) * 0.52;
  const z = Math.sin(a * 1) * 0.16 + 0.04;
  return {
    ...F_STAND,
    handL: v3(-0.185 - x * 0.98, 1.435 + y, z),
    handR: v3(0.185 + x * 0.98, 1.435 + y, z),
    elbowL: v3(-x, Math.cos(a + 1.6), z + 0.2),
    elbowR: v3(x, Math.cos(a + 1.6), z + 0.2),
  };
});

const CAT: Pose3D = {
  ...ALL_FOURS,
  hip: v3(-0.05, 0.50, 0),
  chest: v3(0.38, 0.34, 0),
  fwd: v3(0.3, -0.9, 0),
};
const COW: Pose3D = {
  ...ALL_FOURS,
  hip: v3(-0.05, 0.46, 0),
  chest: v3(0.41, 0.60, 0),
  fwd: v3(0.9, 0.35, 0),
};

const HIP_BASE: Pose3D = {
  hip: v3(0, 0.90, 0),
  chest: v3(0, 1.42, 0),
  ...HANDS_HIPS,
  ...FEET,
  ...TOES,
  kneeL: v3(1, 0.15, 0.1),
  kneeR: v3(1, 0.15, -0.1),
};
const HIP_POSES: Pose3D[] = [
  { ...HIP_BASE, hip: v3(0.13, 0.87, 0), chest: v3(0.01, 1.40, 0) },
  { ...HIP_BASE, hip: v3(0.02, 0.85, 0.09), chest: v3(0, 1.40, 0) },
  { ...HIP_BASE, hip: v3(-0.11, 0.87, 0), chest: v3(-0.01, 1.40, 0) },
  { ...HIP_BASE, hip: v3(0.02, 0.85, -0.09), chest: v3(0, 1.40, 0) },
];

const ANKLE_BASE: Pose3D = {
  hip: v3(0, 0.90, 0),
  chest: v3(0, 1.42, 0),
  ...HANDS_HIPS,
  footL: v3(0, 0.07, 0.11),
  footR: v3(0, 0.07, -0.11),
  toeR: FLAT_TOE_R,
  kneeR: v3(1, 0.15, -0.1),
  kneeL: v3(1, 0.6, 0.1),
};
const ANKLE_POSES: Pose3D[] = [
  { ...ANKLE_BASE, footL: v3(0.30, 0.15, 0.12), toeL: v3(0.5, 0.82, 0.1) },
  { ...ANKLE_BASE, footL: v3(0.32, 0.11, 0.12), toeL: v3(0.95, 0.1, 0.05) },
  { ...ANKLE_BASE, footL: v3(0.30, 0.11, 0.12), toeL: v3(0.85, -0.5, 0.05) },
];

const CHILD: Pose3D = {
  hip: v3(-0.28, 0.30, 0),
  chest: v3(0.20, 0.20, 0),
  handL: v3(0.84, 0.05, 0.15),
  handR: v3(0.84, 0.05, -0.15),
  footL: v3(-0.34, 0.07, 0.10),
  footR: v3(-0.34, 0.07, -0.10),
  toeL: v3(-0.95, -0.3, 0.05),
  toeR: v3(-0.95, -0.3, -0.05),
  kneeL: v3(0.9, -0.4, 0.1),
  kneeR: v3(0.9, -0.4, -0.1),
  elbowL: v3(0.2, 0.6, 0.5),
  elbowR: v3(0.2, 0.6, -0.5),
};

const COBRA_LOW: Pose3D = {
  hip: v3(-0.05, 0.10, 0),
  chest: v3(0.28, 0.40, 0),
  fwd: v3(1, -0.1, 0),
  handL: v3(0.36, 0.05, 0.17),
  handR: v3(0.36, 0.05, -0.17),
  footL: v3(-0.86, 0.08, 0.10),
  footR: v3(-0.86, 0.08, -0.10),
  toeL: v3(-0.95, -0.25, 0.05),
  toeR: v3(-0.95, -0.25, -0.05),
  kneeL: v3(1, 0, 0.1),
  kneeR: v3(1, 0, -0.1),
  elbowL: v3(0, 0.9, 0.7),
  elbowR: v3(0, 0.9, -0.7),
};
const COBRA_HIGH: Pose3D = {
  ...COBRA_LOW,
  chest: v3(0.24, 0.50, 0),
  fwd: v3(1, -0.2, 0),
};

export const CARDIO_ANIMS: Record<string, Anim> = {
  'march-in-place': { ...cycle(MARCH_L, MARCH_R, 0.36, 0.36, 0.06) },
  'jumping-jack': { ...cycle(JACK_CLOSED, JACK_OPEN, 0.38, 0.38, 0.08) },
  'high-knees': { ...cycle(HIGH_KNEE_L, HIGH_KNEE_R, 0.26, 0.26, 0.04) },
  'mountain-climber': { ...cycle(MOUNTAIN_L, MOUNTAIN_R, 0.3, 0.3, 0.05) },
  burpee: {
    poses: [F_STAND, F_STAND, BURPEE_SQUAT, BURPEE_SQUAT, BURPEE_PLANK, BURPEE_PLANK, BURPEE_LOW, BURPEE_PLANK, BURPEE_SQUAT, BURPEE_AIR, BURPEE_AIR, F_STAND],
    durations: [0.2, 0.2, 0.14, 0.12, 0.12, 0.14, 0.12, 0.14, 0.14, 0.16, 0.14, 0.24],
  },
  inchworm: {
    poses: [F_STAND, F_STAND, INCH_HINGE, INCH_HINGE, BURPEE_PLANK, BURPEE_PLANK, INCH_HINGE, F_STAND],
    durations: [0.16, 0.42, 0.16, 0.2, 0.2, 0.24, 0.2, 0.3],
  },
  'bear-crawl': { ...cycle(BEAR_A, BEAR_B, 0.42, 0.42, 0.05) },
  'arm-circles': {
    camYaw: 16,
    poses: ARM_CIRCLE.flatMap((p) => [p, p]),
    durations: ARM_CIRCLE.flatMap(() => [0.06, 0.44]),
  },
  'cat-cow': { ...cycle(CAT, COW, 1.2, 1.2, 0.22) },
  'hip-circle': {
    poses: HIP_POSES.flatMap((p) => [p, p]),
    durations: [0.06, 0.44, 0.06, 0.44, 0.06, 0.44, 0.06, 0.44],
  },
  'ankle-mobility': {
    poses: [...ANKLE_POSES, ANKLE_POSES[0]].flatMap((p) => [p, p]),
    durations: [0.06, 0.5, 0.06, 0.5, 0.06, 0.5, 0.06, 0.06],
  },
  'child-pose': { poses: [CHILD, { ...CHILD, chest: v3(0.21, 0.18, 0) }], durations: [1.4, 1.4] },
  cobra: { ...cycle(COBRA_LOW, COBRA_HIGH, 1.2, 1.2, 0.25) },
};
