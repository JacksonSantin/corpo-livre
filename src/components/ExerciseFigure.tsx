import { useEffect, useRef, useState, type PointerEvent } from 'react';
import type { Figure } from '../lib/body';
import { createFigureView, type FigureView } from '../lib/figure-renderer';
import { useAppStore } from '../lib/store';

export interface ExerciseFigureProps {
  figure: Figure;
  /** Nome do exercício (usado no aria-label e no texto de reserva). */
  name: string;
  className?: string;
  /** Legenda do passo atual abaixo do canvas. */
  captions?: boolean;
  /** Capa: mostra só o passo principal, parado. */
  still?: boolean;
  /** Arrastar para girar. Desligue em miniaturas dentro de botões pequenos. */
  interactive?: boolean;
}

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(
    () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  useEffect(() => {
    if (typeof matchMedia === 'undefined') return;
    const mq = matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return reduced;
}

/** Boneco 3D animado de um exercício, com legenda que acompanha o passo atual. */
export function ExerciseFigure({ figure, name, className, captions = true, still, interactive = true }: ExerciseFigureProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const viewRef = useRef<FigureView | null>(null);
  const dragRef = useRef<{ x: number; yaw: number; id: number } | null>(null);
  const yawRef = useRef(0);
  const [step, setStep] = useState(figure.main);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const appReduced = useAppStore((s) => s.settings.reducedMotion);
  const osReduced = usePrefersReducedMotion();
  const isStill = !!still || appReduced || osReduced;
  const stillRef = useRef(isStill);
  stillRef.current = isStill;

  // Cria a view no mount (e quando a figura muda); dispose no unmount.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let cancelled = false;
    let view: FigureView | null = null;
    let io: IntersectionObserver | null = null;
    let ro: ResizeObserver | null = null;
    setFailed(false);
    setReady(false);
    setStep(figure.main);
    yawRef.current = 0;

    createFigureView(canvas, figure, {
      still: stillRef.current,
      onStep: setStep,
      onError: () => setFailed(true),
    }).then(
      (v) => {
        if (cancelled) {
          v.dispose();
          return;
        }
        view = v;
        viewRef.current = v;
        setReady(true);
        if (typeof IntersectionObserver === 'undefined') {
          v.setVisible(true);
        } else {
          io = new IntersectionObserver((entries) => v.setVisible(entries.some((e) => e.isIntersecting)), {
            rootMargin: '80px',
          });
          io.observe(canvas);
        }
        if (typeof ResizeObserver !== 'undefined') {
          ro = new ResizeObserver(() => v.invalidate());
          ro.observe(canvas);
        }
      },
      () => {
        if (!cancelled) setFailed(true);
      },
    );

    return () => {
      cancelled = true;
      io?.disconnect();
      ro?.disconnect();
      view?.dispose();
      viewRef.current = null;
    };
  }, [figure]);

  useEffect(() => {
    viewRef.current?.setStill(isStill);
    if (isStill) setStep(figure.main);
  }, [isStill, figure]);

  const onPointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!interactive) return;
    dragRef.current = { x: e.clientX, yaw: yawRef.current, id: e.pointerId };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.id !== e.pointerId) return;
    yawRef.current = drag.yaw + (e.clientX - drag.x) * 0.01;
    viewRef.current?.setDragYaw(yawRef.current);
  };
  const endDrag = (e: PointerEvent<HTMLCanvasElement>) => {
    if (dragRef.current?.id !== e.pointerId) return;
    dragRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
  };

  const label = `Boneco 3D demonstrando ${name}: ${figure.steps.map((s) => s.caption).join(' ')}`;
  const classes = ['ex-figure', interactive ? 'is-interactive' : '', failed ? 'is-fallback' : '', !ready && !failed ? 'is-loading' : '', className ?? '']
    .filter(Boolean)
    .join(' ');

  return (
    <figure className={classes}>
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={label}
        hidden={failed}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      />
      {failed ? (
        <figcaption className="ex-figure-fallback">
          {captions ? (
            <ol>
              {figure.steps.map((s, i) => (
                <li key={i}>{s.caption}</li>
              ))}
            </ol>
          ) : (
            <span>{name}</span>
          )}
        </figcaption>
      ) : (
        captions && (
          <figcaption className="ex-figure-captions">
            {figure.steps.map((s, i) => (
              <span key={i} className={i === step ? 'is-current' : undefined} aria-hidden={i !== step}>
                {s.caption}
              </span>
            ))}
          </figcaption>
        )
      )}
    </figure>
  );
}
