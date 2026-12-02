import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { BackHandler, Keyboard, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MainNavigation } from '@/components/main-navigation';
import { useReducedMotion } from '@/components/motion';
import { DashboardScreen } from '@/features/main/dashboard';
import { ExerciseCatalogScreen } from '@/features/main/exercise-catalog';
import { MainPager } from '@/features/main/main-pager';
import { mainTabs, type MainTab, type PagerHandle } from '@/features/main/main-tabs';
import { ScannerScreen } from '@/features/main/scanner';
import { SettingsScreen } from '@/features/main/settings';
import { TrainingScreen } from '@/features/main/training';
import { ui } from '@/features/training/ui';

export default function MainScreen() {
  const pager = useRef<PagerHandle>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [exerciseId, setExerciseId] = useState<string>();
  const reducedMotion = useReducedMotion();
  const active = mainTabs[activeIndex].id;

  useFocusEffect(useCallback(() => {
    if (Platform.OS !== 'android') return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => subscription.remove();
  }, []));

  function goTo(tab: MainTab) {
    const index = mainTabs.findIndex((item) => item.id === tab);
    if (index === activeIndex) return;
    Keyboard.dismiss();
    pager.current?.goTo(index, !reducedMotion);
  }

  return (
    <SafeAreaView style={ui.screen}>
      <MainPager
        ref={pager}
        activeIndex={activeIndex}
        onSelect={(index) => {
          if (mainTabs[index]) setActiveIndex(index);
        }}
        pages={{
          inicio: <DashboardScreen
            openSettings={() => goTo('definicoes')}
            openTraining={(id) => {
              setExerciseId(id);
              goTo('treino');
            }}
          />,
          treino: <TrainingScreen
            active={active === 'treino'}
            exerciseId={exerciseId}
            onSelectExercise={setExerciseId}
            onHome={() => goTo('inicio')}
          />,
          scanner: <ScannerScreen active={active === 'scanner'} onBack={() => goTo('exercicios')} />,
          exercicios: <ExerciseCatalogScreen openScanner={() => goTo('scanner')} />,
          definicoes: <SettingsScreen onHome={() => goTo('inicio')} />,
        }}
      />
      <MainNavigation active={active} onSelect={goTo} />
    </SafeAreaView>
  );
}
