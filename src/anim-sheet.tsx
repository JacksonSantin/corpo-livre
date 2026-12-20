import { createRoot } from 'react-dom/client';
import { Humanoid } from './components/Humanoid';
import { ANIMATIONS, type AnimationId } from './data/animations';
const ids = Object.keys(ANIMATIONS) as AnimationId[];
createRoot(document.getElementById('root')!).render(
  <div className="grid">{ids.map((id) => <div className="cell" key={id}><Humanoid animation={id} scrub={0.4} /><span>{id}</span></div>)}</div>
);
