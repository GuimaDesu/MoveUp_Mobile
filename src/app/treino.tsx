import { useWorkout } from '@/features/training/workout-context';
import { Redirect, router, useIsFocused, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Animated, Pressable, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppTheme } from '@/components/app-theme';
import { DashboardWidgetDetail } from '@/features/main/dashboard-widget-detail';
import { HistoryScreen, ManualActivityScreen } from '@/features/main/activity-log';
import { ExerciseCatalogScreen } from '@/features/main/exercise-catalog';
import { ScannerScreen } from '@/features/main/scanner';
import { TrainingScreen } from '@/features/main/training';
import { type TrainingAction } from '@/features/main/training-actions';

export default function TrainingRoute() {
  const { action, exercise, entry } = useLocalSearchParams<{ action?: string; exercise?: string; entry?: string }>();
  const { ui } = useAppTheme();
  const { busy, error, refresh } = useWorkout();
  const active = useIsFocused();
  const [scrollY] = useState(() => new Animated.Value(0));
  const destination = (next: TrainingAction) => ({ pathname: '/treino' as const, params: { action: next } });
  function back() {
    if (router.canGoBack()) router.back();
    else router.replace('/inicio');
  }
  function showExercise(id?: string) {
    if (!id) { back(); return; }
    const route = { pathname: '/treino' as const, params: { action: 'training', exercise: id } };
    if (exercise) router.replace(route);
    else router.push(route);
  }

  let screen;
  switch (action) {
    case 'training':
      screen = <TrainingScreen active={active} scrollY={scrollY} exerciseId={exercise} onSelectExercise={showExercise}
        onHome={back} onFinish={() => router.replace(destination('history'))} />;
      break;
    case 'scanner':
      screen = <ScannerScreen active={active} scrollY={scrollY} onBack={back} openPlan={() => router.push(destination('training'))} />;
      break;
    case 'exercises':
      screen = <ExerciseCatalogScreen openScanner={() => router.push(destination('scanner'))} openPlan={() => router.push(destination('training'))} />;
      break;
    case 'activity':
      screen = <ManualActivityScreen onSaved={() => router.replace(destination('history'))} />;
      break;
    case 'history':
      screen = <HistoryScreen key={`${entry ?? ''}-${exercise ?? ''}`} selectedActivityId={entry} selectedExerciseId={exercise} />;
      break;
    case 'objectives':
      screen = <DashboardWidgetDetail section="objectives" />;
      break;
    case 'evolution':
      screen = <DashboardWidgetDetail section="evolution" />;
      break;
    default:
      return <Redirect href="/inicio" />;
  }
  return <SafeAreaView style={ui.screen}>
    {action !== 'training' && action !== 'scanner' &&
      <Pressable accessibilityRole="button" onPress={back} style={{ alignSelf: 'flex-start', justifyContent: 'center', minHeight: 44, paddingHorizontal: 18 }}>
        <Text style={ui.accentText}>‹  Voltar</Text>
      </Pressable>}
    {error && !busy ? <Pressable accessibilityRole="button" onPress={() => void refresh()} style={ui.secondaryButton}>
      <Text style={ui.accentText}>{error} Toca para atualizar.</Text>
    </Pressable> : null}
    {busy ? <Text accessibilityLiveRegion="polite" style={ui.muted}>A sincronizar…</Text> : null}
    {screen}
  </SafeAreaView>;
}
