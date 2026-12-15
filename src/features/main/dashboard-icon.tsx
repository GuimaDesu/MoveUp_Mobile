import type { ReactNode } from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import type { HomeSectionId } from '@/features/profile/profile-preferences';

export type DashboardIconName = HomeSectionId | 'drag' | 'expand' | 'shrink' | 'remove' | 'add';

export function DashboardIcon({ name, color, size = 18 }: {
  name: DashboardIconName;
  color: string;
  size?: number;
}) {
  const icon = icons[name];
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" accessibilityElementsHidden>
      {icon(color)}
    </Svg>
  );
}

const icons: Record<DashboardIconName, (color: string) => ReactNode> = {
  entryCode: (color) => <>
    <Circle cx="8" cy="15" r="4" stroke={color} strokeWidth="1.8" />
    <Path d="m11 12 8-8m-3 3 2 2m-5 1 2 2" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </>,
  objectives: (color) => <>
    <Circle cx="12" cy="12" r="8.5" stroke={color} strokeWidth="1.8" />
    <Circle cx="12" cy="12" r="4.5" stroke={color} strokeWidth="1.8" />
    <Circle cx="12" cy="12" r="1" fill={color} />
  </>,
  evolution: (color) => <>
    <Path d="M4 19V5m0 14h16" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
    <Path d="m6 15 4-4 3 2 5-6" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M15 7h3v3" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </>,
  trainingPlan: (color) => <>
    <Path d="M6 9v6m12-6v6M3.5 10v4m17-4v4M6 12h12" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
  </>,
  nextClass: (color) => <>
    <Rect x="4" y="6" width="16" height="14" rx="2" stroke={color} strokeWidth="1.8" />
    <Path d="M8 4v4m8-4v4M4 10h16" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
    <Circle cx="9" cy="14" r="1" fill={color} />
  </>,
  recentActivity: (color) => <>
    <Circle cx="12" cy="12" r="8.5" stroke={color} strokeWidth="1.8" />
    <Path d="M12 7v5l3 2" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </>,
  personalRecord: (color) => <>
    <Path d="M8 4h8v5a4 4 0 0 1-8 0V4Zm0 2H5v2a4 4 0 0 0 4 4m7-6h3v2a4 4 0 0 1-4 4m-3 0v4m-4 4h8m-7-4h6v4H9z" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </>,
  trainerMessage: (color) => <>
    <Path d="M5 5.5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-7l-5 3v-3H5a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2Z" stroke={color} strokeWidth="1.8" strokeLinejoin="round" />
    <Path d="M7 10h10m-10 3h7" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
  </>,
  agenda: (color) => <>
    <Rect x="4" y="5" width="16" height="15" rx="2" stroke={color} strokeWidth="1.8" />
    <Path d="M8 3v4m8-4v4M4 9h16m-11 4h2m3 0h2m-7 3h2" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
  </>,
  drag: (color) => <>
    <Circle cx="9" cy="6" r="1.25" fill={color} />
    <Circle cx="15" cy="6" r="1.25" fill={color} />
    <Circle cx="9" cy="12" r="1.25" fill={color} />
    <Circle cx="15" cy="12" r="1.25" fill={color} />
    <Circle cx="9" cy="18" r="1.25" fill={color} />
    <Circle cx="15" cy="18" r="1.25" fill={color} />
  </>,
  expand: (color) => <>
    <Path d="M12 5v14m-7-7h14" stroke={color} strokeWidth="2" strokeLinecap="round" />
  </>,
  shrink: (color) => <>
    <Path d="M5 12h14" stroke={color} strokeWidth="2" strokeLinecap="round" />
  </>,
  remove: (color) => <>
    <Path d="m6 6 12 12M18 6 6 18" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
  </>,
  add: (color) => <>
    <Path d="M12 5v14m-7-7h14" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
  </>,
};
