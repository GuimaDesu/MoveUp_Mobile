import type { ReactNode, Ref } from 'react';
import type { Animated } from 'react-native';

export const mainTabs = [
  { id: 'inicio', title: 'Início', icon: '⌂' },
  { id: 'acompanhamento', title: 'Pessoal', icon: '◷' },
  { id: 'scanner', title: 'QR', icon: '⌗' },
  { id: 'exercicios', title: 'Exercícios', icon: '▦' },
  { id: 'definicoes', title: 'Perfil', icon: '●' },
] as const;

export type MainTab = (typeof mainTabs)[number]['id'];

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
