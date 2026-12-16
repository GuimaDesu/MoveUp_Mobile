import { createContext, useContext, type ReactNode } from 'react';
import { localDateKey } from '@/features/classes/class-schedule';
import { useMemberData, type MemberClient } from '@/features/use-member-data';
import { initialTracking, makeConversation, type ChatMessage, type Conversation, type TrackingData } from './tracking-message-data';

async function loadTracking(client: MemberClient, memberId: string): Promise<TrackingData> {
  const [chats, notices, visits, notes, bookings] = await Promise.all([
    client.from('conversations').select('id, role, messages(id, sender_id, sent_at, body, message_reads(user_id))')
      .eq('member_id', memberId).order('sent_at', { referencedTable: 'messages', ascending: false }).limit(100, { referencedTable: 'messages' }),
    client.from('announcements').select('id, title, body, published_at').order('published_at', { ascending: false }).limit(50),
    client.from('attendance_visits').select('id, entered_at, exited_at').eq('member_id', memberId).order('entered_at', { ascending: false }).limit(200),
    client.from('nutrition_notes').select('id, body, created_at').eq('member_id', memberId).eq('visible_to_member', true).order('created_at', { ascending: false }).limit(50),
    client.from('appointments').select('id, kind, starts_at').eq('member_id', memberId).eq('status', 'scheduled')
      .gte('starts_at', new Date().toISOString()).order('starts_at').limit(20),
  ]);
  if (chats.error || notices.error || visits.error || notes.error || bookings.error) throw new Error();
  return {
    conversations: chats.data.map((chat) => makeConversation(chat.id, chat.role === 'personal_trainer',
      chat.messages.map((msg) => ({
        id: msg.id, body: msg.body || 'Anexo', sentAt: Date.parse(msg.sent_at), mine: msg.sender_id === memberId,
        unread: msg.sender_id !== memberId && !msg.message_reads.some((read) => read.user_id === memberId),
      })).sort((a, b) => a.sentAt - b.sentAt),
    )).sort((a, b) => b.timestamp - a.timestamp),
    announcements: notices.data.map((item) => ({ ...item, createdAt: Date.parse(item.published_at) })),
    attendanceHistory: visits.data.map((item) => ({
      id: item.id, date: localDateKey(new Date(item.entered_at)), status: 'attended',
      entryTime: new Date(item.entered_at).toTimeString().slice(0, 5),
      exitTime: item.exited_at ? new Date(item.exited_at).toTimeString().slice(0, 5) : null,
    })),
    nutrition: notes.data.map((item) => ({ ...item, createdAt: Date.parse(item.created_at) })),
    appointments: bookings.data.map((item) => ({ ...item, kind: item.kind === 'assessment' ? 'Avaliação' : item.kind === 'nutrition' ? 'Nutrição' : 'Treino', startsAt: Date.parse(item.starts_at) })),
  };
}

function useTrackingState() {
  const { data, run, refresh, busy, error } = useMemberData(initialTracking, loadTracking, 'o acompanhamento');

  function updateChat(chat: Conversation, messages: ChatMessage[]) {
    const next = makeConversation(chat.id, chat.trainer, messages, chat.name);
    return { ...data, conversations: data.conversations.map((item) => item.id === chat.id ? next : item) };
  }

  function markRead(id: string) {
    const chat = data.conversations.find((item) => item.id === id);
    if (!chat?.unread) return;
    const updated = updateChat(chat, chat.messages.map((item) => ({ ...item, unread: false })));
    void run(async (client, memberId) => {
      const reads = chat.messages.filter((item) => item.unread).map((item) => ({ message_id: item.id, user_id: memberId }));
      await client.from('message_reads').insert(reads).throwOnError();
      return updated;
    }, 'Não foi possível marcar as mensagens como lidas. Atualiza as conversas.');
  }

  async function send(chat: Conversation, text: string) {
    const body = text.trim();
    if (!body || busy) return false;
    const append = (id: string, sentAt: number) => updateChat(chat, [
      ...chat.messages, { id, body, sentAt, mine: true, unread: false },
    ]);
    return run(async (client) => {
      const result = await client.from('messages').insert({ conversation_id: chat.id, body }).select('id, sent_at').single();
      if (result.error) throw result.error;
      return append(result.data.id, Date.parse(result.data.sent_at));
    }, 'Não foi possível confirmar o envio. Atualiza a conversa antes de tentar novamente.');
  }
  return { ...data, send, markRead, busy, error, refresh };
}

const TrackingContext = createContext<ReturnType<typeof useTrackingState> | null>(null);

export function TrackingProvider({ children }: { children: ReactNode }) {
  const value = useTrackingState();
  return <TrackingContext.Provider value={value}>{children}</TrackingContext.Provider>;
}

export function useTracking() {
  const value = useContext(TrackingContext);
  if (!value) throw new Error('Tracking provider is missing.');
  return value;
}
