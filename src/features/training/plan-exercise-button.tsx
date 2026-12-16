import { Pressable, Text } from 'react-native';
import { useAppTheme } from '@/components/app-theme';
import { useWorkout } from '@/features/training/workout-context';
import type { EquipmentExercise } from './catalog';

export function PlanExerciseButton({ exercise, openPlan }: { exercise: EquipmentExercise; openPlan: () => void }) {
  const { ui } = useAppTheme();
  const { plan, startedAt, busy, exercises, includeExercise } = useWorkout();
  const included = exercises.some(({ id }) => id === exercise.id);
  if (!plan || (!included && startedAt !== null)) return null;
  return (
    <Pressable accessibilityRole="button" style={ui.secondaryButton} disabled={busy} onPress={async () => {
      if (!included && !await includeExercise(exercise)) return;
      openPlan();
    }}>
      <Text style={ui.buttonText}>{included ? 'Ver no plano de treino' : 'Adicionar ao plano de treino'}</Text>
    </Pressable>
  );
}

