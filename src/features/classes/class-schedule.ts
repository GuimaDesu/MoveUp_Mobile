export type ClassDefinition = {
  id: string;
  date: string;
  activity: string;
  icon: string;
  instructor: string;
  location?: string;
  startTime: string;
  durationMinutes: number;
  description: string;
  muscles: readonly string[];
  participants: number;
  capacity: number;
  registrationOpensAt: string;
  registrationClosesAt: string;
  cancellationClosesAt: string;
  cancelled?: boolean;
};

export type AvailabilityStatus = 'opens-later' | 'available' | 'last-spots' | 'full' | 'enrolled' | 'closed' | 'in-progress' | 'cancelled';

export type ClassAvailabilityNotice = {
  id: string;
  classId: string;
  className: string;
  createdAt: number;
  source: 'demo' | 'server';
};

export type ClassScheduleState = {
  classes: ClassDefinition[];
  enrolledClassIds: string[];
  waitlistedClassIds: string[];
  notices: ClassAvailabilityNotice[];
};

const activities = {
  spinning: { activity: 'Spinning', icon: '🚴', instructor: 'Miguel Santos', durationMinutes: 45, description: 'Treino cardiovascular em bicicleta estática.', muscles: ['Quadríceps', 'Glúteos', 'Gémeos'], capacity: 20, participants: 16 },
  pilates: { activity: 'Pilates', icon: '🧘', instructor: 'Inês Carvalho', durationMinutes: 50, description: 'Exercícios controlados para força e mobilidade.', muscles: ['Abdominais', 'Costas', 'Glúteos'], capacity: 18, participants: 16 },
  functional: { activity: 'Treino funcional', icon: '🏋️', instructor: 'Rui Martins', durationMinutes: 45, description: 'Circuito dinâmico de força e resistência.', muscles: ['Pernas', 'Core', 'Ombros'], capacity: 16, participants: 10 },
  circuito: { activity: 'Circuito Express', icon: '⚡', instructor: 'Rui Martins', durationMinutes: 30, description: 'Estações curtas para um treino completo.', muscles: ['Corpo inteiro'], capacity: 14, participants: 12 },
  yoga: { activity: 'Yoga', icon: '🧘‍♀️', instructor: 'Marta Costa', durationMinutes: 55, description: 'Posturas e respiração para mobilidade e equilíbrio.', muscles: ['Core', 'Costas', 'Pernas'], capacity: 16, participants: 12 },
  zumba: { activity: 'Zumba', icon: '💃', instructor: 'Carla Pinto', durationMinutes: 50, description: 'Dança em grupo com ritmo e movimento contínuo.', muscles: ['Pernas', 'Glúteos', 'Core'], capacity: 20, participants: 20 },
  hiit: { activity: 'HIIT', icon: '🔥', instructor: 'Miguel Santos', durationMinutes: 35, description: 'Intervalos intensos alternados com recuperação.', muscles: ['Pernas', 'Core', 'Braços'], capacity: 16, participants: 14 },
} as const;

const weeklySchedule: readonly (readonly { activityId: keyof typeof activities; startTime: string }[])[] = [
  [{ activityId: 'yoga', startTime: '10:00' }, { activityId: 'spinning', startTime: '18:30' }],
  [{ activityId: 'functional', startTime: '09:30' }, { activityId: 'pilates', startTime: '18:00' }],
  [{ activityId: 'circuito', startTime: '12:00' }, { activityId: 'spinning', startTime: '18:30' }],
  [{ activityId: 'yoga', startTime: '09:30' }, { activityId: 'hiit', startTime: '19:00' }],
  [{ activityId: 'functional', startTime: '17:30' }, { activityId: 'zumba', startTime: '19:00' }],
  [{ activityId: 'circuito', startTime: '09:00' }, { activityId: 'zumba', startTime: '11:00' }],
  [{ activityId: 'pilates', startTime: '10:00' }, { activityId: 'spinning', startTime: '12:00' }],
];

export function localDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function dateFromKey(dateKey: string): Date {
  const [year, month, day] = dateKey.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function classDateTime(session: ClassDefinition, time: string): Date {
  const [hours, minutes] = time.split(':').map(Number);
  const date = dateFromKey(session.date);
  date.setHours(hours, minutes, 0, 0);
  return date;
}

export function createDemoClassSchedule(now = new Date()): ClassScheduleState {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const classes: ClassDefinition[] = [];

  for (let offset = 0; offset < 14; offset += 1) {
    const date = new Date(today);
    date.setDate(today.getDate() + offset);
    const dateKey = localDateKey(date);
    for (const [index, item] of weeklySchedule[date.getDay()].entries()) {
      const details = activities[item.activityId];
      const [hour, minute] = item.startTime.split(':').map(Number);
      const registrationOpen = new Date(date);
      registrationOpen.setDate(registrationOpen.getDate() - 1);
      registrationOpen.setHours(hour, minute, 0, 0);
      const registrationClose = new Date(date);
      registrationClose.setHours(hour, minute, 0, 0);
      const cancellationClose = new Date(date);
      cancellationClose.setHours(hour, minute - 15, 0, 0);
      classes.push({
        ...details,
        id: `${dateKey}-${item.activityId}-${item.startTime}`,
        date: dateKey,
        startTime: item.startTime,
        registrationOpensAt: registrationOpen.toISOString(),
        registrationClosesAt: registrationClose.toISOString(),
        cancellationClosesAt: cancellationClose.toISOString(),
        cancelled: offset === 3 && index === 1,
      });
    }
  }

  const initialReservation = classes
    .filter((session) => {
      const start = classDateTime(session, session.startTime);
      return start > now && start.getTime() - now.getTime() <= 24 * 60 * 60_000
        && session.participants < session.capacity && !session.cancelled;
    })
    .sort((left, right) => classDateTime(left, left.startTime).getTime() - classDateTime(right, right.startTime).getTime())[0];

  return {
    classes,
    enrolledClassIds: initialReservation ? [initialReservation.id] : [],
    waitlistedClassIds: [],
    notices: [],
  };
}

export function getAvailabilityStatus(session: ClassDefinition, isEnrolled: boolean, now = new Date()): AvailabilityStatus {
  if (session.cancelled) return 'cancelled';
  const start = classDateTime(session, session.startTime);
  const end = new Date(start.getTime() + session.durationMinutes * 60_000);
  if (now >= start && now < end) return 'in-progress';
  if (now >= end) return 'closed';
  if (isEnrolled) return 'enrolled';
  if (now < new Date(session.registrationOpensAt)) return 'opens-later';
  if (now >= new Date(session.registrationClosesAt)) return 'closed';
  const spaces = session.capacity - session.participants;
  if (spaces <= 0) return 'full';
  if (spaces <= 2) return 'last-spots';
  return 'available';
}

export function canCancelEnrollment(session: ClassDefinition, isEnrolled: boolean, now = new Date()): boolean {
  return isEnrolled && !session.cancelled && now < classDateTime(session, session.startTime)
    && now <= new Date(session.cancellationClosesAt);
}

export function classScheduleReducer(state: ClassScheduleState, action: ClassScheduleAction): ClassScheduleState {
  switch (action.type) {
    case 'enroll': {
      const session = state.classes.find((item) => item.id === action.classId);
      const enrolled = state.enrolledClassIds.includes(action.classId);
      if (!session || enrolled || !['available', 'last-spots'].includes(getAvailabilityStatus(session, false, action.now))) return state;
      return {
        ...state,
        classes: state.classes.map((item) => item.id === session.id ? { ...item, participants: item.participants + 1 } : item),
        enrolledClassIds: [...state.enrolledClassIds, session.id],
        waitlistedClassIds: state.waitlistedClassIds.filter((id) => id !== session.id),
      };
    }
    case 'cancel': {
      const session = state.classes.find((item) => item.id === action.classId);
      if (!session || !canCancelEnrollment(session, state.enrolledClassIds.includes(session.id), action.now)) return state;
      return {
        ...state,
        classes: state.classes.map((item) => item.id === session.id ? { ...item, participants: Math.max(0, item.participants - 1) } : item),
        enrolledClassIds: state.enrolledClassIds.filter((id) => id !== session.id),
      };
    }
    case 'toggle-waitlist': {
      const session = state.classes.find((item) => item.id === action.classId);
      if (!session || state.enrolledClassIds.includes(session.id) || getAvailabilityStatus(session, false, action.now) !== 'full') return state;
      const waiting = state.waitlistedClassIds.includes(session.id);
      return { ...state, waitlistedClassIds: waiting ? state.waitlistedClassIds.filter((id) => id !== session.id) : [...state.waitlistedClassIds, session.id] };
    }
    case 'availability-changed': {
      const session = state.classes.find((item) => item.id === action.classId);
      if (!session) return state;
      const participants = Math.max(0, Math.min(session.capacity, action.participants));
      const notice = session.participants >= session.capacity && participants < session.capacity && state.waitlistedClassIds.includes(session.id)
        ? [{ id: `${session.id}-${action.now.getTime()}`, classId: session.id, className: session.activity, createdAt: action.now.getTime(), source: 'demo' as const }]
        : [];
      return {
        ...state,
        classes: state.classes.map((item) => item.id === session.id ? { ...item, participants } : item),
        waitlistedClassIds: notice.length ? state.waitlistedClassIds.filter((id) => id !== session.id) : state.waitlistedClassIds,
        notices: [...notice, ...state.notices],
      };
    }
    case 'dismiss-notice':
      return { ...state, notices: state.notices.filter((item) => item.id !== action.noticeId) };
  }
}

export type ClassScheduleAction =
  | { type: 'enroll'; classId: string; now: Date }
  | { type: 'cancel'; classId: string; now: Date }
  | { type: 'toggle-waitlist'; classId: string; now: Date }
  | { type: 'availability-changed'; classId: string; participants: number; now: Date }
  | { type: 'dismiss-notice'; noticeId: string };

export function initialClassSchedule(): ClassScheduleState {
  return {
    classes: [],
    enrolledClassIds: [], waitlistedClassIds: [], notices: [],
  };
}
