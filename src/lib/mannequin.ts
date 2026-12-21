import type { ResolvedPose, V3 } from '../data/animation-kit';

/** Medidas do manequim (em unidades de cena; ~1,7 de altura). */
export const BODY = {
  torso: 0.52,
  neck: 0.215,
  thigh: 0.43,
  shin: 0.42,
  upperArm: 0.29,
  forearm: 0.26,
  shoulderHalf: 0.185,
  hipHalf: 0.095,
  foot: 0.19,
  hand: 0.095,
  headRadius: 0.115,
};

export interface Skeleton {
  hip: V3;
  hipL: V3;
  hipR: V3;
  chest: V3;
  neck: V3;
  head: V3;
  shoulderL: V3;
  shoulderR: V3;
  elbowL: V3;
  elbowR: V3;
  wristL: V3;
  wristR: V3;
  handL: V3;
  handR: V3;
  kneeL: V3;
  kneeR: V3;
  ankleL: V3;
  ankleR: V3;
  toeL: V3;
  toeR: V3;
  /** Base ortonormal do tronco/cabeça. */
  up: V3;
  fwd: V3;
  /** Eixo lateral: aponta para o lado R (armR = chest + lat * shoulderHalf). */
  lat: V3;
}

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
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
const lerp = (a: V3, b: V3, t: number): V3 => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

/**
 * IK de dois ossos em 3D. Retorna a junta do meio (cotovelo/joelho) e a ponta.
 * A dobra acontece na direção da seta `pole`, com comprimentos sempre fixos.
 */
export function solveLimb(
  root: V3,
  target: V3,
  l1: number,
  l2: number,
  pole: V3,
): { mid: V3; end: V3 } {
  const delta = sub(target, root);
  const raw = len(delta);
  const max = l1 + l2 - 0.003;
  const min = Math.abs(l1 - l2) + 0.003;
  const d = Math.min(max, Math.max(min, raw || min));
  const dir = raw > 1e-6 ? mul(delta, 1 / raw) : ([0, -1, 0] as V3);
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  // Ortogonaliza a seta de dobra em relação ao eixo root→target.
  let p = sub(pole, mul(dir, dot(pole, dir)));
  if (len(p) < 1e-4) {
    const alt: V3 = Math.abs(dir[0]) < 0.9 ? [1, 0, 0] : [0, 0, 1];
    p = sub(alt, mul(dir, dot(alt, dir)));
  }
  const pn = norm(p);
  return {
    mid: add(add(root, mul(dir, a)), mul(pn, h)),
    end: add(root, mul(dir, d)),
  };
}

export function solvePose(pose: ResolvedPose): Skeleton {
  const fwdRaw = pose.fwd;
  const spine = sub(pose.chest, pose.hip);
  const up = len(spine) > 1e-5 ? norm(spine) : ([0, 1, 0] as V3);
  // fwd sempre perpendicular a up (base ortonormal).
  const fwd = norm(sub(fwdRaw, mul(up, dot(fwdRaw, up))));
  const lat = norm(cross(up, fwd));

  // O tronco tem comprimento fixo: a pose define a direção da coluna, mas nunca o estica.
  const chest = add(pose.hip, mul(up, BODY.torso));
  const head = add(chest, add(mul(up, BODY.neck), mul(fwd, 0.015)));
  const hipL = sub(pose.hip, mul(lat, BODY.hipHalf));
  const hipR = add(pose.hip, mul(lat, BODY.hipHalf));
  const shoulderL = add(chest, add(mul(lat, -BODY.shoulderHalf), mul(up, -0.005)));
  const shoulderR = add(chest, add(mul(lat, BODY.shoulderHalf), mul(up, -0.005)));

  const armL = solveLimb(shoulderL, pose.handL, BODY.upperArm, BODY.forearm, pose.elbowL);
  const armR = solveLimb(shoulderR, pose.handR, BODY.upperArm, BODY.forearm, pose.elbowR);
  const legL = solveLimb(hipL, pose.footL, BODY.thigh, BODY.shin, pose.kneeL);
  const legR = solveLimb(hipR, pose.footR, BODY.thigh, BODY.shin, pose.kneeR);

  const foreL = norm(sub(armL.end, armL.mid));
  const foreR = norm(sub(armR.end, armR.mid));

  return {
    hip: pose.hip,
    hipL,
    hipR,
    chest,
    neck: lerp(chest, head, 0.38),
    head,
    shoulderL,
    shoulderR,
    elbowL: armL.mid,
    elbowR: armR.mid,
    wristL: armL.end,
    wristR: armR.end,
    handL: add(armL.end, mul(foreL, BODY.hand)),
    handR: add(armR.end, mul(foreR, BODY.hand)),
    kneeL: legL.mid,
    kneeR: legR.mid,
    ankleL: legL.end,
    ankleR: legR.end,
    toeL: add(legL.end, mul(pose.toeL, BODY.foot)),
    toeR: add(legR.end, mul(pose.toeR, BODY.foot)),
    up,
    fwd,
    lat,
  };
}
