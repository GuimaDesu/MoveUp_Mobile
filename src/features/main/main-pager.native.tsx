import { useImperativeHandle, useMemo, useRef } from 'react';
import { Animated, Keyboard, Platform, StyleSheet, View } from 'react-native';
import PagerView from 'react-native-pager-view';

import { createThemedStyles, useAppTheme } from '@/components/app-theme';

import { mainTabs, type PagerProps } from './main-tabs';

const AnimatedPagerView = Animated.createAnimatedComponent(PagerView);

export function MainPager({ ref, activeIndex, pages, onSelect, scrollPosition, scrollOffset }: PagerProps) {
  const styles = useStyles();
  const { ui } = useAppTheme();
  const pager = useRef<PagerView>(null);
  const onPageScroll = useMemo(() => Animated.event(
    [{ nativeEvent: { position: scrollPosition, offset: scrollOffset } }],
    { useNativeDriver: true },
  ), [scrollPosition, scrollOffset]);

  useImperativeHandle(ref, () => ({
    goTo(index, animated) {
      if (animated) pager.current?.setPage(index);
      else pager.current?.setPageWithoutAnimation(index);
    },
  }), []);

  return (
    <AnimatedPagerView
      ref={pager}
      style={ui.screen}
      initialPage={0}
      offscreenPageLimit={mainTabs.length - 1}
      overScrollMode="never"
      onPageScroll={onPageScroll}
      onPageScrollStateChanged={({ nativeEvent: { pageScrollState } }) => {
        if (Platform.OS === 'android' && pageScrollState === 'dragging') Keyboard.dismiss();
      }}
      onPageSelected={({ nativeEvent }) => onSelect(nativeEvent.position)}
    >
      {mainTabs.map(({ id }, index) => (
        <View
          key={id}
          collapsable={false}
          accessibilityElementsHidden={index !== activeIndex}
          importantForAccessibility={index === activeIndex ? 'auto' : 'no-hide-descendants'}
          style={styles.page}
        >
          {pages[id]}
        </View>
      ))}
    </AnimatedPagerView>
  );
}

const useStyles = createThemedStyles((colors) => StyleSheet.create({
  page: { width: '100%', height: '100%', backgroundColor: colors.background },
}));
