import { createRoot } from 'react-dom/client';
import { Humanoid } from './components/Humanoid';
import { ANIMATIONS, type AnimationId } from './data/animations';

const params = new URLSearchParams(location.search);
const all = Object.keys(ANIMATIONS) as AnimationId[];
const ids = (params.get('ids')?.split(',').filter(Boolean) as AnimationId[] | undefined) ?? all;
const scrubs = (params.get('scrubs')?.split(',').map(Number).filter((n) => Number.isFinite(n))) ?? [0.4];

createRoot(document.getElementById('root')!).render(
  <div className="grid" style={{ gridTemplateColumns: `repeat(${Math.max(1, scrubs.length)}, 1fr)` }}>
    {ids.flatMap((id) =>
      scrubs.map((scrub, i) => (
        <div className="cell" key={`${id}-${scrub}`}>
          <Humanoid animation={id} scrub={scrub} playing={false} />
          <span>{i === 0 ? `${id} · ${scrub}s` : `${scrub}s`}</span>
        </div>
      )),
    )}
  </div>,
);
