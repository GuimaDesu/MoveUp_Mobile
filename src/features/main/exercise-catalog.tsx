import { useWorkout } from '@/features/training/workout-context';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { Reveal } from '@/components/motion';
import { searchExercises } from '@/features/training/catalog';
import { ExerciseInstructions } from '@/features/training/exercise-instructions';
import { ExerciseMedia } from '@/features/training/exercise-media';
import { createThemedStyles, useAppTheme } from '@/components/app-theme';

import { PlanExerciseButton } from '@/features/training/plan-exercise-button';

export function ExerciseCatalogScreen({ openScanner, openPlan }: { openScanner: () => void; openPlan: () => void }) {
  const styles = useStyles();
  const { colors, ui } = useAppTheme();
  const [query, setQuery] = useState('');
  const { exerciseCatalog } = useWorkout();
  const muscleGroups = ['Todos', ...new Set(exerciseCatalog.map((item) => item.group))];
  const [group, setGroup] = useState('Todos');
  const [expanded, setExpanded] = useState<string>();
  const exercises = searchExercises(query, group, exerciseCatalog);

  return (
    <View style={ui.screen}>
      <ScrollView contentContainerStyle={ui.scroll} keyboardShouldPersistTaps="handled">
        <View style={[ui.column, styles.content]}>
          <Reveal>
            <Text accessibilityRole="header" style={styles.heading}>Exercícios</Text>
            <TextInput
              accessibilityLabel="Pesquisar exercícios"
              placeholder="Pesquisar exercícios"
              placeholderTextColor={colors.muted}
              value={query}
              onChangeText={setQuery}
              autoCorrect={false}
              returnKeyType="search"
              style={ui.input}
            />
          </Reveal>
          <Reveal order={1}>
            <ScrollView horizontal nestedScrollEnabled showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.filters}>
              {muscleGroups.map((item) => (
                <Pressable
                  key={item}
                  accessibilityRole="button"
                  accessibilityState={{ selected: group === item }}
                  onPress={() => setGroup(item)}
                  style={[styles.chip, group === item && styles.selected]}
                >
                  <Text style={[ui.buttonText, group === item && ui.onAction]}>{item}</Text>
                </Pressable>
              ))}
            </ScrollView>
          </Reveal>
          {exercises.map((exercise, index) => (
            <Reveal key={exercise.id} order={index + 2}>
              <View style={styles.card}>
                <View style={styles.row}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ expanded: expanded === exercise.id }}
                    onPress={() => setExpanded(expanded === exercise.id ? undefined : exercise.id)}
                    style={styles.details}
                  >
                    <Text style={styles.title}>{exercise.name}</Text>
                    <Text style={ui.muted}>{exercise.muscles.join(' · ')}</Text>
                    <Text style={styles.equipment}>{exercise.equipment}</Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Abrir leitor de QR"
                    onPress={openScanner}
                    style={styles.scan}
                  >
                    <Text accessible={false} style={styles.scanIcon}>⌗</Text>
                    <Text style={styles.scanLabel}>QR</Text>
                  </Pressable>
                </View>
                {expanded === exercise.id && <>
                  <Text style={ui.muted}>{exercise.description}</Text>
                  <ExerciseMedia exercise={exercise} />
                  <ExerciseInstructions exercise={exercise} />
                  <PlanExerciseButton exercise={exercise} openPlan={openPlan} />
                </>}
              </View>
            </Reveal>
          ))}
          {!exercises.length && <Text accessibilityLiveRegion="polite" style={ui.muted}>Nenhum exercício encontrado.</Text>}
        </View>
      </ScrollView>
    </View>
  );
}

const useStyles = createThemedStyles((colors) => StyleSheet.create({
  content: { gap: 12 },
  heading: { color: colors.text, fontSize: 32, fontWeight: '900', marginBottom: 10 },
  filters: { gap: 8 },
  chip: { backgroundColor: colors.surface, borderRadius: 24, minHeight: 44, paddingHorizontal: 15, justifyContent: 'center' },
  selected: { backgroundColor: colors.action },
  card: { backgroundColor: colors.surface, borderRadius: 15, borderLeftWidth: 3, borderLeftColor: colors.accent, padding: 12, gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  details: { flex: 1, gap: 5, minHeight: 48, justifyContent: 'center' },
  title: { color: colors.text, fontSize: 17, fontWeight: '800' },
  equipment: { alignSelf: 'flex-start', color: colors.muted, backgroundColor: colors.background, borderRadius: 16, paddingHorizontal: 9, paddingVertical: 3, overflow: 'hidden' },
  scan: { alignItems: 'center', justifyContent: 'center', minWidth: 52, minHeight: 58, backgroundColor: colors.background, borderRadius: 12 },
  scanIcon: { color: colors.accent, fontSize: 24, fontWeight: '800' },
  scanLabel: { color: colors.accent, fontSize: 11, fontWeight: '700' },
}));
