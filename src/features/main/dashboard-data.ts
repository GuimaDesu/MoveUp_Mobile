export type ActivityDay = {
  label: string;
  state: 'training' | 'class' | 'rest' | 'planned' | 'empty';
};

export const demoDashboard = {
  member: {
    firstName: 'Tomás',
    fullName: 'Tomás Lima',
    initials: 'TL',
  },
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
  activity: {
    gymDays: 3,
    workouts: 3,
    classesAttended: 2,
    classesMissed: 0,
    weeklyGoal: 4,
    week: [
      { label: '2.ª', state: 'training' },
      { label: '3.ª', state: 'rest' },
      { label: '4.ª', state: 'class' },
      { label: '5.ª', state: 'training' },
      { label: '6.ª', state: 'planned' },
      { label: 'Sáb', state: 'rest' },
      { label: 'Dom', state: 'empty' },
    ] satisfies ActivityDay[],
  },
  evolution: {
    exercise: 'Supino reto',
    unit: 'kg',
    values: [40, 42.5, 45, 47.5, 50],
    periodLabels: ['-4 sem', '-3 sem', '-2 sem', '-1 sem', 'Agora'],
    changeLabel: '+10 kg',
    personalRecord: '50 kg',
    goal: 55,
  },
  classes: {
    current: {
      name: 'Circuito Express',
      room: 'Estúdio 2',
      minutesRemaining: 18,
    },
    reservation: {
      name: 'Spinning',
      daysFromToday: 1,
      startTime: '18:30',
      cancelUntil: '16:30',
    },
    closingEnrollment: {
      name: 'Workshop de mobilidade',
      closesAt: '17:00',
    },
    recommendation: {
      name: 'Pilates',
      daysFromToday: 3,
      startTime: '19:00',
      availableSpots: 3,
      reason: 'Uma boa opção para trabalhares mobilidade.',
    },
  },
  commitments: [
    { id: 'spinning', kind: 'Aula reservada', name: 'Spinning', daysFromToday: 1, time: '18:30' },
    { id: 'trainer', kind: 'Personal trainer', name: 'Sessão com a Inês', daysFromToday: 2, time: '09:00' },
    { id: 'nutrition', kind: 'Nutrição', name: 'Consulta de acompanhamento', daysFromToday: 4, time: '12:30' },
    { id: 'assessment', kind: 'Avaliação física', name: 'Reavaliação trimestral', daysFromToday: 7, time: '17:00' },
  ],
} as const;

export function getGreeting(date: Date): string {
  const hour = date.getHours();
  if (hour < 12) return 'Bom dia';
  if (hour < 19) return 'Boa tarde';
  return 'Boa noite';
}

export function getRelativeDayLabel(daysFromToday: number, now = new Date()): string {
  if (daysFromToday === 0) return 'Hoje';
  if (daysFromToday === 1) return 'Amanhã';

  const date = new Date(now);
  date.setDate(date.getDate() + daysFromToday);
  return new Intl.DateTimeFormat('pt-PT', { weekday: 'long' }).format(date);
}

export function formatDate(date: Date): string {
  const value = new Intl.DateTimeFormat('pt-PT', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(date);

  return value.charAt(0).toUpperCase() + value.slice(1);
}
