import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { setBackgroundColorAsync } from 'expo-system-ui';
import { useEffect, useMemo } from 'react';
import { Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ClassScheduleProvider } from '@/features/classes/class-schedule-context';
import { WorkoutProvider } from '@/features/training/workout-context';
import { TrackingProvider } from '@/features/main/tracking-context';

import { AppThemeProvider, useAppTheme } from '@/components/app-theme';
import { AppLaunch } from '@/components/app-launch';
import { MotionProvider } from '@/components/motion';
import { AuthProvider, useAuth } from '@/features/auth/auth-context';
import { AppPreferencesProvider, useAppPreferences } from '@/features/profile/profile-preferences-context';

void SplashScreen.preventAutoHideAsync().catch(() => undefined);

export default function RootLayout() {
  return <AuthProvider><AccountBoundary /></AuthProvider>;
}

function AccountBoundary() {
  const { userId } = useAuth();
  return <AccountSession key={userId ?? 'signed-out'} />;
}

function AccountSession() {
  const { userId, displayName, status, roles, recovery } = useAuth();
  const member = status === 'active' && roles.includes('member') && !recovery;
  const accountId = member ? userId : null;
  return <AppPreferencesProvider key={accountId ?? 'inactive'}
    accountId={accountId} accountName={displayName}>
    <ThemedLayout />
  </AppPreferencesProvider>;
}

function ThemedLayout() {
  const { preferences } = useAppPreferences();
  return <AppThemeProvider mode={preferences.theme}><SessionLayout /></AppThemeProvider>;
}

function SessionLayout() {
  const { colors, mode, ui } = useAppTheme();
  const auth = useAuth();
  const { ready, onboardingComplete, trainingProfile, loadFailed, retry } = useAppPreferences();
  useEffect(() => { void setBackgroundColorAsync(colors.background).catch(() => undefined); }, [colors.background]);
  const theme = useMemo(() => {
    const base = mode === 'dark' ? DarkTheme : DefaultTheme;
    return { ...base, colors: { ...base.colors, background: colors.background, card: colors.surface,
      primary: colors.accent, text: colors.text, border: colors.border } };
  }, [colors, mode]);
  const active = !!auth.userId && auth.status === 'active' && auth.roles.includes('member') && !auth.recovery;
  const destination = !auth.ready || !ready || !auth.userId ? 'index' : auth.recovery ? 'auth/recovery' :
    !active ? 'conta' : !onboardingComplete ? 'bem-vindo' : !trainingProfile ? 'configuracao-inicial' : 'inicio';
  const configured = destination === 'inicio';

  return <ThemeProvider value={theme}><MotionProvider><AppLaunch>
    {active && !ready ? <SafeAreaView style={ui.screen}>
      <Text accessibilityLiveRegion="polite" style={ui.muted}>A carregar o perfil…</Text>
    </SafeAreaView> : loadFailed ? <SafeAreaView style={ui.screen}>
      <View style={ui.column}>
        <Text style={ui.muted}>Não foi possível carregar o perfil. Confirma a tua ligação.</Text>
        <Pressable style={ui.secondaryButton} onPress={retry}><Text style={ui.buttonText}>Tentar novamente</Text></Pressable>
        <Pressable style={ui.secondaryButton} onPress={() => void auth.signOut()}><Text style={ui.buttonText}>Terminar sessão</Text></Pressable>
      </View>
    </SafeAreaView> : <ClassScheduleProvider><WorkoutProvider><TrackingProvider>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
        <Stack.Protected redirectTo={destination} guard={destination === 'index'}>
          <Stack.Screen name="index" />
        </Stack.Protected>
        <Stack.Protected redirectTo={destination} guard={destination === 'auth/recovery'}>
          <Stack.Screen name="auth/recovery" />
        </Stack.Protected>
        <Stack.Protected redirectTo={destination} guard={destination === 'bem-vindo'}>
          <Stack.Screen name="bem-vindo" />
        </Stack.Protected>
        <Stack.Protected redirectTo={destination} guard={destination === 'configuracao-inicial'}>
          <Stack.Screen name="configuracao-inicial" />
        </Stack.Protected>
        <Stack.Protected redirectTo={destination} guard={configured}>
          <Stack.Screen name="inicio" options={{ gestureEnabled: false, animation: 'none' }} />
          <Stack.Screen name="treino" />
        </Stack.Protected>
        <Stack.Protected redirectTo={destination} guard={destination === 'conta' || configured}>
          <Stack.Screen name="conta" />
        </Stack.Protected>
        <Stack.Screen name="auth/callback" />
      </Stack>
    </TrackingProvider></WorkoutProvider></ClassScheduleProvider>}
  </AppLaunch></MotionProvider></ThemeProvider>;
}
