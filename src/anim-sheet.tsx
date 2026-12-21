// Folha de contato dos bonecos (desenvolvimento): /anim-sheet.html?ids=a,b&still=1
import { createRoot } from 'react-dom/client';
import { ExerciseFigure } from './components/ExerciseFigure';
import { FIGURE_IDS, figureFor } from './data/figures';
import './styles/base.css';

const params = new URLSearchParams(location.search);
const ids = params.get('ids')?.split(',').filter(Boolean) ?? FIGURE_IDS;
const still = params.get('still') === '1';
const cols = Number(params.get('cols') || 4);
/** steps=1: um quadro parado por passo-chave de cada figura. */
const bySteps = params.get('steps') === '1';

createRoot(document.getElementById('root')!).render(
  <div className="grid" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
    {ids.flatMap((id) => {
      const fig = figureFor(id);
      if (!bySteps) {
        return [
          <div className="cell" key={id}>
            <ExerciseFigure figure={fig} name={id} still={still} />
            <span>{id}</span>
          </div>,
        ];
      }
      return fig.steps.map((_, i) => (
        <div className="cell" key={`${id}-${i}`}>
          <ExerciseFigure figure={{ ...fig, main: i }} name={id} still interactive={false} />
          <span>{`${id} · ${i}`}</span>
        </div>
      ));
    })}
  </div>,
);
