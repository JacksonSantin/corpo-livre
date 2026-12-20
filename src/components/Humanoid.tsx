import { useEffect, useId, useRef, useState } from 'react';
import type { Pt, SidePose, FrontPose, AnimationDef } from '../data/animations';
import { ANIMATIONS, type AnimationId } from '../data/animations';

type AnyPose = SidePose | FrontPose;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerpPt = (a: Pt, b: Pt, t: number): Pt => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function resolveSide(p: SidePose): Required<SidePose> {
  return {
    ...p,
    extraArm: p.extraArm ?? {
      elbow: [p.elbow[0] - 6, p.elbow[1] - 2],
      wrist: [p.wrist[0] - 6, p.wrist[1] - 2],
    },
    extraLeg: p.extraLeg ?? {
      knee: [p.knee[0] - 5, p.knee[1] - 1],
      ankle: [p.ankle[0] - 5, p.ankle[1] - 1],
      toe: [p.toe[0] - 5, p.toe[1] - 1],
    },
  };
}

function blendSide(a: SidePose, b: SidePose, t: number): SidePose {
  const ra = resolveSide(a);
  const rb = resolveSide(b);
  const pt = (key: keyof Required<SidePose>) => lerpPt(ra[key] as Pt, rb[key] as Pt, t);
  return {
    head: pt('head'),
    shoulder: pt('shoulder'),
    hip: pt('hip'),
    elbow: pt('elbow'),
    wrist: pt('wrist'),
    knee: pt('knee'),
    ankle: pt('ankle'),
    toe: pt('toe'),
    extraArm: {
      elbow: lerpPt(ra.extraArm.elbow, rb.extraArm.elbow, t),
      wrist: lerpPt(ra.extraArm.wrist, rb.extraArm.wrist, t),
    },
    extraLeg: {
      knee: lerpPt(ra.extraLeg.knee, rb.extraLeg.knee, t),
      ankle: lerpPt(ra.extraLeg.ankle, rb.extraLeg.ankle, t),
      toe: lerpPt(ra.extraLeg.toe, rb.extraLeg.toe, t),
    },
  };
}

function blendFront(a: FrontPose, b: FrontPose, t: number): FrontPose {
  const keys: (keyof FrontPose)[] = [
    'head', 'chest', 'hip', 'elbowL', 'wristL', 'elbowR', 'wristR',
    'kneeL', 'ankleL', 'toeL', 'kneeR', 'ankleR', 'toeR',
  ];
  const out = {} as FrontPose;
  for (const key of keys) out[key] = lerpPt(a[key], b[key], t);
  return out;
}

function poseAt(def: AnimationDef, elapsed: number): AnyPose {
  const { poses } = def;
  const n = poses.length;
  const durations = def.durations ?? poses.map(() => 0.8);
  const total = durations.reduce((sum, d) => sum + d, 0);
  let t = ((elapsed % total) + total) % total;
  let index = 0;
  while (index < n - 1 && t > durations[index]) {
    t -= durations[index];
    index += 1;
  }
  const progress = durations[index] > 0 ? Math.min(1, Math.max(0, t / durations[index])) : 1;
  const next = (index + 1) % n;
  const k = ease(progress);
  if (def.rig === 'side') {
    return blendSide(poses[index] as SidePose, poses[next] as SidePose, k);
  }
  return blendFront(poses[index] as FrontPose, poses[next] as FrontPose, k);
}

const pts = (...points: Pt[]) => points.map((p) => `${p[0].toFixed(2)},${p[1].toFixed(2)}`).join(' ');

export interface HumanoidProps {
  animation: AnimationId;
  playing?: boolean;
  speed?: number;
  className?: string;
  label?: string;
  /** Avança manualmente para um instante específico (segundos) quando playing=false. */
  scrub?: number;
}

export function Humanoid({ animation, playing = true, speed = 1, className, label, scrub }: HumanoidProps) {
  const def = ANIMATIONS[animation];
  const uid = useId().replace(/:/g, '');
  const gradId = `body-${uid}`;
  const glowId = `glow-${uid}`;
  const elapsed = useRef(scrub ?? 0);
  const [frame, setFrame] = useState(() => ({
    animation,
    scrub,
    pose: poseAt(def, scrub ?? 0),
  }));

  // Sincroniza a pose já na renderização quando a animação ou o scrub mudam,
  // evitando usar uma pose de um rig diferente (ex.: side -> front).
  let pose = frame.pose;
  if (frame.animation !== animation || frame.scrub !== scrub) {
    pose = poseAt(def, scrub ?? elapsed.current);
    setFrame({ animation, scrub, pose });
  }

  useEffect(() => {
    if (scrub === undefined) return;
    elapsed.current = scrub;
    setFrame((prev) => ({ ...prev, pose: poseAt(def, scrub) }));
  }, [scrub, def]);

  useEffect(() => {
    if (scrub !== undefined) return;
    if (!playing) {
      setFrame((prev) => ({ ...prev, pose: poseAt(def, elapsed.current) }));
      return;
    }
    const reduced =
      typeof document !== 'undefined' && document.documentElement.dataset.reducedMotion === 'true';
    if (reduced) {
      // Pose estática representativa (meio do movimento).
      setFrame((prev) => ({ ...prev, pose: poseAt(def, 0.45) }));
      return;
    }
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      elapsed.current += dt * speed * (def.speed ?? 1);
      setFrame((prev) => ({ ...prev, pose: poseAt(def, elapsed.current) }));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [def, playing, speed, scrub]);

  const isSide = def.rig === 'side';
  const side = isSide ? (pose as SidePose) : null;
  const front = !isSide ? (pose as FrontPose) : null;

  return (
    <svg
      className={className}
      viewBox="0 0 240 200"
      role="img"
      aria-label={label ?? 'Demonstração animada do exercício'}
      preserveAspectRatio="xMidYMid meet"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#EBFF8F" />
          <stop offset="45%" stopColor="#C8F53C" />
          <stop offset="100%" stopColor="#8FD11F" />
        </linearGradient>
        <radialGradient id={glowId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#C8F53C" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#C8F53C" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* cenário */}
      {def.wallX !== undefined && (() => {
        const wallX = def.wallX;
        return (
        <g>
          <rect x={wallX} y="0" width={240 - wallX} height="174" fill="rgba(255,255,255,0.035)" />
          <line x1={wallX} y1="6" x2={wallX} y2="174" stroke="rgba(255,255,255,0.22)" strokeWidth="3" strokeLinecap="round" />
          {[16, 44, 72, 100, 128, 156].map((y) => (
            <line key={y} x1={wallX + 4} y1={y} x2={wallX + 16} y2={y - 10} stroke="rgba(255,255,255,0.08)" strokeWidth="2" strokeLinecap="round" />
          ))}
        </g>
        );
      })()}
      {def.bench && (
        <g>
          <rect x={def.bench.x} y={def.bench.y} width={def.bench.w} height={def.bench.h} rx="6" fill="#182014" stroke="#36432C" strokeWidth="2" />
          <line x1={def.bench.x + 4} y1={def.bench.y + 3} x2={def.bench.x + def.bench.w - 4} y2={def.bench.y + 3} stroke="rgba(200,245,60,0.35)" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      )}
      <ellipse cx={isSide ? side!.hip[0] : front!.hip[0]} cy="173" rx="56" ry="7" fill={`url(#${glowId})`} />
      <line x1="8" y1="174" x2="232" y2="174" stroke="rgba(255,255,255,0.14)" strokeWidth="2" strokeLinecap="round" />

      {/* corpo */}
      {side && (
        <g>
          {/* braço de trás */}
          <polyline points={pts(side.shoulder, side.extraArm!.elbow, side.extraArm!.wrist)} fill="none" stroke="#5F7C3B" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx={side.extraArm!.wrist[0]} cy={side.extraArm!.wrist[1]} r="4.6" fill="#789A46" />
          {/* perna de trás */}
          <polyline points={pts(side.hip, side.extraLeg!.knee, side.extraLeg!.ankle, side.extraLeg!.toe)} fill="none" stroke="#5F7C3B" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx={side.extraLeg!.toe[0]} cy={side.extraLeg!.toe[1]} r="4.6" fill="#789A46" />

          {/* tronco */}
          <line x1={side.hip[0]} y1={side.hip[1]} x2={side.shoulder[0]} y2={side.shoulder[1]} stroke={`url(#${gradId})`} strokeWidth="19" strokeLinecap="round" />
          {/* perna da frente */}
          <polyline points={pts(side.hip, side.knee, side.ankle, side.toe)} fill="none" stroke={`url(#${gradId})`} strokeWidth="10.5" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx={side.knee[0]} cy={side.knee[1]} r="3.4" fill="#10150D" />
          <circle cx={side.toe[0]} cy={side.toe[1]} r="4.8" fill={`url(#${gradId})`} />
          {/* braço da frente */}
          <polyline points={pts(side.shoulder, side.elbow, side.wrist)} fill="none" stroke={`url(#${gradId})`} strokeWidth="9.5" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx={side.elbow[0]} cy={side.elbow[1]} r="3.2" fill="#10150D" />
          <circle cx={side.wrist[0]} cy={side.wrist[1]} r="4.8" fill={`url(#${gradId})`} />
          {/* cabeça */}
          {(() => {
            const dx = side.shoulder[0] - side.hip[0];
            const dy = side.shoulder[1] - side.hip[1];
            const len = Math.hypot(dx, dy) || 1;
            const nx = dx / len;
            const ny = dy / len;
            const neckX = lerp(side.shoulder[0], side.head[0], 0.42);
            const neckY = lerp(side.shoulder[1], side.head[1], 0.42);
            return (
              <>
                <line x1={side.shoulder[0]} y1={side.shoulder[1]} x2={neckX} y2={neckY} stroke={`url(#${gradId})`} strokeWidth="8" strokeLinecap="round" />
                <circle cx={side.head[0]} cy={side.head[1]} r="12.5" fill={`url(#${gradId})`} />
                <circle cx={side.head[0] + nx * 5} cy={side.head[1] + ny * 5} r="3.4" fill="#10150D" />
                <circle cx={side.shoulder[0]} cy={side.shoulder[1]} r="4" fill="#10150D" />
                <circle cx={side.hip[0]} cy={side.hip[1]} r="4" fill="#10150D" />
              </>
            );
          })()}
        </g>
      )}

      {front && (
        <g>
          {(() => {
            const shL: Pt = [front.chest[0] - 16, front.chest[1] + 2];
            const shR: Pt = [front.chest[0] + 16, front.chest[1] + 2];
            const hipL: Pt = [front.hip[0] - 9, front.hip[1]];
            const hipR: Pt = [front.hip[0] + 9, front.hip[1]];
            return (
              <>
                {/* pernas */}
                <polyline points={pts(hipL, front.kneeL, front.ankleL, front.toeL)} fill="none" stroke={`url(#${gradId})`} strokeWidth="10.5" strokeLinecap="round" strokeLinejoin="round" />
                <polyline points={pts(hipR, front.kneeR, front.ankleR, front.toeR)} fill="none" stroke={`url(#${gradId})`} strokeWidth="10.5" strokeLinecap="round" strokeLinejoin="round" />
                <circle cx={front.kneeL[0]} cy={front.kneeL[1]} r="3.2" fill="#10150D" />
                <circle cx={front.kneeR[0]} cy={front.kneeR[1]} r="3.2" fill="#10150D" />
                <circle cx={front.toeL[0]} cy={front.toeL[1]} r="4.8" fill={`url(#${gradId})`} />
                <circle cx={front.toeR[0]} cy={front.toeR[1]} r="4.8" fill={`url(#${gradId})`} />
                {/* tronco */}
                <line x1={hipL[0]} y1={hipL[1]} x2={hipR[0]} y2={hipR[1]} stroke={`url(#${gradId})`} strokeWidth="14" strokeLinecap="round" />
                <line x1={front.chest[0]} y1={front.chest[1]} x2={front.hip[0]} y2={front.hip[1]} stroke={`url(#${gradId})`} strokeWidth="21" strokeLinecap="round" />
                <line x1={shL[0]} y1={shL[1]} x2={shR[0]} y2={shR[1]} stroke={`url(#${gradId})`} strokeWidth="15" strokeLinecap="round" />
                {/* braços */}
                <polyline points={pts(shL, front.elbowL, front.wristL)} fill="none" stroke={`url(#${gradId})`} strokeWidth="9.5" strokeLinecap="round" strokeLinejoin="round" />
                <polyline points={pts(shR, front.elbowR, front.wristR)} fill="none" stroke={`url(#${gradId})`} strokeWidth="9.5" strokeLinecap="round" strokeLinejoin="round" />
                <circle cx={front.elbowL[0]} cy={front.elbowL[1]} r="3.2" fill="#10150D" />
                <circle cx={front.elbowR[0]} cy={front.elbowR[1]} r="3.2" fill="#10150D" />
                <circle cx={front.wristL[0]} cy={front.wristL[1]} r="4.8" fill={`url(#${gradId})`} />
                <circle cx={front.wristR[0]} cy={front.wristR[1]} r="4.8" fill={`url(#${gradId})`} />
                {/* cabeça */}
                <line x1={front.chest[0]} y1={front.chest[1]} x2={front.head[0]} y2={front.head[1]} stroke={`url(#${gradId})`} strokeWidth="8" strokeLinecap="round" />
                <circle cx={front.head[0]} cy={front.head[1]} r="12.5" fill={`url(#${gradId})`} />
                <rect x={front.head[0] - 7.5} y={front.head[1] - 3.5} width="15" height="5.5" rx="2.75" fill="#10150D" />
              </>
            );
          })()}
        </g>
      )}
    </svg>
  );
}
