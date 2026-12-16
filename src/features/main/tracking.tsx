import { type ComponentRef, useEffect, useMemo, useRef, useState } from 'react';
import { type Animated, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { createThemedStyles, useAppTheme } from '@/components/app-theme';
import { BellIcon } from '@/components/bell-icon';
import { useReducedMotion } from '@/components/motion';
import { TabScrollView } from '@/components/tab-scroll-view';
import { classDateTime, dateFromKey, localDateKey } from '@/features/classes/class-schedule';
import { useClassSchedule } from '@/features/classes/class-schedule-context';

import type { Conversation } from './tracking-message-data';
import type { NotificationTarget } from './dashboard-notifications';
import { trackingSections, type TrackingSection } from './tracking-sections';
import { useTracking } from './tracking-context';
import { useAppPreferences } from '@/features/profile/profile-preferences-context';

const sections = trackingSections;

export function TrackingScreen({ scrollY, onOpenNotifications, onReadMessageConversation, onUnreadMessagesChange, unreadNotificationCount, notificationRequest }: {
  scrollY: Animated.Value;
  onOpenNotifications: () => void;
  onReadMessageConversation: (conversationId: string) => void;
  onUnreadMessagesChange: (hasUnread: boolean) => void;
  unreadNotificationCount: number;
  notificationRequest: { requestId: number; target: Extract<NotificationTarget, { tab: 'acompanhamento' }> } | null;
}) {
  const styles = useStyles();
  const { colors, ui } = useAppTheme();
  const scroll = useRef<ComponentRef<typeof Animated.ScrollView>>(null);
  const [sectionOverride, setSectionOverride] = useState<{ requestId: number; section: TrackingSection } | null>(null);
  const [monthOffset, setMonthOffset] = useState(0);
  const { conversations, announcements, attendanceHistory, nutrition, appointments, busy, error, refresh } = useTracking();
  const { trainingProfile } = useAppPreferences();
  const nutritionChat = conversations.find((chat) => !chat.trainer);
  const attendanceByDate = useMemo(() => new Map(attendanceHistory.map((record) => [record.date, record])), [attendanceHistory]);
  const unreadConversationIds = conversations.filter((chat) => chat.unread).map((chat) => chat.id);
  useEffect(() => {
    onUnreadMessagesChange(unreadConversationIds.length > 0);
  }, [onUnreadMessagesChange, unreadConversationIds.length]);
  const [conversationOverride, setConversationOverride] = useState<{ requestId: number; conversation: Conversation | null } | null>(null);
  const { classes, enrolledClassIds } = useClassSchedule();
  const requestId = notificationRequest?.requestId ?? 0;
  const section = sectionOverride?.requestId === requestId
    ? sectionOverride.section
    : notificationRequest?.target.section ?? 'Mensagens';
  const requestedConversation = notificationRequest?.target.conversationId
    ? conversations.find((item) => item.id === notificationRequest.target.conversationId) ?? null
    : null;
  const openConversation = conversationOverride?.requestId === requestId
    ? conversations.find((chat) => chat.id === conversationOverride.conversation?.id)
    : requestedConversation;
  const now = new Date();
  const month = new Date();
  month.setDate(1);
  month.setMonth(month.getMonth() + monthOffset);
  const monthLabel = new Intl.DateTimeFormat('pt-PT', { month: 'long', year: 'numeric' }).format(month);
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const mondayOffset = (month.getDay() + 6) % 7;
  const classDayKeys = new Set(classes.filter((item) => enrolledClassIds.includes(item.id) && !item.cancelled).map((item) => item.date));
  const upcomingClasses = classes.filter((item) => enrolledClassIds.includes(item.id) && classDateTime(item, item.startTime) > now)
    .sort((left, right) => classDateTime(left, left.startTime).getTime() - classDateTime(right, right.startTime).getTime());

  function selectSection(next: TrackingSection) {
    if (next === section) return;
    scroll.current?.scrollTo({ y: 0, animated: false });
    setSectionOverride({ requestId, section: next });
  }

  function viewConversation(conversation: Conversation) {
    setConversationOverride({ requestId, conversation });
    onReadMessageConversation(conversation.id);
  }

  function closeConversation() {
    setConversationOverride({ requestId, conversation: null });
  }

  useEffect(() => {
    if (!notificationRequest) return;
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, [notificationRequest]);

  return (
    <View style={ui.flex}>
      <TabScrollView ref={scroll} scrollY={scrollY} showsVerticalScrollIndicator={false}>
        <View style={[ui.column, styles.content]}>
          <Text accessibilityRole="header" style={styles.title}>Acompanhamento</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={unreadNotificationCount ? `Notificações, ${unreadNotificationCount} por ler` : 'Notificações'}
            style={[ui.secondaryButton, styles.notificationButton]}
            onPress={onOpenNotifications}
          >
            <BellIcon color={unreadNotificationCount ? colors.accent : colors.muted} />
            <Text style={ui.buttonText}>Notificações</Text>
            {unreadNotificationCount > 0 ? (
              <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden style={styles.notificationBadge}>
                <Text style={styles.notificationBadgeText}>{unreadNotificationCount > 99 ? '99+' : unreadNotificationCount}</Text>
              </View>
            ) : null}
          </Pressable>
          <View accessibilityRole="tablist" style={styles.tabs}>
            {sections.map((item) => {
              const isSelected = item === section;
              const hasUnread = item === 'Mensagens' && unreadConversationIds.length > 0;
              return (
                <Pressable
                  key={item}
                  accessibilityRole="tab"
                  accessibilityLabel={hasUnread ? `${item}, ${unreadConversationIds.length} por ler` : item}
                  accessibilityState={{ selected: isSelected }}
                  onPress={() => selectSection(item)}
                  style={[styles.tab, isSelected && styles.tabSelected]}
                >
                  <Text style={[styles.tabText, isSelected && styles.tabTextSelected]}>{item}</Text>
                  {hasUnread && <Text aria-hidden style={styles.unreadCount}>{unreadConversationIds.length}</Text>}
                </Pressable>
              );
            })}
          </View>
          {section === 'Mensagens' && <>
            <Text accessibilityRole="header" style={styles.panelTitle}>Conversas</Text>
            {!conversations.length && <Text style={styles.muted}>{busy ? 'A carregar…' : 'Ainda não tens conversas atribuídas.'}</Text>}
            <View style={styles.conversationList}>
              {conversations.map((conversation, index) => (
                <ConversationRow
                  key={conversation.id}
                  conversation={conversation}
                  unread={unreadConversationIds.includes(conversation.id)}
                  showDivider={index > 0}
                  onPress={() => viewConversation(conversation)}
                />
              ))}
            </View>
            <Heading title="Comunicados da equipa" />
            {!announcements.length && <Text style={styles.muted}>Sem comunicados.</Text>}
            {announcements.map((item) => <View key={item.id} style={styles.notice}>
              <Text style={styles.kind}>{new Date(item.createdAt).toLocaleDateString('pt-PT')}</Text>
              <Text style={styles.rowTitle}>{item.title}</Text><Text style={styles.muted}>{item.body}</Text>
            </View>)}
          </>}
          {section === 'Calendário' && <>
            <View style={styles.sectionIntro}><Text style={styles.panelTitle}>Calendário pessoal</Text></View>
            <View style={styles.calendar}><View style={styles.monthRow}><Pressable accessibilityLabel="Mês anterior" onPress={() => setMonthOffset((value) => value - 1)} style={styles.monthButton}><Text style={styles.monthArrow}>‹</Text></Pressable><Text style={styles.monthTitle}>{monthLabel}</Text><Pressable accessibilityLabel="Próximo mês" onPress={() => setMonthOffset((value) => value + 1)} style={styles.monthButton}><Text style={styles.monthArrow}>›</Text></Pressable></View><View style={styles.week}>{['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map((day, i) => <Text key={`${day}-${i}`} style={styles.weekday}>{day}</Text>)}</View><View style={styles.days}>{Array.from({ length: Math.ceil((mondayOffset + daysInMonth) / 7) * 7 }, (_, i) => { const date = i - mondayOffset + 1; const key = date > 0 && date <= daysInMonth ? localDateKey(new Date(month.getFullYear(), month.getMonth(), date)) : ''; const active = key !== '' && classDayKeys.has(key); const today = date === new Date().getDate() && monthOffset === 0; return <View key={i} style={styles.dayCell}>{date > 0 && date <= daysInMonth ? <View style={[styles.dayNumber, today && styles.today, active && styles.eventDay]}><Text style={[styles.dayText, today && styles.todayText]}>{date}</Text></View> : null}{attendanceByDate.has(key) && <View style={[styles.dayDot, attendanceByDate.get(key)?.status === 'attended' ? styles.dayDotPresent : styles.dayDotAbsent]} />}</View>; })}</View><View style={styles.legend}><Legend color="#FFFFFF" borderColor="#89909A" label="Presença" /><Legend color={colors.accent} label="Ausência" /><Legend color={colors.surface} borderColor={colors.accentBorder} label="Aula marcada" /></View></View>
            <Heading title={'Hist\u00f3rico de entradas e sa\u00eddas'} />
            <View style={styles.attendanceList}>
              {!attendanceHistory.length && <Text style={styles.muted}>Ainda não há entradas registadas.</Text>}
              {attendanceHistory.map((record, index) => {
                const attended = record.status === 'attended';
                const dateLabel = new Intl.DateTimeFormat('pt-PT', {
                  weekday: 'short',
                  day: '2-digit',
                  month: 'short',
                }).format(dateFromKey(record.date));

                return (
                  <View key={record.id} style={[styles.attendanceRow, index > 0 && styles.attendanceDivider]}>
                    <View style={[styles.attendanceMarker, attended ? styles.attendanceMarkerPresent : styles.attendanceMarkerAbsent]} />
                    <View style={ui.flex}>
                      <Text style={styles.attendanceDate}>{dateLabel}</Text>
                      <Text style={styles.mutedSmall}>
                        {attended
                          ? `Entrada \u00e0s ${record.entryTime ?? '--'} \u00b7 Sa\u00edda \u00e0s ${record.exitTime ?? '--'}`
                          : 'Sem entrada ou saída registadas'}
                      </Text>
                    </View>
                    <Text style={[styles.attendanceStatus, attended ? styles.attendanceStatusPresent : styles.attendanceStatusAbsent]}>
                      {attended ? 'Presença' : 'Ausência'}
                    </Text>
                  </View>
                );
              })}
            </View>
            <Heading title="Próximas aulas reservadas" />
            {upcomingClasses.length ? <View style={styles.list}>{upcomingClasses.slice(0, 4).map((item) => <EventRow key={item.id} day={dateFromKey(item.date).toLocaleDateString('pt-PT', { weekday: 'short', day: 'numeric' })} time={item.startTime} title={item.activity} type="Inscrição confirmada" />)}</View> : <Text style={styles.muted}>Ainda não tens aulas reservadas.</Text>}
            {appointments.length > 0 && <Heading title="Próximas marcações" />}
            {appointments.map((item) => <EventRow key={item.id}
              day={new Date(item.startsAt).toLocaleDateString('pt-PT')} time={new Date(item.startsAt).toTimeString().slice(0, 5)}
              title={item.kind} type="Marcação confirmada" />)}
          </>}
          {section === 'Nutrição' && <>
            <View style={styles.sectionIntro}><Text style={styles.panelTitle}>Acompanhamento nutricional</Text></View>
            {nutrition.length === 0 && <Text style={styles.muted}>Ainda não há notas partilhadas contigo.</Text>}
            {nutrition.map((item) => <View key={item.id} style={styles.plan}>
              <Text style={styles.kind}>{new Date(item.createdAt).toLocaleDateString('pt-PT')}</Text>
              <Text style={styles.muted}>{item.body}</Text>
            </View>)}
            <Heading title="Peso no perfil" />
            <View style={styles.chart}><Text style={styles.chartValue}>{trainingProfile?.weightKg == null ? '—' :
              trainingProfile.weightKg.toLocaleString('pt-PT') + ' kg'}</Text></View>
            {nutritionChat && <Pressable accessibilityRole="button" style={styles.secondaryAction} onPress={() => viewConversation(nutritionChat)}>
              <Text style={styles.secondaryText}>Ver conversa de nutrição  ›</Text>
            </Pressable>}
          </>}
          {error ? <Text style={ui.accentText}>{error}</Text> : null}
          <Pressable accessibilityRole="button" disabled={busy} style={ui.secondaryButton} onPress={() => void refresh()}>
            <Text style={ui.buttonText}>{busy ? 'A atualizar…' : 'Atualizar acompanhamento'}</Text>
          </Pressable>
        </View>
      </TabScrollView>
      {openConversation && <ConversationView conversation={openConversation} onClose={closeConversation} />}
    </View>
  );
}

function Heading({ title, trailing, onPress }: { title: string; trailing?: string; onPress?: () => void }) {
  const styles = useStyles();
  return <View style={styles.heading}><Text accessibilityRole="header" style={styles.headingTitle}>{title}</Text>{trailing && <Pressable disabled={!onPress} onPress={onPress}><Text style={styles.headingTrailing}>{trailing}</Text></Pressable>}</View>;
}
function ConversationRow({ conversation, unread, showDivider, onPress }: {
  conversation: Conversation;
  unread: boolean;
  showDivider: boolean;
  onPress: () => void;
}) {
  const styles = useStyles();
  const { initials, name, role, message, time } = conversation;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name}, ${role}. ${unread ? 'Mensagem por ler. ' : ''}${message}`}
      onPress={onPress}
      style={({ pressed }) => [styles.conversation, showDivider && styles.conversationDivider, pressed && styles.conversationPressed]}
    >
      <View aria-hidden style={styles.avatar}><Text style={styles.avatarText}>{initials}</Text></View>
      <View style={styles.conversationBody}>
        <View style={styles.conversationTitle}>
          <Text style={styles.conversationName}>{name}</Text>
          <Text style={[styles.conversationTime, unread && styles.conversationTimeUnread]}>{time}</Text>
        </View>
        <Text style={styles.conversationRole}>{role}</Text>
        <View style={styles.conversationPreviewRow}>
          <Text numberOfLines={2} style={styles.conversationPreview}>{message}</Text>
          {unread && <View aria-hidden style={styles.conversationUnreadDot} />}
        </View>
      </View>
    </Pressable>
  );
}

function ConversationView({ conversation, onClose }: { conversation: Conversation; onClose: () => void }) {
  const styles = useStyles();
  const { ui } = useAppTheme();
  const reducedMotion = useReducedMotion();
  const [draft, setDraft] = useState('');
  const { send, busy, error, refresh } = useTracking();
  return (
    <Modal visible animationType={reducedMotion ? 'none' : 'fade'} onRequestClose={onClose}>
      <SafeAreaView style={ui.screen}>
        <View style={[ui.column, styles.conversationHeader]}>
          <Pressable accessibilityRole="button" accessibilityLabel="Voltar às mensagens" onPress={onClose} style={styles.closeConversation}>
            <Text style={styles.closeConversationText}>‹</Text>
          </Pressable>
          <View style={ui.flex}>
            <Text accessibilityRole="header" style={styles.panelTitle}>{conversation.name}</Text>
            <Text style={styles.conversationRole}>{conversation.role}</Text>
          </View>
        </View>
        <ScrollView automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled" contentContainerStyle={ui.tabScroll}>
          <View style={[ui.column, styles.thread]}>
            {conversation.messages.map((item) => <View key={item.id} style={[styles.messageBubble, { alignSelf: item.mine ? 'flex-end' : 'flex-start' }]}>
              <Text style={styles.conversationTime}>{item.mine ? 'Tu · ' : ''}{new Date(item.sentAt).toLocaleString('pt-PT')}</Text>
              <Text style={styles.messageText}>{item.body}</Text>
            </View>)}
            {error ? <Pressable onPress={() => void refresh()}><Text style={ui.accentText}>{error} Toca para atualizar.</Text></Pressable> : null}
            <TextInput accessibilityLabel="Mensagem" multiline maxLength={4000} style={ui.input} value={draft} editable={!busy} onChangeText={setDraft} />
            <Pressable accessibilityRole="button" style={ui.primaryButton} disabled={busy || !draft.trim()}
              onPress={async () => { if (await send(conversation, draft)) setDraft(''); }}>
              <Text style={[ui.buttonText, ui.onAction]}>Enviar</Text>
            </Pressable>
          </View>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}
function EventRow({ day, time, title, type }: { day: string; time: string; title: string; type: string }) {
  const styles = useStyles();
  const { ui } = useAppTheme();
  return <View style={styles.eventRow}><View style={styles.eventDate}><Text style={styles.eventDayLabel}>{day}</Text><Text style={styles.mutedSmall}>{time}</Text></View><View style={styles.eventMarker} /><View style={ui.flex}><Text style={styles.rowTitle}>{title}</Text><Text style={styles.muted}>{type}</Text></View></View>;
}
function Legend({ color, label, borderColor }: { color: string; label: string; borderColor?: string }) {
  const styles = useStyles();
  return <View style={styles.legendItem}><View style={[styles.legendDot, { backgroundColor: color }, borderColor && { borderWidth: 1, borderColor }]} /><Text style={styles.mutedSmall}>{label}</Text></View>;
}


const useStyles = createThemedStyles((colors) => StyleSheet.create({
  content: { gap: 10 },
  attendanceList: { paddingHorizontal: 12, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 13 },
  attendanceRow: { minHeight: 62, flexDirection: 'row', alignItems: 'center', gap: 9, paddingVertical: 10 },
  attendanceDivider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  attendanceMarker: { width: 8, height: 8, borderRadius: 4 },
  attendanceMarkerPresent: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#89909A' },
  attendanceMarkerAbsent: { backgroundColor: colors.accent },
  attendanceDate: { color: colors.text, fontSize: 12, fontWeight: '700', textTransform: 'capitalize' },
  attendanceStatus: { overflow: 'hidden', borderRadius: 8, paddingHorizontal: 7, paddingVertical: 5, fontSize: 9, fontWeight: '800' },
  attendanceStatusPresent: { color: colors.success, backgroundColor: colors.successSurface },
  attendanceStatusAbsent: { color: colors.accent, backgroundColor: colors.accentSurface },
  dayDotPresent: { width: 6, height: 6, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#89909A' },
  dayDotAbsent: { width: 6, height: 6, backgroundColor: colors.accent },
  title: { color: colors.text, fontSize: 27, lineHeight: 33, fontWeight: '800', letterSpacing: -0.3 }, subtitle: { color: colors.muted, fontSize: 13, marginTop: 2 },
  notificationButton: { flexDirection: 'row', gap: 9 },
  notificationBadge: { minWidth: 19, height: 19, paddingHorizontal: 4, alignItems: 'center', justifyContent: 'center', borderRadius: 10, backgroundColor: colors.accent },
  notificationBadgeText: { color: colors.onAccent, fontSize: 9, lineHeight: 12, fontWeight: '900' },
  tabs: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, padding: 3, backgroundColor: colors.surfaceLow, borderColor: colors.border, borderWidth: 1, borderRadius: 14 },
  tab: { flexDirection: 'row', flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: 5, paddingHorizontal: 7, paddingVertical: 6, minHeight: 44, borderRadius: 10 },
  tabSelected: { backgroundColor: colors.accentSurface },
  tabText: { color: colors.muted, fontSize: 13, fontWeight: '600' },
  tabTextSelected: { color: colors.text, fontWeight: '800' },
  unreadCount: { color: colors.accentStrong, fontSize: 11, fontWeight: '800' },
  heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 9 }, headingTitle: { color: colors.text, fontSize: 16, fontWeight: '800' }, headingTrailing: { color: colors.accent, fontSize: 11, fontWeight: '700' }, messageBanner: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.accentSurface, borderRadius: 14, borderWidth: 1, borderColor: colors.accentBorder, padding: 14 }, bannerIcon: { width: 38, height: 38, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.accentBadge }, bannerIconText: { color: colors.accent, fontSize: 20, fontWeight: '700' }, bannerLabel: { color: colors.accent, fontSize: 9, fontWeight: '800', letterSpacing: 0.6 }, bannerTitle: { color: colors.text, fontSize: 14, fontWeight: '800', marginTop: 3 }, bannerSub: { color: colors.muted, fontSize: 11, marginTop: 2 },
  appointment: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 13, backgroundColor: colors.surface, borderRadius: 13, borderWidth: 1, borderColor: colors.border }, dateBlock: { width: 46, height: 52, borderRadius: 10, backgroundColor: colors.accentSurface, alignItems: 'center', justifyContent: 'center' }, dateDay: { color: colors.text, fontSize: 20, fontWeight: '900' }, dateMonth: { color: colors.accent, fontSize: 9, fontWeight: '800' }, kind: { color: colors.accent, fontSize: 9, fontWeight: '800', letterSpacing: 0.55 }, rowTitle: { color: colors.text, fontSize: 13, lineHeight: 18, fontWeight: '700', marginTop: 3 }, muted: { color: colors.muted, fontSize: 11, lineHeight: 16, marginTop: 2 }, mutedSmall: { color: colors.muted, fontSize: 9 }, status: { alignSelf: 'flex-start', paddingHorizontal: 7, paddingVertical: 5, backgroundColor: colors.successSurface, borderRadius: 6 }, statusText: { color: colors.success, fontSize: 8, fontWeight: '800' },
  list: { paddingHorizontal: 12, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 13 }, notification: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border }, unreadDot: { width: 8, height: 8, borderRadius: 4, marginTop: 5, backgroundColor: colors.accent }, readDot: { width: 8, height: 8, borderRadius: 4, marginTop: 5, backgroundColor: colors.border }, notificationMeta: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 }, allButton: { paddingVertical: 13, alignItems: 'center' }, allText: { color: colors.accent, fontSize: 12, fontWeight: '800' },
  team: { paddingHorizontal: 13, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 13 }, person: { flexDirection: 'row', alignItems: 'center', gap: 11, paddingVertical: 12 }, line: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border }, avatar: { width: 46, height: 46, borderRadius: 23, backgroundColor: colors.neutralBadge, alignItems: 'center', justifyContent: 'center' }, avatarText: { color: colors.text, fontSize: 13, fontWeight: '700' }, online: { color: colors.success, fontSize: 8 }, goalStrip: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 13, backgroundColor: colors.surface, borderRadius: 13, borderWidth: 1, borderColor: colors.border }, goalValue: { color: colors.accent, fontSize: 14, fontWeight: '900' }, progress: { height: 5, borderRadius: 5, backgroundColor: colors.accentSurface, overflow: 'hidden', marginTop: 9 }, progressFill: { height: '100%', backgroundColor: colors.accent, borderRadius: 5 },
  sectionIntro: { gap: 2, marginTop: 4, marginBottom: 3 },
  panelTitle: { color: colors.text, fontSize: 20, fontWeight: '800' },
  conversationList: { backgroundColor: colors.surface, borderRadius: 14, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
  conversation: { flexDirection: 'row', alignItems: 'center', gap: 11, minHeight: 76, paddingHorizontal: 12, paddingVertical: 11 },
  conversationDivider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  conversationPressed: { backgroundColor: colors.accentSurface },
  conversationBody: { flex: 1, gap: 3 },
  conversationTitle: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 6 },
  conversationName: { flex: 1, color: colors.text, fontSize: 15, fontWeight: '800' },
  conversationRole: { color: colors.muted, fontSize: 11 },
  conversationPreviewRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  conversationPreview: { flex: 1, color: colors.muted, fontSize: 13, lineHeight: 18 },
  conversationTime: { color: colors.muted, fontSize: 11, flexShrink: 1 },
  conversationTimeUnread: { color: colors.accentStrong, fontWeight: '700' },
  conversationUnreadDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.accent },
  notice: { gap: 4, padding: 13, backgroundColor: colors.surface, borderRadius: 13, borderWidth: 1, borderColor: colors.border },
  conversationHeader: { flexDirection: 'row', alignItems: 'center', gap: 11, paddingHorizontal: 16, paddingTop: 10, paddingBottom: 6 },
  closeConversation: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 11, backgroundColor: colors.surface },
  closeConversationText: { color: colors.accent, fontSize: 26, lineHeight: 30 },
  thread: { gap: 9 },
  messageBubble: { alignSelf: 'flex-start', maxWidth: '90%', paddingHorizontal: 13, paddingVertical: 10, backgroundColor: colors.surface, borderRadius: 14, borderTopLeftRadius: 4, borderWidth: 1, borderColor: colors.border },
  messageText: { color: colors.text, fontSize: 15, lineHeight: 22 },
  calendar: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 14, padding: 13 }, monthRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 }, monthButton: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 10, backgroundColor: colors.background }, monthArrow: { color: colors.text, fontSize: 23 }, monthTitle: { color: colors.text, fontSize: 15, fontWeight: '800', textTransform: 'capitalize' }, week: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: 8 }, weekday: { width: '13%', textAlign: 'center', color: colors.muted, fontSize: 10, fontWeight: '700' }, days: { flexDirection: 'row', flexWrap: 'wrap' }, dayCell: { width: '14.28%', height: 39, alignItems: 'center', justifyContent: 'center' }, dayNumber: { width: 31, height: 31, borderRadius: 16, alignItems: 'center', justifyContent: 'center' }, today: { backgroundColor: colors.accent }, eventDay: { borderWidth: 1, borderColor: colors.accentBorder }, dayText: { color: colors.text, fontSize: 11 }, todayText: { color: colors.onAccent, fontWeight: '900' }, dayDot: { position: 'absolute', bottom: 1, width: 4, height: 4, borderRadius: 2, backgroundColor: colors.accent }, legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 12, paddingTop: 11, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border }, legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 }, legendDot: { width: 6, height: 6, borderRadius: 3 }, eventRow: { minHeight: 62, flexDirection: 'row', alignItems: 'center', gap: 11, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border }, eventDate: { width: 50 }, eventDayLabel: { color: colors.text, fontSize: 10, fontWeight: '800' }, eventMarker: { width: 3, height: 30, borderRadius: 2, backgroundColor: colors.accent },
  plan: { padding: 15, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 14 }, planTitle: { color: colors.text, fontSize: 17, fontWeight: '800', marginTop: 7 }, planSection: { color: colors.text, fontSize: 13, fontWeight: '800', marginTop: 12 }, chipRow: { flexDirection: 'row', gap: 7, marginTop: 9 }, chip: { color: colors.text, fontSize: 10, paddingHorizontal: 9, paddingVertical: 6, borderRadius: 15, backgroundColor: colors.accentSurface }, chart: { padding: 14, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 14 }, chartMeta: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, chartValue: { color: colors.text, fontSize: 24, fontWeight: '900' }, chartUnit: { color: colors.muted, fontSize: 13 }, change: { color: colors.success, fontSize: 12, fontWeight: '800' }, chartArea: { height: 125, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-around', marginVertical: 9, paddingHorizontal: 8 }, barColumn: { height: '100%', flex: 1, alignItems: 'center', justifyContent: 'flex-end', gap: 5 }, bar: { width: 19, borderTopLeftRadius: 5, borderTopRightRadius: 5, backgroundColor: colors.accent, opacity: 0.85 }, barLabel: { color: colors.muted, fontSize: 9 }, secondaryAction: { padding: 13, borderRadius: 11, alignItems: 'center', borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface }, secondaryText: { color: colors.text, fontSize: 12, fontWeight: '800' },
  goalCard: { padding: 15, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 14, marginBottom: 2 }, goalTop: { flexDirection: 'row', justifyContent: 'space-between' }, achievementRow: { flexDirection: 'row', alignItems: 'center', gap: 11, padding: 12, backgroundColor: colors.surface, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.border }, achievementIcon: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 11, backgroundColor: colors.accentSurface }, unlocked: { color: colors.success, fontSize: 17, fontWeight: '900' }, footer: { color: colors.muted, fontSize: 9, lineHeight: 14, textAlign: 'center', marginTop: 3 },
}));
