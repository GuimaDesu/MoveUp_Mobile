import { type ComponentRef, type Ref, useEffect, useMemo } from 'react';
import { Animated, Platform, type ScrollViewProps } from 'react-native';

import { useAppTheme } from './app-theme';

export function TabScrollView({ scrollY, ref, contentContainerStyle, ...props }: Omit<ScrollViewProps, 'onScroll' | 'scrollEventThrottle'> & {
  scrollY: Animated.Value;
  ref?: Ref<ComponentRef<typeof Animated.ScrollView>>;
}) {
  const { ui } = useAppTheme();
  const onScroll = useMemo(() => Animated.event(
    [{ nativeEvent: { contentOffset: { y: scrollY } } }],
    { useNativeDriver: Platform.OS !== 'web' },
  ), [scrollY]);

  useEffect(() => {
    scrollY.setValue(0);
  }, [scrollY]);

  return (
    <Animated.ScrollView
      {...props}
      ref={ref}
      contentContainerStyle={[ui.tabScroll, contentContainerStyle]}
      onScroll={onScroll}
      scrollEventThrottle={16}
    />
  );
}
