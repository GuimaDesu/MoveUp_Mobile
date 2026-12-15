import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { setBackgroundColorAsync } from 'expo-system-ui';
import { useCallback, useEffect, useMemo, useReducer, useState } from 'react';

import { AppThemeProvider, useAppTheme } from '@/components/app-theme';
import { AppLaunch } from '@/components/app-launch';
import { MotionProvider } from '@/components/motion';
import { ClassScheduleProvider } from '@/features/classes/class-schedule-context';
import { AppPreferencesProvider, useAppPreferences } from '@/features/profile/profile-preferences-context';
import { DemoSessionContext, defaultDemoPassword, demoEmail } from '@/features/session/demo-session';
import { clearDemoSession, readDemoSession, saveDemoSession } from '@/features/session/demo-session-storage';
import { initialWorkoutLog, workoutLogReducer } from '@/features/training/workout-log';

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
  const [sessionReady, setSessionReady] = useState(false);
  const [password, setPassword] = useState(defaultDemoPassword);
  const [log, dispatch] = useReducer(workoutLogReducer, initialWorkoutLog);
  const startWorkout = useCallback((exerciseId: string) => dispatch({ type: 'start', exerciseId, now: Date.now() }), []);
  const selectWorkoutExercise = useCallback((exerciseId: string) => dispatch({ type: 'select-exercise', exerciseId }), []);

  useEffect(() => {
    let active = true;
    readDemoSession().then((restored) => {
      if (active) setSignedIn(restored);
    }).catch(() => {
      if (active) setSignedIn(false);
    }).finally(() => {
      if (active) setSessionReady(true);
    });

    return () => { active = false; };
  }, []);

  return (
    <DemoSessionContext.Provider value={{
      signIn: async () => {
        await saveDemoSession();
        setSignedIn(true);
      },
      signInWithPassword: async (email, candidate) => {
        if (email.trim().toLowerCase() !== demoEmail || candidate !== password) return false;
        await saveDemoSession();
        setSignedIn(true);
        return true;
      },
      changePassword: (current, next) => {
        if (current !== password) return false;
        setPassword(next);
        return true;
      },
      hasChangedPassword: password !== defaultDemoPassword,
      signOut: async () => {
        await clearDemoSession();
        dispatch({ type: 'reset' });
        setSignedIn(false);
      },
      ...log,
      selectPlan: (planId) => dispatch({ type: 'select-plan', planId }),
      selectWorkoutExercise,
      finishWorkout: () => dispatch({ type: 'finish', now: Date.now() }),
      saveActivity: (entry) => dispatch({ type: 'manual', entry }),
      includeExercise: ({ id, name, group }) => dispatch({
        type: 'include', exercise: { id, name, muscle: group, target: 1, reps: 0, load: 0, addedByMember: true },
      }),
      startWorkout,
      recordSet: (entry, expectedCount) => {
        const recorded = { ...entry, recordedAt: Date.now() };
        dispatch({ type: 'set', entry: recorded, expectedCount });
      },
    }}>
      <ClassScheduleProvider>
        <ThemeProvider value={theme}>
          <MotionProvider>
            <AppLaunch>
              <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
                <Stack.Protected guard={!signedIn || !ready || !sessionReady}>
                  <Stack.Screen name="index" />
                </Stack.Protected>
                <Stack.Protected guard={signedIn && sessionReady && ready && trainingProfile === null}>
                  <Stack.Screen name="configuracao-inicial" options={{ gestureEnabled: false, animation: 'none' }} />
                </Stack.Protected>
                <Stack.Protected guard={signedIn && sessionReady && ready && trainingProfile !== null}>
                  <Stack.Screen name="inicio" options={{ gestureEnabled: false, animation: 'none' }} />
                  <Stack.Screen name="treino" options={{ animation: 'none' }} />
                </Stack.Protected>
              </Stack>
            </AppLaunch>
          </MotionProvider>
        </ThemeProvider>
      </ClassScheduleProvider>
    </DemoSessionContext.Provider>
  );
}
