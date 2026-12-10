import { StyleSheet, Text, View } from 'react-native';

import type { EquipmentExercise } from './catalog';
import { createThemedStyles, useAppTheme } from '@/components/app-theme';

export function MuscleTags({ muscles }: { muscles: string[] }) {
  const styles = useStyles();
  return (
    <View style={styles.tags}>
      {muscles.map((muscle, index) => (
        <Text key={muscle} style={[styles.tag, index === 0 && styles.primaryTag]}>{muscle}</Text>
      ))}
    </View>
  );
}

export function ExerciseInstructions({ exercise }: { exercise: EquipmentExercise }) {
  const styles = useStyles();
  const { ui } = useAppTheme();
  return (
    <View style={styles.card}>
      <Text accessibilityRole="header" style={styles.title}>Instruções de execução</Text>
      {exercise.steps.map((step, index) => (
        <Text key={step} style={ui.muted}>{index + 1}. {step}</Text>
      ))}
    </View>
  );
}

const useStyles = createThemedStyles((colors) => StyleSheet.create({
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tag: { color: colors.muted, backgroundColor: colors.surfaceRaised, borderRadius: 16, paddingHorizontal: 9, paddingVertical: 5, overflow: 'hidden', fontSize: 12 },
  primaryTag: { color: colors.accentStrong, backgroundColor: colors.accentBadge },
  card: { padding: 14, gap: 7, borderRadius: 12, borderLeftWidth: 3, borderLeftColor: colors.accent, backgroundColor: colors.surface },
  title: { color: colors.text, fontSize: 16, fontWeight: '700' },
}));
