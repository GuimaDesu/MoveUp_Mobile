export const demoConversations = {
  trainer: {
    id: 'trainer',
    initials: 'IC',
    name: 'Inês Carvalho',
    role: 'Personal trainer',
    message: 'Atualizei o teu plano para esta semana.',
    time: '09:14',
    unread: true,
  },
  nutrition: {
    id: 'nutrition',
    initials: 'MC',
    name: 'Marta Costa',
    role: 'Nutricionista',
    message: 'A tua próxima avaliação está agendada.',
    time: 'Ontem',
    unread: false,
  },
} as const;

export type DemoConversation = (typeof demoConversations)[keyof typeof demoConversations];
