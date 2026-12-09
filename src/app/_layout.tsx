import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useState } from 'react';

import { MotionProvider } from '@/components/motion';
import { DemoSessionContext } from '@/features/session/demo-session';
import { ClassScheduleProvider } from '@/features/classes/class-schedule-context';
import { colors } from '@/features/training/ui';
import { appendTrainingSet, type RecordedTrainingSet } from '@/features/training/workout';

const theme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: colors.background,
    card: colors.surface,
    primary: colors.accent,
    text: colors.text,
    border: colors.border,
  },
};

export default function RootLayout() {
  const [signedIn, setSignedIn] = useState(false);
  const [sets, setSets] = useState<RecordedTrainingSet[]>([]);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const startWorkout = useCallback(() => {
    const now = Date.now();
    setStartedAt((current) => current ?? now);
  }, []);

  return (
    <DemoSessionContext.Provider value={{
      signIn: () => setSignedIn(true),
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
            <StatusBar style="light" />
            <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
              <Stack.Protected guard={!signedIn}>
                <Stack.Screen name="index" />
              </Stack.Protected>
              <Stack.Protected guard={signedIn}>
                <Stack.Screen name="inicio" options={{ gestureEnabled: false, animation: 'none' }} />
              </Stack.Protected>
            </Stack>
          </MotionProvider>
        </ThemeProvider>
      </ClassScheduleProvider>
    </DemoSessionContext.Provider>
  );
}
