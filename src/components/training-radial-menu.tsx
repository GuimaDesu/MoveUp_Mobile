import * as Haptics from 'expo-haptics';
import { type ComponentRef, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Modal, Platform, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path, Rect } from 'react-native-svg';

import { useAppTheme } from './app-theme';
import { useReducedMotion } from './motion';
import { radialLayout, type TrainingAction } from '@/features/main/training-actions';

const icons: Record<TrainingAction, string> = {
  scanner: 'M3 9V4h5 M16 4h5v5 M21 15v5h-5 M8 20H3v-5 M7 12h10',
  exercises: 'M3 5q5-2 9 1q4-3 9-1v14q-5-2-9 1q-4-3-9-1z M12 6v14',
  training: 'M2 10v4 M5 7v10 M8 5v14 M8 12h8 M16 5v14 M19 7v10 M22 10v4',
  history: 'M3 5v5h5 M3.5 10a8.5 8.5 0 1 1 1.5 8 M12 7v5l3 2',
  activity: 'M14 4H5v16h14v-8 M11 14l1-4 7-7 3 3-7 7z',
};

export function MenuHub() {
  const { colors } = useAppTheme();
  return <View style={[styles.hub, { backgroundColor: colors.action }]}>
    <View style={styles.plusBar} /><View style={[styles.plusBar, styles.vertical]} />
  </View>;
}

export function TrainingRadialMenu({ originBottom, onDismiss }: {
  originBottom: number;
  onDismiss: (destination?: TrainingAction) => void;
}) {
  const { colors } = useAppTheme();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const safeWidth = width - insets.left - insets.right;
  const bottom = originBottom + insets.bottom;
  const availableHeight = height - bottom - insets.top;
  const { radius, points, targetWidth, targetHeight } = useMemo(() => radialLayout(safeWidth, availableHeight), [safeWidth, availableHeight]);
  const reduced = useReducedMotion();
  const [progress] = useState(() => new Animated.Value(reduced ? 1 : 0));
  const options = useMemo(() => points.map((point) => ({
    ...point, transform: [{ translateX: Animated.multiply(progress, point.x) }, { translateY: Animated.multiply(progress, point.y) }],
  })), [points, progress]);
  const [closing, setClosing] = useState<{ action?: TrainingAction } | null>(null);
  const first = useRef<ComponentRef<typeof View>>(null);
  const driver = Platform.OS !== 'web';

  useEffect(() => {
    if (reduced) {
      progress.setValue(closing ? 0 : 1);
      if (closing) onDismiss(closing.action);
      return;
    }
    const transition = Animated.timing(progress, {
      toValue: closing ? 0 : 1, duration: closing ? 135 : 210,
      easing: closing ? Easing.in(Easing.quad) : Easing.out(Easing.cubic), useNativeDriver: driver,
    });
    transition.start(({ finished }) => { if (finished && closing) onDismiss(closing.action); });
    return () => transition.stop();
  }, [closing, driver, onDismiss, progress, reduced]);

  function close(action?: TrainingAction) {
    setClosing((current) => current ?? { action });
  }
  return <Modal transparent animationType="none" presentationStyle="overFullScreen" statusBarTranslucent navigationBarTranslucent
    visible onRequestClose={() => close()} onShow={() => {
      void Haptics.selectionAsync().catch(() => undefined);
      if (first.current) {
        if (Platform.OS === 'web') first.current.focus();
        else AccessibilityInfo.sendAccessibilityEvent(first.current, 'focus');
      }
    }}>
    <View style={styles.overlay} accessibilityViewIsModal onAccessibilityEscape={() => close()}>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: '#0A080B99', opacity: progress }]} />
      <Pressable accessible={false} importantForAccessibility="no" tabIndex={-1} aria-hidden style={StyleSheet.absoluteFill} onPress={() => close()} />
      <View pointerEvents="box-none" style={[styles.wheel, { left: insets.left + safeWidth / 2 - radius, bottom, width: radius * 2, height: radius }]}>
        <Animated.View accessible={false} aria-hidden importantForAccessibility="no-hide-descendants"
          style={[StyleSheet.absoluteFill, { opacity: progress, transformOrigin: 'bottom center', transform: [{ scale: progress }] }]}>
          <Svg width={radius * 2} height={radius}>
            <Rect width={radius * 2} height={radius} fill="transparent" onPress={() => close()} />
            {points.map(({ id, path }) => <Path key={id} d={path}
              fill={id === (closing?.action ?? 'training') ? colors.accentSurface : colors.surfaceLow}
              stroke={colors.border} strokeWidth={1} onPress={() => close(id)} />)}
          </Svg>
        </Animated.View>
        {options.map(({ id, label, transform }) => (
          <Animated.View key={id} pointerEvents="box-none" style={[styles.option, {
            left: radius - targetWidth / 2, top: radius - targetHeight / 2, width: targetWidth, height: targetHeight, opacity: progress,
            transform,
          }]}>
            <Pressable ref={id === 'training' ? first : undefined} accessibilityRole="button" accessibilityLabel={label}
              style={({ pressed }) => [styles.optionButton, pressed && styles.pressed]} onPress={() => close(id)}>
              <Svg width={24} height={24} viewBox="0 0 24 24" aria-hidden>
                <Path d={icons[id]} fill="none" stroke={id === 'training' ? colors.accentSelected : colors.text} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
              </Svg>
              <Text maxFontSizeMultiplier={1.25} style={[styles.label, { color: colors.text }]}>{id === 'activity' ? 'Registar\natividade' : label}</Text>
            </Pressable>
          </Animated.View>
        ))}
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Fechar menu de treino" accessibilityState={{ expanded: true }} onPress={() => close()}
        style={[styles.close, { left: insets.left + safeWidth / 2 - 25, bottom: bottom - 25 }]}>
        <Animated.View style={{ transform: [{ rotate: progress.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '45deg'] }) }] }}><MenuHub /></Animated.View>
      </Pressable>
    </View>
  </Modal>;
}

const styles = StyleSheet.create({
  overlay: { flex: 1 }, wheel: { position: 'absolute' }, option: { position: 'absolute' },
  optionButton: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', gap: 3 },
  label: { fontSize: 11, lineHeight: 13, fontWeight: '700', textAlign: 'center' },
  close: { position: 'absolute', width: 50, height: 50, justifyContent: 'center', alignItems: 'center' },
  hub: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  plusBar: { position: 'absolute', width: 18, height: 2, borderRadius: 2, backgroundColor: '#FFF' },
  vertical: { transform: [{ rotate: '90deg' }] }, pressed: { opacity: 0.58 },
});

