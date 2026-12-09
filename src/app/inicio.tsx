import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { Animated, BackHandler, Keyboard, Platform } from 'react-native';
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
import { TrackingScreen } from '@/features/main/tracking';
import { ui } from '@/features/training/ui';

export default function MainScreen() {
  const pager = useRef<PagerHandle>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [scrollPosition] = useState(() => new Animated.Value(0));
  const [scrollOffset] = useState(() => new Animated.Value(0));
  const indicatorPosition = useMemo(() => Animated.add(scrollPosition, scrollOffset).interpolate({
    inputRange: [0, mainTabs.length - 1],
    outputRange: [0, mainTabs.length - 1],
    extrapolate: 'clamp',
  }), [scrollPosition, scrollOffset]);
  const [exerciseId, setExerciseId] = useState<string>();
  const [trainingMode, setTrainingMode] = useState(false);
  const reducedMotion = useReducedMotion();
  const active = mainTabs[activeIndex].id;

  useFocusEffect(useCallback(() => {
    if (Platform.OS !== 'android') return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => subscription.remove();
  }, []));

  function goTo(tab: MainTab, animated = !reducedMotion) {
    const index = mainTabs.findIndex((item) => item.id === tab);
    if (index === activeIndex) return;
    Keyboard.dismiss();
    if (!animated) {
      scrollOffset.setValue(0);
      scrollPosition.setValue(index);
      setActiveIndex(index);
    }
    pager.current?.goTo(index, animated);
  }

  return (
    <SafeAreaView style={ui.screen}>
      <MainPager
        ref={pager}
        activeIndex={activeIndex}
        scrollPosition={scrollPosition}
        scrollOffset={scrollOffset}
        onSelect={(index) => {
          if (mainTabs[index]) setActiveIndex(index);
        }}
        pages={{
          inicio: <DashboardScreen
            openSettings={() => goTo('definicoes')}
            openTracking={() => goTo('acompanhamento')}
            openTraining={(id) => {
              setExerciseId(id);
              setTrainingMode(true);
              goTo('acompanhamento');
            }}
          />,
          acompanhamento: trainingMode ? <TrainingScreen
            active={active === 'acompanhamento'}
            exerciseId={exerciseId}
            onSelectExercise={setExerciseId}
            onHome={() => { setTrainingMode(false); goTo('acompanhamento'); }}
          /> : <TrackingScreen onOpenTraining={() => { setTrainingMode(true); setExerciseId(undefined); }} />,
          scanner: <ScannerScreen active={active === 'scanner'} onBack={() => goTo('exercicios')} />,
          exercicios: <ExerciseCatalogScreen openScanner={() => goTo('scanner')} />,
          definicoes: <SettingsScreen onHome={() => goTo('inicio')} />,
        }}
      />
      <MainNavigation
        active={active}
        position={reducedMotion || Platform.OS === 'web' ? activeIndex : indicatorPosition}
        onSelect={(tab) => goTo(tab, false)}
      />
    </SafeAreaView>
  );
}
