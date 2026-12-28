// Cinemática do boneco 3D: esqueleto, poses por ângulos (BodySpec), IK, interpolação e
// figuras animadas. TypeScript puro, sem dependência de three.js (roda nos testes em Node).
//
// Eixos do mundo, em metros:
//   x = frente do personagem, y = cima, z = esquerda do personagem.
//   (sistema canhoto: o renderer inverte o z ao passar para o three.js)
//
// Direção = [pitch, azimute] em graus:
//   pitch 0 = para baixo, 90 = horizontal, 180 = para cima (acima de 180 continua
//   girando para trás: 270 = horizontal apontando para trás);
//   azimute 0 = frente (+x), 90 = esquerda (+z), -90 = direita, 180 = trás.

export type V3 = [number, number, number];
export type Dir = [pitch: number, azimuth: number];

export const JOINTS = [
  'head', 'neck', 'chest', 'pelvis',
  'lShoulder', 'rShoulder', 'lElbow', 'rElbow', 'lHand', 'rHand',
  'lHip', 'rHip', 'lKnee', 'rKnee', 'lFoot', 'rFoot',
] as const;
export type Joint = (typeof JOINTS)[number];
export type Pose = Record<Joint, V3>;

export interface Bone {
  from: Joint;
  to: Joint;
  length: number;
  /** Raio na ponta `from`. */
  radius: number;
  /** Raio na ponta `to` (osso cônico); omitido = igual a `radius`. */
  radiusTo?: number;
}

/** Ossos em ordem topológica (o pai sempre vem antes do filho). */
export const BONES: readonly Bone[] = [
  { from: 'pelvis', to: 'chest', length: 0.27, radius: 0.11 },
  { from: 'chest', to: 'neck', length: 0.27, radius: 0.11 },
  { from: 'neck', to: 'head', length: 0.17, radius: 0.045 },
  { from: 'neck', to: 'lShoulder', length: 0.19, radius: 0.06 },
  { from: 'neck', to: 'rShoulder', length: 0.19, radius: 0.06 },
  { from: 'lShoulder', to: 'lElbow', length: 0.29, radius: 0.05, radiusTo: 0.042 },
  { from: 'rShoulder', to: 'rElbow', length: 0.29, radius: 0.05, radiusTo: 0.042 },
  { from: 'lElbow', to: 'lHand', length: 0.27, radius: 0.042, radiusTo: 0.036 },
  { from: 'rElbow', to: 'rHand', length: 0.27, radius: 0.042, radiusTo: 0.036 },
  { from: 'pelvis', to: 'lHip', length: 0.1, radius: 0.085 },
  { from: 'pelvis', to: 'rHip', length: 0.1, radius: 0.085 },
  { from: 'lHip', to: 'lKnee', length: 0.44, radius: 0.078, radiusTo: 0.056 },
  { from: 'rHip', to: 'rKnee', length: 0.44, radius: 0.078, radiusTo: 0.056 },
  { from: 'lKnee', to: 'lFoot', length: 0.44, radius: 0.056, radiusTo: 0.048 },
  { from: 'rKnee', to: 'rFoot', length: 0.44, radius: 0.056, radiusTo: 0.048 },
];

export const SEG = {
  spine: 0.27,
  neck: 0.17,
  shoulderHalf: 0.19,
  hipHalf: 0.1,
  upperArm: 0.29,
  forearm: 0.27,
  thigh: 0.44,
  shin: 0.44,
} as const;

export const HEAD_RADIUS = 0.105;
/** Altura do centro de uma junta apoiada no chão. */
export const FLOOR = 0.05;

/** Raio da esfera desenhada em cada junta: maior raio dos ossos ligados × 1,04. */
export function jointRadius(joint: Joint): number {
  if (joint === 'head') return HEAD_RADIUS;
  // Raio de cada osso exatamente na ponta que toca esta junta: o joelho encaixa na coxa e na
  // canela sem virar uma bola maior que os dois.
  let r = 0;
  for (const b of BONES) {
    if (b.from === joint) r = Math.max(r, b.radius);
    if (b.to === joint) r = Math.max(r, b.radiusTo ?? b.radius);
  }
  // O tronco é contínuo: sem folga, para não aparecer um anel na cintura.
  return joint === 'chest' ? r : r * 1.05;
}

interface LimbDef {
  root: Joint;
  mid: Joint;
  end: Joint;
  l1: number;
  l2: number;
}

const LIMBS: Record<'lArm' | 'rArm' | 'lLeg' | 'rLeg', LimbDef> = {
  lArm: { root: 'lShoulder', mid: 'lElbow', end: 'lHand', l1: SEG.upperArm, l2: SEG.forearm },
  rArm: { root: 'rShoulder', mid: 'rElbow', end: 'rHand', l1: SEG.upperArm, l2: SEG.forearm },
  lLeg: { root: 'lHip', mid: 'lKnee', end: 'lFoot', l1: SEG.thigh, l2: SEG.shin },
  rLeg: { root: 'rHip', mid: 'rKnee', end: 'rFoot', l1: SEG.thigh, l2: SEG.shin },
};
type LimbName = keyof typeof LIMBS;

// ───────────────────────── vetores ─────────────────────────
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const scale = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const length = (a: V3) => Math.hypot(a[0], a[1], a[2]);
export const distance = (a: V3, b: V3) => length(sub(a, b));
export const normalize = (a: V3): V3 => {
  const l = length(a);
  return l > 1e-9 ? [a[0] / l, a[1] / l, a[2] / l] : [0, 1, 0];
};
export const lerp = (a: V3, b: V3, k: number): V3 => [
  a[0] + (b[0] - a[0]) * k,
  a[1] + (b[1] - a[1]) * k,
  a[2] + (b[2] - a[2]) * k,
];
const rad = (deg: number) => (deg * Math.PI) / 180;

/** Vetor unitário de uma direção [pitch, azimute]. */
export function dirVec([pitch, azimuth]: Dir): V3 {
  const p = rad(pitch);
  const a = rad(azimuth);
  return [Math.sin(p) * Math.cos(a), -Math.cos(p), Math.sin(p) * Math.sin(a)];
}

/** Slerp entre direções unitárias; quase opostas passam por `via` (sem ele, opostas passam pela frente, +x). */
export function slerpDir(a: V3, b: V3, k: number, via?: V3): V3 {
  const c = Math.max(-1, Math.min(1, dot(a, b)));
  if (via && c < -0.5) return k < 0.5 ? slerpDir(a, via, 2 * k) : slerpDir(via, b, 2 * k - 1);
  if (c > 0.9999) return normalize(lerp(a, b, k));
  const angle = Math.acos(c);
  let m: V3;
  if (c < -0.9999) {
    // Opostas: o plano de giro contém a frente do personagem (ou o alto, se a já é a frente).
    const ref: V3 = Math.abs(a[0]) < 0.95 ? [1, 0, 0] : [0, 1, 0];
    m = normalize(sub(ref, scale(a, dot(ref, a))));
  } else {
    m = normalize(sub(b, scale(a, c)));
  }
  const t = angle * k;
  return add(scale(a, Math.cos(t)), scale(m, Math.sin(t)));
}

/**
 * IK analítico de dois ossos: devolve a junta do meio e a ponta. A junta do meio dobra
 * para o lado de `pole`; os comprimentos são sempre preservados (alvo fora do alcance
 * fica na extensão máxima).
 */
export function solveTwoBone(root: V3, target: V3, l1: number, l2: number, pole: V3): { mid: V3; end: V3 } {
  const delta = sub(target, root);
  const raw = length(delta);
  const d = Math.min(l1 + l2 - 1e-6, Math.max(Math.abs(l1 - l2) + 1e-6, raw));
  const axis: V3 = raw > 1e-9 ? scale(delta, 1 / raw) : [0, -1, 0];
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  let p = sub(pole, scale(axis, dot(pole, axis)));
  if (length(p) < 1e-6) {
    const alt: V3 = Math.abs(axis[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0];
    p = sub(alt, scale(axis, dot(alt, axis)));
  }
  const pn = normalize(p);
  const mid = add(add(root, scale(axis, a)), scale(pn, h));
  return { mid, end: add(root, scale(axis, d)) };
}

// ───────────────────────── BodySpec ─────────────────────────
/** Cinemática direta: direção do braço/coxa e do antebraço/canela. */
export interface LimbFK {
  upper: Dir;
  lower: Dir;
}
/** IK até um ponto do mundo, com o cotovelo/joelho dobrando para o lado de `bend`. */
export interface LimbIK {
  to: V3;
  bend: Dir;
}
/** Mantém a mão/pé onde estava na pose anterior (pé plantado). */
export interface LimbKeep {
  keep: true;
  bend: Dir;
}
/**
 * Mão apoiada no próprio corpo ou à frente dele: [frente, cima, esquerda] em metros a partir do pescoço,
 * nos eixos do peito. Acompanha a inclinação e o giro do tronco.
 */
export interface LimbOn {
  on: V3;
  bend: Dir;
}
export type LimbSpec = LimbFK | LimbIK | LimbKeep | LimbOn;

export interface BodySpec {
  /** Direção pelve → pescoço. Padrão [180, 0] (em pé). */
  trunk?: Dir;
  /** Giro no eixo do tronco, em graus (positivo leva o peito para a esquerda). */
  roll?: number;
  /** Flexão da coluna em graus (positivo arredonda as costas, negativo estende). */
  spine?: number;
  /** Giro dos ombros em relação ao quadril (positivo para a esquerda). */
  twist?: number;
  /** Direção pescoço → cabeça. Padrão: continua a coluna. */
  head?: Dir;
  lArm?: LimbSpec;
  rArm?: LimbSpec;
  lLeg?: LimbSpec;
  rLeg?: LimbSpec;
  /** Pelve absoluta. */
  pelvis?: V3;
  /** Pelve relativa à pose anterior. */
  pelvisShift?: V3;
  /** Desloca o corpo para esta junta ficar onde estava na pose anterior. */
  anchor?: Joint;
}

const DEFAULT_ARM: LimbFK = { upper: [6, 0], lower: [12, 0] };
const DEFAULT_LEG: LimbFK = { upper: [0, 0], lower: [0, 0] };
const DEFAULT_PELVIS: V3 = [0, FLOOR + SEG.thigh + SEG.shin, 0];

interface Frame {
  up: V3;
  fwd: V3;
  left: V3;
}

/** Base do tronco: inclina a partir de "em pé" na direção do azimute e aplica o roll. */
function trunkFrame(trunk: Dir, roll: number): Frame {
  const [pitch, azimuth] = trunk;
  const t = rad(180 - pitch);
  const a = rad(azimuth);
  const yaw = (v: V3): V3 => [v[0] * Math.cos(a) - v[2] * Math.sin(a), v[1], v[0] * Math.sin(a) + v[2] * Math.cos(a)];
  const up = yaw([Math.sin(t), Math.cos(t), 0]);
  let fwd = yaw([Math.cos(t), -Math.sin(t), 0]);
  let left = yaw([0, 0, 1]);
  if (roll) {
    const r = rad(roll);
    const f = add(scale(fwd, Math.cos(r)), scale(left, Math.sin(r)));
    left = sub(scale(left, Math.cos(r)), scale(fwd, Math.sin(r)));
    fwd = f;
  }
  return { up, fwd, left };
}

function isIK(l: LimbSpec): l is LimbIK {
  return 'to' in l;
}
function isOn(l: LimbSpec): l is LimbOn {
  return 'on' in l;
}
function isKeep(l: LimbSpec): l is LimbKeep {
  return 'keep' in l;
}

function buildPose(spec: BodySpec, pelvis: V3, prev: Pose | undefined): Pose {
  const { up, fwd, left } = trunkFrame(spec.trunk ?? [180, 0], spec.roll ?? 0);
  const half = rad(spec.spine ?? 0) / 2;
  const seg1 = sub(scale(up, Math.cos(half)), scale(fwd, Math.sin(half)));
  const seg2 = add(scale(up, Math.cos(half)), scale(fwd, Math.sin(half)));
  const chest = add(pelvis, scale(seg1, SEG.spine));
  const neck = add(chest, scale(seg2, SEG.spine));
  const tw = rad(spec.twist ?? 0);
  const shoulderAxis = sub(scale(left, Math.cos(tw)), scale(fwd, Math.sin(tw)));
  const head = add(neck, scale(spec.head ? dirVec(spec.head) : seg2, SEG.neck));

  const pose = {
    pelvis,
    chest,
    neck,
    head,
    lShoulder: add(neck, scale(shoulderAxis, SEG.shoulderHalf)),
    rShoulder: sub(neck, scale(shoulderAxis, SEG.shoulderHalf)),
    lHip: add(pelvis, scale(left, SEG.hipHalf)),
    rHip: sub(pelvis, scale(left, SEG.hipHalf)),
  } as Pose;

  const chestFwd = cross(seg2, shoulderAxis);
  const onChest = ([f, u, l]: V3): V3 => add(add(neck, scale(chestFwd, f)), add(scale(seg2, u), scale(shoulderAxis, l)));
  const limbs: [LimbName, LimbSpec][] = [
    ['lArm', spec.lArm ?? DEFAULT_ARM],
    ['rArm', spec.rArm ?? DEFAULT_ARM],
    ['lLeg', spec.lLeg ?? DEFAULT_LEG],
    ['rLeg', spec.rLeg ?? DEFAULT_LEG],
  ];
  for (const [name, limb] of limbs) {
    const def = LIMBS[name];
    const root = pose[def.root];
    if (isIK(limb) || isKeep(limb) || isOn(limb)) {
      let target: V3 = isIK(limb) ? limb.to : isOn(limb) ? onChest(limb.on) : prev ? prev[def.end] : add(root, [0, -(def.l1 + def.l2), 0]);
      if (target[1] < FLOOR) target = [target[0], FLOOR, target[2]];
      const { mid, end } = solveTwoBone(root, target, def.l1, def.l2, dirVec(limb.bend));
      pose[def.mid] = mid;
      pose[def.end] = end;
    } else {
      pose[def.mid] = add(root, scale(dirVec(limb.upper), def.l1));
      pose[def.end] = add(pose[def.mid], scale(dirVec(limb.lower), def.l2));
    }
  }
  return pose;
}

export function lowestY(pose: Pose): number {
  let min = Infinity;
  for (const j of JOINTS) min = Math.min(min, pose[j][1]);
  return min;
}

/**
 * Resolve uma BodySpec em coordenadas de juntas. `prev` é a pose anterior da sequência
 * (usada por keep, pelvisShift e anchor).
 */
export function resolveBody(spec: BodySpec, prev?: Pose): Pose {
  let base: V3 = spec.pelvis ?? (prev ? [...prev.pelvis] : [...DEFAULT_PELVIS]);
  if (spec.pelvisShift) base = add(spec.pelvis ?? (prev ? prev.pelvis : DEFAULT_PELVIS), spec.pelvisShift);
  let pose = buildPose(spec, base, prev);
  const auto = !spec.pelvis && !spec.pelvisShift;

  if (spec.anchor && prev) {
    for (let i = 0; i < 4; i += 1) {
      const delta = sub(prev[spec.anchor], pose[spec.anchor]);
      if (length(delta) < 1e-6) break;
      base = add(base, delta);
      pose = buildPose(spec, base, prev);
    }
  } else if (auto) {
    for (let i = 0; i < 4; i += 1) {
      const dy = FLOOR - lowestY(pose);
      if (Math.abs(dy) < 1e-6) break;
      base = [base[0], base[1] + dy, base[2]];
      pose = buildPose(spec, base, prev);
    }
  }
  // Nunca abaixo do chão, qualquer que seja o modo.
  for (let i = 0; i < 4; i += 1) {
    const dy = FLOOR - lowestY(pose);
    if (dy <= 1e-6) break;
    base = [base[0], base[1] + dy, base[2]];
    pose = buildPose(spec, base, prev);
  }
  return pose;
}

// ───────────────────────── espelhamento ─────────────────────────
export function mirrorJoint(j: Joint): Joint {
  const side = j[0];
  if ((side === 'l' || side === 'r') && j[1] === j[1].toUpperCase()) return ((side === 'l' ? 'r' : 'l') + j.slice(1)) as Joint;
  return j;
}

const mirrorDir = ([p, a]: Dir): Dir => [p, -a];
const mirrorV = ([x, y, z]: V3): V3 => [x, y, -z];

function mirrorLimb(l: LimbSpec | undefined): LimbSpec | undefined {
  if (!l) return undefined;
  if (isIK(l)) return { to: mirrorV(l.to), bend: mirrorDir(l.bend) };
  if (isKeep(l)) return { keep: true, bend: mirrorDir(l.bend) };
  if (isOn(l)) return { on: mirrorV(l.on), bend: mirrorDir(l.bend) };
  return { upper: mirrorDir(l.upper), lower: mirrorDir(l.lower) };
}

/** Troca esquerda e direita (azimutes e z invertidos), para o outro lado de exercícios unilaterais. */
export function mirror(spec: BodySpec): BodySpec {
  const out: BodySpec = {
    lArm: mirrorLimb(spec.rArm),
    rArm: mirrorLimb(spec.lArm),
    lLeg: mirrorLimb(spec.rLeg),
    rLeg: mirrorLimb(spec.lLeg),
  };
  if (spec.trunk) out.trunk = mirrorDir(spec.trunk);
  if (spec.roll !== undefined) out.roll = -spec.roll;
  if (spec.spine !== undefined) out.spine = spec.spine;
  if (spec.twist !== undefined) out.twist = -spec.twist;
  if (spec.head) out.head = mirrorDir(spec.head);
  if (spec.pelvis) out.pelvis = mirrorV(spec.pelvis);
  if (spec.pelvisShift) out.pelvisShift = mirrorV(spec.pelvisShift);
  if (spec.anchor) out.anchor = mirrorJoint(spec.anchor);
  for (const k of Object.keys(out) as (keyof BodySpec)[]) if (out[k] === undefined) delete out[k];
  return out;
}

// ───────────────────────── interpolação ─────────────────────────
export const ease = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, t)));

/** Ponta parada entre as duas poses (< 2 cm) fica fixa. */
const PIN_EPS = 0.02;

/** Desvio (m) abaixo do qual a dobra do membro segue o corpo, não a pose. */
const BEND_BIAS = 0.02;

/** O joelho dobra para a frente do corpo; o cotovelo, para trás e, com o braço à frente, para os pés. */
function anatomicalPole(p: Pose, def: LimbDef): V3 {
  const up = normalize(sub(p.chest, p.pelvis));
  const left = normalize(sub(p.lHip, p.rHip));
  const forward = normalize(cross(up, left));
  return def.mid === 'lKnee' || def.mid === 'rKnee' ? forward : sub(scale(forward, -1), scale(up, 0.5));
}

/** Deslocamento do cotovelo/joelho para fora da reta raiz → ponta: para onde a junta dobra. */
function bendVec(p: Pose, def: LimbDef): V3 {
  return sub(p[def.mid], scale(add(p[def.root], p[def.end]), 0.5));
}

/**
 * Refixa a ponta num alvo e resolve o cotovelo/joelho por IK. `ref` fixa a direção de dobra: o
 * vetor do próprio osso pode ser minúsculo e mudar de sinal entre quadros, e o joelho "virava"
 * para o lado errado de repente.
 */
function pinLimb(out: Pose, def: LimbDef, target: V3, ref: V3) {
  const { mid, end } = solveTwoBone(out[def.root], target, def.l1, def.l2, ref);
  out[def.mid] = mid;
  out[def.end] = end;
}

/** Eixos do peito: frente, cima e esquerda. */
function chestAxes(p: Pose): [V3, V3, V3] {
  const up = normalize(sub(p.neck, p.chest));
  const side = sub(p.lShoulder, p.rShoulder);
  const left = normalize(sub(side, scale(up, dot(side, up))));
  return [cross(up, left), up, left];
}
const toAxes = ([x, y, z]: [V3, V3, V3], v: V3): V3 => [dot(v, x), dot(v, y), dot(v, z)];

/**
 * Interpola duas poses: a pelve faz lerp e cada osso faz slerp da direção, preservando o
 * comprimento. Mãos/pés parados ficam fixos (cotovelo/joelho por IK) e nenhuma junta
 * atravessa o chão.
 */
export function blend(a: Pose, b: Pose, k: number): Pose {
  if (k <= 0) return clonePose(a);
  if (k >= 1) return clonePose(b);
  const out = { pelvis: lerp(a.pelvis, b.pelvis, k) } as Pose;
  // Corpo que rola para o outro lado (prancha lateral): quadril e ombros giram em torno do tronco,
  // um lado pela frente e o outro por trás, em vez de se cruzarem.
  const front = cross(normalize(sub(a.chest, a.pelvis)), normalize(sub(a.lHip, a.rHip)));
  const chestA = chestAxes(a);
  const chestB = chestAxes(b);
  let chest: [V3, V3, V3] | undefined; // os ombros vêm antes dos braços em BONES
  for (const bone of BONES) {
    const da = normalize(sub(a[bone.to], a[bone.from]));
    const db = normalize(sub(b[bone.to], b[bone.from]));
    if (/Elbow|Hand/.test(bone.to)) {
      // O braço vai junto com o peito: o giro é contado a partir dele, senão atravessa o corpo que rola.
      // Giro grande passa pela frente, nunca por trás das costas.
      const local = slerpDir(toAxes(chestA, da), toAxes(chestB, db), k, [1, 0, 0]);
      const [x, y, z] = (chest ??= chestAxes(out));
      const dir = add(add(scale(x, local[0]), scale(y, local[1])), scale(z, local[2]));
      out[bone.to] = add(out[bone.from], scale(dir, bone.length));
      continue;
    }
    let via: V3 | undefined;
    if (bone.to === 'lHip' || bone.to === 'lShoulder') via = front;
    else if (bone.to === 'rHip' || bone.to === 'rShoulder') via = scale(front, -1);
    out[bone.to] = add(out[bone.from], scale(slerpDir(da, db, k, via), bone.length));
  }

  // A dobra no meio do caminho segue a das duas poses; quase reta nas duas (flexões, pranchas,
  // pontes), segue o corpo. A do próprio quadro pode cruzar a reta e saltar de lado.
  const refs = new Map<LimbDef, V3>();
  for (const def of Object.values(LIMBS)) {
    refs.set(def, add(lerp(bendVec(a, def), bendVec(b, def), k), scale(anatomicalPole(out, def), BEND_BIAS)));
  }

  const pins: [LimbDef, V3][] = [];
  for (const def of Object.values(LIMBS)) {
    if (distance(a[def.end], b[def.end]) < PIN_EPS) {
      const target = lerp(a[def.end], b[def.end], k);
      pins.push([def, target]);
      pinLimb(out, def, target, refs.get(def)!);
    }
  }
  // Passo: mão/pé que sai do chão e volta ao chão em outro ponto faz um arco em vez de deslizar.
  const onFloor = (p: V3) => p[1] < FLOOR + 0.01;
  const steps = (def: LimbDef) => onFloor(a[def.end]) && onFloor(b[def.end]) && distance(a[def.end], b[def.end]) >= PIN_EPS;
  // As duas mãos mudam de lugar: caminham, uma sai antes da outra (os pés podem saltar juntos).
  const walking = steps(LIMBS.lArm) && steps(LIMBS.rArm);
  for (const def of Object.values(LIMBS)) {
    const from = a[def.end];
    const to = b[def.end];
    if (steps(def)) {
      const hand = walking && (def === LIMBS.lArm || def === LIMBS.rArm);
      const t = hand ? ease((k - (def === LIMBS.lArm ? 0 : 0.2)) / 0.8) : k;
      const lift = Math.sin(Math.PI * t) * Math.min(hand ? 0.06 : 0.1, distance(from, to) * 0.35);
      const target = lerp(from, to, t);
      pinLimb(out, def, [target[0], FLOOR + lift, target[2]], refs.get(def)!);
    }
  }
  for (const def of Object.values(LIMBS)) {
    // Membro solto que encostaria abaixo do chão: mantém a dobra que ele já tem neste quadro.
    if (out[def.end][1] < FLOOR) {
      pinLimb(out, def, [out[def.end][0], FLOOR, out[def.end][2]], add(bendVec(out, def), scale(refs.get(def)!, 0.1)));
    }
  }
  for (let i = 0; i < 3; i += 1) {
    const dy = FLOOR - lowestY(out);
    if (dy <= 1e-6) break;
    for (const j of JOINTS) out[j] = [out[j][0], out[j][1] + dy, out[j][2]];
    for (const [def, target] of pins) pinLimb(out, def, [target[0], Math.max(FLOOR, target[1]), target[2]], refs.get(def)!);
  }
  // Re-fixar as pontas pode devolver um joelho/cotovelo apoiado frações de milímetro abaixo
  // do chão: o ajuste final só levanta o corpo (comprimentos intactos).
  const rest = FLOOR - lowestY(out);
  if (rest > 0) for (const j of JOINTS) out[j] = [out[j][0], out[j][1] + rest, out[j][2]];
  return out;
}

export function clonePose(p: Pose): Pose {
  const out = {} as Pose;
  for (const j of JOINTS) out[j] = [p[j][0], p[j][1], p[j][2]];
  return out;
}

// ───────────────────────── figuras ─────────────────────────
/** Elástico: da junta até um ponto fixo ou outra junta. */
export interface Strap {
  from: Joint;
  to: V3 | Joint;
}

export interface FigureStep {
  pose: Pose;
  moveMs: number;
  holdMs: number;
  /** Mãos que seguram um peso; com as duas, é uma carga só entre elas. */
  holds?: Joint[];
  straps?: Strap[];
  caption: string;
}

/** Caixa (parede, sofá, cadeira…) no espaço do mundo. */
export interface PropBox {
  center: V3;
  size: V3;
}

export interface Figure {
  steps: FigureStep[];
  props: PropBox[];
  /** Câmera em graus: azimute (0 = de frente, -90 = pelo lado direito) e elevação. */
  yaw: number;
  pitch: number;
  target: V3;
  distance: number;
  /** Passo mostrado parado com prefers-reduced-motion e nas capas. */
  main: number;
  /** Músculos trabalhados (nomes de `Exercise.muscles`), o principal primeiro. */
  muscles?: readonly string[];
}

export interface StepSpec extends Omit<FigureStep, 'pose' | 'moveMs' | 'holdMs'> {
  body: BodySpec;
  moveMs?: number;
  holdMs?: number;
}

export interface FigureSpec {
  steps: StepSpec[];
  props?: PropBox[];
  yaw?: number;
  pitch?: number;
  main?: number;
}

/** Resolve os passos em sequência e enquadra a câmera pela bounding box de todas as poses. */
export function makeFigure(spec: FigureSpec): Figure {
  const steps: FigureStep[] = [];
  let prev: Pose | undefined;
  for (const s of spec.steps) {
    const { body, moveMs, holdMs, ...rest } = s;
    const pose = resolveBody(body, prev);
    steps.push({ ...rest, pose, moveMs: moveMs ?? 900, holdMs: holdMs ?? 300 });
    prev = pose;
  }
  const min: V3 = [Infinity, Infinity, Infinity];
  const max: V3 = [-Infinity, -Infinity, -Infinity];
  for (const step of steps) {
    for (const j of JOINTS) {
      // Mãos e pés passam da junta: sem a folga, a câmera corta os dedos.
      const r = /Hand|Foot/.test(j) ? 0.17 : jointRadius(j);
      for (let i = 0; i < 3; i += 1) {
        min[i] = Math.min(min[i], step.pose[j][i] - r);
        max[i] = Math.max(max[i], step.pose[j][i] + r);
      }
    }
  }
  const extent = Math.max(max[0] - min[0], max[1] - min[1], max[2] - min[2]);
  return {
    steps,
    props: spec.props ?? [],
    yaw: spec.yaw ?? -70,
    pitch: spec.pitch ?? 10,
    target: scale(add(min, max), 0.5),
    distance: Math.max(2.4, extent * 2.1),
    main: Math.min(steps.length - 1, Math.max(0, spec.main ?? (steps.length > 1 ? 1 : 0))),
  };
}

export function cycleMs(steps: FigureStep[]): number {
  return steps.reduce((sum, s) => sum + s.moveMs + s.holdMs, 0);
}

/**
 * Pose em um instante: percorre os passos em loop; cada um interpola da pose anterior com
 * easing durante moveMs e depois segura por holdMs.
 */
export function poseAt(steps: FigureStep[], ms: number): { pose: Pose; step: number } {
  const n = steps.length;
  if (n === 0) throw new Error('Figura sem passos');
  const total = cycleMs(steps);
  if (n === 1 || total <= 0) return { pose: steps[0].pose, step: 0 };
  let t = ((ms % total) + total) % total;
  for (let i = 0; i < n; i += 1) {
    const s = steps[i];
    if (t < s.moveMs) {
      const from = steps[(i - 1 + n) % n].pose;
      return { pose: blend(from, s.pose, ease(t / s.moveMs)), step: i };
    }
    t -= s.moveMs;
    if (t < s.holdMs) return { pose: s.pose, step: i };
    t -= s.holdMs;
  }
  return { pose: steps[n - 1].pose, step: n - 1 };
}
