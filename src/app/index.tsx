import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuth } from '@/features/auth/auth-context';
import { supabaseConfig, supabaseConfigurationMessage } from '@/services/supabase/config';
import { createThemedStyles, useAppTheme } from '@/components/app-theme';

export default function HomeScreen() {
  const styles = useStyles();
  const { colors, ui } = useAppTheme();
  const auth = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await auth.signIn(email, password);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível entrar. Tenta novamente.');
    } finally {
      setBusy(false);
    }
  }

  async function recoverPassword() {
    if (busy || !email.trim()) {
      setError('Introduz o email da tua conta para pedir a recuperação.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await auth.requestPasswordReset(email);
      setNotice('Se existir uma conta para este email, receberás uma ligação para definir uma nova palavra-passe.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível pedir a recuperação.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={ui.screen}>
      <View pointerEvents="none" style={styles.accent} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={ui.flex}>
        <ScrollView contentContainerStyle={[ui.scroll, styles.scroll]} keyboardShouldPersistTaps="handled">
          <View style={[ui.column, styles.content]}>
            <View accessible accessibilityLabel="MoveUp. Sobe de nível.">
              <Text style={styles.brand}>MOVE<Text style={ui.accentText}>UP</Text></Text>
              <Text style={ui.muted}>Sobe de nível.</Text>
            </View>

            <View style={styles.hero}>
              <Text accessibilityRole="header" style={styles.headline}>
                O TEU TREINO,{'\n'}<Text style={ui.accentText}>NA PALMA DA MÃO.</Text>
              </Text>
              <Text style={ui.muted}>Entra com a tua conta MoveUp Connect.</Text>
            </View>

            <View style={ui.group}>
              <Text style={ui.label}>EMAIL</Text>
              <TextInput
                accessibilityLabel="Email"
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                placeholder="nome@exemplo.pt"
                placeholderTextColor={colors.muted}
                style={ui.input}
                value={email}
                onChangeText={setEmail}
              />
            </View>

            <View style={ui.group}>
              <Text style={ui.label}>PALAVRA-PASSE</Text>
              <View style={styles.passwordRow}>
                <TextInput
                  accessibilityLabel="Palavra-passe"
                  autoCapitalize="none"
                  autoCorrect={false}
                  secureTextEntry={!showPassword}
                  placeholder="••••••••"
                  placeholderTextColor={colors.muted}
                  returnKeyType="go"
                  onSubmitEditing={() => void submit()}
                  style={[ui.input, ui.flex]}
                  value={password}
                  onChangeText={setPassword}
                />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={showPassword ? 'Ocultar palavra-passe' : 'Mostrar palavra-passe'}
                  onPress={() => setShowPassword(!showPassword)}
                  style={styles.reveal}
                >
                  <Text style={ui.muted}>{showPassword ? 'Ocultar' : 'Mostrar'}</Text>
                </Pressable>
              </View>
            </View>

            {error ? <Text accessibilityLiveRegion="polite" style={ui.accentText}>{error}</Text> : null}
            {auth.error ? <Text accessibilityLiveRegion="polite" style={ui.accentText}>{auth.error}</Text> : null}
            {notice ? <Text accessibilityLiveRegion="polite" style={ui.muted}>{notice}</Text> : null}
            {!supabaseConfig ? <Text style={ui.muted}>{supabaseConfigurationMessage}</Text> : null}
            <Pressable accessibilityRole="button" accessibilityState={{ disabled: busy || !supabaseConfig }} disabled={busy || !supabaseConfig} onPress={() => void submit()} style={ui.primaryButton}>
              <Text style={[ui.buttonText, ui.onAction]}>{busy ? 'A verificar…' : 'ENTRAR'}</Text>
            </Pressable>
            <Pressable accessibilityRole="button" disabled={busy || !supabaseConfig} onPress={() => void recoverPassword()} style={styles.fill}>
              <Text style={ui.muted}>Esqueci-me da palavra-passe</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const useStyles = createThemedStyles((colors) => StyleSheet.create({
  accent: { position: 'absolute', top: -110, right: -115, width: 290, height: 290, borderRadius: 145, backgroundColor: colors.accentWash },
  scroll: { justifyContent: 'center' },
  content: { gap: 14 },
  brand: { color: colors.text, fontSize: 52, fontWeight: '900', letterSpacing: -3 },
  hero: { gap: 10, marginTop: 16, marginBottom: 8 },
  headline: { color: colors.text, fontSize: 31, fontWeight: '900', letterSpacing: -0.7 },
  passwordRow: { flexDirection: 'row', backgroundColor: colors.surface, borderRadius: 12, alignItems: 'stretch' },
  reveal: { minWidth: 76, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 10 },
  fill: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
}));
