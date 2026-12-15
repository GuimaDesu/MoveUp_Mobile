import { useImperativeHandle, useMemo, useState } from 'react';
import { Animated, Easing, View } from 'react-native';

import { useAppTheme } from '@/components/app-theme';

import { mainTabs, type PagerProps } from './main-tabs';

export function MainPager({ ref, activeIndex, pages, onSelect, scrollPosition, scrollOffset }: PagerProps) {
  const { ui } = useAppTheme();
  const [pageWidth, setPageWidth] = useState(0);
  const translateX = useMemo(
    () => Animated.multiply(Animated.add(scrollPosition, scrollOffset), -pageWidth),
    [pageWidth, scrollOffset, scrollPosition],
  );

  useImperativeHandle(ref, () => ({
    goTo(index, animated) {
      scrollPosition.stopAnimation((currentPosition) => {
        scrollOffset.setValue(0);
        if (!animated) {
          scrollPosition.setValue(index);
          onSelect(index);
          return;
        }

        scrollPosition.setValue(currentPosition);
        onSelect(index);
        Animated.timing(scrollPosition, {
          toValue: index,
          duration: 320,
          easing: Easing.out(Easing.cubic),
          isInteraction: false,
          useNativeDriver: false,
        }).start();
      });
    },
  }), [onSelect, scrollOffset, scrollPosition]);

  return (
    <View style={ui.flex} onLayout={({ nativeEvent }) => setPageWidth(nativeEvent.layout.width)}>
      <Animated.View style={{ flexDirection: 'row', width: pageWidth * mainTabs.length, transform: [{ translateX }] }}>
        {mainTabs.map(({ id }, index) => (
          <View
            key={id}
            accessibilityElementsHidden={index !== activeIndex}
            aria-hidden={index !== activeIndex}
            importantForAccessibility={index === activeIndex ? 'auto' : 'no-hide-descendants'}
            pointerEvents={index === activeIndex ? 'auto' : 'none'}
            style={{ width: pageWidth, height: '100%' }}
          >
            {pages[id]}
          </View>
        ))}
      </Animated.View>
    </View>
  );
}
