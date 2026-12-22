export type Sex = 'feminino' | 'masculino' | 'outro';
export type Goal = 'emagrecer' | 'hipertrofia' | 'forca' | 'resistencia' | 'habilidades' | 'saude';
export type Level = 'iniciante' | 'intermediario' | 'avancado';
export type FocusArea = 'corpo-inteiro' | 'superiores' | 'inferiores' | 'core';
export type Limitation = 'joelhos' | 'ombros' | 'lombar' | 'punhos';
export type ExerciseCategory =
  | 'empurrar'
  | 'puxar'
  | 'pernas'
  | 'core'
  | 'cardio'
  | 'mobilidade';
export type Unit = 'reps' | 'seconds';
export type Difficulty = 'leve' | 'na-medida' | 'pesado';
export type Block = 'aquecimento' | 'principal' | 'finalizacao';

export interface Assessment {
  pushups: number;
  squats: number;
  plankSeconds: number;
}

export interface Profile {
  name: string;
  sex: Sex;
  age: number;
  heightCm: number;
  weightKg: number;
  level: Level;
  goal: Goal;
  focus: FocusArea;
  daysPerWeek: number;
  /** Dias da semana escolhidos para treinar (0 = segunda ... 6 = domingo). Vazio = padrão da frequência. */
  trainingDays?: number[];
  sessionMinutes: number;
  weeks: number;
  limitations: Limitation[];
  assessment: Assessment;
}

export interface PlanItem {
  exerciseId: string;
  block: Block;
  sets: number;
  reps?: number;
  seconds?: number;
  restSeconds: number;
  perSide?: boolean;
  note?: string;
}

export interface PlanSession {
  id: string;
  week: number;
  dayIndex: number; // 0 = segunda ... 6 = domingo
  title: string;
  emphasis: string;
  estimatedMinutes: number;
  intensity: 1 | 2 | 3;
  items: PlanItem[];
  isDeload?: boolean;
  isTest?: boolean;
}

export interface PlanPhase {
  name: string;
  startWeek: number;
  endWeek: number;
  description: string;
}

export interface PlanSummary {
  goalLabel: string;
  outcome: string;
  weeklyVolumeLabel: string;
  totalSessions: number;
  totalMinutes: number;
  focusNote: string;
  deloadWeeks: number[];
}

export interface Plan {
  version: 1;
  createdAt: string;
  profile: Profile;
  bmi: number;
  bmiLabel: string;
  phases: PlanPhase[];
  sessions: PlanSession[];
  trainingDays: number[];
  summary: PlanSummary;
}

export interface PerformedSet {
  reps?: number;
  seconds?: number;
}

export interface ExerciseLog {
  exerciseId: string;
  sets: PerformedSet[];
}

export interface WorkoutLog {
  id: string;
  sessionId: string;
  week: number;
  dayIndex: number;
  title: string;
  completedAt: string;
  durationSeconds: number;
  exercises: ExerciseLog[];
  difficulty: Difficulty;
  xp: number;
  estimatedCalories: number;
  note?: string;
}

export interface WeightEntry {
  id: string;
  date: string;
  kg: number;
}

export interface DoneSet {
  exerciseId: string;
  reps?: number;
  seconds?: number;
}

export interface ActiveWorkout {
  sessionId: string;
  startedAt: number;
  elapsedSeconds: number;
  itemIndex: number;
  setsDone: DoneSet[];
  passed: number[];
  /** True depois de salvar: mantém a tela de celebração até o usuário sair. */
  saved?: boolean;
}

export interface Settings {
  sound: boolean;
  haptics: boolean;
  reducedMotion: boolean;
  remindersEnabled: boolean;
  reminderTime: string; // HH:mm
  theme: 'dark' | 'light';
  autoAdvance: boolean;
  /** Inclui exercícios extras com elástico (mini band) nos treinos. */
  band?: boolean;
  /** Inclui exercícios extras com mochila carregada de livros. */
  backpack?: boolean;
}

export interface AppData {
  profile: Profile | null;
  plan: Plan | null;
  logs: WorkoutLog[];
  weights: WeightEntry[];
  settings: Settings;
  activeWorkout: ActiveWorkout | null;
}
