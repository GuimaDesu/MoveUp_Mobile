export const weekdays = [
  { id: 'monday', label: 'Segunda-feira', short: 'Seg' },
  { id: 'tuesday', label: 'Terça-feira', short: 'Ter' },
  { id: 'wednesday', label: 'Quarta-feira', short: 'Qua' },
  { id: 'thursday', label: 'Quinta-feira', short: 'Qui' },
  { id: 'friday', label: 'Sexta-feira', short: 'Sex' },
  { id: 'saturday', label: 'Sábado', short: 'Sáb' },
  { id: 'sunday', label: 'Domingo', short: 'Dom' },
] as const;

export type Weekday = (typeof weekdays)[number]['id'];
export type DayType = 'training' | 'rest';
export type WeeklySchedule = Partial<Record<Weekday, DayType>>;

export type TrainingProfile = {
  age: number | null;
  weightKg: number | null;
  heightCm: number | null;
  goals: string;
  schedule: WeeklySchedule;
};

export const goalsMaxLength = 300;

export const emptyTrainingProfile: TrainingProfile = {
  age: null,
  weightKg: null,
  heightCm: null,
  goals: '',
  schedule: {},
};

function isValidMetric(value: unknown, whole = false): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 && (!whole || Number.isSafeInteger(value));
}

export function parseTrainingMetric(input: string, whole = false): number | null | undefined {
  const text = input.trim();
  if (!text) return null;
  if (!/^\d+(?:[.,]\d+)?$/.test(text)) return undefined;
  const value = Number(text.replace(',', '.'));
  return isValidMetric(value, whole) ? value : undefined;
}

export function toggleScheduleDay(schedule: WeeklySchedule, day: Weekday, type: DayType): WeeklySchedule {
  const next = { ...schedule };
  if (next[day] === type) delete next[day];
  else next[day] = type;
  return next;
}

export function readTrainingProfile(value: string | null): TrainingProfile | null {
  if (!value) return null;
  let saved: Partial<TrainingProfile> | null;
  try {
    saved = JSON.parse(value) as Partial<TrainingProfile> | null;
  } catch {
    return null;
  }
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return null;

  const schedule: WeeklySchedule = {};
  for (const { id } of weekdays) {
    const type = saved.schedule?.[id];
    if (type === 'training' || type === 'rest') schedule[id] = type;
  }

  return {
    age: isValidMetric(saved.age, true) ? saved.age : null,
    weightKg: isValidMetric(saved.weightKg) ? saved.weightKg : null,
    heightCm: isValidMetric(saved.heightCm) ? saved.heightCm : null,
    goals: typeof saved.goals === 'string' ? saved.goals.slice(0, goalsMaxLength) : '',
    schedule,
  };
}
