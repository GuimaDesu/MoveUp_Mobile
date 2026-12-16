import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';

import { createThemedStyles, useAppTheme } from '@/components/app-theme';
import { useReducedMotion } from '@/components/motion';
import { localDateKey, type ClassAvailabilityNotice } from '@/features/classes/class-schedule';
import type { AppPreferences, NotificationCategory } from '@/features/profile/profile-preferences';

import { demoConversations, type DemoConversation } from './tracking-message-data';
import type { TrackingSection } from './tracking-sections';

export type NotificationTarget =
  | { tab: 'acompanhamento'; section: TrackingSection; conversationId?: DemoConversation['id'] }
  | { tab: 'aulas'; date?: string; classId?: string }
  | { tab: 'definicoes' };

export type DashboardNotification = {
  id: string;
  kind: 'message' | 'notice';
  group: string;
  createdAt: number;
  title: string;
  body: string;
  date: string;
  unread: boolean;
  target: NotificationTarget;
  dismissible?: true;
};

type DemoNotificationDefinition = Omit<DashboardNotification, 'createdAt' | 'group' | 'date' | 'kind'> & {
  category: NotificationCategory;
  ageDays: number;
  time: string;
};

const demoNotifications: DemoNotificationDefinition[] = [
  { id: 'gym-hours', category: 'gym', ageDays: 0, time: '09:14', title: 'Horário especial no sábado', body: 'O ginásio encerra às 18:00. Planeia o teu treino com antecedência.', unread: true, target: { tab: 'definicoes' } },
  { id: 'mobility-workshop', category: 'classes', ageDays: 1, time: '16:20', title: 'Workshop de mobilidade', body: 'Consulta os horários e as inscrições no separador Aulas.', unread: false, target: { tab: 'aulas' } },
];

export function getDashboardNotifications(
  preferences: AppPreferences['notifications'],
  notices: readonly ClassAvailabilityNotice[],
): DashboardNotification[] {
  const now = new Date();
  const notifications = demoNotifications.filter((item) => preferences[item.category]).map(({ ageDays, time, ...item }) => {
    const [hour, minute] = time.split(':').map(Number);
    const createdAt = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ageDays, hour, minute).getTime();
    return { ...item, kind: 'notice' as const, createdAt, group: notificationGroup(createdAt, now), date: time };
  });
  const classNotifications = notices.map((notice): DashboardNotification => {
    const date = new Date(notice.createdAt);
    return {
      id: notice.id,
      kind: 'notice',
      group: notificationGroup(notice.createdAt, now),
      createdAt: notice.createdAt,
      title: notice.className,
      body: 'Abriu uma vaga nesta aula. Toca para ver o horário e inscrever-te.',
      date: date.toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' }),
      unread: true,
      dismissible: true,
      target: { tab: 'aulas', date: localDateKey(date), classId: notice.classId },
    };
  });
  const messageNotifications = preferences.coaching ? Object.values(demoConversations).map((conversation) => {
    const [hour, minute] = conversation.notificationTime.split(':').map(Number);
    const createdAt = new Date(now.getFullYear(), now.getMonth(), now.getDate() - conversation.ageDays, hour, minute).getTime();
    return {
      id: `message-${conversation.id}`,
      kind: 'message' as const,
      createdAt,
      group: notificationGroup(createdAt, now),
      title: conversation.name,
      body: conversation.message,
      date: conversation.notificationTime,
      unread: conversation.unread,
      target: { tab: 'acompanhamento' as const, section: 'Mensagens' as const, conversationId: conversation.id },
    };
  }) : [];
  return [...classNotifications, ...notifications, ...messageNotifications].sort((left, right) => right.createdAt - left.createdAt);
}

function notificationGroup(createdAt: number, now: Date): string {
  const date = new Date(createdAt);
  const notificationDay = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  const currentDay = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const ageDays = Math.max(0, Math.round((currentDay - notificationDay) / 86_400_000));
  if (ageDays === 0) return 'Hoje';
  if (ageDays === 1) return 'Ontem';
  if (ageDays === 2) return 'Anteontem';
  const label = date.toLocaleDateString('pt-PT', { weekday: 'long', day: 'numeric', month: 'long' });
  return label[0].toLocaleUpperCase('pt-PT') + label.slice(1);
}

export function DashboardNotifications({ visible, onClose, notifications, onDismissNotification, onOpenNotification }: {
  visible: boolean;
  onClose: () => void;
  notifications: DashboardNotification[];
  onDismissNotification: (id: string) => void;
  onOpenNotification: (notification: DashboardNotification) => void;
}) {
  const styles = useStyles();
  const { ui } = useAppTheme();
  const reducedMotion = useReducedMotion();
  const [filter, setFilter] = useState<'all' | 'messages' | 'notices'>('all');
  const visibleNotifications = notifications.filter((item) => filter === 'all' || item.kind === (filter === 'messages' ? 'message' : 'notice'));
  const unread = visibleNotifications.filter((item) => item.unread).length;
  const groups = [...new Set(visibleNotifications.map((item) => item.group))];

  return (
    <Modal visible={visible} animationType={reducedMotion ? 'none' : 'slide'} transparent onRequestClose={onClose}>
      <View style={styles.screen}>
        <SafeAreaView style={styles.safeArea}>
          <View style={styles.header}>
            <View style={ui.flex}>
              <Text accessibilityRole="header" style={styles.title}>Notificações</Text>
              <Text style={styles.subtitle}>{unread ? `${unread} por ler` : 'Estás em dia'}</Text>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Fechar notificações" onPress={onClose} style={styles.closeButton}>
              <Text style={styles.closeText}>×</Text>
            </Pressable>
          </View>
          <View accessibilityRole="tablist" style={styles.filters}>
            {([
              { id: 'all', label: 'Todas' },
              { id: 'messages', label: 'Mensagens' },
              { id: 'notices', label: 'Avisos' },
            ] as const).map(({ id, label }) => {
              const selected = filter === id;
              return (
                <Pressable
                  key={id}
                  accessibilityRole="tab"
                  accessibilityState={{ selected }}
                  onPress={() => setFilter(id)}
                  style={[styles.filterButton, selected && styles.filterButtonSelected]}
                >
                  <Text style={[styles.filterText, selected && styles.filterTextSelected]}>{label}</Text>
                </Pressable>
              );
            })}
          </View>
          <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
            {groups.map((group) => {
              const items = visibleNotifications.filter((item) => item.group === group);
              if (!items.length) return null;
              return (
                <View key={group} style={styles.group}>
                  <Text accessibilityRole="header" style={styles.sectionTitle}>{group}</Text>
                  {items.map((item) => (
                    <NotificationRow key={item.id} item={item} onOpen={() => onOpenNotification(item)} onDismissNotification={onDismissNotification} />
                  ))}
                </View>
              );
            })}
            {visibleNotifications.length ? null : (
              <View style={styles.emptyState}>
                <View style={styles.emptyMark}><Text style={styles.emptyMarkText}>✓</Text></View>
                <Text style={styles.emptyTitle}>{filter === 'messages' ? 'Sem mensagens' : filter === 'notices' ? 'Sem avisos' : 'Sem notificações'}</Text>
                <Text style={styles.emptyBody}>{filter === 'all' ? 'Podes ativar os avisos que queres receber no Perfil.' : 'Não há nada para mostrar nesta categoria.'}</Text>
              </View>
            )}
          </ScrollView>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

function NotificationRow({ item, onOpen, onDismissNotification }: {
  item: DashboardNotification;
  onOpen: () => void;
  onDismissNotification: (id: string) => void;
}) {
  const styles = useStyles();
  const destination = item.target.tab === 'acompanhamento'
    ? item.target.section
    : item.target.tab === 'aulas' ? 'Aulas' : 'Perfil';

  return (
    <View style={[styles.card, item.unread && styles.cardUnread]}>
      <View style={styles.cardRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${item.title}. ${item.body}`}
          accessibilityHint={`Abre ${destination}`}
          onPress={onOpen}
          style={({ pressed }) => [styles.cardTap, pressed && styles.cardPressed]}
        >
          <View style={styles.appIcon}>
            <Text style={styles.appIconText}>M</Text>
          </View>
          <View style={styles.cardHeading}>
            <View style={styles.meta}>
              <Text style={styles.kind}>MoveUp</Text>
              <Text style={styles.date}>{item.date}</Text>
            </View>
            <Text numberOfLines={1} style={[styles.rowTitle, item.unread && styles.unreadTitle]}>{item.title}</Text>
            <Text numberOfLines={2} style={styles.body}>{item.body}</Text>
          </View>
          {item.unread ? <View style={styles.unreadDot} /> : null}
        </Pressable>
        {item.dismissible || !item.unread ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Apagar notificação ${item.title}`}
            accessibilityHint="Remove esta notificação da lista"
            onPress={() => onDismissNotification(item.id)}
            style={({ pressed }) => [styles.dismissButton, pressed && styles.dismissPressed]}
          >
            <Text style={styles.dismissText}>×</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const useStyles = createThemedStyles((colors) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  safeArea: { flex: 1, backgroundColor: colors.background },
  header: { minHeight: 76, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingVertical: 13, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  title: { color: colors.text, fontSize: 27, lineHeight: 32, fontWeight: '900' },
  subtitle: { color: colors.muted, fontSize: 13, marginTop: 2 },
  closeButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 22, backgroundColor: colors.surface },
  closeText: { color: colors.text, fontSize: 25, lineHeight: 30 },
  filters: { flexDirection: 'row', gap: 7, paddingHorizontal: 16, paddingTop: 13 },
  filterButton: { minHeight: 38, flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 11, backgroundColor: colors.surface },
  filterButtonSelected: { backgroundColor: colors.accentSurface, borderWidth: 1, borderColor: colors.accentBorder },
  filterText: { color: colors.muted, fontSize: 12, fontWeight: '700' },
  filterTextSelected: { color: colors.accent, fontWeight: '800' },
  content: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 28, gap: 21 },
  group: { gap: 8 },
  sectionTitle: { color: colors.muted, fontSize: 13, fontWeight: '800', marginHorizontal: 2, marginBottom: 1 },
  card: { backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
  cardUnread: { borderColor: colors.accentBorder },
  cardRow: { flexDirection: 'row', alignItems: 'center' },
  cardTap: { flex: 1, minHeight: 78, flexDirection: 'row', alignItems: 'center', gap: 11, paddingHorizontal: 13, paddingVertical: 11 },
  cardPressed: { backgroundColor: colors.accentSurface },
  appIcon: { width: 34, height: 34, flexShrink: 0, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.accentSurface },
  appIconText: { color: colors.accent, fontSize: 15, fontWeight: '900' },
  cardHeading: { flex: 1, gap: 3 },
  meta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  kind: { color: colors.text, fontSize: 11, fontWeight: '700' },
  date: { color: colors.muted, fontSize: 10, flexShrink: 0 },
  rowTitle: { color: colors.text, fontSize: 14, lineHeight: 18, fontWeight: '700' },
  unreadTitle: { fontWeight: '900' },
  body: { color: colors.muted, fontSize: 12, lineHeight: 17 },
  unreadDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.accent, marginRight: 13 },
  dismissButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginRight: 4, borderRadius: 22 },
  dismissPressed: { backgroundColor: colors.accentSurface },
  dismissText: { color: colors.muted, fontSize: 22, lineHeight: 26 },
  emptyState: { alignItems: 'center', gap: 7, paddingVertical: 28, paddingHorizontal: 18 },
  emptyMark: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 21, backgroundColor: colors.accentSurface },
  emptyMarkText: { color: colors.accent, fontSize: 19, fontWeight: '800' },
  emptyTitle: { color: colors.text, fontSize: 15, fontWeight: '800', marginTop: 2 },
  emptyBody: { color: colors.muted, fontSize: 12, lineHeight: 17, textAlign: 'center' },
}));
