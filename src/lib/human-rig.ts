// Veste as poses de body.ts num corpo humano: calcula a matriz de cada osso do modelo
// (src/assets/human.glb) a partir das 16 juntas. TypeScript puro, sem three.js.
//
// As juntas dizem onde cada parte está, mas não para onde o joelho, a palma ou o pé apontam.
// Isso sai daqui: dobra do membro, frente do tronco e apoio no chão ou nos objetos de cena.
//
// Eixos do three.js (destro): x = frente, y = cima, z = direita do personagem.
import { add, cross, dot, length, lerp, normalize, scale, solveTwoBone, sub, type Joint, type Pose, type PropBox, type V3 } from './body';

const SIDES = ['l', 'r'] as const;
type Side = (typeof SIDES)[number];

type CenterPoint = 'pelvis' | 'chest' | 'neck' | 'head';
type SidePoint =
  | 'Collar' | 'Shoulder' | 'Elbow' | 'Hand' | 'HandTip' | 'Palm'
  | 'Hip' | 'Knee' | 'Foot' | 'Ball' | 'Toe';
type PointName = CenterPoint | `${Side}${SidePoint}`;
/** Pontos do corpo: juntas mais as pontas de mãos e pés. `Palm - Hand` é a normal da palma. */
export type RigPoints = Record<PointName, V3>;

type SideBone = 'Collar' | 'Shoulder' | 'Elbow' | 'Wrist' | 'Hand' | 'Hip' | 'Knee' | 'Foot' | 'Ball';
export type BoneName = CenterPoint | `${Side}${SideBone}`;

/** Base ortonormal de um osso: `y` vai da origem até a ponta. */
interface Frame {
  origin: V3;
  x: V3;
  y: V3;
  z: V3;
  length: number;
}
type Frames = Record<BoneName, Frame>;

const UP: V3 = [0, 1, 0];
const DOWN: V3 = [0, -1, 0];
const neg = (a: V3): V3 => scale(a, -1);
/** Parte de `a` perpendicular a `n` (unitário). */
const reject = (a: V3, n: V3): V3 => sub(a, scale(n, dot(a, n)));
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

function rotate(v: V3, axis: V3, angle: number): V3 {
  const c = Math.cos(angle);
  return add(add(scale(v, c), scale(cross(axis, v), Math.sin(angle))), scale(axis, dot(axis, v) * (1 - c)));
}

/** Leva `v` junto no menor giro que põe `from` em `to` (unitários). */
function swing(v: V3, from: V3, to: V3): V3 {
  const axis = cross(from, to);
  const s = length(axis);
  if (s < 1e-6) return v;
  return rotate(v, scale(axis, 1 / s), Math.atan2(s, dot(from, to)));
}

function frame(origin: V3, tip: V3, ref: V3): Frame {
  const d = sub(tip, origin);
  const y = normalize(d);
  let x = cross(y, ref);
  if (length(x) < 1e-6) x = cross(y, Math.abs(y[0]) < 0.9 ? [1, 0, 0] : UP);
  x = normalize(x);
  return { origin, x, y, z: cross(x, y), length: length(d) };
}

const toLocal = (f: Frame, v: V3): V3 => [dot(v, f.x), dot(v, f.y), dot(v, f.z)];
const toWorld = (f: Frame, v: V3): V3 => add(add(scale(f.x, v[0]), scale(f.y, v[1])), scale(f.z, v[2]));

interface Torso {
  up: V3;
  left: V3;
  fwd: V3;
}

function torso(from: V3, to: V3, l: V3, r: V3): Torso {
  const up = normalize(sub(to, from));
  const left = normalize(reject(sub(l, r), up));
  return { up, left, fwd: cross(left, up) };
}

/**
 * Lado para onde a junta do meio aponta (frente do joelho, ponta do cotovelo): membro dobrado
 * segue a dobra; esticado, segue o corpo. `outer` é o lado de fora do corpo, para o cotovelo: ele
 * vai de trás para a frente por fora, nunca por dentro.
 */
function hinge(root: V3, mid: V3, end: V3, straightRef: V3, outer?: V3): V3 {
  const axis = normalize(sub(end, root));
  const bend = reject(sub(mid, root), axis);
  const size = length(bend);
  if (size < 0.02) return straightRef;
  const from = normalize(reject(straightRef, axis));
  let angle = Math.atan2(dot(cross(from, bend), axis), dot(from, bend));
  if (outer) {
    const way = Math.sign(dot(cross(from, outer), axis)) || 1;
    if (angle * way < -Math.PI / 2) angle += way * 2 * Math.PI;
  }
  let w = smooth(0.02, 0.09, size);
  // Joelho não dobra para trás: dobra leve ao contrário é sobra da interpolação.
  if (!outer) w *= Math.max(smooth(0.09, 0.16, size), smooth(-0.5, 0.3, Math.cos(angle)));
  return rotate(from, axis, angle * w);
}

const kneeRef = (t: Torso, hip: V3, knee: V3, foot: V3) =>
  hinge(hip, knee, foot, swing(t.fwd, neg(t.up), normalize(sub(knee, hip))));

function elbowRef(t: Torso, side: Side, shoulder: V3, elbow: V3, hand: V3): V3 {
  const outer = side === 'l' ? t.left : neg(t.left);
  return hinge(shoulder, elbow, hand, swing(neg(t.fwd), outer, normalize(sub(elbow, shoulder))), outer);
}

/** Peito do pé: gira junto com o pé no plano da perna (nunca fica paralelo a ele). */
const instepOf = (toward: V3, front: V3, shin: V3): V3 =>
  sub(scale(front, dot(toward, shin)), scale(shin, dot(toward, front)));

function framesOf(p: RigPoints, twist?: Record<Side, number>): Frames {
  const low = torso(p.pelvis, p.chest, p.lHip, p.rHip);
  const high = torso(p.chest, p.neck, p.lShoulder, p.rShoulder);
  const neck = frame(p.neck, p.head, high.fwd);
  const out = {
    pelvis: frame(p.pelvis, p.chest, low.fwd),
    chest: frame(p.chest, p.neck, high.fwd),
    neck,
    head: { ...neck, origin: p.head },
  } as Frames;
  for (const s of SIDES) {
    const shoulder = p[`${s}Shoulder`];
    const elbow = p[`${s}Elbow`];
    const hand = p[`${s}Hand`];
    const back = elbowRef(high, s, shoulder, elbow, hand);
    const fore = normalize(sub(hand, elbow));
    const turn = twist?.[s] ?? 0;
    const mid = lerp(elbow, hand, 0.5);
    out[`${s}Collar`] = frame(p[`${s}Collar`], shoulder, high.fwd);
    out[`${s}Shoulder`] = frame(shoulder, elbow, back);
    // O giro da mão se espalha pelo antebraço, como no rádio e na ulna.
    out[`${s}Elbow`] = frame(elbow, mid, rotate(back, fore, turn * 0.25));
    out[`${s}Wrist`] = frame(mid, hand, rotate(back, fore, turn * 0.7));
    out[`${s}Hand`] = frame(hand, p[`${s}HandTip`], sub(p[`${s}Palm`], hand));

    const hip = p[`${s}Hip`];
    const knee = p[`${s}Knee`];
    const foot = p[`${s}Foot`];
    const ball = p[`${s}Ball`];
    const front = kneeRef(low, hip, knee, foot);
    out[`${s}Hip`] = frame(hip, knee, front);
    out[`${s}Knee`] = frame(knee, foot, front);
    out[`${s}Foot`] = frame(foot, ball, instepOf(normalize(sub(ball, foot)), front, out[`${s}Knee`].y));
    const { y: along, z: top } = out[`${s}Foot`];
    const toe = p[`${s}Toe`];
    const toeDir = normalize(sub(toe, ball));
    out[`${s}Ball`] = frame(ball, toe, sub(scale(top, dot(toeDir, along)), scale(along, dot(toeDir, top))));
  }
  return out;
}

// ───────────────────────── modelo em repouso ─────────────────────────
interface SideRest {
  /** Dedos e normal da palma na base do antebraço. */
  tip: V3;
  palm: V3;
  hand: number;
  foot: number;
  toe: number;
}

export interface Rig {
  frames: Frames;
  names: BoneName[];
  sides: Record<Side, SideRest>;
}

/** Prepara o modelo a partir das posições de repouso dos ossos do .glb. */
export function createRig(rest: RigPoints): Rig {
  const frames = framesOf(rest);
  const side = (s: Side): SideRest => {
    const fore = frames[`${s}Wrist`];
    const hand = frames[`${s}Hand`];
    return {
      tip: toLocal(fore, hand.y),
      palm: toLocal(fore, hand.z),
      hand: hand.length,
      foot: frames[`${s}Foot`].length,
      toe: frames[`${s}Ball`].length,
    };
  };
  return { frames, names: Object.keys(frames) as BoneName[], sides: { l: side('l'), r: side('r') } };
}

// ───────────────────────── apoio ─────────────────────────
interface Contact {
  /** 1 = apoiado, 0 = longe. */
  weight: number;
  normal: V3;
}

/** Distância a partir da qual a mão começa a se preparar para o apoio. */
const REACH = 0.3;

/** Superfície (chão ou face de um objeto) em que a mão se apoia. Eixos de body.ts. */
export function handContact(p: V3, props: readonly PropBox[]): Contact {
  let best: Contact = { weight: 1 - smooth(0.07, REACH, p[1]), normal: UP };
  for (const { center, size } of props) {
    // Do ponto mais próximo da caixa até a mão: na quina, a normal gira aos poucos.
    const out = [0, 1, 2].map((i) => {
      const d = p[i] - center[i];
      return Math.sign(d) * Math.max(0, Math.abs(d) - size[i] / 2);
    }) as V3;
    const gap = length(out);
    const weight = 1 - smooth(0.07, REACH, gap);
    if (gap < 1e-6 || weight <= best.weight) continue;
    const normal = scale(out, 1 / gap);
    best = { weight, normal };
  }
  return best;
}

/** Altura do chão ou do objeto logo abaixo de um ponto. */
export function supportHeight(p: V3, props: readonly PropBox[]): number {
  let y = 0;
  for (const { center, size } of props) {
    const top = center[1] + size[1] / 2;
    const over = Math.abs(p[0] - center[0]) < size[0] / 2 + 0.05 && Math.abs(p[2] - center[2]) < size[2] / 2 + 0.05;
    if (over && top > y && top <= p[1] + 0.02) y = top;
  }
  return y;
}

// ───────────────────────── o corpo como apoio ─────────────────────────
interface Near {
  /** Distância até a pele; negativa dentro do corpo. */
  gap: number;
  normal: V3;
}
type Surface = (p: V3) => Near;

/** Cápsula de raio `ra` em `a` até `rb` em `b`, achatada `flat.by` vezes na direção `flat.dir`. */
function capsule(a: V3, b: V3, ra: number, rb: number, flat?: { dir: V3; by: number }): Surface {
  const ab = sub(b, a);
  const size = dot(ab, ab);
  return (p) => {
    const t = clamp01(dot(sub(p, a), ab) / size);
    const radius = ra + (rb - ra) * t;
    const q = sub(p, lerp(a, b, t));
    if (!flat) return { gap: length(q) - radius, normal: normalize(q) };
    // Mede no espaço esticado, em que a cápsula é redonda, e traz a distância de volta.
    const squash = (v: V3) => add(v, scale(flat.dir, dot(v, flat.dir) * (flat.by - 1)));
    const round = squash(q);
    const grad = squash(round);
    return { gap: ((length(round) - radius) * length(round)) / Math.max(1e-6, length(grad)), normal: normalize(grad) };
  };
}

/** Tronco, cabeça e pernas, em medidas da pele do modelo. */
function bodySurfaces(j: Pose, low: Torso, high: Torso): Surface[] {
  return [
    capsule(j.pelvis, j.chest, 0.165, 0.15, { dir: low.fwd, by: 1.35 }),
    capsule(j.chest, j.neck, 0.16, 0.13, { dir: high.fwd, by: 1.35 }),
    capsule(j.head, add(j.head, scale(high.up, 0.06)), 0.09, 0.09),
    ...SIDES.flatMap((s) => [capsule(j[`${s}Hip`], j[`${s}Knee`], 0.1, 0.06), capsule(j[`${s}Knee`], j[`${s}Foot`], 0.055, 0.04)]),
  ];
}

/** Folga do centro do punho, do cotovelo e do meio do antebraço até a pele em que encostam. */
const WRIST_R = 0.03;
const ELBOW_R = 0.045;
const FOREARM_R = 0.04;
const FINGER_R = 0.02;

/** Afasta mão e cotovelo do corpo e diz onde a palma encosta. `held`: quanto a mão está presa num apoio. */
function clearBody(shoulder: V3, elbow: V3, hand: V3, body: Surface[], other: Surface[], held: number) {
  let h = hand;
  let toward: V3 = [0, 0, 0];
  let weight = 0;
  const feel = (near: Near, share: number) => {
    h = add(h, scale(near.normal, Math.max(0, WRIST_R - near.gap) * share * (1 - held)));
    const w = 1 - smooth(0.045, 0.13, near.gap);
    toward = add(toward, scale(near.normal, w * w));
    weight = Math.max(weight, w);
  };
  for (const s of body) feel(s(h), 1);
  // Entre os dois braços, cada um cede metade.
  for (const s of other) feel(s(hand), 0.5);
  let e = add(elbow, scale(sub(h, hand), 0.5));
  for (const s of body) {
    const at = s(e);
    e = add(e, scale(at.normal, Math.max(0, ELBOW_R - at.gap) * (1 - held)));
    const half = s(lerp(e, h, 0.5));
    e = add(e, scale(half.normal, 2 * Math.max(0, FOREARM_R - half.gap) * (1 - held)));
  }
  if (length(sub(e, elbow)) > 0) {
    // O cotovelo muda de lado, mas braço e antebraço continuam do mesmo tamanho.
    const l1 = length(sub(elbow, shoulder));
    const l2 = length(sub(hand, elbow));
    const solved = solveTwoBone(shoulder, h, l1, l2, sub(e, lerp(shoulder, h, 0.5)));
    e = solved.mid;
    h = solved.end;
  }
  return { elbow: e, hand: h, normal: weight > 0 ? normalize(toward) : UP, weight: weight * (1 - held) };
}

// ───────────────────────── pose ─────────────────────────
const SHOULDER_DROP = 0.06;
const ANKLE_UP = 0.033;
/** Altura do centro da frente do pé apoiada. */
const BALL_Y = 0.02;
const TIPTOE = Math.PI / 3;

/** Levanta a direção `d` (unitária) até a altura mínima `minY`, para a ponta não furar o chão. */
function above(d: V3, minY: number, hint: V3): V3 {
  if (d[1] >= minY) return d;
  const y = Math.min(1, minY);
  const flat = normalize(reject(add(d, scale(hint, 0.05)), UP));
  return add(scale(flat, Math.sqrt(1 - y * y)), [0, y, 0]);
}

/** Cena em que a pose acontece. `flatFoot`: pés que deitam o peito no apoio em vez de ficar em ponta. */
export interface RigScene {
  props: readonly PropBox[];
  flatFoot: Record<Side, boolean>;
  /** As duas mãos seguram uma carga entre elas. */
  load: boolean;
}

const legAxes = (pose: Pose, s: Side) => {
  const shin = normalize(sub(pose[`${s}Foot`], pose[`${s}Knee`]));
  // Eixos de body.ts (canhotos): frente = cima × esquerda.
  const up = normalize(sub(pose.chest, pose.pelvis));
  const fwd = cross(up, normalize(sub(pose.lHip, pose.rHip)));
  const front = kneeRef({ up, left: normalize(sub(pose.lHip, pose.rHip)), fwd }, pose[`${s}Hip`], pose[`${s}Knee`], pose[`${s}Foot`]);
  return { shin, front: normalize(reject(front, shin)) };
};

/**
 * De joelhos, deitado de bruços ou com o pé no banco de trás, o peito do pé encosta no apoio; na
 * prancha e no avanço o pé fica em ponta. Decidido por exercício, para não trocar no meio do movimento.
 */
export function rigScene(poses: readonly Pose[], props: readonly PropBox[] = [], load = false): RigScene {
  const flat = (s: Side) =>
    poses.some((pose) => {
      const foot = pose[`${s}Foot`];
      const ground = supportHeight(foot, props);
      const { front } = legAxes(pose, s);
      return foot[1] - ground < 0.1 && -front[1] > 0.5 && pose[`${s}Knee`][1] - ground < 0.065;
    });
  return { props, flatFoot: { l: flat('l'), r: flat('r') }, load };
}

/** Pontos do corpo humano para uma pose, e o giro de cada antebraço. */
export function humanPoints(rig: Rig, pose: Pose, { props, flatFoot, load }: RigScene) {
  const flip = (v: V3): V3 => [v[0], v[1], -v[2]];
  const j = {} as Pose;
  for (const k of Object.keys(pose) as Joint[]) j[k] = flip(pose[k]);
  const p = { ...j } as unknown as RigPoints;
  const twist = { l: 0, r: 0 };
  const low = torso(j.pelvis, j.chest, j.lHip, j.rHip);
  const high = torso(j.chest, j.neck, j.lShoulder, j.rShoulder);
  const body = bodySurfaces(j, low, high);

  for (const s of SIDES) {
    // ── braço: o ombro desce com o braço para baixo e sobe com ele para o alto ──
    const raised = (1 + dot(normalize(sub(j[`${s}Elbow`], j[`${s}Shoulder`])), high.up)) / 2;
    const drop = scale(high.up, -SHOULDER_DROP * (1 - raised));
    const contact = handContact(pose[`${s}Hand`], props);
    const normal = flip(contact.normal);
    const press = scale(normal, -0.015 * contact.weight);
    const shoulder = add(j[`${s}Shoulder`], drop);
    const o = s === 'l' ? 'r' : 'l';
    const onBody = clearBody(
      shoulder,
      add(j[`${s}Elbow`], scale(add(drop, press), 0.5)),
      add(j[`${s}Hand`], press),
      body,
      [capsule(j[`${o}Elbow`], j[`${o}Hand`], 0.04, 0.03), capsule(j[`${o}Shoulder`], j[`${o}Elbow`], 0.055, 0.045)],
      contact.weight,
    );
    const { elbow, hand } = onBody;
    p[`${s}Shoulder`] = shoulder;
    p[`${s}Elbow`] = elbow;
    p[`${s}Hand`] = hand;
    const out = s === 'l' ? high.left : neg(high.left);
    p[`${s}Collar`] = add(j.neck, add(scale(out, 0.03), add(scale(high.fwd, 0.015), scale(high.up, -0.04))));

    const rest = rig.sides[s];
    const fore = frame(elbow, hand, elbowRef(high, s, shoulder, elbow, hand));
    const relaxed = frame(hand, add(hand, toWorld(fore, rest.tip)), toWorld(fore, rest.palm));
    let tip = relaxed.y;
    let palm = toWorld(fore, rest.palm);
    /** Vira a palma para o apoio, com os dedos em `tipTo`. */
    const lay = (tipTo: V3, on: V3, weight: number) => {
      const { axis, angle } = turnBetween(frame(hand, add(hand, tip), palm), frame(hand, add(hand, tipTo), neg(on)));
      tip = rotate(tip, axis, angle * weight);
      palm = rotate(palm, axis, angle * weight);
    };
    // No próprio corpo, os dedos seguem o antebraço; com carga, a palma olha para a outra mão.
    const across = normalize(sub(j[`${s}Hand`], j[`${o}Hand`]));
    if (load) lay(normalize(reject(add(fore.y, scale(high.fwd, 0.3)), across)), across, 1);
    const along = reject(fore.y, onBody.normal);
    const touch = load ? 0 : onBody.weight * smooth(0.2, 0.5, length(along));
    if (touch > 0) lay(normalize(along), onBody.normal, touch);
    if (contact.weight > 0) {
      // Antebraço deitado: dedos seguem o antebraço. Em pé: dedos para a cabeça ou para a frente.
      const flat = reject(fore.y, normal);
      const ahead = reject(add(high.up, scale(high.fwd, Math.max(0, high.up[1]))), normal);
      const w = smooth(0.6, 0.85, length(flat));
      lay(normalize(add(scale(normalize(flat), w), scale(normalize(ahead), 1 - w))), normal, contact.weight);
    }
    // Dedos que entrariam no corpo dobram para fora.
    let curled = false;
    for (const near of body) {
      for (const at of [0.5, 1]) {
        const { gap, normal: away } = near(add(hand, scale(tip, rest.hand * at)));
        const deficit = (FINGER_R - gap) * (1 - contact.weight);
        if (deficit <= 0) continue;
        const to = normalize(add(tip, scale(away, deficit / (rest.hand * at))));
        palm = swing(palm, tip, to);
        tip = to;
        curled = true;
      }
    }
    if (curled || load || touch > 0 || contact.weight > 0) {
      const { axis, angle } = turnBetween(relaxed, frame(hand, add(hand, tip), palm));
      twist[s] = 2 * Math.atan2(Math.sin(angle / 2) * dot(axis, fore.y), Math.cos(angle / 2));
    }
    p[`${s}HandTip`] = add(hand, scale(tip, rest.hand));
    p[`${s}Palm`] = add(hand, scale(palm, 0.1));

    // ── perna ──
    const hip = j[`${s}Hip`];
    const shin = normalize(sub(j[`${s}Foot`], j[`${s}Knee`]));
    const front = normalize(reject(kneeRef(low, hip, j[`${s}Knee`], j[`${s}Foot`]), shin));
    const ground = supportHeight(pose[`${s}Foot`], props);
    const height = pose[`${s}Foot`][1] - ground;
    // De bruços: ponta do pé no chão (prancha, flexão, perna de trás do avanço) ou pé deitado.
    const prone = smooth(0.25, 0.7, dot(front, DOWN));
    const tucked = flatFoot[s] ? 0 : prone;
    const laid = flatFoot[s] ? smooth(0, 0.3, dot(front, DOWN)) * (1 - smooth(0, 0.5, dot(shin, DOWN))) * (1 - smooth(0.08, 0.25, height)) : 0;
    const standing = smooth(0.3, 0.7, dot(shin, DOWN)) * (1 - tucked) * (1 - laid);
    const lift = Math.max(0, BALL_Y + rest.foot * Math.sin(TIPTOE) - 0.05) * tucked * (1 - smooth(0.05, 0.16, height));
    const shift = add(scale(shin, -ANKLE_UP * (1 - tucked)), [0, lift, 0]);
    const knee = add(j[`${s}Knee`], scale(shift, 0.5));
    const foot = add(j[`${s}Foot`], shift);
    p[`${s}Knee`] = knee;
    p[`${s}Foot`] = foot;

    // Pé solto: relaxado; ajoelhado ou deitado de bruços: peito do pé no chão.
    const point = 0.6 + 0.85 * prone * (1 - tucked);
    const free = add(scale(front, Math.cos(point)), scale(shin, Math.sin(point)));
    const loose = laid > 0 ? normalize(lerp(free, normalize(reject(shin, UP)), laid)) : free;
    const planted = Math.max(standing, tucked) * (1 - smooth(0.1, 0.35, height));
    let toward = loose;
    if (planted > 0) {
      const slope = Math.asin(Math.min(Math.sin(TIPTOE), Math.max(0, foot[1] - ground - BALL_Y) / rest.foot));
      let ahead = reject(add(scale(front, 1 - tucked), scale(shin, -tucked)), UP);
      ahead = rotate(normalize(ahead), UP, (s === 'l' ? 0.2 : -0.2) * standing);
      const onFloor = add(scale(ahead, Math.cos(slope)), scale(UP, -Math.sin(slope)));
      // Mistura pelo ângulo no plano da perna: ponta para trás e para a frente são opostas, e a
      // média das duas direções passaria por zero.
      const angleOf = (d: V3) => Math.atan2(dot(d, shin), dot(d, front));
      const angle = angleOf(loose) + (angleOf(onFloor) - angleOf(loose)) * planted;
      const between = add(scale(front, Math.cos(angle)), scale(shin, Math.sin(angle)));
      toward = normalize(lerp(between, onFloor, planted));
    }
    toward = above(toward, (ground + BALL_Y - foot[1]) / rest.foot, add(front, shin));
    const ball = add(foot, scale(toward, rest.foot));
    // Dedos deitados no chão quando a frente do pé encosta nele.
    const instep = normalize(instepOf(toward, front, shin));
    const near = 1 - smooth(0.02, 0.16, ball[1] - ground);
    const flat = Math.max(-0.35, Math.min(1.2, Math.atan2(-toward[1], instep[1])));
    const curl = flat * near * smooth(-0.9, -0.3, instep[1]);
    const bent = add(scale(toward, Math.cos(curl)), scale(instep, Math.sin(curl)));
    const toe = above(bent, (ground - ball[1]) / rest.toe, instep);
    p[`${s}Ball`] = ball;
    p[`${s}Toe`] = add(ball, scale(toe, rest.toe));
  }
  return { points: p, twist };
}

/** Giro que leva a base `a` à base `b`: eixo unitário e ângulo de 0 a π. */
function turnBetween(a: Frame, b: Frame): { axis: V3; angle: number } {
  // R = b·aᵀ; o traço e a parte antissimétrica dão o quaternion do giro.
  const from = [a.x, a.y, a.z];
  const to = [b.x, b.y, b.z];
  const m = (r: number, c: number) => from.reduce((sum, v, i) => sum + to[i][r] * v[c], 0);
  const w = 1 + m(0, 0) + m(1, 1) + m(2, 2);
  const v: V3 = [m(2, 1) - m(1, 2), m(0, 2) - m(2, 0), m(1, 0) - m(0, 1)];
  return { axis: normalize(v), angle: 2 * Math.atan2(length(v), w) };
}

/** Matriz 4×4 (ordem de colunas do three.js) de um osso, esticada para caber na pose. */
function matrix(f: Frame, stretch: number): number[] {
  const y = scale(f.y, stretch);
  return [...f.x, 0, ...y, 0, ...f.z, 0, ...f.origin, 1];
}

export const restMatrices = (rig: Rig) => rig.names.map((n) => matrix(rig.frames[n], 1));

/** Matrizes dos ossos para uma pose, na ordem de `rig.names`. */
export function boneMatrices(rig: Rig, pose: Pose, scene: RigScene): number[][] {
  const { points, twist } = humanPoints(rig, pose, scene);
  const frames = framesOf(points, twist);
  return rig.names.map((n) => matrix(frames[n], n === 'head' ? 1 : frames[n].length / rig.frames[n].length));
}
