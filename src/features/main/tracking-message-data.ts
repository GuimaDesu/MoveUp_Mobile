import type { AttendanceRecord } from './tracking-attendance';

export type ChatMessage = { id: string; body: string; sentAt: number; mine: boolean; unread: boolean };
export type Announcement = { id: string; title: string; body: string; createdAt: number };
export type TrackingData = {
  conversations: Conversation[];
  announcements: Announcement[];
  attendanceHistory: AttendanceRecord[];
  nutrition: { id: string; body: string; createdAt: number }[];
  appointments: { id: string; kind: string; startsAt: number }[];
};

export type Conversation = ReturnType<typeof makeConversation>;

export function makeConversation(id: string, trainer: boolean, messages: ChatMessage[], name?: string) {
  const latest = messages.at(-1);
  const role = trainer ? 'Treino personalizado' : 'Nutrição';
  const displayName = name ?? (trainer ? 'Treinador' : 'Nutricionista');
  return {
    id, trainer, name: displayName, role, messages,
    initials: displayName.split(' ').map((word) => word[0]).slice(0, 2).join(''),
    message: latest?.body ?? 'Escreve a primeira mensagem.',
    timestamp: latest?.sentAt ?? 0,
    time: latest ? new Date(latest.sentAt).toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' }) : '',
    unread: messages.some((message) => message.unread),
  };
}

export function initialTracking(): TrackingData {
  return { conversations: [], attendanceHistory: [], announcements: [], appointments: [], nutrition: [] };
}
