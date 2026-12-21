import { useEffect, useRef } from 'react';
import { ANIMATIONS, animationDuration, coverTime, type AnimationId } from '../data/animations';
import { drawHumanoid3D, drawHumanoidFallback } from '../lib/mannequin-render';

export interface HumanoidProps {
  animation: AnimationId;
  playing?: boolean;
  speed?: number;
  className?: string;
  label?: string;
  /** Avança manualmente para um instante específico (segundos) quando playing=false. */
  scrub?: number;
}

const WIDTHS = [240, 360, 480, 600];
const ASPECT = 1.2; // 480 × 400
const FPS_INTERVAL = 1000 / 30;

function pickWidth(cssWidth: number, dpr: number) {
  const target = Math.max(1, cssWidth) * Math.min(2, dpr || 1);
  for (const w of WIDTHS) if (target <= w * 1.08) return w;
  return WIDTHS[WIDTHS.length - 1];
}

interface Instance {
  canvas: HTMLCanvasElement;
  id: AnimationId;
  playing: boolean;
  speed: number;
  scrub?: number;
  elapsed: number;
  visible: boolean;
  dirty: boolean;
  hasDrawn: boolean;
  lastDraw: number;
  lastNow: number;
}

const instances = new Set<Instance>();
let rafId = 0;

function reducedMotion() {
  return typeof document !== 'undefined' && document.documentElement.dataset.reducedMotion === 'true';
}

function ensureLoop() {
  if (rafId || typeof requestAnimationFrame === 'undefined') return;
  const loop = (now: number) => {
    rafId = 0;
    let active = false;
    const reduced = reducedMotion();
    for (const inst of instances) {
      const def = ANIMATIONS[inst.id];
      const shouldPlay = inst.playing && inst.visible && !reduced && inst.scrub === undefined;
      if (shouldPlay) {
        const dt = Math.min(0.05, Math.max(0, (now - inst.lastNow) / 1000));
        inst.elapsed += dt * inst.speed * (def.speed ?? 1);
        active = true;
      }
      inst.lastNow = now;
      const due = inst.dirty || (shouldPlay && now - inst.lastDraw >= FPS_INTERVAL - 1);
      if (due) {
        const total = animationDuration(def);
        const t = total > 0 ? ((inst.elapsed % total) + total) % total : 0;
        inst.lastDraw = now;
        inst.dirty = false;
        inst.hasDrawn = true;
        if (!drawHumanoid3D(inst.canvas, inst.id, t)) {
          drawHumanoidFallback(inst.canvas, inst.id, t);
        }
      }
      if (shouldPlay) active = true;
    }
    if (active || [...instances].some((i) => i.dirty)) {
      rafId = requestAnimationFrame(loop);
    }
  };
  rafId = requestAnimationFrame(loop);
}

function wake() {
  if (typeof requestAnimationFrame === 'undefined') return;
  for (const inst of instances) if (inst.lastNow <= 0) inst.lastNow = performance.now();
  ensureLoop();
}

function register(inst: Instance) {
  instances.add(inst);
  inst.lastNow = performance.now();
  wake();
  return () => {
    instances.delete(inst);
  };
}

export function Humanoid({ animation, playing = true, speed = 1, className, label, scrub }: HumanoidProps) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const instRef = useRef<Instance | null>(null);

  // Criação do registro (uma instância por canvas montado).
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    canvas.width = 480;
    canvas.height = 400;
    const inst: Instance = {
      canvas,
      id: animation,
      playing,
      speed,
      scrub,
      elapsed: scrub ?? 0,
      visible: true,
      dirty: true,
      hasDrawn: false,
      lastDraw: -Infinity,
      lastNow: performance.now(),
    };
    instRef.current = inst;
    const unregister = register(inst);

    // Ajusta a resolução interna ao tamanho exibido (sem distorcer: CSS usa object-fit).
    let ro: ResizeObserver | null = null;
    const resize = (cssWidth: number) => {
      const w = pickWidth(cssWidth || 240, typeof window !== 'undefined' ? window.devicePixelRatio : 1);
      const h = Math.round(w / ASPECT);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        inst.dirty = true;
        inst.lastDraw = -Infinity;
        wake();
      }
    };
    resize(canvas.clientWidth || 240);
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver((entries) => {
        const w = entries[0]?.contentRect.width ?? canvas.clientWidth;
        if (w > 0) resize(w);
      });
      ro.observe(canvas);
    }

    // Só anima quando está visível na tela.
    let io: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (!entry) return;
          const nowVisible = entry.isIntersecting;
          if (nowVisible && !inst.visible) {
            inst.lastNow = performance.now();
            inst.dirty = true;
          }
          inst.visible = nowVisible;
          wake();
        },
        { rootMargin: '60px' },
      );
      io.observe(canvas);
    }

    return () => {
      unregister();
      ro?.disconnect();
      io?.disconnect();
      instRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Atualiza propriedades sem remontar o canvas.
  useEffect(() => {
    const inst = instRef.current;
    if (!inst) return;
    const idChanged = inst.id !== animation;
    if (idChanged) {
      inst.id = animation;
      if (scrub === undefined) inst.elapsed = 0;
    }
    inst.playing = playing;
    inst.speed = speed;
    if (scrub !== undefined) {
      if (inst.scrub !== scrub || idChanged) inst.elapsed = scrub;
    } else if (inst.scrub !== undefined) {
      // saiu do modo scrub: mantém o instante atual
    }
    inst.scrub = scrub;
    if (scrub === undefined && reducedMotion()) inst.elapsed = coverTime(animation);
    inst.lastNow = performance.now();
    inst.dirty = true;
    inst.lastDraw = -Infinity;
    wake();
  }, [animation, playing, speed, scrub]);

  return (
    <canvas
      ref={ref}
      className={className}
      width={480}
      height={400}
      role="img"
      aria-label={label ?? 'Demonstração animada 3D do exercício'}
      style={{ display: 'block' }}
    />
  );
}
