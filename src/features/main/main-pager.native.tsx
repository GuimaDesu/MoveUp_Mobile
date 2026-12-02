import { useImperativeHandle, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import PagerView from 'react-native-pager-view';

import { colors, ui } from '@/features/training/ui';

import { mainTabs, type PagerProps } from './main-tabs';

export function MainPager({ ref, activeIndex, pages, onSelect }: PagerProps) {
  const pager = useRef<PagerView>(null);

  useImperativeHandle(ref, () => ({
    goTo(index, animated) {
      if (animated) pager.current?.setPage(index);
      else pager.current?.setPageWithoutAnimation(index);
    },
  }), []);

  return (
    <PagerView
      ref={pager}
      style={ui.screen}
      initialPage={0}
      offscreenPageLimit={mainTabs.length - 1}
      overScrollMode="never"
      keyboardDismissMode="on-drag"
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
    </PagerView>
  );
}

const styles = StyleSheet.create({
  page: { width: '100%', height: '100%', backgroundColor: colors.background },
});
