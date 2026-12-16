import { createContext, useContext, type ReactNode } from 'react';

import { useMemberData, type MemberClient } from '@/features/use-member-data';
import { initialClassSchedule, localDateKey, type ClassScheduleAction, type ClassScheduleState } from './class-schedule';

type ClassScheduleContextValue = ClassScheduleState & {
  busy: boolean;
  error: string;
  refresh: () => Promise<boolean>;
  enroll: (classId: string, now?: Date) => void;
  cancel: (classId: string, now?: Date) => void;
  toggleWaitlist: (classId: string, now?: Date) => void;
  dismissNotice: (noticeId: string) => void;
};

const ClassScheduleContext = createContext<ClassScheduleContextValue | null>(null);

async function loadClasses(client: MemberClient, memberId: string): Promise<ClassScheduleState> {
  const result = await client.from('class_sessions').select('*, class_activities(name, description, icon, muscles)')
    .gte('ends_at', new Date().toISOString()).order('starts_at').limit(300);
  if (result.error) throw result.error;
  const ids = result.data.map((item) => item.id);
  if (!ids.length) return initialClassSchedule();
  const [reservations, waitlist] = await Promise.all([
    client.from('class_reservations').select('class_id').eq('member_id', memberId).eq('status', 'confirmed').in('class_id', ids),
    client.from('class_waitlist').select('class_id, notified_at').eq('member_id', memberId).in('class_id', ids),
  ]);
  if (reservations.error || waitlist.error) throw reservations.error ?? waitlist.error;
  const classes = result.data.map((item) => {
    const start = new Date(item.starts_at);
    const activity = item.class_activities;
    return {
      id: item.id, date: localDateKey(start), startTime: start.toTimeString().slice(0, 5),
      activity: activity?.name ?? 'Aula', icon: activity?.icon || '🏋️', instructor: '', location: item.location,
      durationMinutes: Math.round((Date.parse(item.ends_at) - start.getTime()) / 60000),
      description: activity?.description ?? '', muscles: activity?.muscles ?? [],
      participants: item.confirmed_count, capacity: item.capacity, cancelled: item.cancelled,
      registrationOpensAt: item.registration_opens_at, registrationClosesAt: item.registration_closes_at,
      cancellationClosesAt: item.cancellation_closes_at,
    };
  });
  return {
    classes,
    enrolledClassIds: reservations.data.map((row) => row.class_id),
    waitlistedClassIds: waitlist.data.map((row) => row.class_id),
    notices: waitlist.data.flatMap((row) => row.notified_at ? [{
      id: row.class_id + row.notified_at, classId: row.class_id, source: 'server' as const,
      createdAt: Date.parse(row.notified_at), className: classes.find((item) => item.id === row.class_id)?.activity ?? 'Aula',
    }] : []),
  };
}

export function ClassScheduleProvider({ children }: { children: ReactNode }) {
  const { data, setData, run, refresh, busy, error } = useMemberData(initialClassSchedule, loadClasses, 'as aulas');
  function change(type: 'enroll' | 'cancel' | 'toggle-waitlist', classId: string) {
    const operation = type === 'enroll' ? 'book_class' : type === 'cancel' ? 'cancel_class' :
      data.waitlistedClassIds.includes(classId) ? 'unwatch_class' : 'watch_class';
    void run(async (client, id) => {
      const result = await client.rpc(operation, { p_class_id: classId });
      if (result.error) throw result.error;
      return loadClasses(client, id);
    }, 'Não foi possível confirmar a alteração. Atualiza as vagas e verifica o prazo.');
  }
  const value: ClassScheduleContextValue = {
    ...data, busy, error, refresh,
    enroll: (id) => change('enroll', id),
    cancel: (id) => change('cancel', id),
    toggleWaitlist: (id) => change('toggle-waitlist', id),
    dismissNotice: (noticeId) => setData({ ...data, notices: data.notices.filter((notice) => notice.id !== noticeId) }),
  };

  return <ClassScheduleContext.Provider value={value}>{children}</ClassScheduleContext.Provider>;
}

export function useClassSchedule(): ClassScheduleContextValue {
  const context = useContext(ClassScheduleContext);
  if (!context) throw new Error('Class schedule provider is missing.');
  return context;
}

export type { ClassScheduleAction };
