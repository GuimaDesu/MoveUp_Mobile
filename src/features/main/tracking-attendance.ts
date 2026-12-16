export type AttendanceRecord = {
  id: string;
  date: string;
  status: 'attended' | 'missed';
  entryTime: string | null;
  exitTime: string | null;
};
