import { useAppPreferences } from '@/features/profile/profile-preferences-context';
import { useWorkout } from '@/features/training/workout-context';
import { loadProgress, weeklyProgress } from './dashboard-data';
import type { ReactNode } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';

import { Reveal } from '@/components/motion';
import { createThemedStyles, useAppTheme } from '@/components/app-theme';
import type { HomeSectionId } from '@/features/profile/profile-preferences';

import { DashboardIcon } from './dashboard-icon';

export function DashboardEntrance({ children, order = 0 }: { children: ReactNode; order?: number }) {
  return <Reveal order={order}>{children}</Reveal>;
}

export function DashboardSection({ title, trailing, sectionId, compact = false }: { title: string; trailing?: string; sectionId?: HomeSectionId; compact?: boolean }) {
  const styles = useStyles();
  const { colors } = useAppTheme();
  return (
    <View style={[styles.sectionHeading, compact && styles.compactSectionHeading]}>
      {sectionId ? <DashboardIcon name={sectionId} color={colors.accentStrong} size={compact ? 16 : 19} /> : null}
      <Text accessibilityRole="header" numberOfLines={1} style={[styles.sectionTitle, compact && styles.compactSectionTitle]}>{title}</Text>
      {trailing ? <Text numberOfLines={1} style={[styles.trailing, compact && styles.compactTrailing]}>{trailing}</Text> : null}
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

export function useWeeklyProgress() {
  const { trainingProfile } = useAppPreferences();
  const { history } = useWorkout();
  return weeklyProgress(history, trainingProfile);
}

export function useLoadProgress() {
  const { history, exerciseCatalog } = useWorkout();
  return loadProgress(history, exerciseCatalog);
}

export function PersonalObjectives() {
  const week = useWeeklyProgress();
  const styles = useStyles();
  return (
    <View style={styles.objectives}>
      <ObjectiveCard
        label="OBJETIVO DE TREINO"
        value={week.value}
        title={week.goals || (week.target ? 'Cumprir o plano semanal' : 'Define a tua semana')}
        progress={week.progress}
        detail={week.target ? 'Dias de treino concluídos esta semana.' : 'Escolhe os dias de treino no Perfil.'}
      />
      <ObjectiveCard
        label="DIAS ATIVOS"
        value={week.days + '/7'}
        title="Manter a consistência"
        progress={week.days / 7}
        detail={week.total === 1 ? '1 treino esta semana.' : week.total + ' treinos esta semana.'}
      />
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
        <Text style={styles.objectiveLabel}>{label}</Text>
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

export function EvolutionChart() {
  const styles = useStyles();
  const { ui } = useAppTheme();
  const { values, labels, exercise, change, record } = useLoadProgress();
  const max = Math.max(...values, 1);
  return (
    <View style={styles.chartCard}>
      <View style={styles.chartHeading}>
        <View style={ui.flex}>
          <Text style={styles.noticeTitle}>{exercise}</Text>
          <Text style={styles.small}>{values.length ? 'Carga registada (kg)' : 'Regista a primeira série para começares o gráfico.'}</Text>
        </View>
        <Text style={styles.change}>{change}</Text>
      </View>
      <View style={styles.chart}>
        {values.length === 0 && Array.from({ length: 5 }, (_, index) => (
          <View key={index} aria-hidden style={styles.chartColumn}>
            <View style={styles.barTrack} />
            <Text style={styles.small}>—</Text>
          </View>
        ))}
        {values.map((value, index) => (
          <View key={index} style={styles.chartColumn}>
            <Text style={styles.chartValue}>{value}</Text>
            <View style={styles.barTrack}><Animated.View style={[styles.bar, { height: `${Math.max((value / max) * 100, 8)}%` }]} /></View>
            <Text style={styles.small}>{labels[index]}</Text>
          </View>
        ))}
      </View>
      <Text style={styles.small}>Recorde pessoal · {record}</Text>
    </View>
  );
}

const useStyles = createThemedStyles((colors) => StyleSheet.create({
  sectionHeading: { flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 7 },
  compactSectionHeading: { gap: 5, marginBottom: 2 },
  sectionTitle: { flex: 1, minWidth: 0, color: colors.text, fontSize: 16, fontWeight: '800' },
  compactSectionTitle: { fontSize: 12, lineHeight: 16 },
  trailing: { color: colors.muted, fontSize: 11 },
  compactTrailing: { fontSize: 10, flexShrink: 0 },
  notice: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, padding: 13, borderRadius: 11, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  priorityNotice: { borderLeftWidth: 3, borderLeftColor: colors.accent },
  noticeTitle: { color: colors.text, fontSize: 14, fontWeight: '700' },
  body: { color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 3 },
  small: { color: colors.muted, fontSize: 10, lineHeight: 15 },
  objectives: { gap: 7 },
  objectiveCard: { padding: 12, borderRadius: 12, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  objectiveHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  objectiveLabel: { color: colors.accent, fontSize: 9, lineHeight: 14, fontWeight: '800', letterSpacing: 0.8 },
  objectiveValue: { color: colors.accent, fontSize: 14, fontWeight: '900' },
  objectiveTrack: { height: 5, marginTop: 9, borderRadius: 4, backgroundColor: colors.accentBadge, overflow: 'hidden' },
  objectiveFill: { height: '100%', borderRadius: 4, backgroundColor: colors.accent },
  chartCard: { padding: 14, borderRadius: 12, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  chartHeading: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  change: { color: colors.accent, fontSize: 15, fontWeight: '800' },
  chart: { flexDirection: 'row', height: 110, alignItems: 'flex-end', justifyContent: 'space-around', marginVertical: 12 },
  chartColumn: { flex: 1, height: '100%', alignItems: 'center', justifyContent: 'flex-end', gap: 3 },
  chartValue: { color: colors.text, fontSize: 9, fontWeight: '700' },
  barTrack: { height: 68, width: '48%', justifyContent: 'flex-end', backgroundColor: colors.background, borderRadius: 5, overflow: 'hidden' },
  bar: { width: '100%', borderRadius: 5, backgroundColor: colors.accent },
}));
