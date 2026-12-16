import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAppTheme } from '@/components/app-theme';
import { useAuth } from '@/features/auth/auth-context';
import { isStrongPassword } from '@/features/auth/password-policy';

export default function RecoveryScreen() {
  const { ui } = useAppTheme();
  const { updatePassword, signOut } = useAuth();
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function save() {
    if (busy) return;
    if (!isStrongPassword(password)) {
      setError('Usa pelo menos 15 caracteres, com maiúsculas, minúsculas, números e símbolos.');
      return;
    }
    if (password !== confirmation) {
      setError('As palavras-passe não coincidem.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      // Recovery and invitation sessions do not require the old password.
      await updatePassword(password);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível definir a palavra-passe.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={ui.screen}>
      <View style={[ui.column, ui.scroll]}>
        <Text accessibilityRole="header" style={ui.label}>Definir palavra-passe</Text>
        <Text style={ui.muted}>Escolhe uma nova palavra-passe para esta conta.</Text>
        <TextInput accessibilityLabel="Nova palavra-passe" autoCapitalize="none" autoCorrect={false} secureTextEntry value={password} onChangeText={setPassword} style={ui.input} />
        <TextInput accessibilityLabel="Confirmar nova palavra-passe" autoCapitalize="none" autoCorrect={false} secureTextEntry value={confirmation} onChangeText={setConfirmation} style={ui.input} />
        {error ? <Text accessibilityLiveRegion="polite" style={ui.accentText}>{error}</Text> : null}
        <Pressable accessibilityRole="button" disabled={busy} onPress={() => void save()} style={ui.primaryButton}><Text style={[ui.buttonText, ui.onAction]}>Guardar palavra-passe</Text></Pressable>
        <Pressable accessibilityRole="button" onPress={() => void signOut().catch(() => undefined)} style={ui.secondaryButton}><Text style={ui.buttonText}>Cancelar e terminar sessão</Text></Pressable>
      </View>
    </SafeAreaView>
  );
}
