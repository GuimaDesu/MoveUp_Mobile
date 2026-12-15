import { localDateKey } from '@/features/classes/class-schedule';

export type AttendanceRecord = {
  id: string;
  date: string;
  status: 'attended' | 'missed';
  entryTime: string | null;
  exitTime: string | null;
};

const demoVisits: readonly Omit<AttendanceRecord, 'id' | 'date'>[] = [
  { status: 'attended', entryTime: '18:14', exitTime: '19:26' },
  { status: 'missed', entryTime: null, exitTime: null },
  { status: 'attended', entryTime: '12:03', exitTime: '13:11' },
  { status: 'attended', entryTime: '17:52', exitTime: '19:08' },
  { status: 'missed', entryTime: null, exitTime: null },
  { status: 'attended', entryTime: '18:21', exitTime: '19:40' },
  { status: 'attended', entryTime: '09:44', exitTime: '11:02' },
  { status: 'attended', entryTime: '17:46', exitTime: '18:58' },
];

const daysAgo = [1, 3, 5, 8, 11, 14, 18, 22] as const;

export function createDemoAttendanceHistory(now = new Date()): AttendanceRecord[] {
  return demoVisits.map((visit, index) => {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysAgo[index]);
    const dateKey = localDateKey(date);
    return { ...visit, id: dateKey, date: dateKey };
  });
}
