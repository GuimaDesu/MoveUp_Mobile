import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAppTheme } from '@/components/app-theme';
import { useAuth } from '@/features/auth/auth-context';

export default function AuthCallbackScreen() {
  const { ui } = useAppTheme();
  const url = Linking.useLinkingURL();
  const { acceptEmailLink } = useAuth();
  const [error, setError] = useState('');

  useEffect(() => {
    if (!url) return;
    let active = true;
    void acceptEmailLink(url).then((recovery) => {
      if (active) router.replace(recovery ? '/auth/recovery' : '/');
    }).catch((cause: unknown) => {
      if (active) setError(cause instanceof Error ? cause.message : 'Não foi possível confirmar a ligação.');
    });
    return () => { active = false; };
  }, [url, acceptEmailLink]);

  return (
    <SafeAreaView style={ui.screen}>
      <View style={[ui.column, ui.scroll]}>
        <Text accessibilityRole="header" style={ui.label}>Confirmação da conta</Text>
        <Text style={ui.muted}>{error || 'A confirmar a ligação de email…'}</Text>
        {error ? <Pressable accessibilityRole="button" onPress={() => router.replace('/')} style={ui.secondaryButton}><Text style={ui.buttonText}>Voltar à entrada</Text></Pressable> : null}
      </View>
    </SafeAreaView>
  );
}
