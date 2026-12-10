import { useEffect, useMemo, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';

import { createThemedStyles } from '@/components/app-theme';
import { useReducedMotion } from '@/components/motion';

const cycle = Array.from({ length: 17 }, (_, index) => index / 16);
const driftX = cycle.map((phase) => 12 * Math.cos(phase * 2 * Math.PI));
const driftY = cycle.map((phase) => 17 * Math.sin(phase * 2 * Math.PI));

export function MainBackdrop({ activeIndex, pagePosition, scrollOffsets }: {
  activeIndex: number;
  pagePosition: Animated.AnimatedInterpolation<number>;
  scrollOffsets: readonly Animated.Value[];
}) {
  const styles = useStyles();
  const reducedMotion = useReducedMotion();
  const [phase] = useState(() => new Animated.Value(0));
  const [webPagePosition] = useState(() => new Animated.Value(activeIndex));
  const motion = useMemo(() => {
    const parallax = scrollOffsets.reduce<Animated.AnimatedNode | number>((total, scrollY, index) => {
      const weighting = {
        inputRange: [index - 1, index, index + 1],
        outputRange: [0, 1, 0],
        extrapolate: 'clamp' as const,
      };
      const pageWeight = Platform.OS === 'web'
        ? webPagePosition.interpolate(weighting)
        : pagePosition.interpolate(weighting);
      const displacement = scrollY.interpolate({
        inputRange: [0, 100, 260, 520, 900, 1600],
        outputRange: [0, -14, -30, -44, -55, -64],
        extrapolate: 'clamp',
      });
      return Animated.add(total, Animated.multiply(pageWeight, displacement));
    }, 0);
    const x = phase.interpolate({ inputRange: cycle, outputRange: driftX });
    const y = phase.interpolate({ inputRange: cycle, outputRange: driftY });

    return {
      topX: x,
      topY: Animated.add(y, parallax),
      trailsX: Animated.multiply(y, 0.9),
      trailsY: Animated.add(Animated.multiply(x, 0.7), Animated.multiply(parallax, 0.72)),
      bottomX: Animated.multiply(x, -0.85),
      bottomY: Animated.add(Animated.multiply(y, -0.65), Animated.multiply(parallax, -0.5)),
    };
  }, [pagePosition, phase, scrollOffsets, webPagePosition]);

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    if (reducedMotion) {
      webPagePosition.setValue(activeIndex);
      return;
    }
    const transition = Animated.timing(webPagePosition, {
      toValue: activeIndex,
      duration: 250,
      easing: Easing.out(Easing.cubic),
      isInteraction: false,
      useNativeDriver: false,
    });
    transition.start();
    return () => transition.stop();
  }, [activeIndex, reducedMotion, webPagePosition]);

  useEffect(() => {
    if (reducedMotion) {
      phase.setValue(0);
      return;
    }

    const drift = Animated.loop(Animated.timing(phase, {
      toValue: 1,
      duration: 13600,
      easing: Easing.linear,
      isInteraction: false,
      useNativeDriver: Platform.OS !== 'web',
    }));
    drift.start();
    return () => drift.stop();
  }, [phase, reducedMotion]);

  return (
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.backdrop}>
      <Animated.View style={[styles.top, !reducedMotion && { transform: [{ translateX: motion.topX }, { translateY: motion.topY }] }]}>
        <View style={styles.orbit} />
        <View style={styles.orbitInner} />
        <View style={styles.topDot} />
      </Animated.View>
      <Animated.View style={[styles.trails, !reducedMotion && { transform: [{ translateX: motion.trailsX }, { translateY: motion.trailsY }] }]}>
        <View style={styles.trailAngle}>
          <View style={styles.trail} />
          <View style={styles.trailShort} />
        </View>
      </Animated.View>
      <Animated.View style={[styles.bottom, !reducedMotion && { transform: [{ translateX: motion.bottomX }, { translateY: motion.bottomY }] }]}>
        <View style={styles.bottomRing} />
        <View style={styles.bottomCore} />
        <View style={styles.bottomDot} />
      </Animated.View>
    </View>
  );
}

const useStyles = createThemedStyles((colors) => StyleSheet.create({
  backdrop: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
  top: { position: 'absolute', top: -92, right: -112, width: 316, height: 316 },
  orbit: { ...StyleSheet.absoluteFill, borderRadius: 158, borderWidth: 1, borderColor: colors.motifLine },
  orbitInner: { position: 'absolute', top: 21, left: 21, width: 274, height: 274, borderRadius: 137, borderWidth: 1, borderColor: colors.motifLine, backgroundColor: colors.motifFill },
  topDot: { position: 'absolute', bottom: 34, left: 47, width: 8, height: 8, borderRadius: 4, backgroundColor: colors.motifDot },
  trails: { position: 'absolute', top: '55%', right: -78, width: 220 },
  trailAngle: { gap: 12, transform: [{ rotate: '-31deg' }] },
  trail: { width: '100%', height: 1, backgroundColor: colors.motifLine },
  trailShort: { width: '64%', height: 1, alignSelf: 'flex-end', backgroundColor: colors.motifLine },
  bottom: { position: 'absolute', left: -118, bottom: -123, width: 322, height: 322 },
  bottomRing: { ...StyleSheet.absoluteFill, borderRadius: 161, borderWidth: 1, borderColor: colors.motifLine },
  bottomCore: { position: 'absolute', top: 26, left: 26, width: 270, height: 270, borderRadius: 135, backgroundColor: colors.motifFill },
  bottomDot: { position: 'absolute', top: 26, right: 42, width: 11, height: 11, borderRadius: 6, backgroundColor: colors.motifDot },
}));
