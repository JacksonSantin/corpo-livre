// Folha de contato dos bonecos (desenvolvimento): /anim-sheet.html?ids=a,b&still=1
import { createRoot } from 'react-dom/client';
import { ExerciseFigure } from './components/ExerciseFigure';
import { FIGURE_IDS, figureFor } from './data/figures';
import { cycleMs, poseAt } from './lib/body';
import './styles/base.css';

const params = new URLSearchParams(location.search);
const ids = params.get('ids')?.split(',').filter(Boolean) ?? FIGURE_IDS;
const still = params.get('still') === '1';
const cols = Number(params.get('cols') || 4);
/** steps=1: um quadro parado por passo-chave de cada figura. */
const bySteps = params.get('steps') === '1';
/** frames=N: N quadros parados ao longo do ciclo inteiro. yaw gira a câmera (graus). */
const frames = Number(params.get('frames') || 0);
const yaw = Number(params.get('yaw') || 0);

// Esta folha existe para conferir o movimento: anima mesmo com as animações desligadas no sistema.
const systemMedia = window.matchMedia.bind(window);
window.matchMedia = (query) => systemMedia(query.includes('prefers-reduced-motion') ? 'not all' : query);

createRoot(document.getElementById('root')!).render(
  <div className="grid" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
    {ids.flatMap((id) => {
      const fig = figureFor(id);
      if (frames) {
        return Array.from({ length: frames }, (_, i) => {
          const ms = (cycleMs(fig.steps) * i) / frames;
          const { pose, step } = poseAt(fig.steps, ms);
          return (
            <div className="cell" key={`${id}-${i}`}>
              <ExerciseFigure
                figure={{ ...fig, yaw: fig.yaw + yaw, main: 0, steps: [{ ...fig.steps[step], pose }, ...fig.steps] }}
                name={id}
                still
                interactive={false}
              />
              <span>{`${id} · ${(ms / 1000).toFixed(1)}s`}</span>
            </div>
          );
        });
      }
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
