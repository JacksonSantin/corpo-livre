import type { Difficulty, FocusArea, Goal, Level, Limitation, Sex } from '../types';

export const GOAL_OPTIONS: { id: Goal; label: string; tagline: string }[] = [
  { id: 'emagrecer', label: 'Emagrecer', tagline: 'Queimar gordura e ganhar fôlego' },
  { id: 'hipertrofia', label: 'Ganhar músculos', tagline: 'Definição e força com volume' },
  { id: 'forca', label: 'Ganhar força', tagline: 'Dominar movimentos difíceis' },
  { id: 'resistencia', label: 'Resistência', tagline: 'Aguentar mais tempo e recuperar rápido' },
  { id: 'habilidades', label: 'Habilidades', tagline: 'Rumo ao pistol e ao controle do corpo' },
  { id: 'saude', label: 'Saúde & postura', tagline: 'Movimento diário e corpo mais leve' },
];

export const GOAL_LABELS: Record<Goal, string> = Object.fromEntries(
  GOAL_OPTIONS.map((g) => [g.id, g.label]),
) as Record<Goal, string>;

export const GOAL_OUTCOMES: Record<Goal, string> = {
  emagrecer:
    'Mais gasto calórico, fôlego de sobra e uma rotina que acelera o metabolismo sem equipamentos.',
  hipertrofia:
    'Estímulo de volume progressivo para construir músculos e definição usando só o peso do corpo.',
  forca:
    'Progressão de dificuldade com repetições controladas para dominar variações cada vez mais desafiadoras.',
  resistencia:
    'Circuitos com descansos curtos e mais repetições para aumentar fôlego, recuperação e capacidade de sustentar o esforço.',
  habilidades:
    'Base de força, mobilidade e controle corporal para evoluir para hollow hold, flexões avançadas e pistol squat.',
  saude:
    'Força funcional com foco em postura, mobilidade e consistência para você se movimentar melhor todos os dias.',
};

export const LEVEL_LABELS: Record<Level, string> = {
  iniciante: 'Iniciante',
  intermediario: 'Intermediário',
  avancado: 'Avançado',
};

export const LEVEL_DESCRIPTIONS: Record<Level, string> = {
  iniciante: 'Estou começando agora ou treino de vez em quando',
  intermediario: 'Treino com alguma regularidade e conheço os movimentos básicos',
  avancado: 'Treino forte há mais de 6 meses e domino variações difíceis',
};

export const FOCUS_LABELS: Record<FocusArea, string> = {
  'corpo-inteiro': 'Corpo inteiro',
  superiores: 'Membros superiores',
  inferiores: 'Membros inferiores',
  core: 'Core & abdômen',
};

export const FOCUS_DESCRIPTIONS: Record<FocusArea, string> = {
  'corpo-inteiro': 'Equilíbrio entre empurrar, pernas, core e condicionamento',
  superiores: 'Mais volume para peito, ombros, tríceps e estabilidade do tronco',
  inferiores: 'Mais ênfase em coxas, glúteos, panturrilhas e mobilidade de quadril',
  core: 'Mais trabalho de abdômen, oblíquos e estabilidade lombar',
};

export const SEX_LABELS: Record<Sex, string> = {
  feminino: 'Feminino',
  masculino: 'Masculino',
  outro: 'Prefiro não informar',
};

export const LIMITATION_OPTIONS: { id: Limitation; label: string; description: string }[] = [
  { id: 'joelhos', label: 'Joelhos', description: 'Evitamos saltos e exercícios de alto impacto' },
  { id: 'ombros', label: 'Ombros', description: 'Reduzimos apoios invertidos e variações exigentes' },
  { id: 'lombar', label: 'Lombar', description: 'Trocamos flexões de quadril e extensões por opções mais seguras' },
  { id: 'punhos', label: 'Punhos', description: 'Priorizamos apoios em antebraço e reduzimos carga nos punhos' },
];

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  leve: 'Foi leve',
  'na-medida': 'Na medida',
  pesado: 'Foi pesado',
};

export const WEEKDAYS_SHORT = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
export const WEEKDAYS_LONG = [
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
  'Domingo',
];

export const WEEKS_OPTIONS = [8, 12, 16, 24];
export const DAYS_OPTIONS = [2, 3, 4, 5, 6];
export const MINUTES_OPTIONS = [15, 25, 35, 45, 60];

export const TIPS = [
  'Consistência vence intensidade: três treinos bem-feitos por semana já mudam seu corpo.',
  'A técnica vem antes do número: uma repetição completa vale mais que três pela metade.',
  'Se uma variação estiver fácil demais, capriche na descida lenta antes de partir para a próxima.',
  'Durma bem e beba água: o músculo cresce no descanso, não só durante o treino.',
  'Sentiu dor aguda ou tontura? Pare a série e respeite seu corpo. Isso vale mais que qualquer plano.',
  'Aquecimento não é opcional: ele prepara articulações e melhora seu desempenho.',
  'Respire: expire na fase de esforço e inspire na volta.',
  'Faltou tempo? Faça a versão curta, mas não quebre a sequência.',
];

export function bmiFor(weightKg: number, heightCm: number): { value: number; label: string } {
  const h = Math.max(1, heightCm) / 100;
  const value = Math.round((weightKg / (h * h)) * 10) / 10;
  let label = 'Peso saudável';
  if (value < 18.5) label = 'Abaixo do peso';
  else if (value >= 30) label = 'Obesidade';
  else if (value >= 25) label = 'Sobrepeso';
  return { value, label };
}

export function formatMinutes(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = Math.floor(totalSeconds % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function formatDuration(totalSeconds: number): string {
  if (totalSeconds < 60) return `${Math.round(totalSeconds)}s`;
  const m = Math.round(totalSeconds / 60);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  return `${h}h ${String(m % 60).padStart(2, '0')}min`;
}

export function dateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
    date.getDate(),
  ).padStart(2, '0')}`;
}

export function startOfWeek(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  const day = (d.getDay() + 6) % 7; // segunda = 0
  d.setDate(d.getDate() - day);
  return d;
}

export function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

export function formatDateShort(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
}

export function formatDateLong(date: Date): string {
  return date.toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
}
