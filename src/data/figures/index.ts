// Catálogo de figuras 3D, uma por exercício (chave = id do exercício).
import { EXERCISE_MAP } from '../exercises';
import { makeFigure, type Figure, type FigureSpec } from '../../lib/body';
import * as push from './push';
import * as legs from './legs';
import * as core from './core';
import * as cardio from './cardio';
import * as mobility from './mobility';
import * as band from './band';
import * as backpack from './backpack';

const SPECS: Record<string, FigureSpec> = {
  // empurrar
  'flexao-parede': push.wallPushup,
  'flexao-inclinada': push.inclinePushup,
  'flexao-joelhos': push.kneePushup,
  flexao: push.pushup,
  'flexao-diamante': push.diamondPushup,
  'flexao-archer': push.archerPushup,
  'flexao-explosiva': push.explosivePushup,
  'flexao-pike': push.pikePushup,
  'pike-isometrico': push.pikeHold,
  'pike-pes-elevados': push.elevatedPikePushup,
  // pernas
  agachamento: legs.squat,
  'agachamento-sumo': legs.sumoSquat,
  'agachamento-com-salto': legs.jumpSquat,
  'afundo-reverso': legs.reverseLunge,
  'afundo-alternado': legs.alternatingLunge,
  'agachamento-bulgaro': legs.bulgarianSquat,
  'agachamento-parede': legs.wallSit,
  'elevacao-panturrilha': legs.calfRaise,
  'ponte-gluteo': legs.gluteBridge,
  'ponte-gluteo-unilateral': legs.singleLegBridge,
  'bom-dia': legs.goodMorning,
  'agachamento-pistol': legs.pistolSquat,
  // elástico
  'caminhada-lateral-elastico': band.sideWalk,
  'agachamento-elastico': band.bandSquat,
  'ponte-gluteo-elastico': band.bandBridge,
  'abducao-elastico': band.bandAbduction,
  'coice-elastico': band.bandKickback,
  'abertura-elastico': band.pullApart,
  // mochila
  'agachamento-mochila': backpack.backpackSquat,
  'stiff-mochila': backpack.backpackDeadlift,
  'remada-mochila': backpack.backpackRow,
  'rosca-mochila': backpack.backpackCurl,
  'desenvolvimento-mochila': backpack.backpackPress,
  'giro-russo-mochila': backpack.russianTwist,
  // core
  'abdominal-completo': core.sitUp,
  'toque-calcanhar': core.heelTaps,
  tesoura: core.scissors,
  canivete: core.vUp,
  'prancha-frontal': core.plank,
  'prancha-lateral': core.sidePlank,
  'hollow-hold': core.hollowHold,
  superman: core.superman,
  'bird-dog': core.birdDog,
  'dead-bug': core.deadBug,
  'prancha-toque-ombro': core.shoulderTaps,
  'crunch-abdominal': core.crunch,
  'crunch-reverso': core.reverseCrunch,
  'elevacao-pernas': core.legRaise,
  bicicleta: core.bicycleCrunch,
  // cardio
  'marcha-parada': cardio.march,
  polichinelo: cardio.jumpingJack,
  'corrida-lugar': cardio.highKnees,
  escalador: cardio.mountainClimber,
  burpee: cardio.burpee,
  'burpee-sem-salto': cardio.burpeeNoJump,
  minhoca: cardio.inchworm,
  'urso-caminhada': cardio.bearCrawl,
  // mobilidade
  'mobilidade-ombros': mobility.armCircles,
  'gato-camelo': mobility.catCow,
  'rotacao-quadril': mobility.hipCircles,
  'mobilidade-tornozelo': mobility.ankleMobility,
  'postura-crianca': mobility.childPose,
  'alongamento-cobra': mobility.cobra,
};

const cache = new Map<string, Figure>();

export const FIGURE_IDS = Object.keys(SPECS);

/** Figura resolvida (poses, câmera) de um exercício. Resolvida sob demanda e memorizada. */
export function figureFor(id: string): Figure {
  let fig = cache.get(id);
  if (!fig) {
    const spec = SPECS[id];
    if (!spec) throw new Error(`Exercício sem figura: ${id}`);
    fig = { ...makeFigure(spec), muscles: EXERCISE_MAP[id].muscles };
    cache.set(id, fig);
  }
  return fig;
}

export function hasFigure(id: string): boolean {
  return id in SPECS;
}
