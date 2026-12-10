import { createContext, useContext, type ReactNode } from 'react';
import { StyleSheet } from 'react-native';

export type ThemeMode = 'dark' | 'light';

const dark = {
  background: '#101011', surface: '#222224', surfaceLow: '#1C1C1E', surfaceRaised: '#303033',
  text: '#F7F5F5', muted: '#B9B2B4', accent: '#FF4B50', action: '#C71524', onAction: '#FFFFFF', onAccent: '#231414', border: '#3A3537',
  accentWash: '#260F11', accentSurface: '#3A2429', accentBadge: '#421719', accentStrong: '#FF9296',
  accentSelected: '#FF7378', accentBorder: '#84232A', neutralBadge: '#34383D', switchOff: '#695D60',
  success: '#A9D3B7', successSurface: '#252C28', warning: '#FFD36A', warningSurface: '#342C1D',
  motifFill: '#D1253616', motifLine: '#F94B5940', motifDot: '#F94B5990',
};

type AppColors = typeof dark;

const light: AppColors = {
  background: '#FAF9F9', surface: '#FFFFFF', surfaceLow: '#F5F1F2', surfaceRaised: '#EEE9EA',
  text: '#221B1D', muted: '#625559', accent: '#AB192E', action: '#B51D32', onAction: '#FFFFFF', onAccent: '#FFFFFF', border: '#DBD0D3',
  accentWash: '#FCE9EB', accentSurface: '#F7E5E8', accentBadge: '#FBE2E6', accentStrong: '#A5182D',
  accentSelected: '#A5182D', accentBorder: '#C9828D', neutralBadge: '#EEE9EA', switchOff: '#7B6B70',
  success: '#235C39', successSurface: '#E4F1E9', warning: '#75470A', warningSurface: '#FFF0D5',
  motifFill: '#B51D3210', motifLine: '#B51D3230', motifDot: '#B51D3266',
};

function makeSharedStyles(colors: AppColors) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    flex: { flex: 1 },
    scroll: { flexGrow: 1, paddingHorizontal: 24, paddingVertical: 28 },
    tabScroll: { flexGrow: 1, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 18 },
    column: { width: '100%', maxWidth: 480, alignSelf: 'center' },
    group: { gap: 6 },
    muted: { color: colors.muted, fontSize: 14 },
    accentText: { color: colors.accent },
    label: { color: colors.muted, fontSize: 12, fontWeight: '700', letterSpacing: 0.6 },
    input: { backgroundColor: colors.surface, color: colors.text, borderRadius: 12, minHeight: 54, paddingHorizontal: 15, paddingVertical: 12, fontSize: 16 },
    primaryButton: { backgroundColor: colors.action, borderRadius: 12, minHeight: 52, alignItems: 'center', justifyContent: 'center', padding: 12 },
    secondaryButton: { backgroundColor: colors.surface, borderRadius: 12, minHeight: 48, alignItems: 'center', justifyContent: 'center', padding: 12 },
    buttonText: { color: colors.text, fontSize: 15, fontWeight: '700', textAlign: 'center' },
    onAction: { color: colors.onAction },
  });
}

const themes = {
  dark: { mode: 'dark' as const, colors: dark, ui: makeSharedStyles(dark) },
  light: { mode: 'light' as const, colors: light, ui: makeSharedStyles(light) },
};

const AppThemeContext = createContext<(typeof themes)[ThemeMode]>(themes.dark);

export function AppThemeProvider({ mode, children }: { mode: ThemeMode; children: ReactNode }) {
  return <AppThemeContext.Provider value={themes[mode]}>{children}</AppThemeContext.Provider>;
}

export function useAppTheme() {
  return useContext(AppThemeContext);
}

export function createThemedStyles<Styles>(createStyles: (colors: AppColors) => Styles) {
  const styles = { dark: createStyles(dark), light: createStyles(light) };

  return function useThemedStyles() {
    const { mode } = useAppTheme();
    return styles[mode];
  };
}
