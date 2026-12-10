import type { ReactNode } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';

import { Reveal } from '@/components/motion';
import { createThemedStyles, useAppTheme } from '@/components/app-theme';

import type { ActivityDay } from './dashboard-data';

export function DashboardEntrance({ children, order = 0 }: { children: ReactNode; order?: number }) {
  return <Reveal order={order}>{children}</Reveal>;
}

export function DemoTag() {
  const styles = useStyles();
  return <Text style={styles.demoTag}>CONTA DE DEMONSTRAÇÃO</Text>;
}

export function DashboardSection({ title, trailing }: { title: string; trailing?: string }) {
  const styles = useStyles();
  return (
    <View style={styles.sectionHeading}>
      <Text accessibilityRole="header" style={styles.sectionTitle}>{title}</Text>
      {trailing ? <Text style={styles.trailing}>{trailing}</Text> : null}
    </View>
  );
}

export function NoticeCard({ notice }: { notice: { priority: 'high' | 'normal'; title: string; body: string; dateLabel: string } }) {
  const styles = useStyles();
  const { ui } = useAppTheme();
  return (
    <View style={[styles.notice, notice.priority === 'high' && styles.priorityNotice]}>
      <View style={ui.flex}>
        <Text style={styles.noticeTitle}>{notice.title}</Text>
        <Text style={styles.body}>{notice.body}</Text>
      </View>
      <Text style={styles.trailing}>{notice.dateLabel}</Text>
    </View>
  );
}

export function MetricCard({ label, value, detail, accent = false }: { label: string; value: string; detail: string; accent?: boolean }) {
  const styles = useStyles();
  return (
    <View style={styles.metric}>
      <Text style={styles.body}>{label}</Text>
      <Text style={[styles.metricValue, accent && styles.accentText]}>{value}</Text>
      <Text style={styles.small}>{detail}</Text>
    </View>
  );
}

export function PersonalObjectives() {
  const styles = useStyles();
  return (
    <View style={styles.objectives}>
      <ObjectiveCard
        label="OBJETIVO DE TREINO"
        value="3/4"
        title="Treinar quatro vezes esta semana"
        progress={0.75}
        detail="Falta 1 treino para completar o objetivo."
      />
      <ObjectiveCard
        label="OBJETIVO DE BEM-ESTAR"
        value="5/7"
        title="Manter a consistência"
        progress={5 / 7}
        detail="5 dias ativos esta semana."
      />
      <View style={styles.achievementHeading}>
        <Text style={styles.sectionTitle}>Conquistas</Text>
        <Text style={styles.trailing}>2 desbloqueadas</Text>
      </View>
      <Achievement icon="✦" title="Primeira semana" detail="Completaste o teu primeiro objetivo semanal." />
      <Achievement icon="↗" title="Sempre em movimento" detail="Treinaste em três dias diferentes." />
    </View>
  );
}

function ObjectiveCard({ label, value, title, progress, detail }: {
  label: string; value: string; title: string; progress: number; detail: string;
}) {
  const styles = useStyles();
  return (
    <View style={styles.objectiveCard}>
      <View style={styles.objectiveHeader}>
        <Text style={styles.demoTag}>{label}</Text>
        <Text style={styles.objectiveValue}>{value}</Text>
      </View>
      <Text style={styles.noticeTitle}>{title}</Text>
      <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 1, now: progress }} style={styles.objectiveTrack}>
        <View style={[styles.objectiveFill, { width: `${progress * 100}%` }]} />
      </View>
      <Text style={styles.small}>{detail}</Text>
    </View>
  );
}

function Achievement({ icon, title, detail }: { icon: string; title: string; detail: string }) {
  const styles = useStyles();
  const { ui } = useAppTheme();
  return (
    <View style={styles.achievement}>
      <View style={styles.achievementIcon}><Text style={styles.achievementIconText}>{icon}</Text></View>
      <View style={ui.flex}>
        <Text style={styles.achievementTitle}>{title}</Text>
        <Text style={styles.small}>{detail}</Text>
      </View>
      <Text style={styles.achievementCheck}>✓</Text>
    </View>
  );
}

export function ActivityCalendar({ days }: { days: readonly ActivityDay[] }) {
  const styles = useStyles();
  return (
    <View style={styles.calendar}>
      {days.map((day) => (
        <View key={day.label} style={styles.calendarDay}>
          <View style={[styles.calendarDot, day.state !== 'empty' && day.state !== 'rest' && styles.calendarActive, day.state === 'planned' && styles.calendarPlanned]} />
          <Text style={styles.small}>{day.label}</Text>
        </View>
      ))}
    </View>
  );
}

export function EvolutionChart({ values, labels, unit, exercise, change, record, goal }: {
  values: readonly number[]; labels: readonly string[]; unit: string; exercise: string; change: string; record: string; goal: number;
}) {
  const styles = useStyles();
  const { ui } = useAppTheme();
  const max = Math.max(goal, ...values, 1);
  return (
    <View style={styles.chartCard}>
      <View style={styles.chartHeading}>
        <View style={ui.flex}>
          <Text style={styles.noticeTitle}>{exercise}</Text>
          <Text style={styles.small}>Carga registada ({unit})</Text>
        </View>
        <Text style={styles.change}>{change}</Text>
      </View>
      <View style={styles.chart}>
        {values.map((value, index) => (
          <View key={`${labels[index]}-${value}`} style={styles.chartColumn}>
            <Text style={styles.chartValue}>{value}</Text>
            <View style={styles.barTrack}><Animated.View style={[styles.bar, { height: `${Math.max((value / max) * 100, 8)}%` }]} /></View>
            <Text style={styles.small}>{labels[index]}</Text>
          </View>
        ))}
      </View>
      <Text style={styles.small}>Recorde pessoal: {record} · Objetivo: {goal} {unit}</Text>
    </View>
  );
}

export function CommitmentList({ items, dayLabel }: {
  items: readonly { id: string; kind: string; name: string; daysFromToday: number; time: string }[];
  dayLabel: (daysFromToday: number) => string;
}) {
  const styles = useStyles();
  const { ui } = useAppTheme();
  return (
    <View style={styles.commitments}>
      {items.map((item) => (
        <View key={item.id} style={styles.commitmentRow}>
          <View style={styles.commitmentTime}>
            <Text style={styles.commitmentDay}>{dayLabel(item.daysFromToday)}</Text>
            <Text style={styles.small}>{item.time}</Text>
          </View>
          <View style={ui.flex}>
            <Text style={styles.commitmentName}>{item.name}</Text>
            <Text style={styles.small}>{item.kind}</Text>
          </View>
          <View style={styles.commitmentMarker} />
        </View>
      ))}
    </View>
  );
}

const useStyles = createThemedStyles((colors) => StyleSheet.create({
  demoTag: { color: colors.accent, fontSize: 9, lineHeight: 14, fontWeight: '800', letterSpacing: 0.8 },
  sectionHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 9 },
  sectionTitle: { color: colors.text, fontSize: 16, fontWeight: '800' },
  trailing: { color: colors.muted, fontSize: 11 },
  notice: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, padding: 13, borderRadius: 11, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  priorityNotice: { borderLeftWidth: 3, borderLeftColor: colors.accent },
  noticeTitle: { color: colors.text, fontSize: 14, fontWeight: '700' },
  body: { color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 3 },
  metric: { flex: 1, padding: 12, minHeight: 83, justifyContent: 'center' },
  metricValue: { color: colors.text, fontSize: 23, lineHeight: 28, fontWeight: '900', marginTop: 4 },
  accentText: { color: colors.accent },
  small: { color: colors.muted, fontSize: 10, lineHeight: 15 },
  objectives: { gap: 9 },
  objectiveCard: { padding: 14, borderRadius: 12, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  objectiveHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  objectiveValue: { color: colors.accent, fontSize: 14, fontWeight: '900' },
  objectiveTrack: { height: 5, marginTop: 9, borderRadius: 4, backgroundColor: colors.accentBadge, overflow: 'hidden' },
  objectiveFill: { height: '100%', borderRadius: 4, backgroundColor: colors.accent },
  achievementHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 3 },
  achievement: { flexDirection: 'row', alignItems: 'center', gap: 11, padding: 12, backgroundColor: colors.surface, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  achievementIcon: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 11, backgroundColor: colors.accentSurface },
  achievementIconText: { color: colors.text, fontSize: 18 },
  achievementTitle: { color: colors.text, fontSize: 13, fontWeight: '700' },
  achievementCheck: { color: colors.success, fontSize: 17, fontWeight: '900' },
  calendar: { flexDirection: 'row', justifyContent: 'space-between', gap: 4 },
  calendarDay: { alignItems: 'center', gap: 6 },
  calendarDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.border },
  calendarActive: { backgroundColor: colors.accent },
  calendarPlanned: { backgroundColor: colors.action, borderWidth: 1, borderColor: colors.accent },
  chartCard: { padding: 14, borderRadius: 12, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  chartHeading: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  change: { color: colors.accent, fontSize: 15, fontWeight: '800' },
  chart: { flexDirection: 'row', height: 110, alignItems: 'flex-end', justifyContent: 'space-around', marginVertical: 12 },
  chartColumn: { flex: 1, height: '100%', alignItems: 'center', justifyContent: 'flex-end', gap: 3 },
  chartValue: { color: colors.text, fontSize: 9, fontWeight: '700' },
  barTrack: { height: 68, width: '48%', justifyContent: 'flex-end', backgroundColor: colors.background, borderRadius: 5, overflow: 'hidden' },
  bar: { width: '100%', borderRadius: 5, backgroundColor: colors.accent },
  commitments: { paddingHorizontal: 13, borderRadius: 12, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  commitmentRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  commitmentTime: { width: 76 },
  commitmentDay: { color: colors.accent, fontSize: 11, fontWeight: '800' },
  commitmentName: { color: colors.text, fontSize: 13, fontWeight: '700' },
  commitmentMarker: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.accent },
}));
