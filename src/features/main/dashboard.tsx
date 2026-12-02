import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Reveal } from '@/components/motion';
import { useDemoSession } from '@/features/session/demo-session';
import { colors, ui } from '@/features/training/ui';
import { workout } from '@/features/training/workout';

const weeklyStats = [
  { label: 'Treinos', value: '3' },
  { label: 'Tempo de treino', value: '2 h 40 min' },
  { label: 'Séries', value: '24' },
];

const recentWorkouts = [
  { name: 'Pull Day B', date: '3 de outubro', duration: '52 min' },
  { name: 'Legs Day', date: '1 de outubro', duration: '48 min' },
];

export function DashboardScreen({ openSettings, openTraining }: {
  openSettings: () => void;
  openTraining: (exerciseId?: string) => void;
}) {
  const { sets } = useDemoSession();
  const nextExercise = workout.exercises.find(
    (exercise) => sets.filter((entry) => entry.exerciseId === exercise.id).length < exercise.target,
  );

  const date = new Intl.DateTimeFormat('pt-PT', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date());

  return (
    <View style={ui.screen}>
      <ScrollView contentContainerStyle={ui.scroll}>
        <View style={[ui.column, styles.content]}>
          <Reveal><View style={styles.row}>
            <View style={ui.flex}>
              <Text accessibilityRole="header" style={styles.greeting}>Olá, Tomás!</Text>
              <Text style={ui.muted}>{date}</Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Abrir definições"
              onPress={openSettings}
              style={styles.avatar}
            >
              <Text style={ui.buttonText}>TL</Text>
            </Pressable>
          </View></Reveal>

          <Reveal order={1}><View style={ui.group}>
            <Text accessibilityRole="header" style={styles.section}>TREINO DE HOJE</Text>
            <View style={[styles.card, styles.highlight]}>
              <Text style={styles.pill}>{workout.title.toUpperCase()}</Text>
              {workout.exercises.map((exercise) => (
                <View key={exercise.id} style={styles.exercise}>
                  <Text style={[styles.body, ui.flex]}>{exercise.name}</Text>
                  <Text style={styles.prescription}>{exercise.target} × {exercise.reps}</Text>
                </View>
              ))}
              <Pressable
                accessibilityRole="button"
                onPress={() => openTraining(nextExercise?.id)}
                style={[ui.primaryButton, styles.start]}
              >
                <Text style={ui.buttonText}>{nextExercise ? sets.length ? 'CONTINUAR TREINO' : 'INICIAR TREINO' : 'VER TREINO'}</Text>
              </Pressable>
            </View>
          </View></Reveal>

          <Reveal order={2}><View style={[styles.card, styles.highlight, styles.streak]}>
            <View style={ui.flex}>
              <Text style={styles.cardTitle}>7 dias seguidos</Text>
              <Text style={ui.muted}>Sequência de exemplo</Text>
            </View>
            <View accessible={false} style={styles.dots}>
              {Array.from({ length: 7 }, (_, index) => <View key={index} style={styles.dot} />)}
            </View>
          </View></Reveal>

          <Reveal order={3}><View style={ui.group}>
            <Text accessibilityRole="header" style={styles.section}>ESTA SEMANA</Text>
            <View style={styles.stats}>
              {weeklyStats.map((item, index) => (
                <View key={item.label} style={[styles.card, styles.stat]}>
                  <Text style={[styles.statValue, index === 0 && ui.accentText]}>
                    {item.label === 'Séries' ? 24 + sets.length : item.value}
                  </Text>
                  <Text style={styles.statLabel}>{item.label}</Text>
                </View>
              ))}
            </View>
          </View></Reveal>

          <Reveal order={4}><View style={ui.group}>
            <Text accessibilityRole="header" style={styles.section}>TREINOS RECENTES</Text>
            {recentWorkouts.map((item) => (
              <View key={item.name} style={[styles.card, styles.row]}>
                <View style={ui.flex}>
                  <Text style={styles.cardTitle}>{item.name}</Text>
                  <Text style={ui.muted}>{item.date}</Text>
                </View>
                <Text style={ui.muted}>{item.duration}</Text>
              </View>
            ))}
            <Text style={ui.muted}>Os indicadores e treinos anteriores incluem dados de exemplo.</Text>
          </View></Reveal>
        </View>
      </ScrollView>

    </View>
  );
}

const styles = StyleSheet.create({
  content: { gap: 18 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  greeting: { color: colors.text, fontSize: 26, fontWeight: '800', letterSpacing: -0.5 },
  avatar: { minWidth: 48, minHeight: 48, padding: 8, borderRadius: 28, backgroundColor: colors.action, justifyContent: 'center' },
  section: { color: colors.accent, fontSize: 12, fontWeight: '800', letterSpacing: 0.6 },
  card: { backgroundColor: colors.surface, borderRadius: 16, padding: 14 },
  highlight: { borderLeftWidth: 3, borderLeftColor: colors.accent },
  pill: { alignSelf: 'flex-start', borderRadius: 20, backgroundColor: '#441619', color: '#FF797D', fontSize: 12, fontWeight: '800', paddingVertical: 6, paddingHorizontal: 10, marginBottom: 8 },
  exercise: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 6, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  body: { color: colors.text, fontSize: 15 },
  prescription: { color: colors.accent, fontSize: 15, fontWeight: '700' },
  start: { marginTop: 12 },
  streak: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 12 },
  cardTitle: { color: colors.text, fontSize: 16, fontWeight: '700' },
  dots: { flexDirection: 'row', gap: 4 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.accent },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  stat: { flexGrow: 1, flexBasis: 90, gap: 4, padding: 12 },
  statValue: { color: colors.text, fontSize: 21, fontWeight: '800' },
  statLabel: { color: colors.muted, fontSize: 13 },
});
