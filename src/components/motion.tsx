import { createContext, type ReactNode, useContext, useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform } from 'react-native';

const ReducedMotion = createContext<boolean | null>(null);

export function MotionProvider({ children }: { children: ReactNode }) {
  const [reduced, setReduced] = useState<boolean | null>(null);

  useEffect(() => {
    let mounted = true;
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (mounted) setReduced(enabled);
    }).catch(() => {
      if (mounted) setReduced(true);
    });
    return () => {
      mounted = false;
      subscription?.remove();
    };
  }, []);

  return <ReducedMotion.Provider value={reduced}>{children}</ReducedMotion.Provider>;
}

export function useMotionPreference() {
  return useContext(ReducedMotion);
}

export function useReducedMotion() {
  return useMotionPreference() ?? true;
}

export function Reveal({ children, order = 0 }: { children: ReactNode; order?: number }) {
  const reduced = useReducedMotion();
  const [entrance] = useState(() => ({
    progress: new Animated.Value(reduced ? 1 : 0),
    delay: Math.min(order, 6) * 55,
    enabled: !reduced,
  }));
  const { progress } = entrance;

  useEffect(() => {
    if (reduced || !entrance.enabled) {
      progress.setValue(1);
      return;
    }
    const animation = Animated.timing(progress, {
      toValue: 1,
      delay: entrance.delay,
      duration: 380,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    });
    animation.start();
    return () => animation.stop();
  }, [entrance, progress, reduced]);

  return (
    <Animated.View style={{
      opacity: progress,
      transform: [
        { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [28, 0] }) },
        { scale: progress.interpolate({ inputRange: [0, 1], outputRange: [0.97, 1] }) },
      ],
    }}>
      {children}
    </Animated.View>
  );
}
