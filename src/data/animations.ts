// Catálogo das animações 3D do manequim (poses + tempos).
import { animationDuration, type AnimationDef } from './animation-kit';
import { PUSH_ANIMS, LEG_ANIMS, type Anim } from './anim-poses-a';
import { CORE_ANIMS, CARDIO_ANIMS } from './anim-poses-b';

export type { AnimationDef, Pose3D, ResolvedPose, PropBox, V3 } from './animation-kit';
export { resolvedPoseAt, animationDuration } from './animation-kit';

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

const ALL: Record<string, Anim> = {
  ...PUSH_ANIMS,
  ...LEG_ANIMS,
  ...CORE_ANIMS,
  ...CARDIO_ANIMS,
};

export const ANIMATIONS = ALL as Record<AnimationId, AnimationDef>;

/** Instante (s) usado como pose de capa: no meio do movimento, nunca no início parado. */
export function coverTime(id: AnimationId): number {
  return animationDuration(ANIMATIONS[id]) * 0.42;
}
