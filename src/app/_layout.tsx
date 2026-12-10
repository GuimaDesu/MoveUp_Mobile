import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { setBackgroundColorAsync } from 'expo-system-ui';
import { useCallback, useEffect, useMemo, useState } from 'react';

import { AppThemeProvider, useAppTheme } from '@/components/app-theme';
import { AppLaunch } from '@/components/app-launch';
import { MotionProvider } from '@/components/motion';
import { ClassScheduleProvider } from '@/features/classes/class-schedule-context';
import { AppPreferencesProvider, useAppPreferences } from '@/features/profile/profile-preferences-context';
import { DemoSessionContext, defaultDemoPassword, demoEmail } from '@/features/session/demo-session';
import { appendTrainingSet, type RecordedTrainingSet } from '@/features/training/workout';

void SplashScreen.preventAutoHideAsync().catch(() => undefined);

export default function RootLayout() {
  return (
    <AppPreferencesProvider>
      <ThemedLayout />
    </AppPreferencesProvider>
  );
}

function ThemedLayout() {
  const { preferences } = useAppPreferences();
  return (
    <AppThemeProvider mode={preferences.theme}>
      <SessionLayout />
    </AppThemeProvider>
  );
}

function SessionLayout() {
  const { colors, mode } = useAppTheme();
  const { ready, trainingProfile } = useAppPreferences();
  useEffect(() => {
    void setBackgroundColorAsync(colors.background).catch(() => undefined);
  }, [colors.background]);

  const theme = useMemo(() => {
    const base = mode === 'dark' ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        background: colors.background,
        card: colors.surface,
        primary: colors.accent,
        text: colors.text,
        border: colors.border,
      },
    };
  }, [colors, mode]);

  const [signedIn, setSignedIn] = useState(false);
  const [password, setPassword] = useState(defaultDemoPassword);
  const [sets, setSets] = useState<RecordedTrainingSet[]>([]);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const startWorkout = useCallback(() => {
    const now = Date.now();
    setStartedAt((current) => current ?? now);
  }, []);

  return (
    <DemoSessionContext.Provider value={{
      signIn: () => setSignedIn(true),
      signInWithPassword: (email, candidate) => {
        if (email.trim().toLowerCase() !== demoEmail || candidate !== password) return false;
        setSignedIn(true);
        return true;
      },
      changePassword: (current, next) => {
        if (current !== password) return false;
        setPassword(next);
        return true;
      },
      hasChangedPassword: password !== defaultDemoPassword,
      signOut: () => {
        setSets([]);
        setStartedAt(null);
        setSignedIn(false);
      },
      sets,
      startedAt,
      lastRecordedAt: sets.at(-1)?.recordedAt ?? null,
      startWorkout,
      recordSet: (entry, expectedCount) => {
        const recorded = { ...entry, recordedAt: Date.now() };
        setSets((current) => appendTrainingSet(current, recorded, expectedCount));
      },
    }}>
      <ClassScheduleProvider>
        <ThemeProvider value={theme}>
          <MotionProvider>
            <AppLaunch>
              <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
                <Stack.Protected guard={!signedIn || !ready}>
                  <Stack.Screen name="index" />
                </Stack.Protected>
                <Stack.Protected guard={signedIn && ready && trainingProfile === null}>
                  <Stack.Screen name="configuracao-inicial" options={{ gestureEnabled: false, animation: 'none' }} />
                </Stack.Protected>
                <Stack.Protected guard={signedIn && ready && trainingProfile !== null}>
                  <Stack.Screen name="inicio" options={{ gestureEnabled: false, animation: 'none' }} />
                </Stack.Protected>
              </Stack>
            </AppLaunch>
          </MotionProvider>
        </ThemeProvider>
      </ClassScheduleProvider>
    </DemoSessionContext.Provider>
  );
}
