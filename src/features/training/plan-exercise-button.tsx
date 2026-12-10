import { Pressable, Text } from 'react-native';
import { useAppTheme } from '@/components/app-theme';
import { useDemoSession } from '@/features/session/demo-session';
import type { EquipmentExercise } from './catalog';

export function PlanExerciseButton({ exercise, openPlan }: { exercise: EquipmentExercise; openPlan: () => void }) {
  const { ui } = useAppTheme();
  const { exercises, includeExercise } = useDemoSession();
  const included = exercises.some(({ id }) => id === exercise.id);
  return (
    <Pressable accessibilityRole="button" style={ui.secondaryButton} onPress={() => {
      if (!included) includeExercise(exercise);
      openPlan();
    }}>
      <Text style={ui.buttonText}>{included ? 'Ver no plano de treino' : 'Adicionar ao plano de treino'}</Text>
    </Pressable>
  );
}

