import type { ReactNode } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';

import { Reveal } from '@/components/motion';
import { colors, ui } from '@/features/training/ui';

import type { ActivityDay } from './dashboard-data';

export function DashboardEntrance({ children, order = 0 }: { children: ReactNode; order?: number }) {
  return <Reveal order={order}>{children}</Reveal>;
}

export function DemoTag() {
  return <Text style={styles.demoTag}>CONTA DE DEMONSTRAÇÃO</Text>;
}

export function DashboardSection({ title, trailing }: { title: string; trailing?: string }) {
  return (
    <View style={styles.sectionHeading}>
      <Text accessibilityRole="header" style={styles.sectionTitle}>{title}</Text>
      {trailing ? <Text style={styles.trailing}>{trailing}</Text> : null}
    </View>
  );
}

export function NoticeCard({ notice }: { notice: { priority: 'high' | 'normal'; title: string; body: string; dateLabel: string } }) {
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
  return (
    <View style={styles.metric}>
      <Text style={styles.body}>{label}</Text>
      <Text style={[styles.metricValue, accent && styles.accentText]}>{value}</Text>
      <Text style={styles.small}>{detail}</Text>
    </View>
  );
}

export function GoalProgress({ current, goal }: { current: number; goal: number }) {
  const progress = goal > 0 ? Math.min(current / goal, 1) : 0;
  return (
    <View style={styles.goal}>
      <View style={styles.sectionHeading}>
        <Text style={styles.body}>Objetivo semanal</Text>
        <Text style={styles.trailing}>{current} de {goal} treinos</Text>
      </View>
      <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 1, now: progress }} style={styles.track}>
        <View style={[styles.fill, { width: `${progress * 100}%` }]} />
      </View>
    </View>
  );
}

export function ActivityCalendar({ days }: { days: readonly ActivityDay[] }) {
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

const styles = StyleSheet.create({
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
  goal: { marginTop: 14 },
  track: { height: 5, marginTop: 7, borderRadius: 4, backgroundColor: '#421719', overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 4, backgroundColor: colors.accent },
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
});
