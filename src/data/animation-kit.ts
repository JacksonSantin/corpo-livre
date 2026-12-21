// Kit de autoria das animações 3D do manequim.
//
// Convenção de coordenadas (mundo):
//   X = direita da tela (com a câmera em +Z), Y = para cima, Z = para fora da tela.
//   O chão é o plano y = 0. O boneco tem ~1,7 unidade de altura.
//
// Convenção de lados (lat = up × fwd):
//   - De frente (fwd = +Z): armR/legR ficam em +X (direita da tela) e armL/legL em -X.
//   - De perfil (fwd = +X): armL/legL ficam em +Z (perto da câmera) e armR/legR em -Z (fundos).
//
// Cada pose informa os pontos-alvo das extremidades (mãos e tornozelos), o quadril, o peito
// e, opcionalmente, para onde o corpo olha (fwd) e as "setas" de dobra de cotovelos/joelhos
// (elbowL/R, kneeL/R) e a direção dos pés (toeL/R). O solver (lib/mannequin.ts) resolve
// cotovelos e joelhos por IK de dois ossos com comprimentos fixos, então as juntas nunca
// "esticam" nem dobram para o lado errado.

export type V3 = [number, number, number];

export interface Pose3D {
  hip: V3;
  chest: V3;
  head?: V3;
  handL: V3;
  handR: V3;
  /** Tornozelos. */
  footL: V3;
  footR: V3;
  fwd?: V3;
  elbowL?: V3;
  elbowR?: V3;
  kneeL?: V3;
  kneeR?: V3;
  /** Direção tornozelo → ponta do pé. */
  toeL?: V3;
  toeR?: V3;
}

export interface ResolvedPose {
  hip: V3;
  chest: V3;
  head: V3;
  handL: V3;
  handR: V3;
  footL: V3;
  footR: V3;
  fwd: V3;
  elbowL: V3;
  elbowR: V3;
  kneeL: V3;
  kneeR: V3;
  toeL: V3;
  toeR: V3;
}

export interface PropBox {
  x1: number;
  x2: number;
  /** Altura do topo do apoio (y). */
  top: number;
  halfZ?: number;
  bottom?: number;
}

export interface AnimationDef {
  poses: Pose3D[];
  durations: number[];
  speed?: number;
  fwd?: V3;
  elbowL?: V3;
  elbowR?: V3;
  kneeL?: V3;
  kneeR?: V3;
  toeL?: V3;
  toeR?: V3;
  /** Parede vertical em x = wallX (para wall-pushup, handstand, wall-sit...). */
  wallX?: number;
  /** Apoios/sofás/stepes (x1..x2, topo em y = top). */
  boxes?: PropBox[];
  /** Câmera: yaw em graus em torno de Y (0 = de frente, + = deslocada para +X). */
  camYaw?: number;
  camPitch?: number;
  /** > 1 aproxima, < 1 afasta. */
  zoom?: number;
}

const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
const norm = (a: V3): V3 => {
  const l = len(a);
  return l > 1e-6 ? [a[0] / l, a[1] / l, a[2] / l] : [0, 0, 1];
};
export const lerpV = (a: V3, b: V3, t: number): V3 => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

export const v3 = (x: number, y: number, z = 0): V3 => [x, y, z];

/**
 * Par de alvos simétricos no eixo Z para poses de perfil (fwd = +X):
 * retorna [L, R] com L em +Z (perto da câmera) e R em -Z.
 */
export const lr = (p: V3, dz: number): [V3, V3] => [
  [p[0], p[1], p[2] + dz],
  [p[0], p[1], p[2] - dz],
];

/** Par de alvos simétricos no eixo X para poses de frente (fwd = +Z): [L, R]. */
export const lrFront = (p: V3, dx: number): [V3, V3] => [
  [p[0] - dx, p[1], p[2]],
  [p[0] + dx, p[1], p[2]],
];

/** Ciclo suave: segura em A, desce até B, segura em B, volta para A. */
export function cycle(
  a: Pose3D,
  b: Pose3D,
  down = 1.1,
  up = 1.1,
  hold = 0.22,
): { poses: Pose3D[]; durations: number[] } {
  return { poses: [a, a, b, b], durations: [hold, down, hold, up] };
}

/** Ciclo com três poses: A → B → C → A. */
export function seq(
  a: Pose3D,
  b: Pose3D,
  c: Pose3D,
  durations: [number, number, number],
  hold = 0.18,
): { poses: Pose3D[]; durations: number[] } {
  return { poses: [a, a, b, b, c, c], durations: [hold, durations[0], hold, durations[1], hold, durations[2]] };
}

const DEFAULT_TOE: V3 = [0, -0.12, 1];
const FORWARD: V3 = [0, 0, 1];

function toeFallback(fwd: V3): V3 {
  const flat: V3 = [fwd[0], 0, fwd[2]];
  const l = len(flat);
  // Corpo em pé/andando: ponta do pé aponta para frente e um pouco para baixo (planta no chão).
  if (l > 0.25) return norm([flat[0] / l, -0.32, flat[2] / l]);
  // Corpo deitado: pés apontam para baixo/atrás.
  return norm([0.1, -0.5, -0.85]);
}

/** Preenche todos os campos opcionais de uma pose usando os padrões da animação. */
export function resolvePose(def: AnimationDef, pose: Pose3D): ResolvedPose {
  const fwdRaw = pose.fwd ?? def.fwd ?? FORWARD;
  const spine = sub(pose.chest, pose.hip);
  const spineLen = len(spine);
  const up = spineLen > 1e-5 ? mul(spine, 1 / spineLen) : ([0, 1, 0] as V3);
  // fwd sempre perpendicular à coluna; lat aponta para o lado R (armR = chest + lat * shoulderHalf).
  const fwd = norm(sub(fwdRaw, mul(up, dot(fwdRaw, up))));
  const lat = norm(cross(up, fwd));
  const head = pose.head ?? add(pose.chest, add(mul(up, 0.215), mul(fwd, 0.012)));
  // Setas padrão de dobra: cotovelos para trás e para fora; joelhos para onde o corpo olha.
  const elbDefaultL = add(mul(fwd, -0.7), mul(lat, -0.5));
  const elbDefaultR = add(mul(fwd, -0.7), mul(lat, 0.5));
  const kneeDefaultL = fwd;
  const kneeDefaultR = fwd;
  const toeDefault = toeFallback(fwd);
  return {
    hip: pose.hip,
    chest: pose.chest,
    head,
    handL: pose.handL,
    handR: pose.handR,
    footL: pose.footL,
    footR: pose.footR,
    fwd,
    elbowL: norm(pose.elbowL ?? def.elbowL ?? elbDefaultL),
    elbowR: norm(pose.elbowR ?? def.elbowR ?? elbDefaultR),
    kneeL: norm(pose.kneeL ?? def.kneeL ?? kneeDefaultL),
    kneeR: norm(pose.kneeR ?? def.kneeR ?? kneeDefaultR),
    toeL: norm(pose.toeL ?? def.toeL ?? toeDefault),
    toeR: norm(pose.toeR ?? def.toeR ?? toeDefault),
  };
}

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function blendPose(a: ResolvedPose, b: ResolvedPose, t: number): ResolvedPose {
  const keys: (keyof ResolvedPose)[] = [
    'hip', 'chest', 'head', 'handL', 'handR', 'footL', 'footR',
    'fwd', 'elbowL', 'elbowR', 'kneeL', 'kneeR', 'toeL', 'toeR',
  ];
  const out = {} as ResolvedPose;
  for (const key of keys) out[key] = lerpV(a[key], b[key], t);
  out.fwd = norm(out.fwd);
  return out;
}

export function animationDuration(def: AnimationDef): number {
  const total = def.durations.reduce((sum, d) => sum + d, 0);
  return total / (def.speed ?? 1);
}

/** Pose resolvida (sem IK) em um instante `elapsed` (segundos). */
export function resolvedPoseAt(def: AnimationDef, elapsed: number): ResolvedPose {
  const { poses, durations } = def;
  const n = poses.length;
  const total = durations.reduce((sum, d) => sum + d, 0);
  let t = total > 0 ? ((elapsed % total) + total) % total : 0;
  let index = 0;
  while (index < n - 1 && t > durations[index]) {
    t -= durations[index];
    index += 1;
  }
  const progress = durations[index] > 0 ? Math.min(1, Math.max(0, t / durations[index])) : 1;
  const next = (index + 1) % n;
  const k = ease(progress);
  if (k <= 0.0001) return resolvePose(def, poses[index]);
  if (k >= 0.9999) return resolvePose(def, poses[next]);
  return blendPose(resolvePose(def, poses[index]), resolvePose(def, poses[next]), k);
}

export { add, sub, mul, dot, cross, len, norm, DEFAULT_TOE };
