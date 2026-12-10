import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { Animated, BackHandler, Keyboard, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MainNavigation } from '@/components/main-navigation';
import { useReducedMotion } from '@/components/motion';
import { DashboardScreen } from '@/features/main/dashboard';
import { ClassesScreen } from '@/features/classes/classes-screen';
import { MainBackdrop } from '@/features/main/main-backdrop';
import { MainPager } from '@/features/main/main-pager';
import { mainTabs, type MainTab, type PagerHandle } from '@/features/main/main-tabs';
import { ScannerScreen } from '@/features/main/scanner';
import { SettingsScreen } from '@/features/main/settings';
import { TrackingScreen } from '@/features/main/tracking';
import { useAppTheme } from '@/components/app-theme';

export default function MainScreen() {
  const { ui } = useAppTheme();
  const pager = useRef<PagerHandle>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [scrollPosition] = useState(() => new Animated.Value(0));
  const [scrollOffset] = useState(() => new Animated.Value(0));
  const [verticalOffsets] = useState(() => ({
    inicio: new Animated.Value(0),
    acompanhamento: new Animated.Value(0),
    scanner: new Animated.Value(0),
    aulas: new Animated.Value(0),
    definicoes: new Animated.Value(0),
  }));
  const indicatorPosition = useMemo(() => Animated.add(scrollPosition, scrollOffset).interpolate({
    inputRange: [0, mainTabs.length - 1],
    outputRange: [0, mainTabs.length - 1],
    extrapolate: 'clamp',
  }), [scrollPosition, scrollOffset]);
  const reducedMotion = useReducedMotion();
  const active = mainTabs[activeIndex].id;
  const backdropOffsets = useMemo(() => mainTabs.map(({ id }) => verticalOffsets[id]), [verticalOffsets]);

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
      <MainBackdrop activeIndex={activeIndex} pagePosition={indicatorPosition} scrollOffsets={backdropOffsets} />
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
            active={active === 'inicio'}
            scrollY={verticalOffsets.inicio}
            openSettings={() => goTo('definicoes')}
          />,
          acompanhamento: <TrackingScreen scrollY={verticalOffsets.acompanhamento} />,
          scanner: <ScannerScreen active={active === 'scanner'} scrollY={verticalOffsets.scanner} onBack={() => goTo('aulas')} />,
          aulas: <ClassesScreen scrollY={verticalOffsets.aulas} />,
          definicoes: <SettingsScreen scrollY={verticalOffsets.definicoes} />,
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
