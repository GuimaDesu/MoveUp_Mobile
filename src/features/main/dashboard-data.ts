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

export const demoDashboard = {
  entryCode: '4827',
  notices: [
    {
      id: 'saturday-hours',
      priority: 'high' as const,
      title: 'Horário especial no sábado',
      body: 'O ginásio encerra às 18:00. Planeia o teu treino com antecedência.',
      dateLabel: 'Hoje',
    },
    {
      id: 'mobility-workshop',
      priority: 'normal' as const,
      title: 'Workshop de mobilidade',
      body: 'Inscrições de demonstração até às 17:00.',
      dateLabel: 'Novidade',
    },
  ],
  evolution: {
    exercise: 'Supino reto',
    unit: 'kg',
    values: [40, 42.5, 45, 47.5, 50],
    periodLabels: ['-4 sem', '-3 sem', '-2 sem', '-1 sem', 'Agora'],
    changeLabel: '+10 kg',
    personalRecord: '50 kg',
    goal: 55,
  },
} as const;

export function formatDate(date: Date): string {
  const value = new Intl.DateTimeFormat('pt-PT', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(date);

  return value.charAt(0).toUpperCase() + value.slice(1);
}
