import { useMemo, useState } from 'react';
import { type Animated, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { createThemedStyles, useAppTheme } from '@/components/app-theme';
import { TabScrollView } from '@/components/tab-scroll-view';

import { canCancelEnrollment, dateFromKey, getAvailabilityStatus, localDateKey, type AvailabilityStatus, type ClassDefinition } from './class-schedule';
import { useClassSchedule } from './class-schedule-context';

export type ClassNavigationRequest = { date?: string; classId?: string; requestId: number };

const statusLabels: Record<AvailabilityStatus, string> = {
  'opens-later': 'Ainda não abriu',
  available: 'Disponível',
  'last-spots': 'Últimas vagas',
  full: 'Lotada',
  enrolled: 'Inscrito',
  closed: 'Inscrições encerradas',
  'in-progress': 'A decorrer',
  cancelled: 'Cancelada',
};

export function ClassesScreen({ scrollY, initialDate, initialClassId }: { scrollY: Animated.Value; initialDate?: string; initialClassId?: string }) {
  const styles = useStyles();
  const { ui } = useAppTheme();
  const { busy, error, refresh, classes, enrolledClassIds, waitlistedClassIds, enroll, cancel, toggleWaitlist } = useClassSchedule();
  const days = useMemo(() => Array.from({ length: 14 }, (_, offset) => {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() + offset);
    return date;
  }), []);
  const [selectedDate, setSelectedDate] = useState(() => initialDate ?? localDateKey(new Date()));
  const focusedClassId = initialClassId ?? null;
  const dailyClasses = classes
    .filter((session) => session.date === selectedDate)
    .sort((left, right) => left.startTime.localeCompare(right.startTime));

  return (
    <View style={ui.flex}>
      <TabScrollView scrollY={scrollY} showsVerticalScrollIndicator={false}>
        <View style={ui.column}>
          <Text accessibilityRole="header" style={styles.heading}>Aulas</Text>
          <Text style={styles.subtitle}>Escolhe um dia e reserva a tua aula.</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.days}>
            {days.map((date) => {
              const dateKey = localDateKey(date);
              const selected = dateKey === selectedDate;
              const count = classes.filter((session) => session.date === dateKey).length;
              return (
                <Pressable
                  key={dateKey}
                  accessibilityRole="tab"
                  accessibilityLabel={`${date.toLocaleDateString('pt-PT', { weekday: 'long', day: 'numeric', month: 'long' })}, ${count} aulas`}
                  accessibilityState={{ selected }}
                  onPress={() => setSelectedDate(dateKey)}
                  style={[styles.day, selected && styles.daySelected]}
                >
                  <Text style={[styles.dayName, selected && styles.dayTextSelected]}>{date.toLocaleDateString('pt-PT', { weekday: 'short' }).replace('.', '')}</Text>
                  <Text style={[styles.dayNumber, selected && styles.dayTextSelected]}>{date.getDate()}</Text>
                  <View style={[styles.dayDot, count > 0 && styles.dayDotActive]} />
                </Pressable>
              );
            })}
          </ScrollView>
          <Text style={styles.selectedDate}>{dateFromKey(selectedDate).toLocaleDateString('pt-PT', { weekday: 'long', day: 'numeric', month: 'long' })}</Text>
          {dailyClasses.length ? dailyClasses.map((session) => {
            const enrolled = enrolledClassIds.includes(session.id);
            const waiting = waitlistedClassIds.includes(session.id);
            return (
              <ClassCard
                key={session.id}
                session={session}
                busy={busy}
                focused={session.id === focusedClassId}
                enrolled={enrolled}
                waiting={waiting}
                onEnroll={() => enroll(session.id)}
                onCancel={() => cancel(session.id)}
                onToggleWaitlist={() => toggleWaitlist(session.id)}
              />
            );
          }) : <Text style={styles.empty}>Não há aulas disponíveis neste dia.</Text>}
          {error ? <Text accessibilityLiveRegion="polite" style={ui.accentText}>{error}</Text> : null}
          <Pressable accessibilityRole="button" disabled={busy} style={ui.secondaryButton} onPress={() => void refresh()}>
            <Text style={ui.buttonText}>{busy ? 'A atualizar…' : 'Atualizar aulas'}</Text>
          </Pressable>
        </View>
      </TabScrollView>
    </View>
  );
}

function ClassCard({ session, busy, focused, enrolled, waiting, onEnroll, onCancel, onToggleWaitlist }: {
  session: ClassDefinition;
  busy: boolean;
  focused: boolean;
  enrolled: boolean;
  waiting: boolean;
  onEnroll: () => void;
  onCancel: () => void;
  onToggleWaitlist: () => void;
}) {
  const styles = useStyles();
  const { ui } = useAppTheme();
  const now = new Date();
  const status = getAvailabilityStatus(session, enrolled, now);
  const spaces = Math.max(0, session.capacity - session.participants);
  const canCancel = canCancelEnrollment(session, enrolled, now);
  const registrationClosesAt = new Date(session.registrationClosesAt);
  const cancellationClosesAt = new Date(session.cancellationClosesAt);
  const deadline = enrolled
    ? canCancel ? `Cancela até às ${formatTime(cancellationClosesAt)}` : 'Cancelamento encerrado'
    : status === 'opens-later' ? `Inscrições abrem ${formatRegistrationOpening(new Date(session.registrationOpensAt))}`
      : status === 'available' || status === 'last-spots' ? `Inscrição até ao início · ${formatTime(registrationClosesAt)}` : undefined;
  const progress = session.participants / session.capacity;
  const buttonLabel = status === 'enrolled'
    ? canCancel ? 'Cancelar inscrição' : 'Cancelamento encerrado'
    : status === 'available' || status === 'last-spots' ? 'Inscrever-me'
      : status === 'full' ? waiting ? 'Aviso ativo · remover' : 'Avisar-me quando houver vaga'
        : statusLabels[status];
  const action = status === 'enrolled' ? onCancel : status === 'full' ? onToggleWaitlist : onEnroll;
  const enabled = !busy && (status === 'enrolled' ? canCancel
    : status === 'available' || status === 'last-spots' || status === 'full');
  const statusStyle: Record<AvailabilityStatus, object> = {
    'opens-later': styles.status_opens_later,
    available: styles.status_available,
    'last-spots': styles.status_last_spots,
    full: styles.status_full,
    enrolled: styles.status_enrolled,
    closed: styles.status_closed,
    'in-progress': styles.status_in_progress,
    cancelled: styles.status_cancelled,
  };

  return (
    <View style={[styles.card, focused && styles.cardFocused]}>
      <View style={styles.cardTop}>
        <View style={styles.activityIcon}><Text style={styles.activityEmoji}>{session.icon}</Text></View>
        <View style={ui.flex}>
          <Text style={styles.activity}>{session.activity}</Text>
          <Text style={styles.instructor}>{session.instructor ? 'Instrutor · ' + session.instructor : session.location || 'Local por indicar'}</Text>
        </View>
        <Text style={[styles.status, statusStyle[status]]}>{statusLabels[status]}</Text>
      </View>
      <View style={styles.timeRow}>
        <Text style={styles.time}>{session.startTime}</Text>
        <Text style={styles.duration}>{session.durationMinutes} min</Text>
      </View>
      <Text style={styles.description}>{session.description}</Text>
      {session.muscles.length > 0 && <Text style={styles.muscles}>Músculos · {session.muscles.join(', ')}</Text>}
      <View style={styles.capacityRow}>
        <Text style={styles.capacity}>{session.participants}/{session.capacity} participantes</Text>
        <Text style={styles.spaces}>{spaces ? `${spaces} vagas` : 'Sem vagas'}</Text>
      </View>
      <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: session.capacity, now: session.participants }} style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
      </View>
      {deadline ? <Text style={styles.deadline}>{deadline}</Text> : null}
      {waiting ? <Text style={styles.waitingNote}>Se surgir uma vaga, receberás um aviso. A inscrição não é automática.</Text> : null}
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: !enabled }}
        disabled={!enabled}
        onPress={action}
        style={({ pressed }) => [styles.action, status === 'full' && styles.secondaryAction, !enabled && styles.disabledAction, pressed && enabled && styles.pressed]}
      >
        <Text style={[styles.actionText, !enabled && styles.disabledActionText, status === 'full' && styles.secondaryActionText]}>{buttonLabel}</Text>
      </Pressable>
      {status === 'full' && waiting ? <Text style={styles.demoNotice}>Consulta os avisos na aplicação.</Text> : null}
    </View>
  );
}

function formatRegistrationOpening(date: Date): string {
  const day = date.toLocaleDateString('pt-PT', { day: '2-digit', month: '2-digit' });
  return `a ${day}, às ${formatTime(date)}`;
}

function formatTime(date: Date): string {
  return date.toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' });
}

const useStyles = createThemedStyles((colors) => StyleSheet.create({
  heading: { color: colors.text, fontSize: 30, lineHeight: 36, fontWeight: '900' },
  subtitle: { color: colors.muted, fontSize: 13, marginTop: 2 },
  days: { gap: 7, paddingVertical: 11 },
  day: { width: 54, minHeight: 68, alignItems: 'center', justifyContent: 'center', gap: 3, borderRadius: 13, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  daySelected: { backgroundColor: colors.accentSurface, borderColor: colors.accent },
  dayName: { color: colors.muted, fontSize: 10, fontWeight: '700', textTransform: 'capitalize' },
  dayNumber: { color: colors.text, fontSize: 18, fontWeight: '800' },
  dayTextSelected: { color: colors.text },
  dayDot: { width: 4, height: 4, borderRadius: 2, backgroundColor: 'transparent' },
  dayDotActive: { backgroundColor: colors.accent },
  selectedDate: { color: colors.text, fontSize: 16, fontWeight: '800', textTransform: 'capitalize', marginBottom: 8 },
  empty: { color: colors.muted, backgroundColor: colors.surface, borderRadius: 12, padding: 18, textAlign: 'center' },
  card: { padding: 12, marginBottom: 8, backgroundColor: colors.surface, borderRadius: 14, borderWidth: 1, borderColor: colors.border, gap: 7 },
  cardFocused: { borderColor: colors.accent, borderWidth: 2, backgroundColor: colors.accentSurface },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  activityIcon: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: colors.background },
  activityEmoji: { fontSize: 23 },
  activity: { color: colors.text, fontSize: 16, fontWeight: '800' },
  instructor: { color: colors.muted, fontSize: 11, marginTop: 2 },
  status: { color: colors.text, fontSize: 9, lineHeight: 13, fontWeight: '800', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 10, backgroundColor: colors.neutralBadge, overflow: 'hidden' },
  status_opens_later: { color: colors.muted, backgroundColor: colors.neutralBadge },
  status_available: { color: colors.success, backgroundColor: colors.successSurface },
  status_last_spots: { color: colors.warning, backgroundColor: colors.warningSurface },
  status_full: { color: colors.accentStrong, backgroundColor: colors.accentSurface },
  status_enrolled: { color: colors.accent, backgroundColor: colors.accentSurface },
  status_closed: { color: colors.muted },
  status_in_progress: { color: colors.warning, backgroundColor: colors.warningSurface },
  status_cancelled: { color: colors.muted, backgroundColor: colors.neutralBadge },
  timeRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  time: { color: colors.text, fontSize: 19, fontWeight: '900' },
  duration: { color: colors.muted, fontSize: 11 },
  description: { color: colors.text, fontSize: 12, lineHeight: 17 },
  muscles: { color: colors.muted, fontSize: 11, lineHeight: 15 },
  capacityRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8, marginTop: 2 },
  capacity: { color: colors.muted, fontSize: 10 },
  spaces: { color: colors.text, fontSize: 10, fontWeight: '700' },
  progressTrack: { height: 4, borderRadius: 2, backgroundColor: colors.border, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 2, backgroundColor: colors.accent },
  deadline: { color: colors.muted, fontSize: 10 },
  waitingNote: { color: colors.muted, fontSize: 10, lineHeight: 14 },
  action: { minHeight: 44, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, borderRadius: 10, backgroundColor: colors.action },
  secondaryAction: { backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border },
  actionText: { color: colors.onAction, fontSize: 12, fontWeight: '800', textAlign: 'center' },
  disabledActionText: { color: colors.muted },
  secondaryActionText: { color: colors.accent },
  disabledAction: { backgroundColor: colors.background },
  pressed: { opacity: 0.7 },
  demoNotice: { color: colors.muted, fontSize: 9, lineHeight: 13 },
  disclaimer: { color: colors.muted, fontSize: 10, lineHeight: 15, textAlign: 'center', marginTop: 12 },
}));
