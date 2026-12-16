import type { TrainingProfile } from '@/features/profile/training-profile';
import type { WorkoutEntry } from '@/features/training/workout';
import type { HomeSectionId } from '@/features/profile/profile-preferences';

export const homeSectionLabels: Record<HomeSectionId, string> = {
  entryCode: 'Código de entrada',
  objectives: 'Os teus objetivos',
  evolution: 'Evolução pessoal',
  trainingPlan: 'Plano de treino',
  nextClass: 'Próxima aula',
  recentActivity: 'Última atividade',
  personalRecord: 'Recorde pessoal',
  trainerMessage: 'Mensagem do treinador',
  agenda: 'Agenda do ginásio',
};

export function weeklyProgress(history: WorkoutEntry[], profile: TrainingProfile | null, now = new Date()) {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - (start.getDay() + 6) % 7);
  const target = Object.values(profile?.schedule ?? {}).filter((day) => day === 'training').length;
  const week = history.filter((entry) => entry.finishedAt >= start.getTime() && entry.finishedAt <= now.getTime());
  const days = new Set(week.map((entry) => new Date(entry.finishedAt).toDateString())).size;
  return {
    days, target, total: week.length, value: target ? days + '/' + target : String(days),
    progress: target ? Math.min(days / target, 1) : 0,
    goals: profile?.goals.trim() || '',
  };
}

export function loadProgress(history: WorkoutEntry[], catalog: { id: string; name: string }[]) {
  const id = history.find((entry) => entry.sets.length)?.sets[0].exerciseId;
  const samples = history.flatMap((entry) => {
    const loads = entry.sets.filter((set) => set.exerciseId === id).map((set) => set.load);
    return loads.length ? [{ load: Math.max(...loads), date: new Date(entry.finishedAt) }] : [];
  });
  const recent = samples.slice(0, 5).reverse();
  const values = recent.map((item) => item.load);
  const delta = values.length > 1 ? values[values.length - 1] - values[0] : 0;
  return {
    values, labels: recent.map(({ date }) => date.toLocaleDateString('pt-PT', { day: '2-digit', month: '2-digit' })),
    exercise: id ? catalog.find((item) => item.id === id)?.name ?? 'Exercício' : 'Ainda sem séries',
    change: values.length > 1 ? (delta > 0 ? '+' : '') + delta.toLocaleString('pt-PT') + ' kg' : '',
    record: samples.length ? Math.max(...samples.map((item) => item.load)).toLocaleString('pt-PT') + ' kg' : '—',
  };
}

export function formatDate(date: Date): string {
  const value = new Intl.DateTimeFormat('pt-PT', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(date);

  return value.charAt(0).toUpperCase() + value.slice(1);
}
