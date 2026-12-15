import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { defaultDemoPassword, demoEmail, useDemoSession } from '@/features/session/demo-session';
import { createThemedStyles, useAppTheme } from '@/components/app-theme';

export default function HomeScreen() {
  const styles = useStyles();
  const { colors, ui } = useAppTheme();
  const { signIn, signInWithPassword, hasChangedPassword } = useDemoSession();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  async function enterDemo() {
    setPassword('');
    setShowPassword(false);
    setError('');
    try {
      await signIn();
    } catch {
      setError('Não foi possível guardar a sessão neste dispositivo. Tenta novamente.');
    }
  }

  async function submit() {
    try {
      if (!await signInWithPassword(email, password)) {
        setError('Confirma os dados da conta de teste ou abre a demonstração diretamente.');
      }
    } catch {
      setError('Não foi possível guardar a sessão neste dispositivo. Tenta novamente.');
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
              <Text style={ui.muted}>Experimenta o registo de treino com uma conta fictícia.</Text>
            </View>

            <View style={ui.group}>
              <Text style={ui.label}>EMAIL DE TESTE</Text>
              <TextInput
                accessibilityLabel="Email de teste"
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                placeholder={demoEmail}
                placeholderTextColor={colors.muted}
                style={ui.input}
                value={email}
                onChangeText={setEmail}
              />
            </View>

            <View style={ui.group}>
              <Text style={ui.label}>PALAVRA-PASSE DE TESTE</Text>
              <View style={styles.passwordRow}>
                <TextInput
                  accessibilityLabel="Palavra-passe de teste"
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
            <Pressable accessibilityRole="button" onPress={() => void submit()} style={ui.primaryButton}>
              <Text style={[ui.buttonText, ui.onAction]}>ENTRAR</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={() => void enterDemo()} style={ui.secondaryButton}>
              <Text style={ui.buttonText}>Experimentar demonstração</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setEmail(demoEmail);
                setPassword(hasChangedPassword ? '' : defaultDemoPassword);
                setError('');
              }}
              style={styles.fill}
            >
              <Text style={ui.muted}>{hasChangedPassword ? 'Preencher email de teste' : 'Preencher com dados de teste'}</Text>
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
