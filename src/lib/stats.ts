import { EXERCISE_MAP } from '../data/exercises';
import type { Exercise } from '../data/exercises';
import type { Plan, PlanItem, Profile, WorkoutLog } from '../types';
import { addDays, dateKey } from './labels';

export interface LevelInfo {
  level: number;
  title: string;
  xp: number;
  currentLevelXp: number;
  nextLevelXp: number;
  progress: number;
}

const LEVEL_TITLES = [
  'Primeiro passo',
  'Em movimento',
  'Constância',
  'Corpo forte',
  'Atleta do peso',
  'Mestre do corpo',
  'Lenda da calistenia',
];

export function xpForLevel(level: number): number {
  return (100 * (level - 1) * level) / 2;
}

export function levelInfo(xp: number): LevelInfo {
  let level = 1;
  while (level < 20 && xp >= xpForLevel(level + 1)) level += 1;
  const currentLevelXp = xpForLevel(level);
  const nextLevelXp = xpForLevel(level + 1);
  const span = Math.max(1, nextLevelXp - currentLevelXp);
  return {
    level,
    title: LEVEL_TITLES[Math.min(level - 1, LEVEL_TITLES.length - 1)],
    xp,
    currentLevelXp,
    nextLevelXp,
    progress: Math.min(1, Math.max(0, (xp - currentLevelXp) / span)),
  };
}

export function estimateCalories(ex: Exercise, item: PlanItem, weightKg: number): number {
  const workSeconds =
    ex.unit === 'seconds' ? (item.seconds ?? 30) : (item.reps ?? 8) * (ex.category === 'cardio' ? 2.2 : 3.1);
  const minutes = (item.sets * workSeconds + Math.max(0, item.sets - 1) * item.restSeconds * 0.5) / 60;
  return Math.round((ex.met * 3.5 * weightKg) / 200 * minutes);
}

export function workoutCalories(plan: Plan, sessionId: string, completedExercises: { exerciseId: string; sets: unknown[] }[], weightKg: number): number {
  const session = plan.sessions.find((s) => s.id === sessionId);
  if (!session) return 0;
  let total = 0;
  for (const done of completedExercises) {
    const item = session.items.find((i) => i.exerciseId === done.exerciseId);
    const ex = EXERCISE_MAP[done.exerciseId];
    if (!item || !ex) continue;
    const ratio = Math.min(1, done.sets.length / Math.max(1, item.sets));
    total += estimateCalories(ex, { ...item, sets: item.sets * ratio }, weightKg);
  }
  return Math.round(total);
}

export function workoutXp(completedSets: number, difficulty: string): number {
  const base = 50 + completedSets * 4;
  const bonus = difficulty === 'pesado' ? 10 : difficulty === 'leve' ? 0 : 5;
  return base + bonus;
}

export function weeklyXp(logs: WorkoutLog[]): number {
  const today = new Date();
  const weekAgo = addDays(today, -6);
  weekAgo.setHours(0, 0, 0, 0);
  return logs
    .filter((l) => new Date(l.completedAt) >= weekAgo)
    .reduce((sum, l) => sum + l.xp, 0);
}

export interface StreakInfo {
  current: number;
  best: number;
  trainedToday: boolean;
}

export function streakInfo(logs: WorkoutLog[], now: Date = new Date()): StreakInfo {
  const days = Array.from(new Set(logs.map((l) => dateKey(new Date(l.completedAt))))).sort();
  if (!days.length) return { current: 0, best: 0, trainedToday: false };
  const set = new Set(days);
  const today = dateKey(now);
  const yesterday = dateKey(addDays(now, -1));
  const trainedToday = set.has(today);
  let current = 0;
  let cursor = trainedToday ? new Date(now) : set.has(yesterday) ? addDays(now, -1) : null;
  while (cursor && set.has(dateKey(cursor))) {
    current += 1;
    cursor = addDays(cursor, -1);
  }
  let best = 0;
  let run = 0;
  let prev: Date | null = null;
  for (const day of days) {
    const d = new Date(`${day}T12:00:00`);
    if (prev && dateKey(addDays(prev, 1)) === day) run += 1;
    else run = 1;
    best = Math.max(best, run);
    prev = d;
  }
  return { current, best, trainedToday };
}

export interface PersonalRecord {
  exerciseId: string;
  unit: 'reps' | 'seconds';
  best: number;
  date: string;
}

export function personalRecords(logs: WorkoutLog[]): PersonalRecord[] {
  const best = new Map<string, PersonalRecord>();
  for (const log of logs) {
    for (const exerciseLog of log.exercises) {
      const ex = EXERCISE_MAP[exerciseLog.exerciseId];
      if (!ex) continue;
      for (const set of exerciseLog.sets) {
        const value = ex.unit === 'reps' ? set.reps ?? 0 : set.seconds ?? 0;
        if (value <= 0) continue;
        const current = best.get(ex.id);
        if (!current || value > current.best) {
          best.set(ex.id, {
            exerciseId: ex.id,
            unit: ex.unit,
            best: value,
            date: log.completedAt,
          });
        }
      }
    }
  }
  return Array.from(best.values()).sort((a, b) => b.best - a.best);
}

export interface WeekActivity {
  dayIndex: number;
  label: string;
  trained: boolean;
  minutes: number;
}

export function weekActivity(logs: WorkoutLog[], now: Date = new Date()): WeekActivity[] {
  const labels = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
  const monday = new Date(now);
  monday.setHours(0, 0, 0, 0);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  return labels.map((label, i) => {
    const key = dateKey(addDays(monday, i));
    const dayLogs = logs.filter((l) => dateKey(new Date(l.completedAt)) === key);
    return {
      dayIndex: i,
      label,
      trained: dayLogs.length > 0,
      minutes: Math.round(dayLogs.reduce((sum, l) => sum + l.durationSeconds / 60, 0)),
    };
  });
}

export function lastNDays(logs: WorkoutLog[], days: number, now: Date = new Date()): { key: string; label: string; trained: boolean }[] {
  return Array.from({ length: days }, (_, i) => {
    const d = addDays(now, -(days - 1 - i));
    const key = dateKey(d);
    return {
      key,
      label: d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }),
      trained: logs.some((l) => dateKey(new Date(l.completedAt)) === key),
    };
  });
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: 'footprints' | 'flame' | 'calendar' | 'trophy' | 'clock' | 'compass' | 'scale' | 'star';
  unlocked: boolean;
  progress: number;
}

export function achievements(logs: WorkoutLog[], weightsCount: number): Achievement[] {
  const streak = streakInfo(logs);
  const totalMinutes = Math.round(logs.reduce((s, l) => s + l.durationSeconds / 60, 0));
  const uniqueExercises = new Set(logs.flatMap((l) => l.exercises.map((e) => e.exerciseId))).size;
  const make = (
    id: string,
    title: string,
    description: string,
    icon: Achievement['icon'],
    value: number,
    target: number,
  ): Achievement => ({
    id,
    title,
    description,
    icon,
    unlocked: value >= target,
    progress: Math.min(1, value / target),
  });
  return [
    make('first', 'Primeiro passo', 'Conclua seu primeiro treino', 'footprints', logs.length, 1),
    make('streak3', 'Em chamas', 'Treine 3 dias seguidos', 'flame', streak.best, 3),
    make('streak7', 'Semana completa', 'Treine 7 dias seguidos', 'calendar', streak.best, 7),
    make('ten', 'Dezena forte', 'Conclua 10 treinos', 'trophy', logs.length, 10),
    make('minutes300', '300 minutos', 'Acumule 300 minutos de treino', 'clock', totalMinutes, 300),
    make('explorer', 'Explorador', 'Pratique 10 exercícios diferentes', 'compass', uniqueExercises, 10),
    make('scale', 'Peso em dia', 'Registre seu peso 3 vezes', 'scale', weightsCount, 3),
    make('streak30', 'Mês de fogo', 'Treine 30 dias seguidos', 'star', streak.best, 30),
  ];
}

export function bmiAdvice(profile: Profile, bmi: number): string {
  if (profile.goal === 'emagrecer') {
    return 'Combine o plano com caminhadas diárias e uma alimentação equilibrada. O treino constrói músculo enquanto você melhora o condicionamento.';
  }
  if (bmi < 18.5) {
    return 'Seu IMC indica peso abaixo da faixa saudável. Priorize uma alimentação nutritiva e acompanhamento profissional junto ao treino.';
  }
  return 'Hidrate-se, durma de 7 a 8 horas e mantenha proteína suficiente nas refeições para recuperar bem entre os treinos.';
}

export function totalSetsInLog(log: WorkoutLog): number {
  return log.exercises.reduce((sum, e) => sum + e.sets.length, 0);
}
