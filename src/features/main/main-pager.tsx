import { useImperativeHandle } from 'react';
import { View } from 'react-native';

import { useAppTheme } from '@/components/app-theme';

import { mainTabs, type PagerProps } from './main-tabs';

export function MainPager({ ref, activeIndex, pages, onSelect }: PagerProps) {
  const { ui } = useAppTheme();
  useImperativeHandle(ref, () => ({ goTo: onSelect }), [onSelect]);

  return (
    <View style={ui.screen}>
      {mainTabs.map(({ id }, index) => (
        <View key={id} style={index === activeIndex ? ui.screen : { display: 'none' }}>
          {pages[id]}
        </View>
      ))}
    </View>
  );
}
