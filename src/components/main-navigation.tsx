import { Fragment, useMemo, useState } from 'react';
import { Animated, I18nManager, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { createThemedStyles, useAppTheme } from '@/components/app-theme';
import { MainNavigationIcon } from '@/components/main-navigation-icon';
import { mainTabs, type MainTab } from '@/features/main/main-tabs';

import { MenuHub } from './training-radial-menu';

export function MainNavigation({ active, position, onSelect, onOpen, menuOpen, personalHasUnread, classesHasUnread }: {
  menuOpen: boolean;
  onOpen: (originBottom: number) => void;
  active: MainTab;
  personalHasUnread: boolean;
  classesHasUnread: boolean;
  position: number | Animated.AnimatedInterpolation<number>;
  onSelect: (tab: MainTab) => void;
}) {
  const styles = useStyles();
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const [barWidth, setBarWidth] = useState(0);
  const [barHeight, setBarHeight] = useState(64);
  const tabWidth = barWidth / (mainTabs.length + 1);
  const step = I18nManager.isRTL ? -tabWidth : tabWidth;
  const translateX = useMemo(
    () => typeof position === 'number' ? (position < 2 ? position : position + 1) * step :
      position.interpolate({ inputRange: [0, 1, 2, 3], outputRange: [0, step, 3 * step, 4 * step] }),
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
    <View style={[styles.surface, { paddingBottom: insets.bottom }]}>
      <View
        onLayout={({ nativeEvent: { layout } }) => {
          setBarWidth(layout.width);
          setBarHeight(layout.height);
        }}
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
          const showUnread = id === 'acompanhamento' ? personalHasUnread : id === 'aulas' && classesHasUnread;
          return (
            <Fragment key={id}>
            {index === 2 && <Pressable accessibilityRole="button" accessibilityLabel="Menu de treino"
              accessibilityState={{ expanded: menuOpen }} onPress={() => onOpen(barHeight / 2)}
              style={({ pressed }) => [styles.hubSlot, pressed && styles.pressed]}>
              <MenuHub />
            </Pressable>}
            <Pressable
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              accessibilityLabel={showUnread ? `${title}, notificações por ler` : title}
              onPress={() => {
                if (!selected) onSelect(id);
              }}
              style={({ pressed }) => [styles.tab, pressed && styles.pressed]}
            >
              <View style={styles.tabContent}>
                <View style={styles.iconSlot}>
                  <MainNavigationIcon name={icon} color={colors.muted} />
                  {showUnread && <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden style={styles.unreadDot} />}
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
                    <MainNavigationIcon name={icon} color={colors.accentSelected} />
                    {showUnread && <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden style={styles.unreadDot} />}
                  </View>
                  <Text style={[styles.label, styles.selected]}>{title}</Text>
                </Animated.View>
              </View>
            </Pressable>
            </Fragment>
          );
        })}
      </View>
    </View>
  );
}

const useStyles = createThemedStyles((colors) => StyleSheet.create({
  surface: {
    backgroundColor: colors.surfaceLow,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    paddingHorizontal: 8,
  },
  bar: { width: '100%', maxWidth: 525, alignSelf: 'center', flexDirection: 'row' },
  indicatorTrack: { position: 'absolute', top: 6, start: 0, alignItems: 'center' },
  indicator: { width: '76%', maxWidth: 54, height: 32, borderRadius: 16, backgroundColor: colors.accentSurface },
  tab: { flex: 1, minHeight: 60, paddingHorizontal: 2, paddingTop: 6, paddingBottom: 8 },
  hubSlot: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  tabContent: { gap: 3, alignItems: 'center' },
  iconSlot: { width: 32, height: 32, justifyContent: 'center', alignItems: 'center' },
  unreadDot: { position: 'absolute', top: 2, right: 0, width: 9, height: 9, borderRadius: 5, backgroundColor: '#EF4444', borderWidth: 1.5, borderColor: colors.surfaceLow },
  label: { color: colors.muted, fontSize: 11, fontWeight: '600', textAlign: 'center' },
  selected: { color: colors.accentSelected },
  pressed: { opacity: 0.6 },
}));
