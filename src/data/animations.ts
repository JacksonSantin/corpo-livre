export type Pt = [number, number];

export interface SidePose {
  head: Pt;
  shoulder: Pt;
  hip: Pt;
  elbow: Pt;
  wrist: Pt;
  knee: Pt;
  ankle: Pt;
  toe: Pt;
  extraArm?: { elbow: Pt; wrist: Pt };
  extraLeg?: { knee: Pt; ankle: Pt; toe: Pt };
}

export interface FrontPose {
  head: Pt;
  chest: Pt;
  hip: Pt;
  elbowL: Pt;
  wristL: Pt;
  elbowR: Pt;
  wristR: Pt;
  kneeL: Pt;
  ankleL: Pt;
  toeL: Pt;
  kneeR: Pt;
  ankleR: Pt;
  toeR: Pt;
}

export interface AnimationDef {
  rig: 'side' | 'front';
  poses: SidePose[] | FrontPose[];
  durations?: number[];
  speed?: number;
  wallX?: number;
  bench?: { x: number; y: number; w: number; h: number };
}

function elbowFor(shoulder: Pt, wrist: Pt, bend = 1, l1 = 27, l2 = 27): Pt {
  const dx = wrist[0] - shoulder[0];
  const dy = wrist[1] - shoulder[1];
  const d = Math.hypot(dx, dy);
  if (d >= l1 + l2 - 0.01) {
    return [shoulder[0] + (dx * l1) / (l1 + l2), shoulder[1] + (dy * l1) / (l1 + l2)];
  }
  if (d < 0.01) return [shoulder[0], shoulder[1] + l1];
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const mx = shoulder[0] + (a * dx) / d;
  const my = shoulder[1] + (a * dy) / d;
  return [mx + (bend * h * -dy) / d, my + (bend * h * dx) / d];
}

interface SideInput {
  head: Pt;
  shoulder: Pt;
  hip: Pt;
  knee: Pt;
  ankle: Pt;
  toe: Pt;
  wrist: Pt;
  bend?: number;
  elbow?: Pt;
  extraArm?: { elbow: Pt; wrist: Pt };
  extraLeg?: { knee: Pt; ankle: Pt; toe: Pt };
}

function S(i: SideInput): SidePose {
  return {
    head: i.head,
    shoulder: i.shoulder,
    hip: i.hip,
    knee: i.knee,
    ankle: i.ankle,
    toe: i.toe,
    wrist: i.wrist,
    elbow: i.elbow ?? elbowFor(i.shoulder, i.wrist, i.bend ?? 1),
    extraArm: i.extraArm,
    extraLeg: i.extraLeg,
  };
}

interface FrontInput {
  head: Pt;
  chest: Pt;
  hip: Pt;
  wristL: Pt;
  wristR: Pt;
  kneeL: Pt;
  ankleL: Pt;
  toeL: Pt;
  kneeR: Pt;
  ankleR: Pt;
  toeR: Pt;
}

function F(i: FrontInput): FrontPose {
  const shoulderL: Pt = [i.chest[0] - 16, i.chest[1] + 2];
  const shoulderR: Pt = [i.chest[0] + 16, i.chest[1] + 2];
  return {
    ...i,
    elbowL: elbowFor(shoulderL, i.wristL, -1, 25, 25),
    elbowR: elbowFor(shoulderR, i.wristR, 1, 25, 25),
  };
}

function cycle<T>(a: T, b: T, down = 1.05, up = 1.05, hold = 0.14): { poses: T[]; durations: number[] } {
  return { poses: [a, a, b, b], durations: [hold, down, hold, up] };
}

// ───────────────────────── POSES COMPARTILHADAS ─────────────────────────
const STAND = S({
  head: [116, 40],
  shoulder: [116, 58],
  hip: [116, 104],
  knee: [116, 134],
  ankle: [114, 164],
  toe: [128, 170],
  wrist: [118, 108],
});

const FSTAND = F({
  head: [120, 36],
  chest: [120, 66],
  hip: [120, 110],
  wristL: [93, 116],
  wristR: [147, 116],
  kneeL: [106, 138],
  ankleL: [105, 164],
  toeL: [94, 172],
  kneeR: [134, 138],
  ankleR: [135, 164],
  toeR: [146, 172],
});

const PUSH_TOP = S({
  head: [188, 108],
  shoulder: [176, 120],
  hip: [116, 134],
  knee: [84, 150],
  ankle: [54, 164],
  toe: [66, 172],
  wrist: [178, 170],
});

const PUSH_BOTTOM = S({
  head: [181, 123],
  shoulder: [168, 135],
  hip: [112, 146],
  knee: [82, 154],
  ankle: [52, 164],
  toe: [64, 172],
  wrist: [178, 169],
});

// ───────────────────────── DEFINIÇÕES ─────────────────────────
export const ANIMATIONS: Record<AnimationId, AnimationDef> = {
  // EMPURRAR
  'wall-pushup': {
    rig: 'side',
    wallX: 216,
    ...cycle(
      S({
        head: [168, 70],
        shoulder: [154, 82],
        hip: [114, 116],
        knee: [82, 142],
        ankle: [58, 164],
        toe: [70, 172],
        wrist: [207, 94],
      }),
      S({
        head: [183, 78],
        shoulder: [168, 90],
        hip: [130, 124],
        knee: [88, 146],
        ankle: [60, 164],
        toe: [72, 172],
        wrist: [207, 97],
      }),
    ),
  },
  'incline-pushup': {
    rig: 'side',
    bench: { x: 184, y: 118, w: 58, h: 56 },
    ...cycle(
      S({
        head: [154, 81],
        shoulder: [140, 94],
        hip: [98, 128],
        knee: [68, 148],
        ankle: [40, 166],
        toe: [52, 173],
        wrist: [190, 114],
      }),
      S({
        head: [169, 97],
        shoulder: [156, 108],
        hip: [108, 140],
        knee: [72, 153],
        ankle: [40, 166],
        toe: [52, 173],
        wrist: [192, 115],
      }),
    ),
  },
  'knee-pushup': {
    rig: 'side',
    ...cycle(
      S({
        head: [165, 114],
        shoulder: [148, 122],
        hip: [100, 138],
        knee: [64, 168],
        ankle: [42, 162],
        toe: [34, 173],
        wrist: [170, 170],
      }),
      S({
        head: [152, 131],
        shoulder: [136, 140],
        hip: [90, 144],
        knee: [64, 168],
        ankle: [42, 162],
        toe: [34, 173],
        wrist: [170, 170],
      }),
    ),
  },
  pushup: { rig: 'side', ...cycle(PUSH_TOP, PUSH_BOTTOM, 1.0, 1.0) },
  'diamond-pushup': {
    rig: 'side',
    ...cycle(
      S({
        head: [188, 108],
        shoulder: [176, 120],
        hip: [116, 134],
        knee: [84, 150],
        ankle: [54, 164],
        toe: [66, 172],
        wrist: [172, 170],
      }),
      S({
        head: [181, 123],
        shoulder: [168, 135],
        hip: [112, 146],
        knee: [82, 154],
        ankle: [52, 164],
        toe: [64, 172],
        wrist: [172, 169],
      }),
      1.1,
      1.1,
    ),
  },
  'archer-pushup': {
    rig: 'side',
    ...cycle(
      S({
        head: [179, 110],
        shoulder: [166, 122],
        hip: [110, 134],
        knee: [80, 150],
        ankle: [52, 164],
        toe: [64, 172],
        wrist: [196, 168],
        extraArm: { elbow: [136, 142], wrist: [112, 168] },
      }),
      S({
        head: [194, 127],
        shoulder: [182, 138],
        hip: [134, 146],
        knee: [94, 152],
        ankle: [60, 165],
        toe: [72, 172],
        wrist: [196, 168],
        extraArm: { elbow: [154, 142], wrist: [124, 152] },
      }),
      1.1,
      1.0,
    ),
  },
  'explosive-pushup': {
    rig: 'side',
    poses: [
      PUSH_TOP,
      PUSH_BOTTOM,
      PUSH_BOTTOM,
      S({
        head: [186, 98],
        shoulder: [174, 112],
        hip: [114, 128],
        knee: [82, 144],
        ankle: [52, 158],
        toe: [64, 164],
        wrist: [180, 160],
      }),
      PUSH_TOP,
    ],
    durations: [0.55, 0.18, 0.32, 0.56, 0.18],
  },
  'pike-pushup': {
    rig: 'side',
    ...cycle(
      S({
        head: [174, 107],
        shoulder: [160, 118],
        hip: [128, 88],
        knee: [112, 128],
        ankle: [92, 166],
        toe: [102, 172],
        wrist: [176, 171],
      }),
      S({
        head: [167, 128],
        shoulder: [154, 142],
        hip: [120, 108],
        knee: [108, 140],
        ankle: [92, 167],
        toe: [102, 172],
        wrist: [176, 171],
      }),
      1.05,
      1.05,
    ),
  },
  handstand: {
    rig: 'side',
    wallX: 62,
    poses: [
      S({
        head: [138, 140],
        shoulder: [132, 122],
        hip: [116, 78],
        knee: [100, 52],
        ankle: [78, 36],
        toe: [66, 28],
        wrist: [134, 171],
        extraArm: { elbow: [140, 146], wrist: [146, 170] },
      }),
      S({
        head: [138, 142],
        shoulder: [132, 124],
        hip: [117, 80],
        knee: [101, 53],
        ankle: [78, 35],
        toe: [66, 27],
        wrist: [134, 171],
        extraArm: { elbow: [140, 147], wrist: [146, 170] },
      }),
    ],
    durations: [1.3, 1.3],
  },

  // PERNAS
  squat: { rig: 'side', ...cycle(STAND, S({
    head: [134, 82],
    shoulder: [122, 94],
    hip: [84, 124],
    knee: [134, 126],
    ankle: [112, 166],
    toe: [126, 172],
    wrist: [164, 98],
  }), 1.15, 1.15) },
  'jump-squat': {
    rig: 'side',
    poses: [
      STAND,
      S({
        head: [134, 82],
        shoulder: [122, 94],
        hip: [84, 124],
        knee: [134, 126],
        ankle: [112, 166],
        toe: [126, 172],
        wrist: [164, 98],
      }),
      S({
        head: [120, 26],
        shoulder: [120, 44],
        hip: [120, 88],
        knee: [116, 120],
        ankle: [110, 146],
        toe: [102, 157],
        wrist: [162, 14],
      }),
      STAND,
    ],
    durations: [0.42, 0.15, 0.32, 0.4],
  },
  lunge: {
    rig: 'side',
    ...cycle(
      S({
        head: [116, 40],
        shoulder: [116, 58],
        hip: [114, 104],
        knee: [116, 134],
        ankle: [114, 164],
        toe: [128, 170],
        wrist: [118, 108],
        extraLeg: { knee: [110, 134], ankle: [108, 164], toe: [122, 170] },
      }),
      S({
        head: [118, 66],
        shoulder: [116, 84],
        hip: [112, 128],
        knee: [148, 128],
        ankle: [140, 168],
        toe: [154, 172],
        wrist: [148, 92],
        extraLeg: { knee: [74, 158], ankle: [46, 164], toe: [34, 172] },
      }),
      1.1,
      1.1,
    ),
  },
  'wall-sit': {
    rig: 'side',
    wallX: 186,
    poses: [
      S({
        head: [162, 62],
        shoulder: [164, 80],
        hip: [168, 124],
        knee: [112, 124],
        ankle: [114, 170],
        toe: [100, 173],
        wrist: [112, 92],
        extraLeg: { knee: [118, 126], ankle: [120, 170], toe: [106, 173] },
      }),
      S({
        head: [162, 63],
        shoulder: [164, 81],
        hip: [167, 125],
        knee: [112, 125],
        ankle: [114, 170],
        toe: [100, 173],
        wrist: [112, 93],
        extraLeg: { knee: [118, 127], ankle: [120, 170], toe: [106, 173] },
      }),
    ],
    durations: [1.4, 1.4],
  },
  'calf-raise': {
    rig: 'side',
    ...cycle(
      STAND,
      S({
        head: [118, 34],
        shoulder: [118, 52],
        hip: [116, 98],
        knee: [116, 128],
        ankle: [114, 156],
        toe: [128, 166],
        wrist: [124, 100],
      }),
      0.9,
      0.9,
    ),
  },
  'glute-bridge': {
    rig: 'side',
    ...cycle(
      S({
        head: [52, 154],
        shoulder: [72, 152],
        hip: [122, 154],
        knee: [162, 124],
        ankle: [162, 166],
        toe: [176, 172],
        wrist: [92, 168],
        extraLeg: { knee: [156, 122], ankle: [156, 166], toe: [170, 172] },
      }),
      S({
        head: [52, 152],
        shoulder: [72, 150],
        hip: [112, 122],
        knee: [156, 120],
        ankle: [162, 166],
        toe: [176, 172],
        wrist: [92, 166],
        extraLeg: { knee: [150, 118], ankle: [156, 166], toe: [170, 172] },
      }),
      1.1,
      1.1,
      0.2,
    ),
  },
  'good-morning': {
    rig: 'side',
    ...cycle(
      STAND,
      S({
        head: [153, 95],
        shoulder: [136, 100],
        hip: [90, 112],
        knee: [114, 136],
        ankle: [108, 166],
        toe: [122, 172],
        wrist: [150, 86],
      }),
      1.15,
      1.15,
    ),
  },
  'pistol-squat': {
    rig: 'side',
    wallX: 198,
    ...cycle(
      S({
        head: [136, 50],
        shoulder: [132, 68],
        hip: [126, 106],
        knee: [128, 134],
        ankle: [124, 166],
        toe: [138, 172],
        wrist: [186, 92],
        extraLeg: { knee: [154, 126], ankle: [176, 132], toe: [186, 140] },
      }),
      S({
        head: [148, 84],
        shoulder: [136, 96],
        hip: [94, 126],
        knee: [130, 130],
        ankle: [126, 166],
        toe: [140, 172],
        wrist: [186, 98],
        extraLeg: { knee: [158, 124], ankle: [184, 128], toe: [194, 138] },
      }),
      1.2,
      1.2,
    ),
  },

  // CORE
  plank: {
    rig: 'side',
    poses: [
      S({
        head: [179, 109],
        shoulder: [166, 122],
        hip: [112, 132],
        knee: [84, 150],
        ankle: [54, 164],
        toe: [66, 172],
        elbow: [164, 166],
        wrist: [190, 168],
      }),
      S({
        head: [178, 111],
        shoulder: [165, 124],
        hip: [112, 135],
        knee: [84, 151],
        ankle: [54, 164],
        toe: [66, 172],
        elbow: [163, 167],
        wrist: [189, 168],
      }),
    ],
    durations: [1.3, 1.3],
  },
  'side-plank': {
    rig: 'side',
    poses: [
      S({
        head: [165, 102],
        shoulder: [152, 116],
        hip: [112, 136],
        knee: [84, 154],
        ankle: [58, 166],
        toe: [70, 173],
        elbow: [152, 166],
        wrist: [178, 168],
        extraArm: { elbow: [150, 88], wrist: [144, 60] },
      }),
      S({
        head: [165, 103],
        shoulder: [152, 118],
        hip: [110, 138],
        knee: [82, 155],
        ankle: [58, 166],
        toe: [70, 173],
        elbow: [152, 167],
        wrist: [178, 168],
        extraArm: { elbow: [149, 89], wrist: [143, 61] },
      }),
    ],
    durations: [1.4, 1.4],
  },
  'hollow-hold': {
    rig: 'side',
    poses: [
      S({
        head: [68, 138],
        shoulder: [88, 140],
        hip: [134, 148],
        knee: [160, 128],
        ankle: [186, 108],
        toe: [196, 98],
        wrist: [34, 126],
      }),
      S({
        head: [68, 140],
        shoulder: [88, 142],
        hip: [134, 150],
        knee: [160, 128],
        ankle: [184, 106],
        toe: [194, 96],
        wrist: [34, 128],
      }),
    ],
    durations: [1.2, 1.2],
  },
  superman: {
    rig: 'side',
    ...cycle(
      S({
        head: [172, 152],
        shoulder: [154, 154],
        hip: [108, 158],
        knee: [80, 162],
        ankle: [54, 166],
        toe: [42, 170],
        wrist: [198, 154],
      }),
      S({
        head: [172, 134],
        shoulder: [154, 140],
        hip: [108, 158],
        knee: [78, 152],
        ankle: [50, 142],
        toe: [38, 134],
        wrist: [200, 128],
      }),
      1.15,
      1.15,
      0.2,
    ),
  },
  'bird-dog': {
    rig: 'side',
    ...cycle(
      S({
        head: [169, 107],
        shoulder: [154, 122],
        hip: [106, 126],
        knee: [100, 164],
        ankle: [72, 160],
        toe: [62, 172],
        elbow: [154, 146],
        wrist: [154, 170],
        extraArm: { elbow: [148, 146], wrist: [148, 170] },
      }),
      S({
        head: [167, 102],
        shoulder: [152, 118],
        hip: [106, 122],
        knee: [76, 118],
        ankle: [46, 110],
        toe: [34, 102],
        wrist: [200, 116],
        extraArm: { elbow: [150, 144], wrist: [150, 170] },
      }),
      1.0,
      1.0,
      0.18,
    ),
  },
  'dead-bug': {
    rig: 'side',
    ...cycle(
      S({
        head: [52, 154],
        shoulder: [72, 154],
        hip: [122, 155],
        knee: [134, 114],
        ankle: [166, 112],
        toe: [176, 104],
        wrist: [72, 106],
        extraArm: { elbow: [64, 128], wrist: [60, 106] },
      }),
      S({
        head: [52, 154],
        shoulder: [72, 154],
        hip: [122, 155],
        knee: [160, 138],
        ankle: [192, 152],
        toe: [198, 160],
        wrist: [28, 144],
        extraArm: { elbow: [64, 128], wrist: [60, 106] },
      }),
      1.05,
      1.05,
      0.18,
    ),
  },
  'shoulder-taps': {
    rig: 'side',
    ...cycle(
      S({
        head: [188, 108],
        shoulder: [176, 120],
        hip: [116, 134],
        knee: [84, 150],
        ankle: [54, 164],
        toe: [66, 172],
        wrist: [178, 170],
        extraArm: { elbow: [160, 146], wrist: [168, 169] },
      }),
      S({
        head: [187, 110],
        shoulder: [175, 122],
        hip: [114, 136],
        knee: [84, 151],
        ankle: [54, 164],
        toe: [66, 172],
        wrist: [154, 122],
        extraArm: { elbow: [174, 146], wrist: [184, 170] },
      }),
      0.7,
      0.7,
      0.1,
    ),
  },
  crunch: {
    rig: 'side',
    ...cycle(
      S({
        head: [56, 152],
        shoulder: [74, 152],
        hip: [124, 156],
        knee: [158, 116],
        ankle: [164, 166],
        toe: [178, 172],
        wrist: [62, 136],
      }),
      S({
        head: [82, 130],
        shoulder: [98, 136],
        hip: [124, 156],
        knee: [156, 114],
        ankle: [164, 166],
        toe: [178, 172],
        wrist: [80, 118],
      }),
      0.95,
      0.95,
      0.12,
    ),
  },
  'reverse-crunch': {
    rig: 'side',
    ...cycle(
      S({
        head: [54, 154],
        shoulder: [74, 154],
        hip: [124, 157],
        knee: [140, 112],
        ankle: [174, 114],
        toe: [184, 104],
        wrist: [98, 167],
      }),
      S({
        head: [54, 154],
        shoulder: [74, 154],
        hip: [128, 136],
        knee: [146, 98],
        ankle: [176, 102],
        toe: [186, 92],
        wrist: [98, 167],
      }),
      0.95,
      0.95,
      0.12,
    ),
  },
  'leg-raise': {
    rig: 'side',
    ...cycle(
      S({
        head: [54, 154],
        shoulder: [74, 154],
        hip: [122, 158],
        knee: [152, 158],
        ankle: [182, 158],
        toe: [194, 162],
        wrist: [98, 167],
      }),
      S({
        head: [54, 154],
        shoulder: [74, 154],
        hip: [122, 158],
        knee: [140, 128],
        ankle: [152, 94],
        toe: [160, 82],
        wrist: [98, 167],
      }),
      1.1,
      1.1,
      0.15,
    ),
  },
  'bicycle-crunch': {
    rig: 'side',
    ...cycle(
      S({
        head: [74, 134],
        shoulder: [92, 140],
        hip: [126, 154],
        knee: [144, 112],
        ankle: [174, 116],
        toe: [184, 108],
        wrist: [120, 132],
      }),
      S({
        head: [62, 146],
        shoulder: [82, 148],
        hip: [126, 154],
        knee: [152, 130],
        ankle: [184, 144],
        toe: [194, 138],
        wrist: [72, 132],
      }),
      0.7,
      0.7,
      0.08,
    ),
  },

  // CARDIO
  'march-in-place': {
    rig: 'front',
    ...cycle(
      F({
        head: [120, 36],
        chest: [120, 66],
        hip: [120, 110],
        wristL: [92, 114],
        wristR: [146, 88],
        kneeL: [100, 110],
        ankleL: [100, 136],
        toeL: [92, 146],
        kneeR: [134, 138],
        ankleR: [135, 164],
        toeR: [146, 172],
      }),
      F({
        head: [120, 36],
        chest: [120, 66],
        hip: [120, 110],
        wristL: [94, 88],
        wristR: [148, 114],
        kneeL: [106, 138],
        ankleL: [105, 164],
        toeL: [94, 172],
        kneeR: [140, 110],
        ankleR: [140, 136],
        toeR: [148, 146],
      }),
      0.38,
      0.38,
      0.05,
    ),
  },
  'jumping-jack': {
    rig: 'front',
    ...cycle(
      F({
        head: [120, 36],
        chest: [120, 66],
        hip: [120, 110],
        wristL: [93, 116],
        wristR: [147, 116],
        kneeL: [112, 138],
        ankleL: [112, 164],
        toeL: [104, 172],
        kneeR: [128, 138],
        ankleR: [128, 164],
        toeR: [136, 172],
      }),
      F({
        head: [120, 32],
        chest: [120, 62],
        hip: [120, 106],
        wristL: [84, 20],
        wristR: [156, 20],
        kneeL: [90, 134],
        ankleL: [64, 160],
        toeL: [54, 170],
        kneeR: [150, 134],
        ankleR: [176, 160],
        toeR: [186, 170],
      }),
      0.42,
      0.42,
      0.08,
    ),
  },
  'high-knees': {
    rig: 'front',
    ...cycle(
      F({
        head: [121, 36],
        chest: [121, 66],
        hip: [120, 108],
        wristL: [88, 96],
        wristR: [150, 84],
        kneeL: [102, 106],
        ankleL: [102, 132],
        toeL: [94, 142],
        kneeR: [134, 138],
        ankleR: [136, 162],
        toeR: [146, 170],
      }),
      F({
        head: [121, 36],
        chest: [121, 66],
        hip: [120, 108],
        wristL: [90, 84],
        wristR: [152, 96],
        kneeL: [106, 138],
        ankleL: [104, 162],
        toeL: [94, 170],
        kneeR: [138, 106],
        ankleR: [138, 132],
        toeR: [146, 142],
      }),
      0.3,
      0.3,
      0.04,
    ),
  },
  'mountain-climber': {
    rig: 'side',
    ...cycle(
      S({
        head: [180, 104],
        shoulder: [168, 116],
        hip: [116, 122],
        knee: [150, 140],
        ankle: [132, 148],
        toe: [124, 156],
        wrist: [178, 170],
      }),
      PUSH_TOP,
      0.3,
      0.3,
      0.04,
    ),
  },
  burpee: {
    rig: 'side',
    poses: [
      STAND,
      S({
        head: [158, 121],
        shoulder: [140, 124],
        hip: [94, 132],
        knee: [140, 126],
        ankle: [116, 164],
        toe: [130, 170],
        wrist: [168, 170],
      }),
      PUSH_TOP,
      S({
        head: [158, 121],
        shoulder: [140, 124],
        hip: [94, 132],
        knee: [140, 126],
        ankle: [116, 164],
        toe: [130, 170],
        wrist: [168, 170],
      }),
      S({
        head: [120, 26],
        shoulder: [120, 44],
        hip: [120, 88],
        knee: [116, 120],
        ankle: [110, 146],
        toe: [102, 157],
        wrist: [160, 16],
      }),
      STAND,
    ],
    durations: [0.28, 0.32, 0.4, 0.34, 0.3, 0.34],
  },
  inchworm: {
    rig: 'side',
    poses: [
      S({
        head: [155, 132],
        shoulder: [140, 122],
        hip: [100, 94],
        knee: [112, 136],
        ankle: [110, 166],
        toe: [124, 172],
        wrist: [160, 170],
      }),
      S({
        head: [155, 132],
        shoulder: [140, 122],
        hip: [100, 94],
        knee: [112, 136],
        ankle: [110, 166],
        toe: [124, 172],
        wrist: [160, 170],
      }),
      PUSH_TOP,
      PUSH_TOP,
    ],
    durations: [0.16, 0.95, 0.16, 0.95],
  },
  'bear-crawl': {
    rig: 'side',
    ...cycle(
      S({
        head: [168, 108],
        shoulder: [154, 120],
        hip: [110, 118],
        knee: [104, 156],
        ankle: [76, 158],
        toe: [66, 168],
        wrist: [176, 168],
        extraArm: { elbow: [164, 142], wrist: [170, 168] },
      }),
      S({
        head: [172, 111],
        shoulder: [158, 122],
        hip: [116, 120],
        knee: [118, 156],
        ankle: [90, 160],
        toe: [80, 170],
        wrist: [150, 168],
        extraArm: { elbow: [168, 144], wrist: [176, 168] },
      }),
      0.42,
      0.42,
      0.04,
    ),
  },

  // MOBILIDADE
  'arm-circles': {
    rig: 'front',
    poses: [
      F({ ...FSTAND, wristL: [84, 24], wristR: [156, 24] }),
      F({ ...FSTAND, wristL: [58, 68], wristR: [182, 68] }),
      F({ ...FSTAND, wristL: [95, 116], wristR: [145, 116] }),
      F({ ...FSTAND, wristL: [58, 68], wristR: [182, 68] }),
    ],
    durations: [0.55, 0.55, 0.55, 0.55],
  },
  'cat-cow': {
    rig: 'side',
    ...cycle(
      S({
        head: [174, 142],
        shoulder: [156, 128],
        hip: [108, 112],
        knee: [100, 162],
        ankle: [68, 164],
        toe: [58, 170],
        elbow: [157, 150],
        wrist: [158, 170],
      }),
      S({
        head: [166, 94],
        shoulder: [150, 112],
        hip: [108, 134],
        knee: [100, 162],
        ankle: [68, 164],
        toe: [58, 170],
        elbow: [156, 148],
        wrist: [158, 170],
      }),
      1.2,
      1.2,
      0.2,
    ),
  },
  'hip-circle': {
    rig: 'side',
    poses: [
      S({
        head: [116, 40],
        shoulder: [116, 58],
        hip: [116, 104],
        knee: [116, 134],
        ankle: [114, 164],
        toe: [128, 170],
        wrist: [126, 104],
      }),
      S({
        head: [106, 44],
        shoulder: [112, 60],
        hip: [130, 112],
        knee: [124, 138],
        ankle: [114, 164],
        toe: [128, 170],
        wrist: [140, 112],
      }),
      S({
        head: [124, 40],
        shoulder: [120, 58],
        hip: [100, 108],
        knee: [104, 136],
        ankle: [114, 164],
        toe: [128, 170],
        wrist: [110, 108],
      }),
      S({
        head: [112, 38],
        shoulder: [114, 56],
        hip: [116, 114],
        knee: [118, 140],
        ankle: [114, 164],
        toe: [128, 170],
        wrist: [126, 114],
      }),
    ],
    durations: [0.5, 0.5, 0.5, 0.5],
  },
  'ankle-mobility': {
    rig: 'side',
    ...cycle(
      S({
        head: [116, 40],
        shoulder: [116, 58],
        hip: [112, 104],
        knee: [128, 134],
        ankle: [134, 164],
        toe: [148, 170],
        wrist: [126, 104],
        extraLeg: { knee: [108, 134], ankle: [106, 164], toe: [120, 170] },
      }),
      S({
        head: [126, 42],
        shoulder: [126, 60],
        hip: [118, 106],
        knee: [150, 130],
        ankle: [134, 164],
        toe: [148, 170],
        wrist: [136, 106],
        extraLeg: { knee: [112, 134], ankle: [108, 164], toe: [122, 170] },
      }),
      0.9,
      0.9,
      0.14,
    ),
  },
  'child-pose': {
    rig: 'side',
    poses: [
      S({
        head: [154, 147],
        shoulder: [136, 152],
        hip: [88, 156],
        knee: [82, 170],
        ankle: [54, 170],
        toe: [42, 164],
        wrist: [188, 168],
      }),
      S({
        head: [154, 148],
        shoulder: [136, 153],
        hip: [88, 157],
        knee: [82, 170],
        ankle: [54, 170],
        toe: [42, 164],
        wrist: [189, 168],
      }),
    ],
    durations: [1.4, 1.4],
  },
  cobra: {
    rig: 'side',
    ...cycle(
      S({
        head: [165, 111],
        shoulder: [152, 124],
        hip: [112, 160],
        knee: [86, 162],
        ankle: [56, 166],
        toe: [42, 170],
        wrist: [166, 170],
      }),
      S({
        head: [167, 108],
        shoulder: [154, 122],
        hip: [112, 160],
        knee: [86, 162],
        ankle: [56, 166],
        toe: [42, 170],
        wrist: [166, 170],
      }),
      1.2,
      1.2,
      0.25,
    ),
  },
};

export type AnimationId =
  | 'wall-pushup'
  | 'incline-pushup'
  | 'knee-pushup'
  | 'pushup'
  | 'diamond-pushup'
  | 'archer-pushup'
  | 'explosive-pushup'
  | 'pike-pushup'
  | 'handstand'
  | 'squat'
  | 'jump-squat'
  | 'lunge'
  | 'wall-sit'
  | 'calf-raise'
  | 'glute-bridge'
  | 'good-morning'
  | 'pistol-squat'
  | 'plank'
  | 'side-plank'
  | 'hollow-hold'
  | 'superman'
  | 'bird-dog'
  | 'dead-bug'
  | 'shoulder-taps'
  | 'crunch'
  | 'reverse-crunch'
  | 'leg-raise'
  | 'bicycle-crunch'
  | 'march-in-place'
  | 'jumping-jack'
  | 'high-knees'
  | 'mountain-climber'
  | 'burpee'
  | 'inchworm'
  | 'bear-crawl'
  | 'arm-circles'
  | 'cat-cow'
  | 'hip-circle'
  | 'ankle-mobility'
  | 'child-pose'
  | 'cobra';
