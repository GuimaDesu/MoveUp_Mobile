import { createContext, useContext, useMemo, useReducer, type ReactNode } from 'react';

import { classScheduleReducer, createDemoClassSchedule, type ClassScheduleAction, type ClassScheduleState } from './class-schedule';

type ClassScheduleContextValue = ClassScheduleState & {
  enroll: (classId: string, now?: Date) => void;
  cancel: (classId: string, now?: Date) => void;
  toggleWaitlist: (classId: string, now?: Date) => void;
  updateAvailability: (classId: string, participants: number, now?: Date) => void;
  dismissNotice: (noticeId: string) => void;
};

const ClassScheduleContext = createContext<ClassScheduleContextValue | null>(null);

export function ClassScheduleProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(classScheduleReducer, undefined, createDemoClassSchedule);
  const value = useMemo<ClassScheduleContextValue>(() => ({
    ...state,
    enroll: (classId, now = new Date()) => dispatch({ type: 'enroll', classId, now }),
    cancel: (classId, now = new Date()) => dispatch({ type: 'cancel', classId, now }),
    toggleWaitlist: (classId, now = new Date()) => dispatch({ type: 'toggle-waitlist', classId, now }),
    updateAvailability: (classId, participants, now = new Date()) => dispatch({ type: 'availability-changed', classId, participants, now }),
    dismissNotice: (noticeId) => dispatch({ type: 'dismiss-notice', noticeId }),
  }), [state]);

  return <ClassScheduleContext.Provider value={value}>{children}</ClassScheduleContext.Provider>;
}

export function useClassSchedule(): ClassScheduleContextValue {
  const context = useContext(ClassScheduleContext);
  if (!context) throw new Error('Class schedule provider is missing.');
  return context;
}

export type { ClassScheduleAction };
