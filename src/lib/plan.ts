import { EXERCISE_MAP } from '../data/exercises';
import type { Exercise } from '../data/exercises';
import type {
  Goal,
  Level,
  Plan,
  PlanItem,
  PlanPhase,
  PlanSession,
  Profile,
} from '../types';
import {
  DAYS_OPTIONS,
  FOCUS_DESCRIPTIONS,
  GOAL_LABELS,
  GOAL_OUTCOMES,
  MINUTES_OPTIONS,
  WEEKS_OPTIONS,
  bmiFor,
} from './labels';

type Role =
  | 'push-h'
  | 'push-h-alt'
  | 'push-v'
  | 'triceps'
  | 'squat'
  | 'lunge'
  | 'hinge'
  | 'calf'
  | 'core-anti'
  | 'core-lateral'
  | 'core-extra'
  | 'cardio'
  | 'mobility-flow';

interface DayTemplate {
  title: string;
  emphasis: string;
  roles: Role[];
}

const SPLITS: Record<number, DayTemplate[]> = {
  2: [
    {
      title: 'Corpo inteiro A',
      emphasis: 'Empurrar, pernas e core',
      roles: ['push-h', 'squat', 'core-anti', 'hinge', 'cardio', 'core-extra'],
    },
    {
      title: 'Corpo inteiro B',
      emphasis: 'Pernas, postura e condicionamento',
      roles: ['push-h-alt', 'lunge', 'core-lateral', 'hinge', 'cardio', 'core-extra'],
    },
  ],
  3: [
    {
      title: 'Corpo inteiro · Empurrar',
      emphasis: 'Peito, ombros e estabilidade',
      roles: ['push-h', 'squat', 'core-anti', 'calf', 'cardio', 'core-extra'],
    },
    {
      title: 'Corpo inteiro · Pernas',
      emphasis: 'Pernas, glúteos e tronco',
      roles: ['lunge', 'push-h-alt', 'hinge', 'triceps', 'core-lateral', 'core-extra'],
    },
    {
      title: 'Corpo inteiro · Resistência',
      emphasis: 'Condicionamento e core',
      roles: ['squat', 'push-h', 'core-anti', 'cardio', 'hinge', 'core-extra'],
    },
  ],
  4: [
    {
      title: 'Superiores A',
      emphasis: 'Empurrar + core',
      roles: ['push-h', 'push-h-alt', 'push-v', 'triceps', 'core-anti', 'core-extra'],
    },
    {
      title: 'Inferiores A',
      emphasis: 'Pernas + glúteos',
      roles: ['squat', 'lunge', 'hinge', 'calf', 'core-lateral', 'core-extra'],
    },
    {
      title: 'Superiores B + Core',
      emphasis: 'Ombros, core e fôlego',
      roles: ['push-h', 'push-v', 'triceps', 'push-h-alt', 'core-extra', 'cardio'],
    },
    {
      title: 'Inferiores B + Condicionamento',
      emphasis: 'Pernas, glúteos e condicionamento',
      roles: ['squat', 'lunge', 'hinge', 'calf', 'cardio', 'core-extra'],
    },
  ],
  5: [
    {
      title: 'Empurrar A',
      emphasis: 'Peito, ombros e tríceps',
      roles: ['push-h', 'push-v', 'triceps', 'push-h-alt', 'core-anti', 'core-extra'],
    },
    {
      title: 'Pernas A',
      emphasis: 'Coxas, glúteos e panturrilhas',
      roles: ['squat', 'lunge', 'hinge', 'calf', 'core-lateral', 'core-extra'],
    },
    {
      title: 'Core + Cardio',
      emphasis: 'Estabilidade e condicionamento',
      roles: ['core-anti', 'core-extra', 'cardio', 'core-lateral', 'cardio', 'core-extra'],
    },
    {
      title: 'Empurrar B + Core',
      emphasis: 'Volume de empurrar e abdômen',
      roles: ['push-h-alt', 'push-v', 'triceps', 'push-h', 'core-extra', 'core-lateral'],
    },
    {
      title: 'Pernas B + Condicionamento',
      emphasis: 'Pernas, glúteos e fôlego',
      roles: ['squat', 'lunge', 'hinge', 'calf', 'cardio', 'core-extra'],
    },
  ],
  6: [
    {
      title: 'Empurrar A',
      emphasis: 'Peito, ombros e tríceps',
      roles: ['push-h', 'push-v', 'triceps', 'push-h-alt', 'core-anti', 'core-extra'],
    },
    {
      title: 'Pernas A',
      emphasis: 'Coxas, glúteos e panturrilhas',
      roles: ['squat', 'lunge', 'hinge', 'calf', 'core-lateral', 'core-extra'],
    },
    {
      title: 'Core + Cardio',
      emphasis: 'Estabilidade e condicionamento',
      roles: ['core-anti', 'core-extra', 'cardio', 'core-lateral', 'cardio', 'core-extra'],
    },
    {
      title: 'Empurrar B + Core',
      emphasis: 'Volume de empurrar e abdômen',
      roles: ['push-h-alt', 'push-v', 'triceps', 'push-h', 'core-extra', 'core-lateral'],
    },
    {
      title: 'Pernas B + Condicionamento',
      emphasis: 'Pernas, glúteos e fôlego',
      roles: ['squat', 'lunge', 'hinge', 'calf', 'cardio', 'core-extra'],
    },
    {
      title: 'Corpo inteiro & Mobilidade',
      emphasis: 'Movimento completo e mobilidade',
      roles: ['push-h-alt', 'lunge', 'hinge', 'cardio', 'core-extra', 'mobility-flow'],
    },
  ],
};

/** Dias padrão (0 = segunda) para cada frequência semanal. */
const DAYS_BY_FREQUENCY: Record<number, number[]> = {
  2: [0, 3],
  3: [0, 2, 4],
  4: [0, 1, 3, 5],
  5: [0, 1, 2, 4, 5],
  6: [0, 1, 2, 3, 4, 5],
};

export const MIN_TRAINING_DAYS = 2;
export const MAX_TRAINING_DAYS = 6;

export function defaultTrainingDays(perWeek: number): number[] {
  return [...(DAYS_BY_FREQUENCY[perWeek] ?? DAYS_BY_FREQUENCY[3])];
}

/** Dias escolhidos válidos (únicos, 0–6, ordenados, entre 2 e 6) ou null para usar o padrão. */
export function sanitizeTrainingDays(days: readonly number[] | undefined | null): number[] | null {
  if (!days) return null;
  const unique = Array.from(new Set(days.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))).sort((a, b) => a - b);
  return unique.length >= MIN_TRAINING_DAYS && unique.length <= MAX_TRAINING_DAYS ? unique : null;
}

const PUSH_LADDER = [
  'flexao-parede',
  'flexao-inclinada',
  'flexao-joelhos',
  'flexao',
  'flexao-diamante',
  'flexao-archer',
  'flexao-explosiva',
];

const REP_TARGETS: Record<Goal, { compound: [number, number]; core: [number, number]; cardio: [number, number] }> = {
  emagrecer: { compound: [10, 18], core: [12, 20], cardio: [10, 20] },
  hipertrofia: { compound: [8, 14], core: [10, 18], cardio: [8, 14] },
  forca: { compound: [5, 10], core: [6, 12], cardio: [6, 12] },
  resistencia: { compound: [12, 22], core: [15, 25], cardio: [12, 24] },
  habilidades: { compound: [6, 12], core: [8, 14], cardio: [6, 12] },
  saude: { compound: [8, 12], core: [8, 14], cardio: [8, 12] },
};

const HOLD_TARGETS: Record<Goal, [number, number]> = {
  emagrecer: [20, 40],
  hipertrofia: [20, 40],
  forca: [15, 35],
  resistencia: [30, 60],
  habilidades: [20, 50],
  saude: [15, 30],
};

const GOAL_CUES: Record<Goal, string> = {
  emagrecer: 'Mantenha o ritmo e descanse o mínimo para segurar o fôlego.',
  hipertrofia: 'Controle a descida e pare 1–2 repetições antes da falha.',
  forca: 'Desça em 3 segundos e suba com intenção. Pare se perder a técnica.',
  resistencia: 'Respire de forma constante e mantenha o ritmo até o fim da série.',
  habilidades: 'Qualidade acima de quantidade: cada repetição deve ser perfeita.',
  saude: 'Amplitude confortável, sem pressa. Respire e respeite seus limites.',
};

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

function nearest(value: number, options: number[]): number {
  return options.reduce((best, option) =>
    Math.abs(option - value) < Math.abs(best - value) ? option : best,
  );
}

function normalizeProfile(profile: Profile): Profile {
  const chosenDays = sanitizeTrainingDays(profile.trainingDays);
  const daysPerWeek = chosenDays ? chosenDays.length : nearest(clamp(profile.daysPerWeek, 2, 6), DAYS_OPTIONS);
  return {
    ...profile,
    name: profile.name.trim() || 'Atleta',
    age: clamp(Math.round(profile.age), 12, 90),
    heightCm: clamp(Math.round(profile.heightCm), 120, 230),
    weightKg: clamp(Math.round(profile.weightKg * 10) / 10, 30, 250),
    daysPerWeek,
    trainingDays: chosenDays ?? defaultTrainingDays(daysPerWeek),
    sessionMinutes: nearest(clamp(profile.sessionMinutes, 15, 60), MINUTES_OPTIONS),
    weeks: nearest(clamp(profile.weeks, 8, 24), WEEKS_OPTIONS),
    assessment: {
      pushups: clamp(Math.round(profile.assessment.pushups), 0, 200),
      squats: clamp(Math.round(profile.assessment.squats), 0, 300),
      plankSeconds: clamp(Math.round(profile.assessment.plankSeconds), 0, 600),
    },
  };
}

function allowed(ex: Exercise, profile: Profile): boolean {
  if (!ex.contraindications?.length) return true;
  return !ex.contraindications.some((c) => profile.limitations.includes(c));
}

function rotate<T>(arr: T[], n: number): T[] {
  if (!arr.length) return arr;
  const shift = ((n % arr.length) + arr.length) % arr.length;
  return arr.map((_, i) => arr[(i + shift) % arr.length]);
}

function buildPhases(weeks: number, deloadWeeks: number[]): PlanPhase[] {
  const split =
    weeks <= 8 ? [2, 3, 2, 1] : weeks <= 12 ? [3, 4, 4, 1] : weeks <= 16 ? [4, 5, 4, 3] : [5, 7, 7, 5];
  const names = ['Adaptação', 'Construção', 'Intensificação', 'Reta final'];
  const templates = [
    (a: number, b: number) =>
      `Semanas ${a}–${b}: foco em técnica, amplitudes completas e criação do hábito. O volume sobe aos poucos.`,
    (a: number, b: number) =>
      `Semanas ${a}–${b}: mais séries e repetições. Você consolida os movimentos e começa a buscar variações mais desafiadoras.`,
    (a: number, b: number) =>
      `Semanas ${a}–${b}: menor descanso, mais intensidade e exercícios avançados conforme sua evolução.`,
    (a: number, b: number) =>
      `Semanas ${a}–${b}: volume ajustado para chegar forte ao teste final e consolidar o que foi conquistado.`,
  ];
  const phases: PlanPhase[] = [];
  let start = 1;
  split.forEach((size, i) => {
    const end = Math.min(weeks, start + size - 1);
    let description = templates[i](start, end);
    const deloads = deloadWeeks.filter((w) => w >= start && w <= end);
    if (deloads.length) description += ` Semana(s) mais leve(s): ${deloads.join(', ')}.`;
    if (i === 3) description += ' O último treino é o Teste de Evolução.';
    phases.push({ name: names[i], startWeek: start, endWeek: end, description });
    start = end + 1;
  });
  return phases;
}

function deloadWeeksFor(weeks: number): number[] {
  if (weeks < 12) return [];
  if (weeks >= 24) return [Math.round(weeks / 2), Math.round((weeks * 3) / 4)];
  return [Math.round(weeks / 2)];
}

function pushIndexFor(profile: Profile, week: number): number {
  const p = profile.assessment.pushups;
  let idx = p <= 1 ? 0 : p <= 4 ? 1 : p <= 9 ? 2 : p <= 19 ? 3 : p <= 29 ? 4 : 5;
  if (profile.limitations.includes('ombros')) return 0;
  if (profile.limitations.includes('punhos')) idx = Math.min(idx, 1);
  if (profile.level === 'iniciante') idx = Math.min(idx, 3);
  const prog = profile.weeks > 1 ? (week - 1) / (profile.weeks - 1) : 1;
  let bump = 0;
  if (profile.goal === 'forca' || profile.goal === 'habilidades') bump = prog > 0.66 ? 2 : prog > 0.3 ? 1 : 0;
  else if (profile.goal === 'hipertrofia') bump = prog > 0.55 ? 1 : 0;
  else if (profile.goal === 'emagrecer' || profile.goal === 'resistencia') bump = prog > 0.7 ? 1 : 0;
  idx += bump;
  if (profile.limitations.includes('punhos')) idx = Math.min(idx, 1);
  if (profile.level === 'iniciante' && (profile.goal === 'saude' || profile.goal === 'emagrecer')) {
    idx = Math.min(idx, 2);
  }
  return clamp(idx, 0, 6);
}

function compoundPoolFor(profile: Profile, week: number, role: 'squat' | 'lunge' | 'hinge'): string[] {
  const prog = profile.weeks > 1 ? (week - 1) / (profile.weeks - 1) : 1;
  const noKnee = !profile.limitations.includes('joelhos');
  const careful = profile.goal === 'saude';
  if (role === 'squat') {
    let pool = ['agachamento', 'agachamento-sumo'];
    if (profile.level !== 'iniciante' && noKnee && !careful && prog > 0.35) pool.push('agachamento-com-salto');
    if (profile.level === 'avancado' && !careful) pool.push('agachamento-pistol');
    if (careful || profile.goal === 'resistencia') pool = ['agachamento', 'agachamento-sumo', ...pool.slice(2)];
    return pool;
  }
  if (role === 'lunge') {
    if (profile.level === 'avancado') return ['agachamento-bulgaro', 'afundo-alternado', 'afundo-reverso'];
    if (profile.level === 'intermediario') return ['afundo-alternado', 'afundo-reverso', 'agachamento-bulgaro'];
    return ['afundo-reverso', 'afundo-alternado'];
  }
  if (profile.level === 'iniciante') return ['ponte-gluteo'];
  if (profile.level === 'intermediario') {
    return careful ? ['ponte-gluteo', 'ponte-gluteo-unilateral'] : ['ponte-gluteo-unilateral', 'ponte-gluteo', 'bom-dia'];
  }
  return ['ponte-gluteo-unilateral', 'bom-dia', 'ponte-gluteo'];
}

function corePoolFor(profile: Profile): string[] {
  const base = ['dead-bug', 'bird-dog', 'crunch-abdominal', 'crunch-reverso', 'superman', 'toque-calcanhar'];
  const extra = ['elevacao-pernas', 'bicicleta', 'prancha-toque-ombro', 'abdominal-completo', 'tesoura'];
  if (profile.level === 'avancado') extra.push('canivete');
  if (profile.level === 'iniciante') {
    if (profile.goal === 'forca' || profile.goal === 'habilidades') return ['dead-bug', 'bird-dog', 'superman', 'crunch-abdominal', 'crunch-reverso', 'toque-calcanhar'];
    if (profile.goal === 'hipertrofia') return ['crunch-abdominal', 'crunch-reverso', 'toque-calcanhar', 'dead-bug', 'bird-dog', 'superman'];
    return base;
  }
  const all = levelCore(profile.level, [...base, ...extra]);
  if (profile.goal === 'forca' || profile.goal === 'habilidades') {
    return ['dead-bug', 'prancha-toque-ombro', 'bird-dog', 'superman', 'elevacao-pernas', 'crunch-reverso', 'bicicleta', 'crunch-abdominal', 'abdominal-completo', 'tesoura', 'canivete', 'toque-calcanhar'].filter((id) => all.includes(id));
  }
  if (profile.goal === 'hipertrofia') {
    return ['crunch-abdominal', 'bicicleta', 'elevacao-pernas', 'crunch-reverso', 'dead-bug', 'prancha-toque-ombro', 'bird-dog', 'superman', 'abdominal-completo', 'tesoura', 'canivete', 'toque-calcanhar'].filter((id) => all.includes(id));
  }
  if (profile.goal === 'saude') return ['dead-bug', 'bird-dog', 'superman', 'crunch-abdominal', 'crunch-reverso', 'bicicleta', 'elevacao-pernas', 'toque-calcanhar'].filter((id) => all.includes(id));
  return all;
}

function levelCore(level: Level, pool: string[]): string[] {
  if (level === 'iniciante') return pool.slice(0, 5);
  if (level === 'intermediario') return [...pool, 'hollow-hold'];
  return [...pool, 'hollow-hold'];
}

function cardioPoolFor(profile: Profile, week: number): string[] {
  const prog = profile.weeks > 1 ? (week - 1) / (profile.weeks - 1) : 1;
  let pool: string[];
  if (profile.level === 'iniciante') {
    pool = ['marcha-parada', 'polichinelo', 'burpee-sem-salto'];
    if (prog > 0.55) pool.push('minhoca');
  } else if (profile.level === 'intermediario') {
    pool = ['polichinelo', 'corrida-lugar', 'escalador', 'burpee-sem-salto', 'minhoca', 'marcha-parada'];
  } else {
    pool = ['escalador', 'burpee', 'corrida-lugar', 'polichinelo', 'urso-caminhada', 'minhoca'];
  }
  if (profile.goal === 'saude') {
    pool = ['marcha-parada', 'burpee-sem-salto', 'minhoca', ...(profile.level !== 'iniciante' ? ['polichinelo'] : [])];
  }
  return pool;
}

function initialSets(minutes: number, index: number): number {
  if (minutes <= 15) return 2;
  if (minutes <= 25) return index < 2 ? 3 : 2;
  if (minutes <= 35) return 3;
  if (minutes <= 45) return index < 3 ? 3 : 2;
  return index < 2 ? 4 : 3;
}

function restFor(ex: Exercise, role: Role, profile: Profile, index: number): number {
  if (ex.category === 'mobilidade') return 25;
  let base: number;
  switch (profile.goal) {
    case 'forca':
      base = 80;
      break;
    case 'hipertrofia':
      base = 65;
      break;
    case 'emagrecer':
      base = 40;
      break;
    case 'resistencia':
      base = 35;
      break;
    case 'habilidades':
      base = 65;
      break;
    default:
      base = 50;
  }
  if (ex.category === 'core') base -= 15;
  if (ex.category === 'cardio' || role === 'cardio') base = Math.min(base, 35);
  if (index === 0) base += 10;
  if (role === 'triceps' || role === 'calf') base -= 5;
  return clamp(Math.round(base / 5) * 5, 20, 100);
}

function prescribe(
  ex: Exercise,
  role: Role,
  profile: Profile,
  week: number,
  deload: boolean,
): { reps?: number; seconds?: number } {
  const progress = profile.weeks > 1 ? (week - 1) / (profile.weeks - 1) : 1;
  const levelF = profile.level === 'iniciante' ? 0.85 : profile.level === 'intermediario' ? 1 : 1.15;
  const deloadF = deload ? 0.85 : 1;

  if (ex.unit === 'seconds') {
    if (ex.category === 'mobilidade') return { seconds: role === 'mobility-flow' ? 30 : 25 };
    if (ex.id === 'marcha-parada') {
      return { seconds: round5((35 + 25 * progress) * deloadF) };
    }
    if (ex.id === 'escalador') return { seconds: round5((20 + 20 * progress) * levelF * deloadF) };
    if (ex.id === 'urso-caminhada') return { seconds: round5((15 + 15 * progress) * levelF * deloadF) };
    if (ex.id === 'agachamento-parede') return { seconds: round5((20 + 25 * progress) * levelF * deloadF) };
    if (ex.id === 'pike-isometrico') return { seconds: round5((15 + 30 * progress) * deloadF) };

    const [start, end] = HOLD_TARGETS[profile.goal];
    const factors: Record<string, number> = {
      'prancha-frontal': 1,
      'prancha-lateral': 0.8,
      'hollow-hold': 0.75,
      superman: 0.8,
      tesoura: 0.8,
    };
    const factor = factors[ex.id] ?? 1;
    const value = (start + (end - start) * progress) * levelF * factor * deloadF;
    return { seconds: round5(value) };
  }

  let range: [number, number];
  if (ex.category === 'cardio') range = REP_TARGETS[profile.goal].cardio;
  else if (ex.category === 'core') range = REP_TARGETS[profile.goal].core;
  else range = REP_TARGETS[profile.goal].compound;

  let factor = levelF;
  if (role === 'triceps' || role === 'calf') factor *= 0.85;
  if (role === 'core-extra') factor *= 1.05;
  if (ex.perSide) factor *= 0.85;
  if (profile.goal === 'forca' && (ex.id === 'flexao-explosiva' || ex.id === 'polichinelo' || ex.id === 'burpee')) {
    factor *= 1.25;
  }
  const raw = (range[0] + (range[1] - range[0]) * progress) * factor * deloadF;
  return { reps: Math.max(3, Math.round(raw)) };
}

function round5(value: number): number {
  return Math.max(10, Math.round(value / 5) * 5);
}

function pickWarmup(profile: Profile, week: number, variant: number): PlanItem[] {
  const pool = ['mobilidade-ombros', 'rotacao-quadril', 'gato-camelo', 'marcha-parada', 'mobilidade-tornozelo'];
  const allowedPool = rotate(
    pool.filter((id) => allowed(EXERCISE_MAP[id], profile)),
    week + variant,
  );
  return allowedPool.slice(0, 3).map((id) => ({
    exerciseId: id,
    block: 'aquecimento' as const,
    sets: 1,
    seconds: id === 'marcha-parada' ? 30 : 25,
    restSeconds: 8,
  }));
}

function pickCooldown(profile: Profile, week: number, variant: number, exclude: string[] = []): PlanItem[] {
  const pool = ['postura-crianca', 'rotacao-quadril', 'mobilidade-tornozelo', 'alongamento-cobra', 'gato-camelo'];
  const allowedPool = rotate(
    pool.filter((id) => allowed(EXERCISE_MAP[id], profile) && !exclude.includes(id)),
    week + variant + 2,
  );
  return allowedPool.slice(0, 2).map((id) => ({
    exerciseId: id,
    block: 'finalizacao' as const,
    sets: 1,
    seconds: 25,
    restSeconds: 5,
  }));
}

function estimateSeconds(items: PlanItem[]): number {
  let total = 0;
  items.forEach((item, index) => {
    const ex = EXERCISE_MAP[item.exerciseId];
    const work = ex.unit === 'seconds' ? item.seconds ?? 30 : (item.reps ?? 8) * (ex.category === 'cardio' ? 2.2 : 3.1);
    const rests = Math.max(0, item.sets - 1) + (index < items.length - 1 ? 1 : 0);
    total += item.sets * work + rests * item.restSeconds + 4;
  });
  return total;
}

function tuneSets(items: PlanItem[], targetSeconds: number, deload: boolean, isTest: boolean): void {
  if (isTest) return;
  const isTestItem = (item: PlanItem) => item.note?.startsWith('Teste') ?? false;
  const principals = () => items.filter((i) => i.block === 'principal' && !isTestItem(i));
  let guard = 0;
  while (estimateSeconds(items) > targetSeconds * 1.05 && guard < 40) {
    guard += 1;
    const candidates = [...principals()].reverse().filter((i) => i.sets > 1);
    if (candidates.length) {
      candidates[0].sets -= 1;
      continue;
    }
    const last = [...principals()].reverse()[0];
    if (last && principals().length > 2) items.splice(items.indexOf(last), 1);
    else break;
  }
  if (deload) return;
  const maxSets = 4;
  guard = 0;
  while (estimateSeconds(items) < targetSeconds * 0.9 && guard < 50) {
    guard += 1;
    const pool = principals().filter((i) => i.sets < maxSets);
    if (!pool.length) break;
    const target = pool[guard % pool.length];
    const before = estimateSeconds(items);
    target.sets += 1;
    const after = estimateSeconds(items);
    if (after > targetSeconds * 1.06 && before >= targetSeconds * 0.8) {
      target.sets -= 1;
      if (pool.every((p) => p.sets >= maxSets)) break;
    }
  }
}

function rolesForDay(profile: Profile, baseRoles: Role[]): Role[] {
  const roles = [...baseRoles];
  const isMobilityDay = baseRoles.includes('mobility-flow');
  const upperCount = baseRoles.filter((r) => r === 'push-h' || r === 'push-h-alt' || r === 'push-v' || r === 'triceps').length;
  const lowerCount = baseRoles.filter((r) => r === 'squat' || r === 'lunge' || r === 'hinge').length;
  const isLowerDay = lowerCount >= 3;
  const isUpperDay = upperCount >= 3 && lowerCount <= 1;

  if (profile.goal === 'emagrecer' || profile.goal === 'resistencia') {
    if (roles.filter((r) => r === 'cardio').length < 2) {
      roles.splice(Math.min(4, roles.length), 0, 'cardio');
    }
  }
  if (profile.goal === 'habilidades' && !isMobilityDay && !roles.includes('push-v') && !isLowerDay) {
    roles.splice(Math.min(2, roles.length), 0, 'push-v');
  }

  let extra: Role | null = null;
  if (profile.focus === 'superiores') {
    extra = isLowerDay || upperCount < 3 ? 'push-h-alt' : 'core-extra';
  } else if (profile.focus === 'inferiores') {
    extra = isUpperDay || lowerCount < 2 ? 'lunge' : 'calf';
  } else if (profile.focus === 'core') {
    extra = 'core-extra';
  } else if (isMobilityDay) {
    extra = null;
  }

  if (extra) roles.splice(Math.min(3, roles.length), 0, extra);
  return roles;
}

function mainLimitFor(minutes: number): number {
  if (minutes <= 15) return 3;
  if (minutes <= 25) return 4;
  if (minutes <= 35) return 5;
  if (minutes <= 45) return 6;
  return 7;
}

interface ResolveCtx {
  profile: Profile;
  week: number;
  variant: number;
  progress: number;
  pushIdx: number;
  used: Set<string>;
  counter: number;
  extraCounter: number;
  cardioCounter: number;
}

function resolveRole(role: Role, ctx: ResolveCtx): string | null {
  const { profile, week, variant, progress, pushIdx, used } = ctx;
  ctx.counter += 1;
  const pick = (candidates: string[]): string | null => {
    for (const id of candidates) {
      const ex = EXERCISE_MAP[id];
      if (ex && allowed(ex, profile) && !used.has(id)) {
        used.add(id);
        return id;
      }
    }
    return null;
  };
  const rotatedPick = (candidates: string[], salt: number) => pick(rotate(candidates, week + variant + salt));

  switch (role) {
    case 'push-h':
      return rotatedPick([PUSH_LADDER[pushIdx]], 0);
    case 'push-h-alt': {
      const altIdx = pushIdx === 0 ? 1 : pushIdx - 1;
      const candidates = [PUSH_LADDER[altIdx], PUSH_LADDER[Math.max(0, altIdx - 1)], PUSH_LADDER[0]];
      return pick(candidates);
    }
    case 'push-v': {
      if (pushIdx < 3) return null;
      const pikeHoldOk = pushIdx >= 4 && progress > 0.2;
      const elevatedOk = pushIdx >= 5 && progress > 0.4;
      const base = ['flexao-pike'];
      if (pikeHoldOk) base.unshift('pike-isometrico');
      if (elevatedOk) base.push('pike-pes-elevados');
      return pick(rotate(base, week));
    }
    case 'triceps': {
      if (pushIdx < 3) return null;
      let base: string[];
      if (pushIdx >= 5) base = ['flexao-diamante', 'flexao-explosiva', 'flexao'];
      else if (pushIdx === 4) base = ['flexao-diamante', 'flexao', 'flexao-joelhos'];
      else base = ['flexao-diamante', 'flexao-joelhos'];
      return pick(base);
    }
    case 'squat':
      return rotatedPick(compoundPoolFor(profile, week, 'squat'), 1);
    case 'lunge':
      return rotatedPick(compoundPoolFor(profile, week, 'lunge'), 2);
    case 'hinge':
      return rotatedPick(compoundPoolFor(profile, week, 'hinge'), 3);
    case 'calf':
      return pick(['elevacao-panturrilha']);
    case 'core-anti': {
      const hollowOk = profile.level !== 'iniciante' && profile.assessment.plankSeconds >= 25;
      const base = hollowOk
        ? profile.goal === 'forca' || profile.goal === 'habilidades'
          ? ['hollow-hold', 'prancha-frontal']
          : ['prancha-frontal', 'hollow-hold']
        : ['prancha-frontal'];
      return pick(rotate(base, week + variant));
    }
    case 'core-lateral':
      return pick(['prancha-lateral']);
    case 'core-extra': {
      ctx.extraCounter += 1;
      return rotatedPick(corePoolFor(profile), ctx.extraCounter * 2 + variant);
    }
    case 'cardio': {
      ctx.cardioCounter += 1;
      const chosen = rotatedPick(cardioPoolFor(profile, week), ctx.cardioCounter * 3 + variant * 2);
      return chosen ?? pick(['marcha-parada']);
    }
    case 'mobility-flow':
      return rotatedPick(['gato-camelo', 'rotacao-quadril', 'mobilidade-ombros', 'postura-crianca'], 2);
    default:
      return null;
  }
}

function buildTestItems(profile: Profile, pushIdx: number): PlanItem[] {
  const pushId = PUSH_LADDER[Math.min(pushIdx, 5)];
  const a = profile.assessment;
  const pushTarget =
    pushIdx >= 4
      ? clamp(Math.round(a.pushups * 0.45) + 2, 6, 15)
      : pushIdx === 3
        ? clamp(a.pushups + 3, 8, 25)
        : pushIdx === 2
          ? clamp(a.pushups + 3, 5, 15)
          : clamp(a.pushups + 4, 8, 18);
  const squatTarget = clamp(a.squats + 5, 8, 40);
  const plankTarget = clamp(Math.round((a.plankSeconds + 15) / 5) * 5, 20, 180);
  return [
    {
      exerciseId: pushId,
      block: 'principal',
      sets: 1,
      reps: pushTarget,
      restSeconds: 75,
      perSide: EXERCISE_MAP[pushId].perSide,
      note: `Teste de flexões: máxima qualidade. Sua autoavaliação inicial foi ${a.pushups} repetições.`,
    },
    {
      exerciseId: 'agachamento',
      block: 'principal',
      sets: 1,
      reps: squatTarget,
      restSeconds: 75,
      note: `Teste de agachamentos: ritmo constante. Sua autoavaliação inicial foi ${a.squats} repetições.`,
    },
    {
      exerciseId: 'prancha-frontal',
      block: 'principal',
      sets: 1,
      seconds: plankTarget,
      restSeconds: 75,
      note: `Teste de prancha: segure firme. Sua autoavaliação inicial foi ${a.plankSeconds} segundos.`,
    },
  ];
}

const BAND_IDS = [
  'caminhada-lateral-elastico',
  'agachamento-elastico',
  'ponte-gluteo-elastico',
  'abducao-elastico',
  'coice-elastico',
  'abertura-elastico',
];

const BACKPACK_IDS = [
  'agachamento-mochila',
  'remada-mochila',
  'stiff-mochila',
  'desenvolvimento-mochila',
  'rosca-mochila',
  'giro-russo-mochila',
];

/**
 * Liga ou desliga os itens extras com equipamento (elástico, mochila): dois de cada por treino pendente, sem tirar nenhum do plano.
 * Treinos em `keep` (feitos ou em andamento) e o teste final ficam como estão.
 */
export function withExtras(plan: Plan, use: { band?: boolean; backpack?: boolean }, keep: ReadonlySet<string> = new Set()): Plan {
  const sessions = plan.sessions.map((session, index) => {
    if (session.isTest || keep.has(session.id)) return session;
    const items = session.items.filter((i) => ![...BAND_IDS, ...BACKPACK_IDS].includes(i.exerciseId));
    for (const ids of [use.band ? BAND_IDS : [], use.backpack ? BACKPACK_IDS : []]) {
      const pool = ids.filter((id) => allowed(EXERCISE_MAP[id], plan.profile));
      const extras: PlanItem[] = rotate(pool, index * 2)
        .slice(0, 2)
        .map((id) => ({
          exerciseId: id,
          block: 'principal',
          sets: session.isDeload ? 1 : 2,
          reps: EXERCISE_MAP[id].perSide ? 10 : 12,
          restSeconds: 30,
          perSide: EXERCISE_MAP[id].perSide,
        }));
      const end = items.findIndex((i) => i.block === 'finalizacao');
      items.splice(end < 0 ? items.length : end, 0, ...extras);
    }
    return { ...session, items, estimatedMinutes: Math.max(5, Math.round(estimateSeconds(items) / 60)) };
  });
  const totalMinutes = sessions.reduce((sum, s) => sum + s.estimatedMinutes, 0);
  return { ...plan, sessions, summary: { ...plan.summary, totalMinutes } };
}

export function generatePlan(input: Profile, now: Date = new Date()): Plan {
  const profile = normalizeProfile(input);
  const weeks = profile.weeks;
  const deloadWeeks = deloadWeeksFor(weeks);
  const trainingDays = profile.trainingDays ?? defaultTrainingDays(profile.daysPerWeek);
  const split = SPLITS[profile.daysPerWeek];
  const maxMain = mainLimitFor(profile.sessionMinutes);
  const targetSeconds = profile.sessionMinutes * 60;
  const fallbackRoles: Role[] = ['core-extra', 'calf', 'hinge', 'push-h-alt', 'cardio'];
  const sessions: PlanSession[] = [];
  const planKey = `p${now.getTime().toString(36)}`;

  for (let week = 1; week <= weeks; week += 1) {
    const deload = deloadWeeks.includes(week);
    const pushIdx = pushIndexFor(profile, week);
    const progress = weeks > 1 ? (week - 1) / (weeks - 1) : 1;

    trainingDays.forEach((dayIndex, dayPos) => {
      const template = split[dayPos % split.length];
      const isTest = week === weeks && dayPos === trainingDays.length - 1;
      const variant = (week * 7 + dayPos * 5) % 13;
      const warmup = pickWarmup(profile, week, variant + dayPos);
      const cooldown = pickCooldown(
        profile,
        week,
        variant + dayPos,
        warmup.map((i) => i.exerciseId),
      );
      const items: PlanItem[] = [...warmup];

      if (isTest) {
        const reserved = new Set([...warmup, ...cooldown].map((i) => i.exerciseId));
        const testItems = buildTestItems(profile, pushIdx).filter((i) => !reserved.has(i.exerciseId));
        items.push(...testItems);
      } else {
        const ctx: ResolveCtx = {
          profile,
          week,
          variant,
          progress,
          pushIdx,
          used: new Set<string>([...warmup, ...cooldown].map((i) => i.exerciseId)),
          counter: 0,
          extraCounter: 0,
          cardioCounter: 0,
        };
        const roles = rolesForDay(profile, template.roles);
        const principals: PlanItem[] = [];
        for (const role of roles) {
          if (principals.length >= maxMain) break;
          const id = resolveRole(role, ctx);
          if (!id) continue;
          const ex = EXERCISE_MAP[id];
          const sets = deload
            ? Math.max(1, initialSets(profile.sessionMinutes, principals.length) - 1)
            : initialSets(profile.sessionMinutes, principals.length);
          principals.push({
            exerciseId: id,
            block: 'principal',
            sets,
            ...prescribe(ex, role, profile, week, deload),
            restSeconds: restFor(ex, role, profile, principals.length),
            perSide: ex.perSide,
            note: principals.length === 0 ? GOAL_CUES[profile.goal] : undefined,
          });
        }
        let fallbackIdx = 0;
        while (principals.length < Math.min(3, maxMain) && fallbackIdx < fallbackRoles.length) {
          const id = resolveRole(fallbackRoles[fallbackIdx], ctx);
          fallbackIdx += 1;
          if (!id) continue;
          const ex = EXERCISE_MAP[id];
          principals.push({
            exerciseId: id,
            block: 'principal',
            sets: deload ? 1 : 2,
            ...prescribe(ex, fallbackRoles[Math.max(0, fallbackIdx - 1)], profile, week, deload),
            restSeconds: restFor(ex, 'core-extra', profile, principals.length),
            perSide: ex.perSide,
          });
        }
        items.push(...principals);
      }

      items.push(...cooldown);
      tuneSets(items, targetSeconds, deload, isTest);
      // Em testes, remove itens de mobilidade extras se passar muito do tempo? Teste é curto por natureza.
      const estimatedMinutes = Math.max(5, Math.round(estimateSeconds(items) / 60));

      sessions.push({
        id: `${planKey}-w${week}d${dayIndex}`,
        week,
        dayIndex,
        title: isTest ? 'Teste de evolução' : template.title,
        emphasis: isTest ? 'Compare com o seu ponto de partida' : template.emphasis,
        estimatedMinutes,
        intensity: isTest ? 3 : deload ? 1 : dayPos === 0 ? 2 : 3,
        items,
        isDeload: deload,
        isTest,
      });
    });
  }

  const totalMinutes = sessions.reduce((sum, s) => sum + s.estimatedMinutes, 0);
  const weeksWithSessions = Array.from(new Set(sessions.map((s) => s.week))).length;
  const { value: bmi, label: bmiLabel } = bmiFor(profile.weightKg, profile.heightCm);

  return {
    version: 1,
    createdAt: now.toISOString(),
    profile,
    bmi,
    bmiLabel,
    phases: buildPhases(weeks, deloadWeeks),
    sessions,
    trainingDays,
    summary: {
      goalLabel: GOAL_LABELS[profile.goal],
      outcome: GOAL_OUTCOMES[profile.goal],
      weeklyVolumeLabel: `${profile.daysPerWeek} treinos • ~${Math.round(totalMinutes / weeksWithSessions)} min/semana`,
      totalSessions: sessions.length,
      totalMinutes,
      focusNote: FOCUS_DESCRIPTIONS[profile.focus],
      deloadWeeks,
    },
  };
}

export function getPhaseForWeek(plan: Plan, week: number): PlanPhase {
  return plan.phases.find((p) => week >= p.startWeek && week <= p.endWeek) ?? plan.phases[plan.phases.length - 1];
}

export function getNextSession(plan: Plan, logs: { sessionId: string }[]): PlanSession | null {
  const done = new Set(logs.map((l) => l.sessionId));
  return plan.sessions.find((s) => !done.has(s.id)) ?? null;
}
