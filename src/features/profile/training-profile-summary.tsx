import { StyleSheet, Text, View } from 'react-native';

import { createThemedStyles } from '@/components/app-theme';

import { useAppPreferences } from './profile-preferences-context';
import { emptyTrainingProfile, weekdays, type DayType, type WeeklySchedule } from './training-profile';

const numberFormatter = new Intl.NumberFormat('pt-PT', { maximumFractionDigits: 9, useGrouping: false });

function formatMetric(value: number | null, unit: string) {
  return value === null ? 'Por definir' : numberFormatter.format(value) + ' ' + unit;
}

function formatDays(schedule: WeeklySchedule, type: DayType) {
  const selected = weekdays.filter(({ id }) => schedule[id] === type);
  if (!selected.length) return 'Por definir';
  return selected.length + (selected.length === 1 ? ' dia · ' : ' dias · ') + selected.map(({ short }) => short).join(', ');
}

export function TrainingProfileSummary() {
  const styles = useStyles();
  const { trainingProfile } = useAppPreferences();
  const profile = trainingProfile ?? emptyTrainingProfile;

  return (
    <View style={styles.summary}>
      <View style={styles.metrics}>
        <SummaryValue label="Idade" value={formatMetric(profile.age, profile.age === 1 ? 'ano' : 'anos')} />
        <SummaryValue label="Peso" value={formatMetric(profile.weightKg, 'kg')} />
        <SummaryValue label="Altura" value={formatMetric(profile.heightCm, 'cm')} />
      </View>
      <SummaryValue label="Dias de treino" value={formatDays(profile.schedule, 'training')} />
      <SummaryValue label="Dias de descanso" value={formatDays(profile.schedule, 'rest')} />
      <SummaryValue label="Metas" value={profile.goals || 'Por definir'} />
    </View>
  );
}

function SummaryValue({ label, value }: { label: string; value: string }) {
  const styles = useStyles();
  return (
    <View style={styles.valueGroup}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

const useStyles = createThemedStyles((colors) => StyleSheet.create({
  summary: { backgroundColor: colors.surface, padding: 15, gap: 12 },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  valueGroup: { flexGrow: 1, gap: 3 },
  label: { color: colors.muted, fontSize: 12, fontWeight: '700' },
  value: { color: colors.text, fontSize: 14, lineHeight: 20 },
}));
