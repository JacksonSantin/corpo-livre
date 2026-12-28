// Músculos que o boneco 3D sabe destacar. A ordem é a dos índices gravados em
// src/assets/human-muscles.png (GROUPS em scripts/blender/muscles.py).
export const MUSCLE_GROUPS = [
  'none', 'pectorals', 'deltoids', 'biceps', 'triceps', 'forearms', 'abs', 'lowerAbs', 'obliques', 'serratus',
  'trapezius', 'lats', 'upperBack', 'erectors', 'glutes', 'gluteMedius', 'quads', 'adductors', 'hamstrings',
  'calves', 'shins', 'hipFlexors', 'neck',
] as const;
type MuscleGroup = (typeof MUSCLE_GROUPS)[number];

/** Nome usado em `Exercise.muscles` → grupos desenhados no corpo. */
const GROUPS_BY_NAME: Record<string, readonly MuscleGroup[]> = {
  Peitoral: ['pectorals'],
  'Peitoral interno': ['pectorals'],
  Ombros: ['deltoids'],
  Bíceps: ['biceps'],
  Tríceps: ['triceps'],
  Core: ['abs', 'lowerAbs', 'obliques'],
  'Core lateral': ['obliques', 'serratus'],
  Abdômen: ['abs', 'lowerAbs'],
  'Reto abdominal': ['abs', 'lowerAbs'],
  // O reto abdominal é um músculo só; pintado apenas embaixo, some entre as coxas dobradas.
  'Abdômen inferior': ['lowerAbs', 'abs'],
  Oblíquos: ['obliques'],
  Costas: ['lats', 'upperBack', 'trapezius'],
  'Parte alta das costas': ['upperBack', 'trapezius'],
  'Eretores da espinha': ['erectors'],
  Lombar: ['erectors'],
  Coluna: ['erectors'],
  Glúteos: ['glutes', 'gluteMedius'],
  'Glúteo médio': ['gluteMedius'],
  Quadril: ['hipFlexors', 'glutes', 'gluteMedius'],
  'Flexores do quadril': ['hipFlexors'],
  Quadríceps: ['quads'],
  Adutores: ['adductors'],
  'Posteriores de coxa': ['hamstrings'],
  Panturrilhas: ['calves'],
  Tornozelos: ['shins'],
  'Corpo inteiro': ['quads', 'glutes', 'hamstrings', 'calves', 'abs', 'lowerAbs', 'obliques', 'deltoids'],
};

const SECONDARY = 0.6;

/** Destaque (0 a 1) de cada grupo: o primeiro músculo do exercício é o principal. */
export function muscleHighlight(muscles: readonly string[]): Float32Array {
  const out = new Float32Array(MUSCLE_GROUPS.length);
  muscles.forEach((name, i) => {
    for (const group of GROUPS_BY_NAME[name] ?? []) {
      const k = MUSCLE_GROUPS.indexOf(group);
      out[k] = Math.max(out[k], i === 0 ? 1 : SECONDARY);
    }
  });
  return out;
}
