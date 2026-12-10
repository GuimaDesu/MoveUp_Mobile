import type { ReactNode, Ref } from 'react';
import type { Animated } from 'react-native';

export const mainTabs = [
  { id: 'inicio', title: 'Início', icon: 'home' },
  { id: 'acompanhamento', title: 'Pessoal', icon: 'chat' },
  { id: 'scanner', title: 'QR', icon: 'scan' },
  { id: 'aulas', title: 'Aulas', icon: 'calendar' },
  { id: 'definicoes', title: 'Perfil', icon: 'person' },
] as const;

export type MainTab = (typeof mainTabs)[number]['id'];
export type MainTabIcon = (typeof mainTabs)[number]['icon'];

export type PagerHandle = {
  goTo: (index: number, animated: boolean) => void;
};

export type PagerProps = {
  ref: Ref<PagerHandle>;
  activeIndex: number;
  onSelect: (index: number) => void;
  scrollPosition: Animated.Value;
  scrollOffset: Animated.Value;
  pages: Record<MainTab, ReactNode>;
};
