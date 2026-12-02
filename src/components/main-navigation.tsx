import { useMemo, useState } from 'react';
import { Animated, I18nManager, Pressable, StyleSheet, Text, View } from 'react-native';

import { mainTabs, type MainTab } from '@/features/main/main-tabs';
import { colors } from '@/features/training/ui';

export function MainNavigation({ active, position, onSelect }: {
  active: MainTab;
  position: number | Animated.AnimatedInterpolation<number>;
  onSelect: (tab: MainTab) => void;
}) {
  const [barWidth, setBarWidth] = useState(0);
  const tabWidth = barWidth / mainTabs.length;
  const step = I18nManager.isRTL ? -tabWidth : tabWidth;
  const translateX = useMemo(
    () => typeof position === 'number' ? position * step : Animated.multiply(position, step),
    [position, step],
  );
  const highlightOpacities = useMemo(() => mainTabs.map((_, index) =>
    typeof position === 'number'
      ? Number(position === index)
      : position.interpolate({
          inputRange: [index - 1, index, index + 1],
          outputRange: [0, 1, 0],
          extrapolate: 'clamp',
        }),
  ), [position]);

  return (
    <View style={styles.surface}>
      <View
        accessibilityRole="tablist"
        onLayout={({ nativeEvent }) => setBarWidth(nativeEvent.layout.width)}
        style={styles.bar}
      >
        {tabWidth > 0 && (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.indicatorTrack,
              { width: tabWidth, transform: [{ translateX }] },
            ]}
          >
            <View style={styles.indicator} />
          </Animated.View>
        )}
        {mainTabs.map(({ title, id, icon }, index) => {
          const selected = id === active;
          const iconStyle = [styles.icon, id === 'scanner' && styles.scan];
          return (
            <Pressable
              key={id}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              accessibilityLabel={id === 'scanner' ? 'Leitor de QR' : title}
              onPress={() => {
                if (!selected) onSelect(id);
              }}
              style={({ pressed }) => [styles.tab, pressed && styles.pressed]}
            >
              <View style={styles.tabContent}>
                <View style={styles.iconSlot}>
                  <Text accessible={false} style={iconStyle}>{icon}</Text>
                </View>
                <Text style={styles.label}>{title}</Text>
                <Animated.View
                  pointerEvents="none"
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                  aria-hidden
                  style={[StyleSheet.absoluteFill, styles.tabContent, { opacity: highlightOpacities[index] }]}
                >
                  <View style={styles.iconSlot}>
                    <Text style={[iconStyle, styles.selected]}>{icon}</Text>
                  </View>
                  <Text style={[styles.label, styles.selected]}>{title}</Text>
                </Animated.View>
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  surface: {
    backgroundColor: '#1C1C1E',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    paddingHorizontal: 8,
  },
  bar: { width: '100%', maxWidth: 525, alignSelf: 'center', flexDirection: 'row' },
  indicatorTrack: { position: 'absolute', top: 6, start: 0, alignItems: 'center' },
  indicator: { width: '76%', maxWidth: 54, height: 32, borderRadius: 16, backgroundColor: '#3A2429' },
  tab: { flex: 1, minHeight: 60, paddingHorizontal: 2, paddingTop: 6, paddingBottom: 8 },
  tabContent: { gap: 3, alignItems: 'center' },
  iconSlot: { minHeight: 32, justifyContent: 'center', alignItems: 'center' },
  icon: { color: colors.muted, fontSize: 23, lineHeight: 28, textAlign: 'center' },
  label: { color: colors.muted, fontSize: 11, fontWeight: '600', textAlign: 'center' },
  scan: { color: '#FF9296', fontWeight: '700' },
  selected: { color: '#FF7378' },
  pressed: { opacity: 0.6 },
});
